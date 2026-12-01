import {
  fresh,
  rounds,
  routes,
  simulate,
  qualifies,
  festival,
  tickets,
  fanout,
  nightShift,
} from "./bellrelay-engine.mjs";
const key = "miko-tanuki-relay-v1",
  el = (id) => document.getElementById(id);
const button = (action, text, style = "", disabled = false) =>
  '<button type="button" data-action="' +
  action +
  '" class="' +
  style +
  '"' +
  (disabled ? " disabled" : "") +
  ">" +
  text +
  "</button>";
const clamp = (x, a, b) =>
  Number.isInteger(x) ? Math.max(a, Math.min(x, b)) : a;
const defaults = () => ({
  index: 0,
  unlocked: 0,
  run: fresh(),
  winner: null,
  settings: { route: "hill", delay: null, verify: true },
  scored: false,
  selected: 0,
});
function policy(raw) {
  return {
    route: raw?.route === "canal" ? "canal" : "hill",
    delay:
      raw?.delay === null || !Number.isInteger(raw?.delay)
        ? null
        : clamp(raw.delay, 0, 7),
    verify: raw?.verify !== false,
  };
}
function restore() {
  const s = defaults();
  let o;
  try {
    o = JSON.parse(localStorage.getItem(key));
  } catch {}
  if (!o) return s;
  s.unlocked = clamp(o.unlocked, 0, 3);
  s.index = clamp(o.index, 0, s.unlocked);
  s.settings = policy(o.settings);
  s.scored = o.scored === true;
  s.selected = clamp(o.selected, 0, 99);
  if (o.winner && festival(policy(o.winner)).pass) s.winner = policy(o.winner);
  if (s.index < 3 && o.run?.started === true) {
    const x = o.run;
    s.run = {
      ...policy(x),
      tick: clamp(x.tick, 0, rounds[s.index].job.gate),
      started: true,
    };
    if (
      !["canal", "hill"].includes(x.route) ||
      s.run.delay === null ||
      s.run.delay > s.run.tick
    ) {
      s.run.route = null;
      s.run.delay = null;
    }
  }
  return s;
}
let s = restore(),
  timer = null,
  receiptPack = null,
  fetching = false;
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    el("notice").textContent =
      "This browser can keep progress for this visit only.";
  }
}
function stop() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}
function line(job, event) {
  const who = event.name ? routes[event.name].split(" · ")[0] : "";
  if (event.kind === "start")
    return routes[event.name] + " starts a board read.";
  if (event.kind === "old")
    return (
      who +
      " brings edition " +
      event.edition +
      ". Keep waiting for " +
      job.edition +
      "."
    );
  if (event.kind === "delivered")
    return who + " reports edition " + event.edition + " to the passenger.";
  if (event.kind === "recall")
    return who + " is called back. Work already spent still counts.";
  return "The gate closes. The scheduled job has one shared deadline.";
}
function log(job, r) {
  return (
    '<ol class="events">' +
    r.events
      .map((e) => "<li><b>Bell " + e.t + "</b>" + line(job, e) + "</li>")
      .join("") +
    "</ol>"
  );
}
function lane(name, entry, t, job) {
  const current = entry?.end ?? t;
  const end = entry ? (90 * current) / job.gate : 0;
  const start = entry ? (90 * entry.start) / job.gate : 0;
  const fog =
    entry && job.title === "Fog on the canal" && entry.name !== "hill";
  const status = entry
    ? {
        running: "reading",
        delivered: "answered",
        old: "old edition",
        recalled: "recalled",
      }[entry.status]
    : "waiting at the bell";
  const time = entry ? current - entry.start : 0;
  const where = entry ? routes[entry.name].split(" · ")[1] : "";
  const flag =
    entry && ["old", "delivered"].includes(entry.status)
      ? '<span class="flag">Edition ' + job[entry.name].edition + "</span>"
      : "";
  return (
    '<div class="track' +
    (fog ? " fog" : "") +
    '"><strong>' +
    name +
    " · " +
    status +
    '</strong><span class="track-note">' +
    where +
    (fog ? " · shared fog" : "") +
    (entry ? " · " + time + " worker-bell" + (time === 1 ? "" : "s") : "") +
    "</span>" +
    '<div class="rail"><i aria-hidden="true" class="spent" style="left:' +
    start +
    "%;width:" +
    (end - start) +
    '%"></i><i aria-hidden="true" class="cat ' +
    (name === "Koko" ? "koko " : "") +
    (entry?.status || "idle") +
    '" style="left:' +
    end +
    '%"></i>' +
    flag +
    "</div></div>"
  );
}
function scene(job, r, started) {
  return (
    '<div class="race" aria-label="Elapsed time for each reader"><div class="clock"><strong>Bell ' +
    r.t +
    " / " +
    job.gate +
    '</strong><img src="assets/foe-tanuki.webp" alt="A mischief-making tanuki"></div>' +
    lane("Michi", started ? r.lanes[0] : null, r.t, job) +
    lane("Koko", started ? r.lanes[1] : null, r.t, job) +
    '<div class="scale"><span>Dispatch</span><span>Elapsed bells →</span><span>Gate closes</span></div></div>'
  );
}
const flow = (items) =>
  '<ol class="flow" aria-label="How it works">' +
  items.map((v) => "<li>" + v + "</li>").join("") +
  "</ol>";
const replyChoice = (id, verified, disabled = false) =>
  '<label>Accept <select id="' +
  id +
  '"' +
  (disabled ? " disabled" : "") +
  '><option value="checked"' +
  (verified ? " selected" : "") +
  '>First current edition</option><option value="any"' +
  (!verified ? " selected" : "") +
  ">First reply of any edition</option></select></label>";
function roundView() {
  const i = s.index,
    d = rounds[i],
    x = s.run,
    job = d.job,
    r = simulate(job, x, x.tick),
    done = r.result && x.started;
  const ok = done && qualifies(i, x, r);
  const canSend = x.started && !done && x.delay === null;
  let after = "";
  if (done) {
    const outcome =
      r.result.kind === "late"
        ? "The gate shut before a usable reading."
        : r.result.kind === "wrong"
          ? "The passenger heard the old edition."
          : "The passenger heard edition " + job.edition + ".";
    const reason =
      i === 0
        ? "If Michi can finish the quick shift alone, save the extra worker."
        : i === 1
          ? "Give Michi two bells, then use a tower outside the canal fog. The passenger needs a reply by bell 5."
          : "Try a ridge read with the current-edition rule. The archive records both the rejected reading and the later valid one.";
    after =
      '<div class="result ' +
      (ok ? "good" : "") +
      '" id="ending" tabindex="-1"><b>' +
      outcome +
      "</b><p>" +
      r.lanes.length +
      " reader" +
      (r.lanes.length > 1 ? "s" : "") +
      " started · " +
      r.work +
      " worker-bells spent. " +
      (ok ? "Koko ties a ribbon on your relay sash." : reason) +
      "</p>" +
      (ok
        ? button(
            "next",
            i === 2
              ? "Open the hundred-ticket festival →"
              : "Walk to the next roof →",
            "primary",
          )
        : "") +
      button("reset", "Race this shift again") +
      "</div>";
  }
  return (
    '<p class="kicker">Roof ' +
    (i + 1) +
    " of 3 · " +
    (i === 0
      ? "First dispatch"
      : i === 1
        ? "Shared delays"
        : "Reply validation") +
    '</p><h2 tabindex="-1" id="title">' +
    job.title +
    "</h2><p><b>Your job.</b> " +
    d.goal +
    "</p><p><b>Why it matters.</b> " +
    d.problem +
    '</p><p class="example"><b>Worked example.</b> ' +
    d.example +
    "</p>" +
    flow([
      "Ask for edition " + job.edition,
      "Start one read",
      "Watch the bell",
      "Check incoming edition",
      "Deliver or wait",
    ]) +
    '<div class="columns"><div class="card">' +
    scene(job, r, x.started) +
    '<p class="small">' +
    d.hint +
    "</p>" +
    replyChoice("rule", x.verify, x.started) +
    '<div class="actions">' +
    (!x.started
      ? button("start", "Ring the starting bell", "primary")
      : !done
        ? button("tick", "Advance one bell", "primary") +
          button("auto", timer === null ? "Run the clock" : "Pause the clock")
        : "") +
    "</div>" +
    (x.started && !done
      ? '<div class="choices">' +
        button("canal", "Send Koko · canal twin", "", !canSend) +
        button("hill", "Send Koko · ridge tower", "", !canSend) +
        "</div>" +
        button("reset", "Restart shift")
      : "") +
    '</div><aside class="card"><h3>Ferry lookout</h3><p>The gate wants <b>edition ' +
    job.edition +
    "</b>.</p>" +
    (x.started
      ? log(job, r)
      : "<p>Michi has the first bell rope. Koko can start one spare read while the first is still pending.</p>") +
    "</aside></div>" +
    after
  );
}
function scorecard(score) {
  return (
    '<div class="metrics">' +
    [
      ["Correct", score.valid + "/100"],
      ["Wrong edition", score.wrong],
      ["Missed gate", score.late],
      ["Spares sent", score.spares],
      ["95th bell", score.p95],
      ["Worker-bells", score.work],
    ]
      .map(([k, v]) => "<span><b>" + v + "</b>" + k + "</span>")
      .join("") +
    "</div>"
  );
}
function feast() {
  const p = s.settings;
  let results = "";
  if (s.scored) {
    const f = festival(p),
      r = f.runs[s.selected],
      j = tickets[s.selected];
    results =
      '<div class="result ' +
      (f.pass ? "good" : "") +
      '" id="ending" tabindex="-1"><b>' +
      (f.pass ? "✦ Twin Bell charm earned" : "Check the festival ledger") +
      "</b><p>" +
      (f.pass
        ? "The gate’s timing, edition and worker targets all passed. Visit your town passport to see the charm."
        : f.score.valid < 99
          ? "Too few passengers received the current board by the gate. Inspect a missed or stale ticket."
          : f.score.spares > 8
            ? "Too many spare readers ran. Let the ordinary morning jobs finish before launching Koko."
            : "Your readers met the gate, but the slowest group held up the line. Try a slightly earlier bell.") +
      "</p>" +
      scorecard(f.score) +
      '</div><div class="chart"><h3>One tile per passenger</h3><p>Choose a ticket to see every dispatch and recall. A × marks a missed gate or old edition.</p><div class="tickets">' +
      f.runs
        .map(
          (v, i) =>
            '<button type="button" data-ticket="' +
            i +
            '" class="' +
            v.result.kind +
            '" aria-pressed="' +
            (i === s.selected) +
            '" aria-label="Ticket ' +
            (i + 1) +
            " · " +
            v.result.kind +
            '">' +
            (v.result.kind === "served" ? "" : "×") +
            (i + 1) +
            "</button>",
        )
        .join("") +
      '</div><div id="detail" tabindex="-1"><b>Ticket ' +
      (s.selected + 1) +
      " · " +
      j.title +
      "</b><p>Requested edition " +
      j.edition +
      " · " +
      r.work +
      " worker-bells.</p>" +
      log(j, r) +
      "</div></div>";
  }
  return (
    '<p class="kicker">Festival challenge · Agent infrastructure</p><h2 id="title" tabindex="-1">The hundred-ticket relay</h2><p><b>Your job.</b> Set one rule for 100 ferry requests. Deliver at least 99 current editions, send at most 8 spares, and finish the 95th request by bell 5 when results are sorted by time.</p><p><b>Why it matters.</b> Sending two readers immediately can speed up a slow passenger and fill the roofs with unnecessary work.</p><p class="example"><b>Worked example.</b> With one reader, 94 passengers receive a current board, six gates close, and the 95th finish is bell 8. The time tally includes late gates and wrong replies. Check correctness alongside speed.</p>' +
    flow([
      "Freeze a dispatch rule",
      "Run 100 slips",
      "Sort all finish times",
      "Inspect individual receipts",
    ]) +
    '<div class="card"><div class="choices"><label>Start Koko <select id="delay"><option value="never">Never</option>' +
    [0, 1, 2, 3, 4, 5, 6, 7]
      .map(
        (n) =>
          '<option value="' +
          n +
          '"' +
          (p.delay === n ? " selected" : "") +
          ">" +
          (n === 0 ? "Immediately" : "After bell " + n) +
          "</option>",
      )
      .join("") +
    '</select></label><label>Route <select id="route"><option value="hill">Ridge tower</option><option value="canal"' +
    (p.route === "canal" ? " selected" : "") +
    ">Canal twin</option></select></label>" +
    replyChoice("festival-rule", p.verify) +
    "</div>" +
    button("festival", "Release 100 paper ferries", "primary") +
    "</div>" +
    results
  );
}
function render(focus) {
  const stage = el("stage");
  stage.innerHTML =
    '<div class="rowhead"><p class="stamp">' +
    (s.winner
      ? "✦ Twin Bell charm"
      : Math.min(3, s.unlocked) + " / 3 practice ribbons") +
    '</p><label>Visit <select id="level">' +
    ["First ferry", "Canal fog", "Stale pennant", "Festival"]
      .map(
        (v, i) =>
          '<option value="' +
          i +
          '"' +
          (i === s.index ? " selected" : "") +
          (i > s.unlocked ? " disabled" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></label></div>" +
    (s.index < 3 ? roundView() : feast());
  if (focus) stage.querySelector(focus)?.focus();
}
function advance(focus) {
  if (s.index >= 3 || !s.run.started) return;
  const x = s.run,
    job = rounds[s.index].job;
  if (simulate(job, x, x.tick).result) {
    stop();
    return;
  }
  x.tick++;
  const r = simulate(job, x, x.tick);
  if (r.result) {
    stop();
    if (qualifies(s.index, x, r))
      s.unlocked = Math.max(s.unlocked, s.index + 1);
  }
  save();
  render(r.result ? "#ending" : focus);
}
el("stage").onclick = (e) => {
  const tile = e.target.closest("[data-ticket]");
  if (tile) {
    s.selected = Number(tile.dataset.ticket);
    save();
    render("#detail");
    return;
  }
  const a = e.target.closest("[data-action]")?.dataset.action;
  if (!a) return;
  el("notice").textContent = "";
  if (a === "tick") {
    stop();
    advance('[data-action="tick"]');
    return;
  }
  if (a === "auto") {
    if (timer !== null) stop();
    else timer = setInterval(() => advance(), 850);
    render('[data-action="auto"]');
    return;
  }
  if (a === "start") s.run.started = true;
  if (a === "reset") {
    stop();
    s.run = fresh();
  }
  if (a === "next" && s.index < s.unlocked) {
    stop();
    s.index++;
    s.run = fresh();
  }
  if (
    ["canal", "hill"].includes(a) &&
    s.index < 3 &&
    s.run.started &&
    s.run.delay === null &&
    !simulate(rounds[s.index].job, s.run, s.run.tick).result
  ) {
    s.run.route = a;
    s.run.delay = s.run.tick;
  }
  if (a === "festival" && s.index === 3) {
    s.scored = true;
    s.selected = 0;
    if (festival(s.settings).pass) s.winner = { ...s.settings };
  }
  save();
  render(
    a === "festival"
      ? "#ending"
      : a === "next"
        ? "#title"
        : a === "start" || a === "canal" || a === "hill"
          ? '[data-action="tick"]'
          : null,
  );
};
el("stage").onchange = (e) => {
  const t = e.target;
  if (t.id === "level") {
    stop();
    s.index = clamp(Number(t.value), 0, s.unlocked);
    s.run = fresh();
  }
  if (t.id === "rule" && !s.run.started) s.run.verify = t.value === "checked";
  if (["delay", "route", "festival-rule"].includes(t.id)) {
    s.scored = false;
    if (t.id === "delay")
      s.settings.delay = t.value === "never" ? null : Number(t.value);
    if (t.id === "route") s.settings.route = t.value;
    if (t.id === "festival-rule") s.settings.verify = t.value === "checked";
  }
  save();
  render(t.id === "level" ? "#title" : "#" + t.id);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && timer !== null) {
    stop();
    render();
  }
});
window.addEventListener("pagehide", stop);
el("enter").onclick = (e) => {
  e.preventDefault();
  el("play").focus();
  el("play").scrollIntoView({ block: "start" });
};
function risk() {
  const n = Number(el("shards").value),
    v = fanout(n, 0.01);
  el("risk").textContent =
    n +
    " tower" +
    (n === 1 ? "" : "s") +
    " · Chance the group is late with independent delays " +
    (100 * v.independent).toFixed(1) +
    "% · With one shared fog " +
    (100 * v.shared).toFixed(1) +
    "%.";
}
el("shards").oninput = risk;
risk();
async function ledger() {
  const body = el("native-body");
  if (!receiptPack) {
    if (fetching) return;
    fetching = true;
    body.textContent = "Opening the two-server experiment…";
    try {
      const resp = await fetch("examples/bell-relay.json");
      if (!resp.ok) throw Error();
      receiptPack = await resp.json();
    } catch {
      body.innerHTML =
        '<p>The server records could not load.</p><button id="retry-native">Retry the ledger</button>';
      el("retry-native").onclick = ledger;
      return;
    } finally {
      fetching = false;
    }
  }
  body.innerHTML =
    '<p>Two real Python gRPC servers answered loopback reads. The client explicitly starts a spare, checks the edition and cancels pending work. Events control the order so the experiment can be repeated.</p><label>Recorded call <select id="sample">' +
    receiptPack.cases
      .map((x, i) => '<option value="' + i + '">' + x.name + "</option>")
      .join("") +
    '</select></label><div id="sample-result"></div><p><a href="examples/bell_relay.py" download>Download the Python lab</a> · <a href="examples/bell-relay.json" download>Download all five receipts</a></p>';
  function sample() {
    const r = receiptPack.cases[Number(el("sample").value)];
    el("sample-result").innerHTML =
      flow([
        "Start " + r.starts + " RPC" + (r.starts > 1 ? "s" : ""),
        ...r.readings.map((y) => y.tower + " returns " + y.edition),
        r.decision,
      ]) +
      "<p>Canal handler · " +
      r.handlers[0] +
      ". Ridge handler · " +
      r.handlers[1] +
      ".</p>";
  }
  el("sample").onchange = sample;
  sample();
}
el("native").ontoggle = () => {
  if (el("native").open && !el("sample")) ledger();
};
render();
const nightKey = "miko-tanuki-night-v1";
let nightMoves = [],
  knot = false;
try {
  const record = JSON.parse(localStorage.getItem(nightKey));
  if (Array.isArray(record?.moves))
    nightMoves = record.moves.slice(0, 3).filter((v) => typeof v === "boolean");
  knot =
    Array.isArray(record?.earned) &&
    record.earned.length === 3 &&
    nightShift(record.earned).pass
      ? record.earned
      : null;
} catch {}
const nightEvents = {
  start: "starts reading",
  return: "returns a current board",
  recall: "is recalled",
  yield: "gives up its seat",
  arrive: "joins the line",
  gate: "misses the gate",
};
function drawNight() {
  const shift = nightShift(nightMoves),
    last = shift.history.at(-1),
    n = nightMoves.length;
  const questions = [
    [
      "A is reading. Its spare could finish sooner. Passenger B is due one bell from now.",
      "Send A’s spare",
      "Keep a seat free",
    ],
    [
      "B has arrived and needs two worker-bells before gate 4. If a spare is occupying the last seat, should it yield?",
      "Give B priority over a spare",
      "Keep all active reads",
    ],
    [
      "C’s primary is reading. The other seat is free and no more passengers will arrive. C’s primary takes nine bells.",
      "Send C’s two-bell spare",
      "Wait for C’s primary",
    ],
  ];
  const seats = [0, 1]
    .map(
      (i) =>
        '<span class="seat"><b>Seat ' +
        (i + 1) +
        "</b> " +
        (last.active[i] || "free") +
        "</span>",
    )
    .join("");
  el("night-body").innerHTML =
    '<p><b>Your job.</b> Serve three passengers with two workers. Each spare uses a seat that could take a new passenger. The town clock pauses for your decisions.</p><p class="example"><b>Worked example.</b> B arrives on bell 2 and needs two bells. Giving B a seat immediately serves the passenger exactly at gate 4.</p>' +
    flow([
      "Look at occupied seats",
      "Admit the next job",
      "Recall a spare if needed",
      "Check every gate",
    ]) +
    '<div class="nightboard"><b>Bell ' +
    shift.until +
    '</b><div class="metrics">' +
    seats +
    "</div><p>Waiting for a seat · " +
    (last.queue.join(", ") || "nobody") +
    "</p></div>" +
    (n < 3
      ? "<h3>" +
        questions[n][0] +
        '</h3><div class="actions"><button data-move="yes">' +
        questions[n][1] +
        '</button><button data-move="no">' +
        questions[n][2] +
        "</button></div>"
      : '<div class="result ' +
        (shift.pass ? "good" : "") +
        '"><b>' +
        (shift.pass
          ? "✦ Copper Queue Knot earned"
          : "Some passengers missed their gates") +
        "</b><p>" +
        Object.entries(shift.results)
          .map(
            ([k, v]) =>
              k + " " + (v.served ? "served" : "late") + " on bell " + v.t,
          )
          .join(" · ") +
        ". Workers spent " +
        shift.work +
        ' worker-bells.</p><button data-move="again">Try another night schedule</button></div>') +
    '<details><summary>Open the worker log</summary><ol class="events">' +
    shift.events
      .map(
        (e) =>
          "<li><b>Bell " +
          e.t +
          "</b>" +
          e.job +
          " " +
          e.worker +
          " " +
          nightEvents[e.kind] +
          ".</li>",
      )
      .join("") +
    "</ol></details>" +
    (knot
      ? '<p class="stamp">✦ Copper Queue Knot saved on this device.</p>'
      : "");
}
el("night-body").onclick = (e) => {
  const action = e.target.closest("[data-move]")?.dataset.move;
  if (!action) return;
  if (action === "again") nightMoves = [];
  else if (nightMoves.length < 3) nightMoves.push(action === "yes");
  if (nightMoves.length === 3 && nightShift(nightMoves).pass)
    knot = nightMoves.slice();
  try {
    localStorage.setItem(
      nightKey,
      JSON.stringify({ moves: nightMoves, earned: knot }),
    );
  } catch {}
  drawNight();
  const target = el("night-body").querySelector("h3,.result");
  if (target) {
    target.tabIndex = -1;
    target.focus();
  }
};
drawNight();
function openLookout() {
  const section = location.hash.slice(1);
  if (["fan", "night", "native"].includes(section)) el(section).open = true;
}
window.addEventListener("hashchange", openLookout);
openLookout();
