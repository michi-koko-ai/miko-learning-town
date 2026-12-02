import {
  routes,
  rules,
  stamps,
  bins,
  names,
  binNames,
  workshop,
  commissions,
  validConfig,
  key,
  board,
  fire,
  atBeat,
  outcome,
  matches,
  same,
  review,
  raceJobs,
  raceMatches,
  raceRun,
} from "./examples/naruko.mjs";
const $ = (s) => document.querySelector(s),
  store = "miko-naruko-v1";
const fresh = () => ({
  floor: 0,
  order: 0,
  phase: "start",
  orders: [],
  puzzle: 0,
  chip: 0,
  placed: {},
  boards: [],
  caseNo: 0,
  config: { route: "baton", outer: 3, inner: 1, rule: "off" },
  forecast: { status: "", bells: "", signer: "" },
  running: false,
  cursor: 0,
  cases: [],
  free: false,
  sound: false,
  race: [],
  raceRoute: "baton",
  raceCoins: 3,
});
let state = fresh(),
  message = "",
  archive = null,
  loading = false,
  loadError = false,
  audio = null;
const range = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const phases = [
  "start",
  "route",
  "kiln",
  "pack",
  "seal",
  "return",
  "final",
  "done",
];
function validPrediction(p) {
  return (
    !!p &&
    ["", "turn cap", "ribbon refused", "delivered"].includes(p.status) &&
    ["", "0", "1"].includes(p.bells) &&
    ["", "none", "Michi", "Koko"].includes(p.signer)
  );
}
function restore() {
  let v;
  try {
    v = JSON.parse(localStorage.getItem(store));
  } catch {}
  if (!v || typeof v !== "object") return;
  const s = fresh();
  for (const [i, r] of (Array.isArray(v.orders) ? v.orders : [])
    .slice(0, 2)
    .entries()) {
    if (!same(r, { route: routes[i], run: fire(workshop(routes[i])) })) break;
    s.orders.push(r);
  }
  s.order = Math.min(range(v.order, 1) ? v.order : 0, s.orders.length);
  s.phase = phases.includes(v.phase) ? v.phase : "start";
  if (
    (s.phase === "done" && !s.orders[s.order]) ||
    (s.order === 0 && ["return", "final"].includes(s.phase))
  )
    s.phase = "start";
  if (s.orders.length === 2)
    for (const [i, b] of (Array.isArray(v.boards) ? v.boards : [])
      .slice(0, 2)
      .entries()) {
      if (!same(b, board(routes[i]))) break;
      s.boards.push(b);
    }
  s.puzzle = Math.min(range(v.puzzle, 1) ? v.puzzle : 0, s.boards.length);
  s.chip = range(v.chip, 6) ? v.chip : 0;
  s.placed = Object.fromEntries(
    stamps
      .filter((x) => bins.includes(v.placed?.[x]))
      .map((x) => [x, v.placed[x]]),
  );
  if (s.boards.length === 2)
    for (const [i, c] of (Array.isArray(v.cases) ? v.cases : [])
      .slice(0, 4)
      .entries()) {
      if (
        !c ||
        !matches(i, c.config) ||
        !same(c.run, fire(c.config)) ||
        !same(c.prediction, outcome(c.run))
      )
        break;
      s.cases.push(c);
    }
  s.free = v.free === true && s.cases.length === 4;
  s.caseNo = Math.min(range(v.caseNo, 3) ? v.caseNo : 0, s.cases.length);
  if (validConfig(v.config))
    s.config = {
      route: v.config.route,
      outer: v.config.outer,
      inner: v.config.inner,
      rule: v.config.rule,
    };
  if (validPrediction(v.forecast)) s.forecast = { ...v.forecast };
  s.running = v.running === true;
  s.cursor =
    s.running && range(v.cursor, fire(s.config).events.length) ? v.cursor : 0;
  s.floor = Math.min(
    range(v.floor, 2) ? v.floor : 0,
    s.boards.length === 2 ? 2 : s.orders.length === 2 ? 1 : 0,
  );
  s.sound = v.sound === true;
  if (s.cases.length === 4 && Array.isArray(v.race))
    for (const [i, entry] of v.race.slice(0, 3).entries()) {
      if (!raceMatches(entry, i)) break;
      s.race.push(entry);
    }
  if (routes.includes(v.raceRoute)) s.raceRoute = v.raceRoute;
  if ([1, 2, 3, 4].includes(v.raceCoins)) s.raceCoins = v.raceCoins;
  state = s;
}
function save() {
  try {
    localStorage.setItem(store, JSON.stringify(state));
  } catch {}
}
const html = (id, s) => ($(id).innerHTML = s);
const btn = (id, text, on = false) =>
  '<button data-act="' +
  id +
  '" aria-pressed="' +
  on +
  '">' +
  text +
  "</button>";
const next = (id, text) =>
  '<button class="primary" data-act="' + id + '">' + text + " →</button>";
const seq = (events) =>
  '<ol class="chain">' +
  events.map((x) => "<li>" + x + "</li>").join("") +
  "</ol>";
const heading = (rank, title, brief) => {
  $("#rank").textContent = rank;
  $("#mission").textContent = title;
  $("#job").textContent = brief;
};
function spots(labels, active) {
  ["intake", "kiln", "pack"].forEach((id, i) => {
    const e = $('[data-place="' + id + '"]');
    e.querySelector("span").textContent = labels[i];
    e.toggleAttribute("data-next", active === id);
    e.setAttribute(
      "aria-label",
      labels[i] + (active === id ? " · next station" : ""),
    );
  });
}
function setScene(bells, token = "", position = 48) {
  $("#rack").textContent = bells ? "1 bell · K1" : "Empty";
  $("#token").textContent = token;
  $("#token").style.left = position + "%";
}
function chime(cast = false) {
  if (cast) {
    const e = $(".scene");
    e.classList.remove("ringing");
    void e.offsetWidth;
    e.classList.add("ringing");
  }
  if (!state.sound) return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio ??= new Context();
    audio.resume().catch(() => {});
    const now = audio.currentTime,
      osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = cast ? 784 : 523.25;
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.37);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  } catch {}
}
function move(cat, where) {
  $("." + cat).style.left = { intake: 3, kiln: 40, pack: 77 }[where] + "%";
}
function counters(c, run, cursor) {
  const f = atBeat(c, run, cursor),
    beads = (cap, spent) =>
      '<div class="beads" aria-hidden="true">' +
      Array.from(
        { length: cap },
        (_, i) => '<i class="' + (i < spent ? "spent" : "") + '"></i>',
      ).join("") +
      "</div>";
  let s =
    '<div class="lanes"><div class="lane"><strong>Festival ticket</strong>' +
    beads(c.outer, f.outer) +
    f.outer +
    " of " +
    c.outer +
    " turns spent</div>";
  s +=
    c.route === "box"
      ? '<div class="lane inner"><strong>Koko’s inner ticket</strong>' +
        beads(c.inner, f.inner) +
        f.inner +
        " of " +
        c.inner +
        " turns spent</div>"
      : '<div class="lane"><strong>Baton handoff</strong>Both clerks draw from the festival ticket.</div>';
  const active =
    cursor === 0
      ? "Waiting for the guest"
      : cursor === run.events.length
        ? run.status === "delivered"
          ? "Closed · " + run.signer + " signed"
          : "Stopped · " + run.status
        : f.open
          ? "Festival ticket → Koko’s inner ticket"
          : c.route === "box" && f.events.includes("release Koko")
            ? "Back on Michi’s festival ticket"
            : c.route === "baton" && f.events.includes("turn Michi")
              ? "Festival ticket → Koko holds the baton"
              : "Michi’s festival ticket";
  return (
    '<p class="path"><b>Active run</b> · ' +
    active +
    "</p>" +
    s +
    "</div>" +
    (f.events.length
      ? seq(f.events.map((e) => names[e]))
      : "<p>Open the order to put its first stamp here.</p>")
  );
}
function routeCursor(route, phase) {
  const r = fire(workshop(route));
  if (phase === "start") return 0;
  if (phase === "route") return 1;
  if (phase === "kiln") return r.events.indexOf("turn Koko");
  if (phase === "pack" || phase === "seal")
    return r.events.indexOf("serial") + 1;
  if (phase === "return" || phase === "final")
    return r.events.indexOf("release Koko") + 1;
  return r.events.length;
}
function apprentice() {
  const route = routes[state.order],
    p = state.phase,
    c = workshop(route),
    r = fire(c),
    cur = routeCursor(route, p);
  heading(
    "Apprentice · Order " + (state.order + 1) + " of 2",
    route === "baton" ? "One baton to Koko" : "A box that comes back",
    route === "baton"
      ? "The guest wants to speak directly to the bellmaker. Take the order at the red counter, then give Koko control of this ticket."
      : "This guest wants Michi to wrap the final answer. Send a separate work ticket to Koko and bring her plain slip back to Michi.",
  );
  const location = {
    start: "intake",
    route: "intake",
    kiln: "kiln",
    pack: "pack",
    seal: "pack",
    return: "intake",
    final: "intake",
  };
  spots(["Order counter", "Bell kiln", "Packing desk"], location[p]);
  setScene(
    atBeat(c, r, cur).bells,
    p === "start"
      ? ""
      : p === "done"
        ? "✓ K1"
        : p === "kiln"
          ? route === "box"
            ? "Inner ticket"
            : "Baton"
          : p === "pack" || p === "seal"
            ? "Bell K1"
            : "Order K1",
    p === "kiln" ? 43 : p === "pack" || p === "seal" ? 49 : 15,
  );
  let controls = "";
  const texts = {
    start: "The guest is waiting beside the red counter.",
    route: "Choose what Michi sends to Koko.",
    kiln: "Koko has the casting job. Pull the kiln lever to make one bell.",
    pack: "Carry the serial slip to the packing desk.",
    seal:
      route === "box"
        ? "Whose slip closes the inner ticket?"
        : "Who signs the guest’s answer?",
    return:
      "Koko has signed the workshop slip. Carry the box back to Michi at the red counter.",
    final: "Who signs the guest’s ribbon receipt?",
    done:
      route === "baton"
        ? "Koko answered the guest directly."
        : "Koko answered Michi. Michi answered the guest.",
  };
  if (p === "route")
    controls =
      btn("wire-baton", "Pass the baton") +
      btn("wire-box", "Send a nested box");
  else if (p === "seal" || p === "final")
    controls =
      btn("sign-Michi", "Michi’s stamp") + btn("sign-Koko", "Koko’s stamp");
  else if (p !== "done")
    controls = btn(
      "visit-" + location[p],
      {
        start: "Take the order",
        kiln: "Cast bell K1",
        pack: "Open the seal press",
        return: "Return Koko’s box",
      }[p],
    );
  html(
    "#controls",
    '<p class="slip">' +
      texts[p] +
      '</p><div class="actions">' +
      controls +
      "</div>",
  );
  $("#diagram-title").textContent = "Follow the order";
  html("#diagram", counters(c, r, cur));
  html(
    "#next",
    p === "done"
      ? state.order === 0
        ? next("other-order", "Take Michi’s gift order")
        : next("floor-1", "Visit the stamp room") +
          btn("first-order", "Recast the first order")
      : "",
  );
}
function stampRoom() {
  const route = routes[state.puzzle],
    sel = stamps[state.chip];
  heading(
    "Journeyman · Board " + (state.puzzle + 1) + " of 2",
    route === "baton"
      ? "Suzu mixed up the baton stamps"
      : "A little ticket inside a big one",
    "Suzu, the bell spirit, shook the stamp trays. Select an event and put it where it runs. Use the kiln tray for the tool checks and casting. Set aside any check that never runs on this route.",
  );
  spots(["Festival tray", "Kiln tray", "Inner tray"]);
  setScene(1, "Suzu", 47);
  const available = stamps
    .map((s, i) =>
      btn(
        "chip-" + i,
        names[s] + (state.placed[s] ? " ✓" : ""),
        i === state.chip,
      ),
    )
    .join(" ");
  html(
    "#controls",
    '<p class="spirit"><i aria-hidden="true">•ᴗ•</i> ' +
      (route === "baton"
        ? "One run, two clerks."
        : "Michi opens a second run for Koko.") +
      "</p><fieldset><legend>Choose a stamp · " +
      Object.keys(state.placed).length +
      ' / 7 placed</legend><div class="actions">' +
      available +
      "</div></fieldset><p>Holding <b>" +
      names[sel] +
      "</b>. Choose a tray below.</p>" +
      btn("grade", "Ring the inspection bell"),
  );
  $("#diagram-title").textContent = "Stamp trays";
  html(
    "#diagram",
    '<div class="bin-grid">' +
      bins
        .map(
          (b) =>
            '<button class="bin" data-act="bin-' +
            b +
            '"><b>' +
            binNames[b] +
            "</b><small>" +
            (stamps
              .filter((s) => state.placed[s] === b)
              .map((s) => names[s])
              .join(" · ") || "Place a stamp here") +
            "</small></button>",
        )
        .join("") +
      "</div>",
  );
  html(
    "#next",
    state.boards[state.puzzle]
      ? state.puzzle === 0
        ? next("other-board", "Restore the nested box")
        : next("floor-2", "Open the chime room") +
          btn("first-board", "Restore the baton board again")
      : "",
  );
}
const options = (values, chosen) =>
  values
    .map(
      ([v, label]) =>
        '<option value="' +
        v +
        '" ' +
        (String(chosen) === String(v) ? "selected" : "") +
        ">" +
        label +
        "</option>",
    )
    .join("");
const select = (field, label, values, chosen, disabled = false) =>
  "<label>" +
  label +
  '<select data-field="' +
  field +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  options(values, chosen) +
  "</select></label>";
function toPrediction() {
  const p = state.forecast;
  return p.status && p.bells !== "" && p.signer
    ? {
        status: p.status,
        bells: Number(p.bells),
        signer: p.signer === "none" ? null : p.signer,
      }
    : null;
}
const ruleTitles = {
  off: "No ribbon check",
  Michi: "Michi’s output",
  Koko: "Koko’s output",
  both: "Both outputs",
};
async function getArchive() {
  if (archive || loading) return;
  loading = true;
  loadError = false;
  try {
    const response = await fetch("examples/naruko-sdk.json");
    if (!response.ok) throw Error();
    const data = await response.json();
    if (
      data.sdk !== "0.26.1" ||
      !data.records ||
      Object.keys(data.records).length !== 80 ||
      Object.keys(data.purses || {}).length !== 8
    )
      throw Error();
    archive = data;
  } catch {
    loadError = true;
  } finally {
    loading = false;
    render();
  }
}
function expert() {
  const c = state.config,
    r = fire(c),
    p = state.forecast,
    cur = state.running ? state.cursor : 0,
    finished = state.running && cur === r.events.length;
  const mission = commissions[state.caseNo];
  heading(
    state.free
      ? "Master · Free forge"
      : "Master · Commission " + (state.caseNo + 1) + " of 4",
    state.free ? "Build your own bell shift" : mission.title,
    state.free
      ? "Try any route, turn limits and ribbon rule. Wind the chimes one model turn at a time. The guest’s receipt and the physical rack are counted separately."
      : mission.brief,
  );
  spots(
    ["Set both tickets", "Wind one turn", "Inspect receipt"],
    state.running && !finished ? "kiln" : undefined,
  );
  const frame = atBeat(c, r, cur);
  setScene(
    frame.bells,
    frame.events.at(-1) === "cast" ? "Bell K1" : state.running ? frame.who : "",
    frame.open ? 47 : 13,
  );
  const nums = [1, 2, 3, 4].map((x) => [x, x]);
  let controls =
    '<fieldset><legend>Wire the forge</legend><div class="picks">' +
    select(
      "route",
      "Order route",
      [
        ["baton", "Pass the baton"],
        ["box", "Nested box"],
      ],
      c.route,
    ) +
    select("outer", "Festival turns", nums, c.outer) +
    select("inner", "Inner turns", nums, c.inner, c.route === "baton") +
    select(
      "rule",
      "Require a ribbon on",
      rules.map((k) => [k, ruleTitles[k]]),
      c.rule,
    ) +
    "</div></fieldset>";
  controls +=
    '<fieldset><legend>Predict the final ledger</legend><div class="picks">' +
    select(
      "status",
      "Run outcome",
      [
        ["", "Choose…"],
        ["delivered", "Delivered"],
        ["turn cap", "Turn cap"],
        ["ribbon refused", "Ribbon refused"],
      ],
      p.status,
    ) +
    select(
      "bells",
      "Physical bells",
      [
        ["", "Choose…"],
        ["0", "Zero"],
        ["1", "One"],
      ],
      p.bells,
    ) +
    select(
      "signer",
      "Guest’s signer",
      [
        ["", "Choose…"],
        ["none", "No guest receipt"],
        ["Michi", "Michi"],
        ["Koko", "Koko"],
      ],
      p.signer,
    ) +
    "</div></fieldset>";
  controls +=
    '<div class="actions">' +
    btn("start-run", state.running ? "Rewind the shift" : "Start the shift") +
    (state.running && !finished ? next("beat", "Wind one model turn") : "") +
    (finished ? btn("compare", "Compare with the SDK") : "") +
    "</div>";
  if (loadError)
    controls +=
      "<p>The native record book did not load. " +
      btn("archive", "Reopen the SDK book") +
      "</p>";
  html("#controls", controls);
  $("#diagram-title").textContent = "Run tickets and kiln ledger";
  html(
    "#diagram",
    counters(c, r, cur) +
      (finished
        ? '<div class="results"><article><h3>Guest’s receipt</h3><p>' +
          (r.receipt || "No guest receipt") +
          " · " +
          r.status +
          "</p></article><article><h3>Physical inventory</h3><p>" +
          r.bells.length +
          " bell" +
          (r.bells.length === 1 ? " · K1" : "s") +
          "</p></article></div>"
        : ""),
  );
  html(
    "#next",
    state.free
      ? btn("revisit", "Revisit the commissions")
      : state.cases[state.caseNo]
        ? state.caseNo < 3
          ? next("next-case", "Take the next commission")
          : next("free", "Visit the free forge")
        : "",
  );
}
const purseTasks = [
  "The guest will accept either signature. Deliver the bell using exactly three shared chimes.",
  "Michi must sign this time. Send Koko a box with the same three shared chimes. See what reaches the shelf.",
  "The guest approves a fourth chime. Deliver the nested order with Michi’s signature.",
];
let lastRace = null,
  raceMessage = "";
function drawPurse() {
  const r = lastRace ?? state.race.at(-1),
    step = state.race.length;
  let panel =
    "<p>" +
    (purseTasks[step] ||
      "Suzu grants the ringing bell charm. Try either route with any purse.") +
    "</p><fieldset><legend>Who closes the guest’s order?</legend>" +
    btn("race-baton", "Pass the baton", state.raceRoute === "baton") +
    btn("race-box", "Send a box", state.raceRoute === "box") +
    "</fieldset><fieldset><legend>Shared chimes for the whole team</legend>" +
    [1, 2, 3, 4]
      .map((n) =>
        btn(
          "coin-" + n,
          n + (n === 1 ? " chime" : " chimes"),
          state.raceCoins === n,
        ),
      )
      .join(" ") +
    "</fieldset>" +
    next("race-run", "Ring the shared chimes");
  if (loadError) panel += btn("archive", "Reopen the SDK book");
  if (r) {
    const spent = r.run.events.filter((e) => e.startsWith("turn ")).length;
    panel +=
      "<p><b>" +
      spent +
      " of " +
      r.coins +
      " chimes spent · " +
      r.run.status +
      "</b></p>" +
      seq(
        r.run.events
          .filter(
            (e) => e.startsWith("turn ") || ["cast", "purse empty"].includes(e),
          )
          .map((e) => names[e]),
      ) +
      "<p>Physical rack · " +
      (r.run.bells[0] || "Empty") +
      " &nbsp; Guest receipt · " +
      (r.run.receipt || "None") +
      "</p>";
  }
  html("#race", panel);
  $("#race-feedback").textContent =
    (raceMessage ? raceMessage + " " : "") + step + " / 3 purse rounds filed.";
}
function runPurse() {
  if (!archive) {
    raceMessage = loadError
      ? "Reopen the SDK book, then ring again."
      : "Opening the native record book. Ring again when it arrives.";
    getArchive();
    return;
  }
  const route = state.raceRoute,
    coins = state.raceCoins,
    run = raceRun(route, coins);
  if (!same(run, archive.purses[route + "/" + coins])) {
    raceMessage = "The native record disagrees with this purse.";
    return;
  }
  lastRace = { route, coins, run };
  if (raceMatches(lastRace, state.race.length)) {
    state.race.push(lastRace);
    raceMessage =
      state.race.length === 3
        ? "Suzu’s bell rings for both clerks!"
        : "Purse round matched the SDK.";
    chime(true);
  } else
    raceMessage =
      state.race.length === raceJobs.length
        ? "Free purse matched the SDK."
        : "This is a valid experiment. Match the guest’s route and chime allowance to file the round.";
}
function render() {
  const earned =
    Number(state.orders.length === 2) +
    Number(state.boards.length === 2) +
    Number(state.cases.length === 4);
  $("#game").hidden = false;
  $("#awards").textContent = earned + " / 3 charms";
  html(
    "#medals",
    Array.from(
      { length: 3 },
      (_, i) => '<i class="' + (i < earned ? "lit" : "") + '"></i>',
    ).join(""),
  );
  document.querySelectorAll("[data-floor]").forEach((b) => {
    const n = Number(b.dataset.floor);
    b.disabled = n > Math.min(earned, 2);
    if (n === state.floor) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  [apprentice, stampRoom, expert][state.floor]();
  $("#feedback").textContent = message;
  $("#reward").hidden = earned !== 3;
  if (earned === 3) drawPurse();
  $("#sound").textContent = state.sound ? "Chimes on" : "Chimes off";
  $("#sound").setAttribute("aria-pressed", state.sound);
  save();
}
function goFloor(n) {
  state.floor = n;
  message = "";
  render();
  $("#mission").focus();
  if (n === 2) getArchive();
}
function visit(place) {
  if (state.floor === 1)
    return action(
      "bin-" + { intake: "outer", kiln: "tool", pack: "inner" }[place],
    );
  if (state.floor === 2) {
    if (place === "kiln") return action(state.running ? "beat" : "start-run");
    if (place === "pack") return action("compare");
    message = "Set the route and chimes on the ticket beside the workshop.";
    render();
    return;
  }
  const p = state.phase;
  if (p === "start" && place === "intake") {
    state.phase = "route";
    move("michi", "intake");
    message = "Michi admits the guest’s order.";
  } else if (p === "kiln" && place === "kiln") {
    state.phase = "pack";
    move("koko", "kiln");
    chime(true);
    message =
      "Koko spent a model turn to call cast_bell. The kiln checked the mold, cast K1 and read its serial.";
  } else if (p === "pack" && place === "pack") {
    state.phase = "seal";
    move("koko", "pack");
    message = "The seal press needs the clerk closing this ticket.";
  } else if (p === "return" && place === "intake") {
    state.phase = "final";
    move("michi", "intake");
    message =
      "Michi receives Koko’s plain slip. The guest’s ticket is still open.";
  } else
    message =
      p === "route"
        ? "Choose a baton or box on Michi’s counter."
        : p === "seal" || p === "final"
          ? "Choose the clerk whose stamp belongs on this slip."
          : p === "done"
            ? "This order is on the rack. Continue with the ticket below."
            : "Follow the highlighted work station first.";
  render();
}
function resetRun() {
  state.running = false;
  state.cursor = 0;
}
function clearPrediction() {
  state.forecast = { status: "", bells: "", signer: "" };
}
function action(a) {
  if (
    a === "race-run" ||
    a === "race-baton" ||
    a === "race-box" ||
    a.startsWith("coin-")
  ) {
    if (a === "race-run") runPurse();
    else {
      if (a.startsWith("coin-")) state.raceCoins = Number(a.slice(5));
      else state.raceRoute = a.slice(5);
      raceMessage = "";
    }
    render();
    return;
  }
  if (a.startsWith("visit-")) return visit(a.slice(6));
  if (a.startsWith("floor-")) return goFloor(Number(a.slice(6)));
  if (a.startsWith("wire-")) {
    const route = routes[state.order];
    if (a.slice(5) !== route)
      message =
        route === "baton"
          ? "The guest wants Koko to finish directly. Pass the existing ticket with the baton."
          : "The guest wants Michi’s reply. Give Koko a separate inner ticket.";
    else {
      state.phase = "kiln";
      chime();
      message =
        route === "baton"
          ? "Koko is now active on the festival ticket."
          : "Michi is waiting. Koko admits the job on a new inner ticket.";
    }
  } else if (a.startsWith("sign-")) {
    const who = a.slice(5),
      needed = state.phase === "final" ? "Michi" : "Koko";
    if (who !== needed)
      message =
        needed === "Koko"
          ? "Koko is closing the current ticket. Look at where Michi sent the job."
          : "Koko already closed her own ticket. Michi owns the guest’s receipt.";
    else if (state.order === 1 && state.phase === "seal") {
      state.phase = "return";
      chime();
      message =
        "Koko releases a plain workshop slip. Carry it back to the red counter.";
    } else {
      const route = routes[state.order];
      state.orders[state.order] = { route, run: fire(workshop(route)) };
      state.phase = "done";
      chime();
      message = state.order
        ? "First charm! Two runs produced one physical bell and Michi’s guest receipt."
        : "Koko stamped the guest’s plain slip. One run, one bell.";
    }
  } else if (a === "other-order" || a === "first-order") {
    state.order = a === "other-order" ? 1 : 0;
    state.phase = "start";
    message = "A new practice order is ready.";
  } else if (a.startsWith("chip-")) {
    state.chip = Number(a.slice(5));
    message = "Holding the stamp for " + names[stamps[state.chip]] + ".";
  } else if (a.startsWith("bin-")) {
    const b = a.slice(4),
      s = stamps[state.chip];
    state.placed[s] = b;
    const empty = stamps.findIndex((x) => !state.placed[x]);
    if (empty !== -1) state.chip = empty;
    message = names[s] + " placed in " + binNames[b] + ".";
    chime();
  } else if (a === "grade") {
    const route = routes[state.puzzle],
      expected = board(route),
      wrong = stamps.find((s) => state.placed[s] !== expected[s]);
    if (wrong) {
      state.chip = stamps.indexOf(wrong);
      message =
        "Recheck “" +
        names[wrong] +
        "”. " +
        (wrong === "mold" || wrong === "cast" || wrong === "serial"
          ? "Which operation touches the kiln?"
          : route === "box"
            ? "Michi’s run surrounds Koko’s separate run. Who enters and leaves each one?"
            : "The baton changes the active clerk inside one run. Who starts it and who finishes it?");
    } else {
      state.boards[state.puzzle] = { ...state.placed };
      chime();
      message = state.puzzle
        ? "Second charm! Suzu returns the two ticket seals to their trays."
        : "Suzu rings once. One opening for Michi, one closing for Koko.";
    }
  } else if (a === "other-board" || a === "first-board") {
    state.puzzle = a === "other-board" ? 1 : 0;
    state.chip = 0;
    state.placed = {};
    message = "The trays are empty for this route.";
  } else if (a === "start-run") {
    if (!state.free && !toPrediction()) {
      message =
        "Predict the status, physical inventory and signer before winding the chimes.";
    } else {
      state.running = true;
      state.cursor = 0;
      message = "The run is ready. Wind one turn at a time.";
    }
  } else if (a === "beat") {
    if (!state.running) {
      message = "Set a prediction and start the shift first.";
    } else {
      const r = fire(state.config),
        old = state.cursor;
      if (old < r.events.length) {
        let i = old;
        while (i < r.events.length && !r.events[i].startsWith("turn ")) i++;
        if (i < r.events.length) i++;
        while (i < r.events.length && !r.events[i].startsWith("turn ")) i++;
        state.cursor = i;
        const freshEvents = r.events.slice(old, i);
        chime(freshEvents.includes("cast"));
        message =
          freshEvents.map((x) => names[x]).join(" → ") +
          (i === r.events.length ? ". Shift ends with " + r.status + "." : ".");
      } else
        message =
          "The shift is complete. Compare the ledger with the SDK record.";
    }
  } else if (a === "archive") {
    getArchive();
    message = "Reopening the SDK record book.";
  } else if (a === "compare") {
    const c = state.config,
      r = fire(c);
    if (!state.running || state.cursor !== r.events.length)
      message = "Wind the shift to its end before comparing.";
    else if (!archive) {
      message = loadError
        ? "Reopen the SDK book to check this run."
        : "The native book is loading.";
      if (!loading) getArchive();
    } else if (!same(r, archive.records[key(c)]))
      message =
        "The local ledger and native record disagree. Reopen the page before filing.";
    else if (!state.free && !matches(state.caseNo, c))
      message =
        "This configuration matches a native run. Adjust the tickets to meet this commission’s route, turn limits and ribbon requirement.";
    else if (!state.free && !same(toPrediction(), outcome(r)))
      message =
        "The SDK confirms the kiln ledger. Recheck the receipt, the physical bell count and the guest’s signer, then compare again.";
    else {
      if (!state.free)
        state.cases[state.caseNo] = {
          config: { ...c },
          prediction: toPrediction(),
          run: r,
        };
      chime();
      message =
        (state.free
          ? "Free forge matched"
          : state.caseNo === 3
            ? "Third charm earned! Matched"
            : "Commission filed. Matched") +
        " the native OpenAI Agents SDK trace. " +
        r.bells.length +
        (r.bells.length === 1
          ? " bell on the rack. "
          : " bells on the rack. ") +
        (r.signer
          ? r.signer + " signed the guest receipt."
          : "the guest has no final receipt.");
    }
  } else if (["next-case", "free", "revisit"].includes(a)) {
    state.free = a === "free";
    state.caseNo = a === "next-case" ? state.caseNo + 1 : 0;
    resetRun();
    clearPrediction();
    message = "The chime bench is ready.";
  }
  render();
}
$("#game").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  const { act: a, place, floor } = b.dataset;
  if (place) return visit(place);
  if (floor !== undefined) return goFloor(Number(floor));
  if (!a) return;
  action(a);
  if (!b.isConnected)
    document
      .querySelector('[data-act="' + a + '"]')
      ?.focus({ preventScroll: true });
  if (
    ["other-order", "other-board", "next-case", "revisit", "free"].includes(a)
  )
    $("#mission").focus();
});
$("#controls").addEventListener("change", (e) => {
  const field = e.target.dataset.field;
  if (!field) return;
  const v = e.target.value;
  if (["route", "outer", "inner", "rule"].includes(field)) {
    state.config[field] =
      field === "outer" || field === "inner" ? Number(v) : v;
    resetRun();
    message = "New settings. Wind another shift to see the result.";
  } else {
    state.forecast[field] = v;
    message = "Prediction updated.";
  }
  render();
  $('[data-field="' + field + '"]').focus({ preventScroll: true });
});
$("#sound").addEventListener("click", () => {
  state.sound = !state.sound;
  if (state.sound) chime();
  render();
});
$("#download").addEventListener("click", () => {
  const j = {
    version: 1,
    orders: state.orders,
    boards: state.boards,
    cases: state.cases,
    race: state.race,
  };
  try {
    review(j);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(j, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.download = "naruko-journal.json";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    message = "Ledger checked and saved.";
  } catch {
    message = "A receipt could not be verified. Revisit its commission.";
  }
  render();
});
restore();
render();
if (state.floor === 2 || state.cases.length === 4) getArchive();
