import {
  audit,
  choose,
  drawGuest,
  settle,
  observe,
  odds,
  remember,
  rooms,
  rules,
  sides,
  walk,
} from "./examples/noren-memory.mjs";

const $ = (id) => document.getElementById(id);
const key = "miko-twinveil-v1";
const names = {
  bare: "Empty pocket",
  first: "Keep first flash",
  majority: "Count flashes",
  belief: "Use the register",
};
const floors = [
  [
    "Paper pocket",
    "Two matching curtains",
    "Carry a reliable clue through two silent mats. Predict which curtain your agent will open on both deliveries.",
  ],
  [
    "Moth loft",
    "Three unreliable fireflies",
    "Each firefly independently points to Michi three times out of four. Start with equally likely doors. Count the flashes and forecast the agent’s turn before the Lantern Moth reveals the guest.",
  ],
  [
    "Keeper’s ledger",
    "The festival register",
    "Seven in eight guests book the left room. Choose a rule for the inn, predict its door for a tricky set of flashes, then test it on every possible lantern roll.",
  ],
];
const hashes = ["#pocket", "#loft", "#ledger"];
const fresh = () => ({
  floor: 0,
  runs: [0, 1].map((i) => ({
    trial: 0,
    step: -1,
    memory: 0,
    rule: i ? "majority" : "bare",
    done: false,
  })),
  marks: [[], []],
  seals: [],
  ledger: { rule: "majority", shown: false },
});
function read() {
  try {
    const candidate = JSON.parse(localStorage.getItem(key));
    if (
      candidate &&
      Number.isInteger(candidate.floor) &&
      candidate.floor >= 0 &&
      candidate.floor <= 2 &&
      candidate.runs?.length === 2 &&
      candidate.marks?.length === 2 &&
      Array.isArray(candidate.seals) &&
      rules.includes(candidate.ledger?.rule)
    )
      return candidate;
  } catch {}
  return fresh();
}
let state = read(),
  message = "";
const entry = hashes.indexOf(location.hash);
if (entry >= 0) state.floor = entry;
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
};
const button = (action, label, extra = "") =>
  '<button type="button" data-go="' +
  action +
  '" ' +
  extra +
  ">" +
  label +
  "</button>";
const ruleButtons = (options) =>
  '<fieldset class="rules"><legend>Wire Koko’s memory rule</legend>' +
  options
    .map((rule) =>
      button(
        "rule-" + rule,
        names[rule],
        'aria-pressed="' + (selectedRule() === rule) + '"',
      ),
    )
    .join("") +
  "</fieldset>";
const selectedRule = () =>
  state.floor === 2 ? state.ledger.rule : state.runs[state.floor].rule;
const add = (xs, v) => {
  if (!xs.includes(v)) xs.push(v);
};
const word = (side) => (side === "left" ? "Left" : "Right");
const hint = {
  bare: "This controller always opens the left curtain at the identical fork.",
  first: "Save the first flash. A silent mat leaves the pocket alone.",
  majority:
    "Add one for left and subtract one for right. Open the side with more flashes. Ties go left.",
  belief:
    "Start with the guest register. Each flash multiplies the odds of its side by three. Open the more likely side.",
};
function scene(r, side, cue) {
  const step = Math.max(0, r.step);
  return (
    '<div class="scene" aria-label="Koko’s walk from the entrance to the matching curtains"><div class="lamps" aria-hidden="true"></div><div class="fireflies" aria-hidden="true">✧　 ·　 ✧　 ·　 ✦</div><ol class="mats">' +
    ["Entry mat", "Middle mat", "Last mat", "Twin curtains"]
      .map(
        (n, i) =>
          '<li class="' +
          (i === step ? "here" : "") +
          '" ' +
          (i === step ? 'aria-current="step"' : "") +
          ">" +
          (step === i
            ? '<span class="cat" aria-hidden="true"></span>' +
              (cue
                ? '<span class="flash" aria-hidden="true">' +
                  (cue === "left" ? "←" : "→") +
                  "</span>"
                : "")
            : "") +
          n +
          "</li>",
      )
      .join("") +
    '</ol><div class="curtains">' +
    sides
      .map((s) =>
        r.step === 3 && !r.done
          ? button(
              "door-" + s,
              "☾ · " + word(s),
              'aria-label="Open ' + s + ' curtain"',
            )
          : '<span class="' +
            (side === s ? "opened" : "") +
            '">' +
            (side === s ? "Open · " : "☾ · ") +
            word(s) +
            "</span>",
      )
      .join("") +
    "</div></div>"
  );
}
function trialView() {
  const f = state.floor,
    r = state.runs[f],
    route = rooms[f][r.trial],
    started = r.step >= 0;
  const memory = r.memory,
    proposed = choose(r.rule, memory);
  const obs = started ? observe(f, r.trial, r.step) : null;
  const signal = !obs
    ? "Waiting at reception"
    : obs.place === "fork"
      ? "Two matching curtains"
      : obs.cue
        ? word(obs.cue) + " flash"
        : "Quiet mat";
  const pocket =
    r.rule === "bare"
      ? "Empty"
      : r.rule === "first"
        ? memory
          ? word(memory > 0 ? "left" : "right") + " slip"
          : "Empty"
        : memory === 0
          ? "Even tally"
          : Math.abs(memory) + " extra " + (memory > 0 ? "left" : "right");
  let content =
    '<p class="quiet">Delivery ' +
    (r.trial + 1) +
    " of 2 · " +
    state.marks[f].length +
    " / 2 studied</p>" +
    scene(r, r.done ? proposed : null, obs?.cue);
  if (!started)
    return (
      content +
      ruleButtons(f ? ["bare", "first", "majority"] : ["bare", "first"]) +
      "<p>" +
      hint[r.rule] +
      "</p>" +
      button("start", "Check in and read the first mat", 'class="primary"')
    );
  content +=
    '<div class="instruments"><div><small>Current observation</small>' +
    signal +
    "</div><div><small>" +
    names[r.rule] +
    "</small>" +
    pocket +
    "</div></div>";
  if (f && r.rule === "majority") {
    const belief = odds(memory),
      total = belief.left + belief.right;
    content +=
      '<p class="quiet">Chance of finding Michi · Left ' +
      Math.round((100 * belief.left) / total) +
      "% · Right " +
      Math.round((100 * belief.right) / total) +
      "%</p>";
  }
  if (r.done) {
    const hit = route.side === proposed;
    const summary = f
      ? hit
        ? "The count led to Michi."
        : "Michi was behind the other door. A sound forecast can miss a guest."
      : hit
        ? "Koko found Michi."
        : "Only the matching curtains were visible. The entrance flash pointed the other way.";
    content +=
      '<div class="worked"><b>' +
      (hit
        ? "Michi waves from the room!"
        : "The Lantern Moth opens the other curtain.") +
      "</b><p>" +
      summary +
      " Koko opened " +
      proposed +
      ". The guest ledger confirms " +
      route.side +
      ".</p>" +
      ((f === 0 && r.rule !== "first") || (f === 1 && r.rule !== "majority")
        ? "<p>To earn a pocket petal, try this floor with " +
          names[f ? "majority" : "first"] +
          ".</p>"
        : "<p>A petal records your prediction for this delivery.</p>") +
      "</div>";
    return (
      content +
      '<div class="actions">' +
      button("other", "Visit delivery " + (2 - r.trial)) +
      button("retry", "Rewire this delivery") +
      (state.seals.includes(f)
        ? button(
            "up",
            f ? "Meet the innkeeper →" : "Climb to the moth loft →",
            'class="primary"',
          )
        : "") +
      "</div>"
    );
  }
  if (r.step < 3)
    return (
      content +
      button(
        "step",
        r.step === 2 ? "Walk to the twin curtains" : "Walk one mat →",
        'class="primary"',
      )
    );
  return (
    content +
    "<p><b>Predict Koko’s move.</b> Touch one of the two curtains above to open it using this pocket.</p>"
  );
}
function table(prior) {
  return (
    '<table class="score"><caption>' +
    (prior === 1 ? "Equal bookings" : "Festival bookings · 7 left to 1 right") +
    '</caption><thead><tr><th scope="col">Rule</th><th scope="col">Left guests found</th><th scope="col">Right guests found</th><th scope="col">All found</th></tr></thead><tbody>' +
    rules
      .map((r) => {
        const a = audit(r, prior);
        return (
          '<tr><th scope="row">' +
          names[r] +
          "</th>" +
          a.rows
            .map((x) => "<td>" + x.found + "/" + x.total + "</td>")
            .join("") +
          "<td>" +
          a.correct +
          "/" +
          a.total +
          "</td></tr>"
        );
      })
      .join("") +
    "</tbody></table>"
  );
}
function ledger() {
  let s =
    '<p class="worked"><b>Example shift</b> The flashes say right → left → right. Under equal bookings, right has odds of 3 to 1. The festival begins with left ahead 7 to 1.</p>' +
    ruleButtons(rules) +
    "<p>" +
    hint[state.ledger.rule] +
    "</p>";
  if (!state.ledger.shown)
    return (
      s +
      '<p><b>Predict this rule’s festival door</b> before opening the ledger.</p><div class="actions">' +
      sides
        .map((side) => button("forecast-" + side, "Forecast " + side))
        .join("") +
      "</div>"
    );
  const best = state.ledger.rule === "belief";
  return (
    s +
    "<h3>Open the guest ledger</h3><p>Left-to-right odds move from 7:1 → 7:3 → 7:1 → 7:3. Left is 70% likely on this particular shift. The table counts every weighted guest and three-lantern roll.</p>" +
    table(1) +
    table(7) +
    "<p>" +
    (best
      ? "The register rule finds 468 of 512 festival guests. It recovers 27 of 64 right-room guests. Always opening left would miss all 64."
      : "Compare the rules under festival bookings. Which rule combines the register with every flash to find the most guests?") +
    '</p><button type="button" data-go="again">Try another forecast</button>'
  );
}
function nightView() {
  const n = state.night ?? { guest: null, points: 0, visits: 0 },
    g = n.guest;
  let html =
    '<section class="night-shift"><p class="over">After closing · Free play</p><h3>Firefly hide-and-seek</h3><p>Find Michi for six bells. Each flash costs one bell. Open a curtain whenever you like, or buy up to three independent clues.</p>';
  html +=
    "<p><b>" + n.points + " bells · " + n.visits + " settled guests</b></p>";
  if (!g || g.opened) {
    if (g)
      html +=
        '<p class="night-slip">Your curtain · ' +
        word(g.opened) +
        " · Michi’s room · " +
        word(g.guest) +
        " · This shift earned " +
        settle(g, g.opened) +
        " bells.</p>";
    return (
      html +
      '<div class="actions">' +
      button("night-equal", "Draw an equal-booking guest") +
      button("night-festival", "Draw a festival guest") +
      "</div></section>"
    );
  }
  const seen = g.flashes.slice(0, g.shown),
    belief = odds(walk("majority", seen), g.leftPrior);
  html +=
    '<p class="night-slip"><b>Receipt so far</b> · ' +
    (g.leftPrior === 1
      ? "Equal bookings"
      : "Festival · 7 left bookings per right") +
    "<br>Flashes · " +
    (seen.map(word).join(" → ") || "none") +
    " · Cost so far · " +
    g.shown +
    (g.shown === 1 ? " bell" : " bells") +
    "<br>Left-to-right odds · " +
    belief.left +
    " to " +
    belief.right +
    "</p>";
  return (
    html +
    '<div class="actions">' +
    (g.shown < 3 ? button("night-light", "Buy a flash · 1 bell") : "") +
    sides
      .map((s) => button("night-open-" + s, "Choose " + s + " curtain"))
      .join("") +
    "</div></section>"
  );
}
function nightMove(action) {
  const n = (state.night ??= { guest: null, points: 0, visits: 0 });
  if (
    (action === "night-equal" || action === "night-festival") &&
    (!n.guest || n.guest.opened)
  ) {
    n.guest = drawGuest(action === "night-equal" ? 1 : 7);
    return "night-light";
  }
  if (!n.guest || n.guest.opened) return;
  if (action === "night-light" && n.guest.shown < 3) {
    n.guest.shown++;
    return n.guest.shown === 3 ? "night-open-left" : "night-light";
  }
  const side = action.slice("night-open-".length);
  if (action.startsWith("night-open-") && sides.includes(side)) {
    n.guest.opened = side;
    n.visits++;
    n.points += settle(n.guest, side);
    return "night-equal";
  }
}

function render(focus) {
  const f = state.floor;
  document.querySelectorAll("[data-floor]").forEach((b, i) => {
    if (i === f) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  $("level").textContent = "Floor " + (f + 1) + " · " + floors[f][0];
  $("seals").textContent = state.seals.length + " / 3 charms";
  $("room-title").textContent = floors[f][1];
  $("task").textContent = floors[f][2];
  $("view").innerHTML =
    (f === 2 ? ledger() : trialView()) +
    (f === 2 && state.seals.includes(2) ? nightView() : "") +
    (state.seals.length === 3
      ? '<p class="relic"><b>✿ Moon-Moth Charm earned</b> Both deliveries on each walking floor and the festival audit are in your passport.</p>'
      : "");
  $("notice").textContent = message;
  if (focus) {
    const next = $("view").querySelector(focus);
    if (next) next.focus({ preventScroll: true });
    else $("play").focus({ preventScroll: true });
  }
}
function goFloor(f) {
  if (f < 0 || f > 2) return;
  state.floor = f;
  message = "";
  history.replaceState(
    null,
    "",
    location.pathname + location.search + hashes[f],
  );
  save();
  render();
  $("play").focus({ preventScroll: true });
}
$("check-in").addEventListener("click", (e) => {
  e.preventDefault();
  $("play").scrollIntoView();
  $("play").focus({ preventScroll: true });
});
document.querySelector(".floors").addEventListener("click", (e) => {
  const b = e.target.closest("[data-floor]");
  if (b) goFloor(Number(b.dataset.floor));
});
$("view").addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]");
  if (!b) return;
  const action = b.dataset.go,
    f = state.floor,
    r = state.runs[f];
  let focus;
  message = "";
  if (f === 2 && action.startsWith("night-") && state.seals.includes(2)) {
    const next = nightMove(action);
    if (!next) return;
    focus = '[data-go="' + next + '"]';
  } else if (action.startsWith("rule-")) {
    const rule = action.slice(5);
    if (!rules.includes(rule)) return;
    if (f === 2) {
      state.ledger.rule = rule;
      state.ledger.shown = false;
    } else if (r.step === -1) {
      r.rule = rule;
    } else return;
    focus = '[data-go="' + action + '"]';
  } else if (f === 2 && action.startsWith("forecast-")) {
    const predicted = action.slice(9),
      expected = choose(
        state.ledger.rule,
        walk(state.ledger.rule, ["right", "left", "right"]),
        7,
      );
    if (predicted !== expected) {
      message =
        "Follow the selected rule once more. " + hint[state.ledger.rule];
      focus = '[data-go="' + action + '"]';
    } else {
      state.ledger.shown = true;
      if (state.ledger.rule === "belief") add(state.seals, 2);
      message = "Prediction matched. Michi opened the ledger.";
      focus = '[data-go="again"]';
    }
  } else if (f === 2 && action === "again") {
    state.ledger.shown = false;
    focus = '[data-go="rule-' + state.ledger.rule + '"]';
  } else if (f < 2) {
    if (action === "start" && r.step === -1) {
      r.step = 0;
      r.memory = remember(r.rule, 0, observe(f, r.trial, 0).cue);
      message = "Koko reads the entrance lantern.";
      focus = '[data-go="step"]';
    } else if (action === "step" && r.step >= 0 && r.step < 3 && !r.done) {
      r.step++;
      r.memory = remember(r.rule, r.memory, observe(f, r.trial, r.step).cue);
      message =
        r.step === 3
          ? "The flash is out of sight. Both curtains look the same."
          : "Koko reaches the next mat.";
      focus = r.step === 3 ? '[data-go="door-left"]' : '[data-go="step"]';
    } else if (action.startsWith("door-") && r.step === 3 && !r.done) {
      const expected = choose(r.rule, r.memory);
      if (action.slice(5) !== expected) {
        message = "That would override Koko’s rule. " + hint[r.rule];
        focus = '[data-go="' + action + '"]';
      } else {
        r.done = true;
        if (r.rule === (f ? "majority" : "first")) {
          add(state.marks[f], r.trial);
          if (state.marks[f].length === 2) add(state.seals, f);
        }
        message = "Guest record opened.";
        focus = '[data-go="other"]';
      }
    } else if (r.done && (action === "other" || action === "retry")) {
      if (action === "other") r.trial = 1 - r.trial;
      r.step = -1;
      r.memory = 0;
      r.done = false;
      focus = '[data-go="start"]';
    } else if (action === "up" && state.seals.includes(f)) {
      goFloor(f + 1);
      $("play").scrollIntoView();
      return;
    } else return;
  } else return;
  save();
  render(focus);
});
window.addEventListener("hashchange", () => {
  const f = hashes.indexOf(location.hash);
  if (f >= 0) {
    state.floor = f;
    message = "";
    render();
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === key) {
    const f = state.floor;
    state = read();
    state.floor = f;
    message = "Passport updated from the other window.";
    render();
  }
});
render();
