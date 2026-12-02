import {
  shelves,
  charms,
  calibration,
  tickets,
  shifts,
  ranked,
  calibrate,
  candidates,
  route,
  audit,
  mysteryDraws,
} from "./examples/suzune.mjs";

const $ = (id) => document.getElementById(id);
const saveKey = "miko-suzune-v1";
const rooms = ["counter", "ribbon", "night"];
const names = ["Lost-and-found", "Ribbon rack", "Night audit"];
const prizes = ["Plum bell", "Silver measuring ribbon", "Moon keeper’s seal"];
const ranks = [
  "First shift · Agent decisions",
  "Second shift · Calibration",
  "Final shift · Evaluation",
];
const goals = [
  "Mark every shelf with a score of at least 45. Then decide whether to send Michi, ask Koko for a clue, or call the clerk. A score is the model’s ranking signal on this ticket.",
  "Use nine earlier tickets with verified answers to set a cutoff for future guests. Each target changes the position of the measuring ribbon.",
  "The owner reports that the 80% target held across ten tickets. Inspect each shift, find a confident mistake and test the cost of widening every set.",
];
const targets = [80, 90, 95];
const sorted = ranked();
const titleFor = (a) =>
  ({ send: "Send Michi", ask: "Ask Koko", clerk: "Call the clerk" })[a];
const button = (cmd, text, kind = "tile", pressed = null) =>
  '<button type="button" class="' +
  kind +
  '" data-cmd="' +
  cmd +
  '"' +
  (pressed === null ? "" : ' aria-pressed="' + pressed + '"') +
  ">" +
  text +
  "</button>";
const list = (set) =>
  set.length ? set.map((i) => shelves[i]).join(" + ") : "empty set";

function opening() {
  return {
    room: "counter",
    seals: [],
    ticket: 0,
    bells: [],
    phase: "mark",
    round: 0,
    pin: null,
    verified: false,
    auditStep: 0,
    target: 80,
    book: null,
    opened: [],
    draw: null,
  };
}
function move(s, cmd) {
  const ok = (note) => ({ ok: true, note });
  const no = (note) => ({ ok: false, note });
  const win = (id) => {
    if (!s.seals.includes(id)) s.seals.push(id);
  };
  if (rooms.includes(cmd)) {
    const i = rooms.indexOf(cmd);
    if (i > 0 && !s.seals.includes(rooms[i - 1]))
      return no("Finish the previous shift to collect its opening bell.");
    s.room = cmd;
    return ok("");
  }
  if (cmd === "again" && s.seals.includes(s.room)) {
    if (s.room === "counter")
      Object.assign(s, { ticket: 0, phase: "mark", bells: [] });
    if (s.room === "ribbon")
      Object.assign(s, { round: 0, pin: null, verified: false });
    if (s.room === "night")
      Object.assign(s, { auditStep: 0, target: 80, book: null });
    return ok("A fresh shift is open. Your earned bell stays in the passport.");
  }
  if (s.room === "counter" && s.ticket < tickets.length) {
    const t = tickets[s.ticket],
      set = candidates(t.scores, 45);
    if (/^mark-[0-2]$/.test(cmd) && s.phase === "mark") {
      const i = Number(cmd.slice(-1));
      s.bells = s.bells.includes(i)
        ? s.bells.filter((x) => x !== i)
        : [...s.bells, i].sort();
      return ok("");
    }
    if (cmd === "ring" && s.phase === "mark") {
      if (s.bells.join() !== set.join()) {
        const missing = set.find((i) => !s.bells.includes(i));
        if (missing !== undefined)
          return no(
            shelves[missing] +
              " scores " +
              t.scores[missing] +
              (t.scores[missing] === 45
                ? ". A score equal to 45 qualifies too."
                : ". That reaches the 45-point cutoff.") +
              " Check every shelf before ringing.",
          );
        const extra = s.bells.find((i) => !set.includes(i));
        return no(
          shelves[extra] +
            " scores " +
            t.scores[extra] +
            ". Lift its bell because it falls below 45.",
        );
      }
      s.phase = "route";
      return ok(
        "The bells rang over " + list(set) + ". Choose the next action.",
      );
    }
    if (["send", "ask", "clerk"].includes(cmd) && s.phase === "route") {
      if (cmd !== route(set))
        return no(
          set.length === 0
            ? "No marked shelf can receive the delivery. The clerk can search beyond the model’s candidates."
            : set.length === 1
              ? "One shelf qualifies. This counter sends Michi on a singleton."
              : "Two shelves qualified. Sending Michi now would silently choose between them. Ask Koko for the claim tag.",
        );
      s.phase = cmd === "ask" ? "clue" : "receipt";
      return ok(
        cmd === "ask"
          ? t.clue
          : cmd === "clerk"
            ? t.clue
            : "Michi delivered the item to " + shelves[set[0]] + ".",
      );
    }
    if (/^hand-[0-2]$/.test(cmd) && s.phase === "clue") {
      if (Number(cmd.slice(-1)) !== t.label)
        return no(
          "Read the emblem on Koko’s tag before handing over the pouch.",
        );
      s.phase = "receipt";
      return ok("Koko signed the Moon shelf receipt.");
    }
    if (cmd === "file" && s.phase === "receipt") {
      s.ticket++;
      s.bells = [];
      s.phase = "mark";
      if (s.ticket === tickets.length) win("counter");
      return ok(
        s.ticket === tickets.length
          ? "Three claims filed. The measuring rack is open."
          : "A new guest is at the window.",
      );
    }
  }
  if (
    s.room === "ribbon" &&
    s.round === targets.length &&
    /^draw-[0-9]$/.test(cmd)
  ) {
    const i = Number(cmd.slice(5));
    s.draw = i;
    if (!s.opened.includes(i)) s.opened.push(i);
    return ok("");
  }
  if (s.room === "ribbon" && s.round < targets.length) {
    const cal = calibrate(targets[s.round]);
    if (/^pin-(?:[1-9]|10)$/.test(cmd) && !s.verified) {
      s.pin = Number(cmd.slice(4));
      return ok("");
    }
    if (cmd === "tie" && !s.verified) {
      if (s.pin !== cal.rank)
        return no(
          "Count from one. Multiply (9 + 1) by " +
            targets[s.round] +
            "%, then round up. The tenth hook sits beyond all nine tickets.",
        );
      s.verified = true;
      return ok(
        cal.all
          ? "The ribbon reaches the spare hook. Every shelf must qualify."
          : "The ribbon hit " +
              sorted[cal.rank - 1].item +
              ". Read that ticket’s true-shelf score.",
      );
    }
    if (/^cut-(0|35|45|55|65)$/.test(cmd) && s.verified) {
      if (Number(cmd.slice(4)) !== cal.cutoff)
        return no(
          cal.all
            ? "The spare hook includes every candidate, even a zero score."
            : "Subtract the marked miss score from 100. The miss is " +
                sorted[cal.rank - 1].miss +
                ".",
        );
      s.round++;
      s.pin = null;
      s.verified = false;
      if (s.round === targets.length) win("ribbon");
      return ok(
        "Saved the " +
          cal.cutoff +
          "-point cutoff. " +
          (s.round === targets.length
            ? "The night desk is open."
            : "Tie the ribbon for the next target."),
      );
    }
  }
  if (s.room === "night") {
    if (cmd === "Day" || cmd === "Night") {
      s.book = cmd;
      return ok("Opened the " + cmd.toLowerCase() + " ledger.");
    }
    if (s.auditStep === 0 && cmd === "inspect") {
      if (s.book !== "Night")
        return no(
          "Day covers five of five. Check which shift has fewer than four covered tickets.",
        );
      s.auditStep = 1;
      return ok(
        "Night covers three of five. Find a ticket where Michi acted alone and missed the verified shelf.",
      );
    }
    if (s.auditStep === 1 && /^row-[0-4]$/.test(cmd) && s.book) {
      const row = audit(shifts[s.book], 45).rows[Number(cmd.slice(-1))];
      if (row.covered || row.action !== "send")
        return no(
          row.action === "clerk"
            ? "An empty set went to manual review. Look for a lone marked shelf."
            : "This ticket did not produce an uncovered solo delivery. Open the night ledger and compare the marked set with the verified shelf.",
        );
      s.auditStep = 2;
      return ok(
        "Rain hood went to Wave alone. The verified label was Moon. Try changing the target and watch the help queue.",
      );
    }
    if (s.auditStep >= 2 && /^target-(70|80|90|95)$/.test(cmd)) {
      s.target = Number(cmd.slice(7));
      return ok("Applied the new cutoff to the same ten held-out tickets.");
    }
    if (s.auditStep === 2 && cmd === "offer") {
      if (s.target !== 95)
        return no(
          "The nine-ticket rack reaches its spare hook at 95%. Test that setting and count how many guests need a question.",
        );
      s.auditStep = 3;
      return ok(
        "Both shifts cover every ticket. What work did the wider set create?",
      );
    }
    if (s.auditStep === 3 && ["every-ask", "every-solo"].includes(cmd)) {
      if (s.target !== 95)
        return no("Restore the 95% target to inspect that policy.");
      if (cmd !== "every-ask")
        return no(
          "All three shelves qualify on every ticket. Michi needs a clue to choose one.",
        );
      s.auditStep = 4;
      win("night");
      return ok(
        "Moon keeper’s seal earned. You explained coverage, a missed subgroup and the cost of asking.",
      );
    }
  }
  return no("Choose one of the actions on the current ticket.");
}

let events = [],
  state = opening(),
  lastSave;
function refreshSaved() {
  let raw;
  try {
    raw = localStorage.getItem(saveKey);
  } catch {
    return false;
  }
  if (raw === lastSave) return false;
  try {
    const record = JSON.parse(raw);
    const next = opening(),
      accepted = [];
    for (const cmd of Array.isArray(record?.events) ? record.events : []) {
      if (typeof cmd === "string" && move(next, cmd).ok) accepted.push(cmd);
    }
    state = next;
    events = accepted;
    lastSave = raw;
    return true;
  } catch {
    return false;
  }
}
refreshSaved();
window.addEventListener("storage", (e) => {
  if ((e.key === saveKey || e.key === null) && refreshSaved())
    render("Your other window updated this shift.");
});
function commit(cmd) {
  if (refreshSaved()) {
    render(
      "Your other window updated the ticket. Choose a move for the current guest.",
    );
    return;
  }
  const result = move(state, cmd);
  if (result.ok) {
    events.push(cmd);
    try {
      const raw = JSON.stringify({ events, seals: state.seals });
      localStorage.setItem(saveKey, raw);
      lastSave = raw;
    } catch {}
  }
  render(result.note);
  const primary =
    $("board").querySelector('[data-cmd="' + cmd + '"]') ||
    $("next").querySelector("button") ||
    $("board").querySelector("button");
  if (rooms.includes(cmd) || cmd === "file")
    $("shift-title").focus({ preventScroll: true });
  else primary?.focus({ preventScroll: true });
}
function counter() {
  const s = state,
    t = tickets[s.ticket];
  if (!t) return "";
  const set = candidates(t.scores, 45),
    mark = s.phase === "mark";
  const cards = t.scores
    .map((score, i) => {
      const inside = s.bells.includes(i);
      const content =
        '<span class="motif" aria-hidden="true">' +
        charms[i] +
        "</span><strong>" +
        shelves[i] +
        '</strong><meter min="0" max="100" value="' +
        score +
        '" aria-label="Model score"></meter><small>' +
        score +
        " points</small>";
      return mark
        ? button("mark-" + i, content, "shelf", inside)
        : '<div class="shelf" data-marked="' +
            inside +
            '">' +
            content +
            "<small>" +
            (inside ? "Bell hung" : "No bell") +
            "</small></div>";
    })
    .join("");
  let controls = "";
  if (mark)
    controls =
      '<div class="actions"><span class="bell-token" draggable="true">🔔 Bell</span>' +
      button("ring", "Ring the marked shelves", "primary") +
      "</div><small>Tap a shelf or drag the bell onto it. If none reach 45, ring with no bells.</small>";
  if (s.phase === "route")
    controls =
      '<h3>What should the harness do?</h3><div class="tools">' +
      ["send", "ask", "clerk"].map((a) => button(a, titleFor(a))).join("") +
      "</div>";
  if (s.phase === "clue")
    controls =
      '<div class="ticket"><i class="kitten koko"></i><div><b>Koko’s claim tag</b>' +
      t.clue +
      '</div></div><h3>Where does the pouch go?</h3><div class="tools">' +
      set.map((i) => button("hand-" + i, "Hand to " + shelves[i])).join("") +
      "</div>";
  if (s.phase === "receipt")
    controls =
      '<div class="receipt"><b>Pickup receipt</b><p>' +
      list(set) +
      " → " +
      titleFor(route(set)) +
      " → verified at " +
      shelves[t.label] +
      ".</p>" +
      t.clue +
      "</div>" +
      button("file", "File the receipt", "primary");
  return (
    '<div class="ticket"><i class="kitten"></i><div><b>Ticket ' +
    (s.ticket + 1) +
    " of 3 · " +
    t.item +
    '</b><span>Hang one bell above every shelf scoring 45 or more.</span></div></div><div class="shelves">' +
    cards +
    "</div>" +
    controls
  );
}
function ribbon() {
  const s = state;
  if (s.round === targets.length) {
    const draws = mysteryDraws(80);
    const hits = s.opened.filter((i) => draws[i].covered).length;
    const r = draws[s.draw];
    return (
      '<section class="drawer"><h3>The ten sealed envelopes</h3><p>Hide one ticket. Use the other nine to set an 80% cutoff, then test the hidden one. Each envelope gets one turn as the new case.</p><div class="envelopes">' +
      draws
        .map((row, i) =>
          button(
            "draw-" + i,
            (s.opened.includes(i) ? (row.covered ? "✓" : "×") : "✉") +
              " <b>" +
              (i + 1) +
              "</b>",
            "tile",
            s.draw === i,
          ),
        )
        .join("") +
      '</div><p class="receipt" aria-live="polite">' +
      (r
        ? "<b>" +
          r.item +
          "</b> · recalibrated cutoff " +
          r.cutoff +
          " · true shelf " +
          shelves[r.label] +
          " scores " +
          r.score +
          " · " +
          (r.covered ? "covered" : "missed") +
          ".<br>"
        : "") +
      "Covered " +
      hits +
      " of " +
      s.opened.length +
      " opened. " +
      (s.opened.length === 10
        ? "Each hidden ticket was equally likely in this experiment. Eight of the ten ranks qualified."
        : "") +
      "</p></section>"
    );
  }
  const target = targets[s.round],
    cal = calibrate(target);
  const hooks = [
    ...sorted.map(
      (r) =>
        r.item +
        "<span>Miss " +
        r.miss +
        " · score " +
        r.scores[r.label] +
        "</span>",
    ),
    "Spare hook<span>Beyond all tickets</span>",
  ].map((text, i) => {
    const content = "<small>Hook " + (i + 1) + "</small> " + text;
    return s.verified
      ? '<div class="record" data-pinned="' +
          (s.pin === i + 1) +
          '">' +
          content +
          "</div>"
      : button("pin-" + (i + 1), content, "record", s.pin === i + 1);
  });
  return (
    '<div class="rule"><b>Worked example</b><p>The verified shelf on the straw-hat ticket scored 55. Its miss score is 100 − 55 = 45. The rack is sorted by miss score, smallest first.</p></div><h3>Target ' +
    target +
    "% coverage</h3><p>Count to rank ⌈(9 + 1) × " +
    target +
    '/100⌉. Round upward. Select that hook, then tie the ribbon.</p><div class="rack">' +
    hooks.join("") +
    "</div>" +
    (s.verified
      ? '<h3>What minimum model score will qualify?</h3><div class="tools">' +
        [0, 35, 45, 55, 65]
          .map((n) => button("cut-" + n, n + " points"))
          .join("") +
        "</div>"
      : button("tie", "Tie the measuring ribbon", "primary")) +
    '<p class="small">For a new ticket from the same exchangeable population, split conformal calibration gives marginal coverage at least as large as the target. One particular ticket or shift can still miss.</p>'
  );
}
function night() {
  const s = state,
    cal = calibrate(s.target),
    data = Object.fromEntries(
      Object.entries(shifts).map(([k, v]) => [k, audit(v, cal.cutoff)]),
    );
  const both = data.Day.covered + data.Night.covered;
  const controls =
    s.auditStep >= 2
      ? '<div class="tools" aria-label="Coverage target">' +
        [70, 80, 90, 95]
          .map((n) =>
            button("target-" + n, n + "% target", "tile", s.target === n),
          )
          .join("") +
        "</div>"
      : "";
  const books = Object.entries(data)
    .map(
      ([name, v]) =>
        "<article><h3>" +
        name +
        "</h3><p><strong>" +
        v.covered +
        " / " +
        v.total +
        "</strong> covered</p><p>" +
        v.solo +
        " solo · " +
        v.asks +
        " ask · " +
        v.manual +
        " clerk</p>" +
        button(
          name,
          "Open " + name.toLowerCase() + " ledger",
          "tile",
          s.book === name,
        ) +
        "</article>",
    )
    .join("");
  const rows = s.book
    ? "<h3>" +
      s.book +
      ' receipts</h3><div class="rack">' +
      data[s.book].rows
        .map((r, i) =>
          s.auditStep === 1
            ? button(
                "row-" + i,
                r.item +
                  "<span>" +
                  list(r.set) +
                  " → " +
                  shelves[r.label] +
                  " · " +
                  titleFor(r.action) +
                  "</span>",
                "record",
              )
            : '<div class="record">' +
              r.item +
              "<span>" +
              list(r.set) +
              " → " +
              shelves[r.label] +
              " · " +
              titleFor(r.action) +
              "</span></div>",
        )
        .join("") +
      '</div><p class="small">Read each row as marked shelves → verified shelf · action taken.</p>'
    : "";
  const prompts = [
    "Which shift falls below four covered tickets out of five?",
    "Find the confident miss. Select the receipt where a solo delivery went to the wrong shelf.",
    "Run the spare-hook policy on the same ten guests. Which receipts change?",
    "At a 95% target, how many of these ten guests must answer a question?",
    "Try another target. Watch coverage and help requests change together.",
  ];
  const action =
    s.auditStep === 0
      ? button("inspect", "Inspect this shift", "primary")
      : s.auditStep === 2
        ? button("offer", "Test the spare-hook policy", "primary")
        : s.auditStep === 3
          ? button("every-solo", "None · all deliver solo") +
            button("every-ask", "All ten · every set has three shelves")
          : "";
  return (
    '<div class="rule"><b>Owner’s ledger</b><p>' +
    both +
    " of 10 verified shelves fall inside the prediction sets. Target " +
    s.target +
    "% · minimum model score " +
    cal.cutoff +
    ".</p></div>" +
    controls +
    "<p><b>" +
    prompts[s.auditStep] +
    '</b></p><div class="ledger">' +
    books +
    "</div>" +
    rows +
    '<div class="actions">' +
    action +
    "</div>"
  );
}
function render(note = "") {
  const s = state,
    i = rooms.indexOf(s.room);
  $("shifts").innerHTML = rooms
    .map(
      (r, k) =>
        '<button data-cmd="' +
        r +
        '" aria-current="' +
        (r === s.room) +
        '" ' +
        (k > 0 && !s.seals.includes(rooms[k - 1]) ? "disabled" : "") +
        ">" +
        names[k] +
        (s.seals.includes(r) ? " ✓" : "") +
        "</button>",
    )
    .join("");
  $("level").textContent = ranks[i];
  $("seal-count").textContent = s.seals.length + " / 3 charms";
  $("shift-title").textContent = names[i];
  $("mission").textContent = goals[i];
  $("board").innerHTML = [counter, ribbon, night][i]();
  $("feedback").textContent = note;
  const done = [
    s.ticket === tickets.length,
    s.round === targets.length,
    s.auditStep === 4,
  ][i];
  $("next").innerHTML = done
    ? '<div class="reward"><i class="badge" aria-hidden="true">' +
      ["♪", "✿", "☾"][i] +
      "</i>" +
      prizes[i] +
      ' earned</div><div class="actions">' +
      (i < 2
        ? button(rooms[i + 1], "Open " + names[i + 1], "primary")
        : '<a class="start" href="walk.html#at/suzune.html%23counter">Return to my street</a><button type="button" class="tile" data-open-reader>Try the trained ticket reader</button>') +
      button("again", "Replay this shift") +
      "</div>"
    : "";
}
$("start").addEventListener("click", () => {
  $("bench").scrollIntoView({ block: "start" });
  $("shift-title").focus({ preventScroll: true });
});
$("bench").addEventListener("click", (e) => {
  if (e.target.closest("[data-open-reader]")) {
    const reader = document.getElementById("reader");
    reader.open = true;
    reader.scrollIntoView({ block: "start" });
    reader.querySelector("summary").focus({ preventScroll: true });
    return;
  }
  const b = e.target.closest("button[data-cmd]");
  if (b && !b.disabled) commit(b.dataset.cmd);
});
$("bench").addEventListener("dragstart", (e) => {
  if (e.target.closest(".bell-token"))
    e.dataTransfer.setData("text/plain", "suzune-bell");
});
$("bench").addEventListener("dragover", (e) => {
  if (e.target.closest("button.shelf")) e.preventDefault();
});
$("bench").addEventListener("drop", (e) => {
  const shelf = e.target.closest("button.shelf");
  if (shelf && e.dataTransfer.getData("text/plain") === "suzune-bell") {
    e.preventDefault();
    commit(shelf.dataset.cmd);
  }
});
render();
