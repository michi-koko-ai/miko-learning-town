import {
  names,
  market,
  story,
  matches,
  threshold,
  outcomes,
  solve,
  comparison,
  indexMove,
  replay,
  totalFee,
  dispatchTrial,
} from "./examples/tsubame.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-tsubame-v1",
  symbols = ["✧", "❧", "≈"];
const fmt = (n) => Number(n.toFixed(2)).toString(),
  label = (id) => (id === "book" ? "Book now" : names[id]);
const make = (s) => market(s.kind, s.fee, s.base);
let progress = { seals: [], moves: [], badge: false },
  revisiting = false;
let branches = [null, null],
  picked = null,
  audition = null;
try {
  const s = JSON.parse(localStorage.getItem(key));
  if (s && Array.isArray(s.seals) && Array.isArray(s.moves)) {
    const seals = [];
    for (const route of s.seals.slice(0, story.length)) {
      const floor = story[seals.length];
      if (!Array.isArray(route) || route.length > 4) break;
      const r = replay(make(floor), floor.day, route);
      if (!r.receipt || r.regret > 1e-8) break;
      seals.push(route);
    }
    let moves = [];
    if (seals.length < story.length && s.moves.length <= 4) {
      try {
        replay(make(story[seals.length]), story[seals.length].day, s.moves);
        moves = s.moves;
      } catch {}
    }
    progress = { seals, moves, badge: seals.length === story.length };
    if (
      seals.length === 5 &&
      Array.isArray(s.branches) &&
      s.branches.length === 2 &&
      s.branches.every((v) => [null, "book", 1, 2].includes(v))
    ) {
      branches = s.branches;
      if (s.tested && branches.every((v) => v !== null))
        audition = dispatchTrial(make(story[5]), branches);
    }
  }
} catch {}
let floor = progress.seals.length,
  moves = [...progress.moves],
  studioKind = "independent",
  studioFee = 2,
  studioBase = 5,
  studioDay = 0;
function save() {
  if (revisiting) return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        ...progress,
        branches: floor === 5 ? branches : null,
        tested: Boolean(audition),
      }),
    );
  } catch {}
}
function active() {
  const scene = story[floor];
  return scene
    ? { m: make(scene), day: scene.day }
    : { m: market(studioKind, studioFee, studioBase), day: studioDay };
}
function button(id, title, style = "") {
  return (
    '<button type="button" data-do="' +
    id +
    '" class="' +
    style +
    '">' +
    title +
    "</button>"
  );
}
function table(title, heads, rows) {
  return (
    "<table><caption>" +
    title +
    "</caption><thead><tr>" +
    heads.map((h) => '<th scope="col">' + h + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table>"
  );
}
function timetables(m, observed) {
  if (m.kind !== "linked") return "";
  return (
    '<div class="panel">' +
    table(
      "Ferry timetable · each crossing starts equally likely",
      names,
      m.rows.map((row) => row.map((v) => v + " bells")),
    ) +
    "<p>Possible crossings after these replies · <b>" +
    matches(m, observed).length +
    " of 2</b>. The three values in each row travel together.</p></div>"
  );
}
function envelopes(m, run) {
  return (
    '<div class="envelopes" aria-label="Courier quote tools">' +
    m.fees
      .map((fee, i) => {
        const seen = run.observed.find((o) => o.i === i),
          odds = outcomes(m, i, run.observed)
            .map((o) => o.value + " (" + fmt((o.count / o.total) * 100) + "%)")
            .join(" or ");
        return (
          '<button class="env s' +
          i +
          (seen ? " open" : "") +
          '" type="button" data-open="' +
          i +
          '" ' +
          (seen || run.receipt ? "disabled" : "") +
          '><span aria-hidden="true" class="seal">' +
          symbols[i] +
          "</span><strong>" +
          names[i] +
          "</strong><span>" +
          (seen
            ? "Quote · " + seen.value
            : "Open · " + fee + " bell" + (fee === 1 ? "" : "s")) +
          "</span><small>" +
          (seen ? "Reply kept" : odds) +
          "</small></button>"
        );
      })
      .join("") +
    "</div>"
  );
}
function branch(m, run) {
  const last = run.trace.filter((t) => t.move !== "book").at(-1);
  const i =
    last?.move ?? (m.kind === "linked" ? 0 : indexMove(m, run.observed));
  if (i === "book")
    return "<p>Every remaining break-even value is at or below the offer in hand.</p>";
  const before = last ? run.observed.slice(0, -1) : run.observed,
    options = outcomes(m, i, before);
  return (
    '<ol class="branch" aria-label="What can this tool reply?">' +
    options
      .map((o) => {
        const future = [...before, { i, value: o.value }],
          next = solve(m, future).moves[0];
        return (
          "<li><b>" +
          names[i] +
          " replies " +
          o.value +
          "</b>" +
          fmt((o.count / o.total) * 100) +
          "% → keep " +
          Math.max(m.fallback, ...future.map((x) => x.value)) +
          " → " +
          label(next) +
          "</li>"
        );
      })
      .join("") +
    "</ol>"
  );
}
function evidence(m, run) {
  const scores = solve(m, run.observed);
  const rows = scores.options.map((o) => [label(o.move), fmt(o.value)]);
  return (
    '<details id="forecast"><summary>Compare possible next moves</summary><p>Assume the best later decisions. Each value averages the still-possible days and subtracts future lookup fees.</p>' +
    table("Expected bells from here", ["Next move", "Average"], rows) +
    "</details>"
  );
}
function dispatchPanel() {
  const tags = [1, 2, "book"]
    .map(
      (v) =>
        '<button type="button" draggable="true" data-tag="' +
        v +
        '" aria-pressed="' +
        (picked === v) +
        '">' +
        label(v) +
        "</button>",
    )
    .join("");
  const docks = branches
    .map(
      (v, i) =>
        '<button type="button" class="dock" data-dock="' +
        i +
        '">Swallow returns ' +
        i +
        " → <b>" +
        (v === null ? "Place a route" : label(v)) +
        "</b></button>",
    )
    .join("");
  let result = "";
  if (audition) {
    result =
      table(
        "Two crossing receipts",
        ["Swallow", "Next", "Booked", "Net bells"],
        audition.trips.map((t) => [t.signal, label(t.next), t.courier, t.net]),
      ) +
      '<p id="route-score">Mean net · ' +
      fmt(audition.mean) +
      " of 10. " +
      (audition.optimal
        ? "Both lunchboxes are on their way."
        : "Inspect which ferry your rule missed and move a route.") +
      "</p>";
  }
  return (
    '<section class="panel" id="dispatch"><h3>Wire the return crossing</h3><p>Program a single rule for both ferries. Drag a route onto each reply, or tap a route and then its reply. The harness will book the best offer after your chosen lookup.</p><div class="actions">' +
    tags +
    '</div><div class="actions docks">' +
    docks +
    "</div>" +
    button("trial", "Send both parcels") +
    result +
    "</section>"
  );
}
function workshop(m) {
  const score = comparison(m),
    rows = [
      ["Book bakery immediately", score.stop],
      ["Open every envelope", score.all],
      ["Rank using each window alone", score.index],
      ["Use replies and the joint timetable", score.conditional],
    ];
  return (
    '<section class="panel" id="policies"><h3>Race four agent policies</h3><p>Same ' +
    m.rows.length +
    " equally likely market days for every policy. Duplicate days represent their probability.</p>" +
    table(
      "Mean net bells after lookup fees",
      ["Policy", "Mean net"],
      rows.map(([p, n]) => [p, fmt(n)]),
    ) +
    "</section>"
  );
}
function select(id, title, values, chosen) {
  return (
    "<label>" +
    title +
    '<select id="' +
    id +
    '">' +
    values
      .map(
        (v) =>
          "<option" + (v === chosen ? " selected" : "") + ">" + v + "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function draw(feedback = "", focus = "") {
  const { m, day } = active(),
    r = replay(m, day, moves),
    scene = story[floor],
    fees = totalFee(m, r.observed),
    held = Math.max(m.fallback, ...r.observed.map((x) => x.value));
  $("chapter").textContent = scene
    ? "Courier shift " + (floor + 1) + " of " + story.length
    : "After hours · Swallow Postmark earned";
  $("shift").textContent = scene ? scene.title : "Run the exchange";
  $("brief").textContent = scene
    ? scene.line
    : "Set the opening offer and Swallow’s toll. Try a shift, then check your policy against every possible day. Changing a setting starts a fresh ticket.";
  $("settings").innerHTML = scene
    ? ""
    : '<div class="settings">' +
      select("market", "Market", ["independent", "linked"], studioKind) +
      select(
        "fee",
        "Swallow fee",
        Array.from({ length: 9 }, (_, i) => i),
        studioFee,
      ) +
      select(
        "base",
        "Bakery offer",
        Array.from({ length: 21 }, (_, i) => i),
        studioBase,
      ) +
      "</div>";
  let opening =
    scene && floor < 2
      ? "<p><b>How to play</b> Tap a sealed envelope to call its quote tool. A reply of 0 leaves the bakery offer in hand. Book when you’re ready. Your score is the best saving minus every call fee.</p>"
      : "";
  const cutoff =
    floor >= 2
      ? '<details id="cutoffs"' +
        (floor === 2 || floor === 3 ? " open" : "") +
        '><summary>What is a break-even offer?</summary><p>For an independent envelope, imagine holding a guaranteed offer of <i>z</i>. Its break-even value is where the average extra saving above <i>z</i> exactly pays the fee. Check the highest remaining value first. If your offer already reaches it, book.</p><ul class="rolls">' +
        m.fees
          .map(
            (_, i) =>
              "<li>" + names[i] + " · " + fmt(threshold(m, i)) + "</li>",
          )
          .join("") +
        "</ul>" +
        (m.kind === "linked"
          ? "<p>The numbers above use each window’s own odds. On a shared ferry, a reply also changes the odds at the other windows.</p>"
          : "<p>For Leaf, half its quotes save 10 and half save 6. With 8 in hand, the mean extra saving is (2 + 0) ÷ 2 = 1, exactly its fee.</p>") +
        "</details>"
      : "";
  $("board").innerHTML =
    opening +
    '<div class="purse" aria-label="Current case"><span>Best offer<b>' +
    held +
    "</b></span><span>Fees paid<b>" +
    fees +
    "</b></span><span>Net if booked<b>" +
    fmt(held - fees) +
    "</b></span></div>" +
    timetables(m, r.observed) +
    envelopes(m, r) +
    '<div class="actions">' +
    (!r.receipt ? button("book", "Book the best offer", "primary") : "") +
    (moves.length && !r.receipt ? button("reset", "Rewind this shift") : "") +
    "</div>" +
    cutoff +
    '<div class="panel"><strong>Tool reply → best offer → next decision</strong>' +
    branch(m, r) +
    "</div>" +
    (r.trace.length
      ? '<ol class="route" aria-label="Runtime case record">' +
        r.trace
          .map(
            (t) =>
              "<li>" +
              (t.move === "book"
                ? "Booked " + r.receipt.courier + " · net " + t.result
                : names[t.move] +
                  " lookup → quote " +
                  t.result +
                  " · fee " +
                  m.fees[t.move]) +
              "</li>",
          )
          .join("") +
        "</ol>"
      : "") +
    (r.receipt
      ? '<div class="ticket"><div class="tramway" aria-hidden="true"><span>✉</span></div><strong>Booking receipt · ' +
        r.receipt.courier +
        "</strong>Saving " +
        r.receipt.value +
        " − fees " +
        r.receipt.fees +
        " = " +
        r.receipt.net +
        " bells.</div>"
      : evidence(m, r));
  $("note").textContent = feedback;
  let after = "";
  if (scene && r.receipt) {
    if (r.regret < 1e-8) {
      after =
        '<div class="stamp">' +
        (floor === 1
          ? "A zero reply left the bakery’s 5 available. A good search can have an unlucky day."
          : floor === 3
            ? "Tollkeeper cleared. Changing one fee changed the first tool call."
            : "Shift cleared. Each move was best in expectation given the replies so far.") +
        "</div>" +
        (floor === 5
          ? dispatchPanel() +
            (audition?.optimal
              ? button("next", "Collect the Swallow Postmark →", "primary")
              : "")
          : button("next", "Next courier shift →", "primary"));
    } else {
      const miss = r.trace.find((t) => t.gap > 1e-8);
      after =
        '<p class="feedback">At “' +
        label(miss.move) +
        "”, another move was worth " +
        fmt(miss.gap) +
        " more bells on average before seeing the reply. Rewind and compare the possible next moves.</p>" +
        button("reset", "Retry this shift", "primary");
    }
  } else if (!scene) {
    after =
      workshop(m) +
      '<div class="actions">' +
      button("day", "Deal another day") +
      button("reset", "Rewind this shift") +
      button("again", "Replay the six shifts") +
      '<a href="walk.html#at/nagashi.html%23flume">Next kitchen job · dispatch two noodle cooks →</a>' +
      "</div>";
  }
  $("after").innerHTML = after;
  if (focus === "shift") {
    $("shift").focus({ preventScroll: true });
    $("desk").scrollIntoView({ block: "start" });
  }
  if (focus === "move") {
    const n = document.querySelector(
      "#after .primary, [data-open]:not(:disabled), [data-do=book], #after button",
    );
    n?.focus({ preventScroll: true });
  }
}
function take(move) {
  const { m, day } = active(),
    r = replay(m, day, moves);
  if (r.receipt) return;
  const forecast = solve(m, r.observed),
    o = forecast.options.find((x) => x.move === move);
  if (!o) return;
  moves.push(move);
  if (story[floor] && !revisiting) {
    progress.moves = [...moves];
    save();
  }
  const result = replay(m, day, moves);
  let msg =
    move === "book"
      ? "The runtime issued one booking receipt."
      : names[move] +
        " returned " +
        result.observed.at(-1).value +
        ". The harness charged " +
        m.fees[move] +
        " and the runtime kept the reply.";
  if (forecast.value - o.value > 1e-8)
    msg +=
      " Before the call, this choice gave up " +
      fmt(forecast.value - o.value) +
      " expected bells.";
  draw(msg, "move");
}
$("desk").addEventListener("click", (event) => {
  const tap = event.target.closest("button");
  if (!tap) return;
  if (tap.dataset.open !== undefined) {
    take(Number(tap.dataset.open));
    return;
  }
  if (tap.dataset.tag !== undefined) {
    picked = tagValue(tap.dataset.tag);
    draw("Place this route on a Swallow reply.");
    $("dispatch")
      .querySelector('[data-tag="' + picked + '"]')
      .focus({ preventScroll: true });
    return;
  }
  if (tap.dataset.dock !== undefined) {
    place(Number(tap.dataset.dock));
    return;
  }
  const cmd = tap.dataset.do;
  if (cmd === "trial") {
    if (branches.some((v) => v === null)) {
      $("note").textContent = "Give both replies a route first.";
      return;
    }
    audition = dispatchTrial(active().m, branches);
    save();
    draw("Both courier routes ran.");
    document
      .querySelector(
        audition.optimal ? '[data-do="next"]' : '[data-do="trial"]',
      )
      .focus({ preventScroll: true });
    return;
  }
  if (cmd === "book") {
    take("book");
    return;
  }
  if (cmd === "next") {
    const { m, day } = active(),
      run = replay(m, day, moves);
    if (
      !story[floor] ||
      !run.receipt ||
      run.regret > 1e-8 ||
      (floor === 5 && !audition?.optimal)
    )
      return;
    if (!revisiting) {
      progress.seals.push([...moves]);
      progress.moves = [];
      progress.badge = progress.seals.length === story.length;
      save();
    }
    floor++;
    moves = [];
    if (floor === story.length) revisiting = false;
    draw("", "shift");
  } else if (cmd === "reset") {
    moves = [];
    if (story[floor] && !revisiting) {
      progress.moves = [];
      save();
    }
    draw("Fresh rehearsal of the same day.", "shift");
  } else if (cmd === "day") {
    moves = [];
    studioDay = (studioDay + 1) % active().m.rows.length;
    draw("Another market day.", "shift");
  } else if (cmd === "again") {
    floor = 0;
    moves = [];
    branches = [null, null];
    picked = null;
    audition = null;
    revisiting = true;
    draw("", "shift");
  }
});
function tagValue(value) {
  return value === "book" ? value : Number(value);
}
function place(slot) {
  if (picked === null) {
    $("note").textContent = "Choose Leaf, Wave or Book now first.";
    return;
  }
  branches[slot] = picked;
  picked = null;
  audition = null;
  save();
  draw("Route placed.");
  document
    .querySelector('[data-dock="' + slot + '"]')
    .focus({ preventScroll: true });
}
$("after").addEventListener("dragstart", (e) => {
  const tag = e.target.closest("[data-tag]");
  if (tag) e.dataTransfer.setData("text/plain", tag.dataset.tag);
});
$("after").addEventListener("dragover", (e) => {
  if (e.target.closest("[data-dock]")) e.preventDefault();
});
$("after").addEventListener("drop", (e) => {
  const dock = e.target.closest("[data-dock]");
  if (!dock) return;
  e.preventDefault();
  const raw = e.dataTransfer.getData("text/plain");
  if (["1", "2", "book"].includes(raw)) {
    picked = tagValue(raw);
    place(Number(dock.dataset.dock));
  }
});
$("settings").addEventListener("change", (event) => {
  const id = event.target.id;
  studioKind = $("market").value;
  studioFee = Number($("fee").value);
  studioBase = Number($("base").value);
  moves = [];
  studioDay = 0;
  draw("Market updated. The policy race used the new terms.");
  $(id).focus({ preventScroll: true });
});
draw();
