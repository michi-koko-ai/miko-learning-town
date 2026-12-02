import {
  workers,
  mills,
  share,
  board,
  attempt,
  rooms,
  place,
  possibilities,
  charterMill,
  nextWorker,
} from "./examples/mizuwa.mjs";
const $ = (id) => document.getElementById(id);
const roomNames = {
  morning: "The sharing wheel",
  rain: "Four bells before rain",
  gate: "Kappa’s twin print",
  charter: "The festival charter",
};
const prizes = {
  morning: "Waterwheel pin",
  rain: "Rain bell",
  gate: "Twin-crane seal",
  charter: "Golden paper fan",
};
const missions = {
  charter:
    "The parade needs four sheets and one seal stamp in five bells. Spend one voucher and choose Michi’s priority weight. Ring the bells to test your charter.",
  morning:
    "Run both queues on one mill with 9 CPU and 18 GB of RAM. Start the worker whose largest share is smaller. Koko goes first on ties. Try to keep both cats working, then find what stops the next job.",
  rain: "A storm leaves four dispatch bells. Replay the same two queues with two rules. Predict which rule starts a fourth job and check the receipts.",
  gate: "The river kappa orders two prints that need their benches reserved together. Lay one ticket at each bench, test what the waiting pair holds, then make room for both.",
};
const prefix = "miko-mizuwa-v1/";
function get(k) {
  try {
    return JSON.parse(localStorage.getItem(prefix + k));
  } catch {
    return null;
  }
}
function set(k, v) {
  try {
    localStorage.setItem(prefix + k, JSON.stringify(v));
  } catch {
    /* The shift can run in memory. */
  }
}
let room = get("room");
if (!Object.hasOwn(roomNames, room)) room = "morning";
let state,
  log,
  news = "",
  picked = 0;
const session = new Map(),
  earned = new Set(Object.keys(prizes).filter((k) => get(k) === true));
function fresh(r) {
  if (r === "charter")
    return {
      upgrade: "cpu",
      weight: 1,
      counts: [0, 0],
      steps: [],
      archive: [],
      closed: false,
      won: false,
    };
  return r === "gate"
    ? {
        bank: "east",
        seats: [null, null],
        pending: false,
        probe: false,
        dry: false,
        reserved: false,
        replies: [],
        finished: [],
        won: false,
      }
    : {
        policy: r === "rain" ? "turns" : "share",
        counts: [0, 0],
        events: [],
        held: false,
        trials: {},
        won: false,
      };
}
const ok = (msg) => ({ ok: true, msg }),
  no = (msg) => ({ ok: false, msg });
const pairs = ["East", "West"],
  prints = ["Crane print", "Seal proof"];
function drive(r, s, cmd) {
  if (typeof cmd !== "string") return no("");
  if (r === "charter") return charterMove(s, cmd);
  if (r === "gate") {
    if (s.won) return no("Both prints have signed receipts.");
    if (cmd === "mirror" && s.finished.includes("east") && s.bank === "east") {
      Object.assign(s, {
        bank: "west",
        seats: [null, null],
        pending: false,
        probe: false,
        dry: false,
        reserved: false,
        replies: [],
      });
      return ok(
        "Moonrise! The heavy press is across the river. Read the new bench cards.",
      );
    }
    if (s.finished.includes(s.bank))
      return no("Pick up the moonrise order to try the other bank.");
    if (s.reserved) {
      if (/^dispatch[01]$/.test(cmd)) {
        const i = Number(cmd.slice(-1));
        if (s.replies.includes(i))
          return no("This worker already returned its receipt.");
        s.replies.push(i);
        return ok(
          prints[i] +
            " worker returned a receipt from " +
            pairs[s.seats[i]] +
            ".",
        );
      }
      if (cmd === "return-pair" && s.replies.length === 2) {
        s.reserved = false;
        s.finished.push(s.bank);
        s.won = s.finished.length === 2;
        return ok(
          "Both receipts are in. The runtime releases the pair’s reservation.",
        );
      }
      return no("Run the reserved workers and collect both receipts.");
    }
    if (/^seat[01][01]$/.test(cmd)) {
      const i = Number(cmd[4]),
        seat = Number(cmd[5]);
      s.seats[i] = seat;
      return ok(
        prints[i] +
          " laid at " +
          pairs[seat] +
          ". This is a plan. The resources are still free.",
      );
    }
    const free = rooms(s.bank, s.dry);
    if (cmd === "stamp") {
      const choice = place(free, s.seats);
      if (choice.kind === "choose")
        return no("Lay both tickets before pulling the press.");
      if (choice.kind === "spread")
        return no(
          "Kappa ordered two separate benches. Move one ticket across the stream.",
        );
      if (choice.kind === "short") {
        const missing = choice.short
          .map((v, j) => (v ? v + (j ? " GB of RAM" : " CPU") : null))
          .filter(Boolean)
          .join(" and ");
        const why =
          pairs[choice.seat] +
          " lacks " +
          missing +
          " for the " +
          prints[choice.i].toLowerCase() +
          ". ";
        if (possibilities(free).length)
          return no(why + "Another seating fits. Both benches are still free.");
        s.pending = true;
        return ok(
          why +
            "Neither seating can hold the whole pair. The order waits with zero slots reserved.",
        );
      }
      s.reserved = true;
      s.pending = false;
      s.replies = [];
      return ok(
        "Both bundles are reserved. No worker has printed yet. You can call either worker first.",
      );
    }
    if (cmd === "probe" && s.pending && !s.dry) {
      s.probe = true;
      return ok(
        "Two test trays borrowed every free slot, then returned them. The waiting pair held zero.",
      );
    }
    if (cmd === "dry" && s.probe && !s.dry) {
      s.dry = true;
      return ok(
        "Three drying spaces return to " +
          (s.bank === "east" ? "East" : "West") +
          ". Place the pair with the large print on the bench that can now fit it.",
      );
    }
    return no("");
  }
  const mill = mills[r];
  if (s.won) return no("This shift has its receipt.");
  if (
    cmd === "switch" &&
    r === "rain" &&
    s.trials[s.policy] &&
    Object.keys(s.trials).length === 1
  ) {
    s.policy = s.policy === "turns" ? "share" : "turns";
    s.counts = [0, 0];
    s.events = [];
    s.held = false;
    return ok(
      "Same weather, tickets and capacity. Try the other dispatch rule.",
    );
  }
  if (r === "morning" && s.held) {
    if (cmd === "cpu") {
      s.won = true;
      return ok(
        "Waterwheel pin earned. All 9 CPU are busy, even though 4 GB of RAM remain.",
      );
    }
    return no("Four drying spaces are still empty. Check the wheel slots.");
  }
  if (r === "rain" && s.trials[s.policy]) {
    if (Object.keys(s.trials).length === 2 && cmd === "reason-share") {
      s.won = true;
      return ok(
        "Rain bell earned! Before bell four Koko held 4/12 of CPU and Michi held 6/12 of RAM. Koko had the smaller dominant share.",
      );
    }
    return no(
      "After three starts the cats hold different fractions. Compare their largest shares.",
    );
  }
  if (cmd !== "start0" && cmd !== "start1") return no("");
  const who = Number(cmd.slice(-1)),
    res = attempt(mill, s.counts, s.policy, who);
  if (res.kind === "turn") {
    const equal =
      share(mill, s.counts, 0).rank === share(mill, s.counts, 1).rank;
    return no(
      s.policy === "turns"
        ? "This replay alternates. " + workers[res.who] + " has the next bell."
        : equal
          ? "The shares tie. Koko has the first fan on ties."
          : workers[res.who] +
            " has the smaller dominant share. Read both fractions before ringing.",
    );
  }
  s.counts = res.counts;
  s.events.push({ kind: res.kind, who });
  s.held = res.kind === "held";
  if (r === "rain" && (s.held || s.events.length === 4))
    s.trials[s.policy] = {
      jobs: s.counts[0] + s.counts[1],
      free: board(mill, s.counts),
    };
  if (res.kind === "held")
    return ok(
      workers[who] +
        " waits. The job is short " +
        res.short
          .map((v, j) => (v ? v + (j ? " GB of RAM" : " CPU") : null))
          .filter(Boolean)
          .join(" and ") +
        ". No slots were spent.",
    );
  return ok(
    workers[who] +
      " starts a " +
      (who ? "stamp" : "sheet") +
      " job. The mill holds " +
      mill.costs[who][0] +
      " CPU and " +
      mill.costs[who][1] +
      " GB for it.",
  );
}
function loadRoom(r) {
  room = r;
  set("room", r);
  $("room").value = r;
  state = fresh(r);
  log = [];
  const prior = session.get(r) ?? get("run/" + r);
  if (Array.isArray(prior))
    for (const cmd of prior) if (drive(r, state, cmd).ok) log.push(cmd);
  picked = 0;
  news = "";
  draw();
}
const button = (key, label) =>
  '<button type="button" data-cmd="' + key + '">' + label + "</button>";
const chip = (x) => '<span class="badge">' + x + "</span>";
const ticket = (title, body) =>
  '<section class="ticket"><h3>' + title + "</h3>" + body + "</section>";
const letter = () =>
  '<a href="field-note-132.html">Follow the experiment in the field letter →</a>';
function bars(mill, counts) {
  return (
    '<div class="ledger">' +
    mill.cap
      .map((cap, j) => {
        const taken = counts.map((v, i) => v * mill.costs[i][j]);
        return (
          '<div class="meter"><b>' +
          (j ? "Drying racks · RAM" : "Wheel slots · CPU") +
          '</b><div class="segments" aria-hidden="true">' +
          Array.from(
            { length: cap },
            (_, i) =>
              '<i class="' +
              (i < taken[0] ? "m" : i < taken[0] + taken[1] ? "k" : "") +
              '"></i>',
          ).join("") +
          "</div><span>" +
          board(mill, counts)[j] +
          " of " +
          cap +
          (j ? " GB" : " CPU") +
          " free</span></div>"
        );
      })
      .join("") +
    '</div><p class="legend">Amber · Michi &nbsp; Blue · Koko &nbsp; Unpainted · free</p>'
  );
}
function crew() {
  const s = state,
    m = mills[room],
    ended = s.held || s.trials[s.policy] || s.won;
  $("surface").innerHTML =
    bars(m, s.counts) +
    '<div class="crew">' +
    workers
      .map((name, i) => {
        const d = share(m, s.counts, i),
          cost = m.costs[i];
        return (
          '<section class="clerk"><header><span class="cat cat' +
          i +
          '" aria-hidden="true"></span><h3>' +
          name +
          "</h3></header><p><b>" +
          (i ? "Seal stamps" : "Paper sheets") +
          "</b> · " +
          cost[0] +
          " CPU + " +
          cost[1] +
          " GB each</p><p>" +
          s.counts[i] +
          " running · CPU " +
          s.counts[i] * cost[0] +
          "/" +
          m.cap[0] +
          " · RAM " +
          s.counts[i] * cost[1] +
          "/" +
          m.cap[1] +
          "</p><p>" +
          (s.counts[i]
            ? "largest share " + d.used + "/" + d.total + " " + d.kind
            : "largest share 0") +
          "</p>" +
          (!ended ? button("start" + i, "Ring for " + name) : "") +
          "</section>"
        );
      })
      .join("") +
    '</div><p class="progress">' +
    (s.events.length
      ? s.events
          .map(
            (e, i) =>
              i +
              1 +
              ". " +
              workers[e.who] +
              (e.kind === "held" ? " waits" : ""),
          )
          .join(" → ")
      : "First bell · both cats are waiting") +
    "</p>";
  let actions = "",
    receipt = "";
  if (room === "morning") {
    $("surface").insertAdjacentHTML(
      "afterbegin",
      '<p class="rule"><b>Try one sheet.</b> Michi would hold 1/9 of CPU and 4/18 of RAM. The larger fraction, 4/18, is her dominant share. Compare each cat’s total running load before every bell.</p>',
    );
    if (s.held && !s.won)
      actions =
        "<b>What held the next job?</b> " +
        button("ram", "The drying racks") +
        button("cpu", "The wheel slots");
    if (s.won) {
      receipt = ticket(
        "Five jobs, two equal shares",
        "<p>Michi holds 12/18 of RAM. Koko holds 6/9 of CPU. Both largest shares equal two-thirds.</p>",
      );
      actions = button("room-rain", "Race the rain →");
    }
  } else {
    $("surface").insertAdjacentHTML(
      "afterbegin",
      '<p class="rule"><b>Rule on the bell</b> · ' +
        (s.policy === "turns"
          ? "Alternate cats, starting with Koko."
          : "Choose the smaller dominant share. Koko takes ties.") +
        "</p>",
    );
    receipt = Object.entries(s.trials)
      .map(([key, o]) =>
        ticket(
          key === "turns" ? "Alternating turns" : "Smaller dominant share",
          "<p>" +
            o.jobs +
            " jobs started in four bells. Free afterward · " +
            o.free[0] +
            " CPU, " +
            o.free[1] +
            " GB.</p>",
        ),
      )
      .join("");
    if (s.trials[s.policy] && !s.won) {
      if (Object.keys(s.trials).length === 1)
        actions = button("switch", "Rewind the weather and change rule");
      else
        actions =
          "<b>Why did Koko get bell four in the four-job run?</b> " +
          button("reason-count", "Koko had fewer jobs") +
          button("reason-share", "Koko held the smaller dominant share");
    }
    if (s.won) actions = button("room-gate", "Cross Kappa’s stream →");
  }
  $("moves").innerHTML = '<div class="moves">' + actions + "</div>";
  $("receipt").innerHTML = receipt;
}
function gate() {
  const s = state,
    free = rooms(s.bank, s.dry),
    finished = s.finished.includes(s.bank);
  const editing = !s.reserved && !finished;
  const actual = s.reserved ? place(free, s.seats).free : free;
  const instruction = finished
    ? "The two receipts show which worker used each bench."
    : s.reserved
      ? "Run either worker first. Release the reservation once you have both signed prints."
      : "Each ticket must fit entirely on one bench. This order requires two different benches. Tap a ticket, then a bench, or drag the ticket across.";
  $("surface").innerHTML =
    '<div class="gate-note"><span class="kappa" role="img" aria-label="A small green river kappa"></span><h3>' +
    (s.bank === "east" ? "Daylight" : "Moonrise") +
    " order</h3><p>" +
    instruction +
    '</p></div><div class="slips">' +
    prints
      .map(
        (p, i) =>
          '<div draggable="' +
          editing +
          '" data-slip="' +
          i +
          '" class="slip ' +
          (picked === i ? "selected" : "") +
          '"><b>' +
          p +
          "</b><p>" +
          (i ? "1 CPU + 1 GB" : "3 CPU + 3 GB") +
          "</p><p>Plan · " +
          (s.seats[i] === null ? "unseated" : pairs[s.seats[i]]) +
          "</p>" +
          (editing
            ? button("pick" + i, "Pick " + (i ? "proof" : "crane"))
            : "") +
          "</div>",
      )
      .join("") +
    '</div><p class="choice-note">' +
    (finished
      ? "Both workers returned receipts."
      : s.reserved
        ? "Both benches reserved · dispatch workers in either order."
        : "In your paw · " + prints[picked]) +
    '</p><div class="nodes">' +
    pairs
      .map(
        (name, i) =>
          '<section class="node" data-node="' +
          i +
          '"><h3>' +
          name +
          " bench</h3><p>" +
          actual[i][0] +
          " CPU · " +
          actual[i][1] +
          " GB free</p>" +
          (editing ? button("lay" + i, "Lay at " + name) : "") +
          "</section>",
      )
      .join("") +
    "</div>";
  let actions = "",
    out = "";
  if (s.reserved) {
    out = ticket(
      "Whole group reserved",
      "<p>Worker receipts · " +
        s.replies.length +
        "/2. " +
        s.replies
          .map((i) => prints[i] + " signed at " + pairs[s.seats[i]])
          .join(" → ") +
        "</p><p>The slots stay reserved until the group is released.</p>",
    );
    actions =
      s.replies.length === 2
        ? button("return-pair", "Release the pair")
        : prints
            .map((name, i) =>
              s.replies.includes(i)
                ? ""
                : button(
                    "dispatch" + i,
                    "Run " + name.toLowerCase() + " worker",
                  ),
            )
            .join(" ");
  } else if (!finished) {
    actions = button("stamp", "Reserve both benches");
    if (s.pending && !s.dry)
      actions += s.probe
        ? button("dry", "Carry off three dry sheets")
        : button("probe", "Borrow all the free slots");
    if (s.pending)
      out = ticket(
        s.dry ? "Drying rack released" : "Waiting order",
        "<p>" +
          (s.dry
            ? "The heavy bench regained three GB. Recheck each ticket."
            : "Reserved by waiting order · 0 CPU and 0 GB.") +
          "</p>" +
          (s.probe
            ? "<p>Probe receipt · both test trays fit together and returned every borrowed slot.</p>"
            : ""),
      );
  } else {
    out = ticket(
      s.won ? "Twin-crane seal" : "The first print is dry",
      "<p>Crane → " +
        pairs[s.seats[0]] +
        " · Proof → " +
        pairs[s.seats[1]] +
        ". The group returned its reserved slots to both benches.</p>" +
        (s.won ? letter() : ""),
    );
    actions = s.won
      ? button("room-charter", "Write the festival charter →")
      : button("mirror", "Deliver the moonrise order →");
  }
  $("moves").innerHTML = '<div class="moves">' + actions + "</div>";
  $("receipt").innerHTML = out;
}
function charterMove(s, cmd) {
  if (
    [
      "boost-cpu",
      "boost-ram",
      "weight-1",
      "weight-2",
      "weight-3",
      "new-trial",
    ].includes(cmd)
  ) {
    if (cmd === "boost-" + s.upgrade || cmd === "weight-" + s.weight)
      return no("This setting is already on the charter.");
    if (cmd.startsWith("boost-")) s.upgrade = cmd.slice(6);
    if (cmd.startsWith("weight-")) s.weight = Number(cmd.slice(7));
    s.counts = [0, 0];
    s.steps = [];
    s.closed = false;
    return ok("Five fresh bells. Make a prediction, then ring the first one.");
  }
  if (cmd !== "ring" || s.closed)
    return no("Change the charter or begin a new trial.");
  const m = charterMill(s.upgrade, s.weight),
    who = nextWorker(m, s.counts, "share");
  const res = attempt(m, s.counts, "share", who);
  s.steps.push({ who, kind: res.kind });
  s.counts = res.counts;
  s.closed = res.kind === "held" || s.steps.length === 5;
  const done = s.counts[0] === 4 && s.counts[1] === 1;
  if (s.closed) {
    const record = {
      upgrade: s.upgrade,
      weight: s.weight,
      counts: [...s.counts],
      short: res.short,
    };
    s.archive = [
      record,
      ...s.archive.filter(
        (x) => x.upgrade !== s.upgrade || x.weight !== s.weight,
      ),
    ].slice(0, 6);
    if (done) s.won = true;
  }
  if (done)
    return ok(
      "The parade has all four sheets and its seal. Golden paper fan earned!",
    );
  if (res.kind === "held")
    return ok(
      workers[who] +
        " needs " +
        res.short
          .map((v, j) => (v ? v + (j ? " more GB" : " more CPU") : null))
          .filter(Boolean)
          .join(" and ") +
        ". Adding priority cannot supply those slots.",
    );
  return ok(
    workers[who] +
      " starts. " +
      (s.closed
        ? "Count the sheets and stamps on the receipt."
        : "Look at the weighted shares before the next bell."),
  );
}
function drawCharter() {
  const s = state,
    m = charterMill(s.upgrade, s.weight);
  const selector = (id, label, pressed) =>
    '<button type="button" data-cmd="' +
    id +
    '" aria-pressed="' +
    pressed +
    '">' +
    label +
    "</button>";
  const ctrl =
    '<fieldset class="charter-choice"><legend>One voucher · start with 9 CPU and 16 GB</legend>' +
    selector("boost-cpu", "Add 2 CPU", s.upgrade === "cpu") +
    selector("boost-ram", "Add 2 GB", s.upgrade === "ram") +
    '</fieldset><fieldset class="charter-choice"><legend>Michi’s weight · Koko keeps weight 1</legend>' +
    [1, 2, 3]
      .map((w) => selector("weight-" + w, "×" + w, s.weight === w))
      .join("") +
    "</fieldset>";
  $("surface").innerHTML =
    ctrl +
    '<p class="rule">The bell compares each dominant share divided by its cat’s weight. The smaller result goes next. Koko breaks ties. Changing either control starts a fresh trial.</p>' +
    bars(m, s.counts) +
    '<div class="crew">' +
    workers
      .map((name, i) => {
        const d = share(m, s.counts, i),
          w = m.weights[i];
        return (
          '<section class="clerk"><header><span class="cat cat' +
          i +
          '" aria-hidden="true"></span><h3>' +
          name +
          "</h3></header><p>" +
          s.counts[i] +
          " " +
          (i ? "stamp" : "sheet") +
          (s.counts[i] === 1 ? "" : "s") +
          "</p><p>Priority score · (" +
          d.used +
          "/" +
          d.total +
          ") ÷ " +
          w +
          "</p></section>"
        );
      })
      .join("") +
    '</div><p class="progress">' +
    (s.steps
      .map(
        (e, i) =>
          i + 1 + ". " + workers[e.who] + (e.kind === "held" ? " waits" : ""),
      )
      .join(" → ") || "Five dispatch bells are ready.") +
    "</p>";
  $("moves").innerHTML = s.closed
    ? button("new-trial", "Run this charter again")
    : button("ring", "Ring bell " + (s.steps.length + 1));
  $("receipt").innerHTML = s.archive.length
    ? ticket(
        "Charter receipts",
        "<ul>" +
          s.archive
            .map(
              (o) =>
                "<li>" +
                (o.upgrade === "cpu" ? "+2 CPU" : "+2 GB") +
                " · weight " +
                o.weight +
                " → " +
                o.counts[0] +
                " sheets, " +
                o.counts[1] +
                (o.counts[1] === 1 ? " stamp" : " stamps") +
                (o.short
                  ? " · short " +
                    o.short
                      .map((v, j) => (v ? v + (j ? " GB" : " CPU") : null))
                      .filter(Boolean)
                      .join(" and ")
                  : "") +
                "</li>",
            )
            .join("") +
          "</ul>" +
          (s.won
            ? "<p>Four sheets and one stamp need 7 CPU and 17 GB. A rack voucher makes the order fit. On bell five Michi’s 12/18 share divided by 3 is 2/9, below Koko’s 1/3. With weight 2 the scores tie and Koko goes first.</p>"
            : ""),
      )
    : "";
}
function draw() {
  $("room-title").textContent = roomNames[room];
  $("mission").textContent = missions[room];
  if (room === "charter") drawCharter();
  else if (room === "gate") gate();
  else crew();
  $("news").textContent = news;
  if (state.won) {
    earned.add(room);
    set(room, true);
  }
  $("bag").innerHTML =
    "Mill apron · " +
    (earned.size
      ? Array.from(earned, (k) => chip(prizes[k])).join(" ")
      : "No pins yet");
}
function move(command) {
  if (command.startsWith("room-")) {
    loadRoom(command.slice(5));
    $("room").focus({ preventScroll: true });
    return;
  }
  if (command.startsWith("pick")) {
    picked = Number(command.slice(-1));
    news = prints[picked] + " is in your paw. Choose its bench.";
    draw();
    return;
  }
  const cmd = command.startsWith("lay")
    ? "seat" + picked + command.slice(-1)
    : command;
  const res = drive(room, state, cmd);
  news = res.msg;
  if (res.ok) {
    log.push(cmd);
    session.set(room, log);
    set("run/" + room, log);
    if (cmd.startsWith("seat") && state.seats[1 - picked] === null)
      picked = 1 - picked;
  }
  draw();
}
$("room").onchange = () => loadRoom($("room").value);
$("rewind").onclick = () => {
  session.set(room, []);
  set("run/" + room, []);
  loadRoom(room);
  news =
    "The shift starts again with fresh tickets. Your earned pins stay on the apron.";
  draw();
};
$("wheel").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cmd]");
  if (!b) return;
  const cmd = b.dataset.cmd;
  move(cmd);
  if (!b.isConnected) {
    const next =
      document.querySelector('[data-cmd="' + cmd + '"]') ||
      $("moves").querySelector("button") ||
      $("surface").querySelector("button") ||
      $("room");
    next.focus({ preventScroll: true });
  }
});
$("surface").addEventListener("dragstart", (e) => {
  const slip = e.target.closest("[data-slip]");
  if (slip) {
    e.dataTransfer.setData("text/plain", slip.dataset.slip);
    e.dataTransfer.effectAllowed = "move";
  }
});
$("surface").addEventListener("dragover", (e) => {
  if (e.target.closest("[data-node]")) e.preventDefault();
});
$("surface").addEventListener("drop", (e) => {
  const node = e.target.closest("[data-node]"),
    i = e.dataTransfer.getData("text/plain");
  if (!node || !["0", "1"].includes(i) || room !== "gate") return;
  e.preventDefault();
  picked = Number(i);
  move("lay" + node.dataset.node);
});
loadRoom(room);
