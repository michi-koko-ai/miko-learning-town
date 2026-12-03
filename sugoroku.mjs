import {
  map,
  squares,
  directions,
  places,
  orders,
  step,
  nextStep,
  succeeded,
  reward,
  checkCopy,
  trainNotebook,
  lookupRoute,
  races,
  compare,
} from "./examples/sugoroku/routes.mjs";
const $ = (id) => document.getElementById(id),
  data = JSON.parse($("training").textContent);
const awards = new Set(),
  prefix = "miko.sugoroku.v1.";
const names = (path) => path.map((cell) => places[cell]).join(" → ");
const signs = {
  0: "Post",
  2: "Bridge",
  3: "Bakery",
  9: "Cottage",
  10: "Ink shop",
  12: "Shrine",
  17: "Station",
  18: "Mailbox",
};
const buildings = {
  0: "🏤",
  3: "🥐",
  9: "🏠",
  10: "🖌️",
  12: "⛩️",
  17: "🚉",
  18: "📮",
};
function loadAwards() {
  for (const item of [...orders, ...races]) {
    try {
      if (JSON.parse(localStorage.getItem(prefix + item.id)) === true)
        awards.add(item.id);
    } catch {}
  }
}
function award(id) {
  awards.add(id);
  let saved = true;
  try {
    localStorage.setItem(prefix + id, "true");
  } catch {
    saved = false;
  }
  passport();
  return saved ? "" : " Your reward lasts for this visit.";
}
function passport() {
  $("medals").textContent =
    orders.filter((o) => awards.has(o.id)).length + " / 3 charms";
  $("race-medals").textContent =
    races.filter((r) => awards.has(r.id)).length + " / 2 ribbons";
  orders.forEach((o, i) => {
    const opt = $("order").options[i];
    opt.disabled = i > 0 && !awards.has(orders[i - 1].id) && !awards.has(o.id);
    opt.textContent = i + 1 + " · " + o.title + (awards.has(o.id) ? " ✓" : "");
  });
}
function addOptions(select, values) {
  select.replaceChildren(...values.map((v) => new Option(places[v], v)));
}
function setupBoard(el, interactive) {
  const grid = document.createElement("div");
  grid.className = "tiles";
  map
    .join("")
    .split("")
    .forEach((tile, i) => {
      const node = document.createElement(
        interactive && tile === "#" ? "span" : interactive ? "button" : "span",
      );
      node.className = tile === "#" ? "tile hedge" : "tile";
      node.dataset.cell = i;
      if (node.tagName === "BUTTON") {
        node.type = "button";
        node.tabIndex = -1;
        node.setAttribute("aria-label", "Step onto " + places[i]);
      }
      if (signs[i]) {
        const sign = document.createElement("small");
        sign.textContent = signs[i];
        node.append(sign);
      }
      if (buildings[i]) {
        const landmark = document.createElement("span");
        landmark.className = "house";
        landmark.ariaHidden = "true";
        landmark.textContent = buildings[i];
        node.append(landmark);
      }
      grid.append(node);
    });
  el.append(grid);
  for (const cat of interactive ? ["michi"] : ["michi", "koko"]) {
    const actor = document.createElement("span");
    actor.className = "actor " + cat;
    actor.ariaHidden = "true";
    el.append(actor);
  }
}
function locate(el, cat, cell) {
  const actor = el.querySelector(".actor." + cat);
  actor.style.left = ((cell % 5) + 0.5) * 20 + "%";
  actor.style.top = (Math.floor(cell / 5) + 0.57) * 25 + "%";
}
function flag(el, goal) {
  el.querySelector(".destination")?.classList.remove("destination");
  el.querySelector('[data-cell="' + goal + '"]').classList.add("destination");
}
function note(text, kind = "") {
  $("note").textContent = text;
  $("note").dataset.kind = kind;
}
let level = 0,
  trip,
  phase = "walk";
function start(i) {
  level = i;
  phase = "walk";
  const o = orders[i];
  trip = { start: o.start, goal: o.goal, moves: [] };
  $("order").value = o.id;
  $("title").textContent = o.title;
  $("skill").textContent = o.skill;
  $("guide").textContent = o.guide;
  $("address").textContent = places[o.start] + " → " + places[o.goal];
  $("trail").replaceChildren();
  for (const id of [
    "sealed",
    "check-receipt",
    "copy",
    "apprentice",
    "next",
    "postcard",
  ])
    $(id).hidden = true;
  if ($("postcard").hasAttribute("href")) {
    URL.revokeObjectURL($("postcard").href);
    $("postcard").removeAttribute("href");
  }
  $("personal-results").replaceChildren();
  $("train").disabled = false;
  $("move-index").replaceChildren();
  for (const el of $("map").querySelectorAll(".visited"))
    el.classList.remove("visited");
  flag($("map"), o.goal);
  locate($("map"), "michi", o.start);
  updateWalk();
  note("The original ticket is open. Lead Michi one square at a time.");
}
function updateWalk() {
  const current = trip.moves.at(-1)?.to ?? trip.start;
  $("location").textContent = "Michi is at " + places[current] + ".";
  $("moves").textContent =
    orders[level].limit - trip.moves.length + " moves left";
  for (const button of $("dpad").querySelectorAll("button"))
    button.disabled = phase !== "walk";
}
function walk(a) {
  if (phase !== "walk") return;
  const move = nextStep(trip, a);
  trip.moves.push(move);
  const n = trip.moves.length;
  const li = document.createElement("li");
  li.textContent =
    directions[a] +
    " → " +
    places[move.to] +
    (move.to === move.from ? " · blocked" : "");
  $("trail").append(li);
  locate($("map"), "michi", move.to);
  $("map")
    .querySelector('[data-cell="' + move.to + '"]')
    .classList.add("visited");
  const over = move.to === trip.goal || n === orders[level].limit;
  if (over) {
    phase = "receipt";
    $("check-receipt").hidden = false;
    note("The bell rang. Score the guest’s actual order.");
  } else
    note(
      move.from === move.to
        ? "The hedge blocks that move. Michi stays here and the clock advances."
        : "Michi reached " + places[move.to] + ".",
    );
  updateWalk();
}
function sign(claim) {
  if (phase !== "receipt") return;
  const won = succeeded(trip),
    o = orders[level];
  if (claim !== won) {
    note(
      "Check the guest’s address against the last square in the recorded trip.",
      "retry",
    );
    return;
  }
  $("sealed").textContent =
    "Sealed guest receipt · " +
    places[trip.goal] +
    " · " +
    (won ? "Delivered (1)" : "Missed (0)");
  $("sealed").hidden = false;
  $("check-receipt").hidden = true;
  if (
    !trip.moves.some((m) => m.to !== trip.start) ||
    (level > 0 && !won) ||
    (level === 2 && !trip.moves.some((m) => m.to === 18))
  ) {
    phase = "miss";
    note(
      "You filed the receipt honestly. Walk this order again using the route on the ticket to collect the practice example.",
      "retry",
    );
    return;
  }
  phase = "copy";
  $("copy").hidden = false;
  $("instruction").textContent =
    level === 0
      ? "Choose any move that reached a new square. Give it the place it reached as its practice goal."
      : level === 1
        ? "Choose a move, then a destination reached later in this trip. On move 1 of the suggested route, use the red bridge."
        : "Copy a move and choose the red mailbox as the apprentice’s goal. The original receipt stays filed.";
  trip.moves.forEach((m, i) =>
    $("move-index").add(
      new Option(i + 1 + " · " + places[m.from] + " → " + places[m.to], i),
    ),
  );
  $("practice-goal").value = o.goal;
  preview();
  note(
    "Koko is writing a separate training example. Choose a destination and score this move.",
  );
  $("move-index").focus({ preventScroll: true });
}
function preview() {
  const m = trip.moves[Number($("move-index").value)];
  $("move-info").textContent =
    places[m.from] +
    " → " +
    places[m.to] +
    " · proposed practice goal: " +
    places[Number($("practice-goal").value)];
}
function stamp(score) {
  if (phase !== "copy") return;
  const o = orders[level],
    i = Number($("move-index").value),
    g = Number($("practice-goal").value);
  const error = checkCopy(o, trip, i, g, score);
  if (error) {
    note(error, "retry");
    return;
  }
  $("copy").hidden = true;
  const m = trip.moves[i],
    explanation =
      "Practice receipt · " +
      places[m.from] +
      " → " +
      places[m.to] +
      ", goal " +
      places[g] +
      ", reward " +
      score +
      ".";
  const postcard = {
    version: 1,
    order: o.id,
    start: trip.start,
    guestGoal: trip.goal,
    moves: trip.moves,
    delivered: succeeded(trip),
    practice: { moveIndex: i, goal: g, reward: score },
  };
  $("postcard").href = URL.createObjectURL(
    new Blob([JSON.stringify(postcard, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  $("postcard").hidden = false;
  if (level === 2) {
    phase = "train";
    $("apprentice").hidden = false;
    note(
      explanation + " Send the couriers to test what your trip taught them.",
    );
    $("train").focus({ preventScroll: true });
  } else finish(explanation);
}
function finish(explanation) {
  phase = "done";
  note(
    explanation +
      " The frog gives you the " +
      orders[level].gift +
      "." +
      award(orders[level].id),
    "win",
  );
  $("next").hidden = false;
  $("next").textContent =
    level === orders.length - 1
      ? "Enter the courier dojo →"
      : "Take the next ticket →";
  $("next").focus({ preventScroll: true });
}
function train() {
  if (phase !== "train") return;
  const result = $("personal-results");
  result.replaceChildren();
  const outcomes = [false, true].map((h) =>
    lookupRoute(trainNotebook(trip, h), trip.start, 18),
  );
  for (const [i, route] of outcomes.entries()) {
    const p = document.createElement("p");
    p.textContent =
      (i ? "Original and future goals" : "Original station goal") +
      " · " +
      names(route) +
      ". " +
      (route.at(-1) === 18 ? "Reached the mailbox." : "Missed the mailbox.");
    result.append(p);
  }
  $("train").disabled = true;
  if (outcomes[1].at(-1) === 18)
    finish("Your practice-trained apprentice reached the mailbox.");
  else {
    phase = "miss";
    note(
      "The apprentice did not find the mailbox within six moves. Replay a shorter route via the pond gate.",
      "retry",
    );
  }
}

let trial,
  clock = 0,
  activeRace = null,
  source,
  goal,
  startCell,
  timer = null;
function pauseRace() {
  clearInterval(timer);
  timer = null;
  $("all").textContent = "Run to the bell";
}
function raceSetup(id = null) {
  pauseRace();
  activeRace = id;
  $("race-reply").textContent = "";
  clock = 0;
  source = data.records.find(
    (r) =>
      r.seed === Number($("seed").value) &&
      r.episodes === Number($("episodes").value),
  );
  startCell = Number($("from").value);
  goal = Number($("to").value);
  trial = compare(source, startCell, goal);
  flag($("race-board"), goal);
  $("race-log").replaceChildren();
  paintRace();
  $("challenge").textContent = id
    ? "Active ticket · " + races.find((r) => r.id === id).name
    : "Choose one of the two postmaster tickets to earn a ribbon.";
  const total = source.original.eligible;
  $("stats").textContent =
    "This training seed used " +
    source.updates +
    " updates per learner. Michi finished " +
    source.original.wins +
    " of " +
    total +
    " eligible routes. Koko finished " +
    source.future.wins +
    ". The bars below average all eight seeds.";
}
function paintRace() {
  const a = trial.original[Math.min(clock, trial.original.length - 1)],
    b = trial.future[Math.min(clock, trial.future.length - 1)];
  locate($("race-board"), "michi", a);
  locate($("race-board"), "koko", b);
  const done =
    clock >= Math.max(trial.original.length, trial.future.length) - 1;
  $("single").disabled = $("all").disabled = done;
  $("race-status").textContent =
    "Move " +
    clock +
    " of 6 · Michi at " +
    places[a] +
    ", Koko at " +
    places[b] +
    "." +
    (done ? " Race finished." : "");
  $("race-board").ariaLabel =
    $("race-status").textContent + " Goal " + places[goal] + ".";
  return done;
}
function raceStep() {
  if ($("single").disabled) return;
  clock++;
  if (paintRace()) pauseRace();
  const li = document.createElement("li");
  li.textContent = $("race-status").textContent;
  $("race-log").append(li);
}
function loadRace(id) {
  const r = races.find((r) => r.id === id);
  $("seed").value = "3";
  $("episodes").value = "60";
  $("from").value = r.start;
  $("to").value = r.goal;
  raceSetup(id);
}
function predict(value) {
  if (!activeRace) {
    $("race-reply").textContent = "Load a postmaster ticket first.";
    return;
  }
  if (!$("single").disabled) {
    $("race-reply").textContent =
      "Walk both couriers to the bell before filing their result.";
    return;
  }
  if (value !== trial.outcome) {
    $("race-reply").textContent =
      "Compare each courier’s final square with the guest’s address.";
    return;
  }
  $("race-reply").textContent =
    "Correct. You earned the " +
    races.find((r) => r.id === activeRace).name +
    " ribbon." +
    award(activeRace);
}
function drawChart() {
  for (const size of [20, 60, 120]) {
    const rows = data.records.filter((r) => r.episodes === size);
    const heading = document.createElement("h4");
    heading.textContent = size + " original walks per seed";
    $("chart").append(heading);
    for (const [key, label] of [
      ["original", "Michi"],
      ["future", "Koko"],
    ]) {
      const mean =
        (100 * rows.reduce((s, r) => s + r[key].wins / r[key].eligible, 0)) /
        rows.length;
      const item = document.createElement("div"),
        bar = document.createElement("span"),
        text = document.createElement("strong");
      item.className = "result " + key;
      text.textContent = label + " · " + mean.toFixed(1) + "%";
      bar.style.width = mean + "%";
      item.append(bar, text);
      $("chart").append(item);
    }
  }
}

setupBoard($("map"), true);
setupBoard($("race-board"), false);
$("order").replaceChildren(...orders.map((o) => new Option(o.title, o.id)));
addOptions($("practice-goal"), squares);
addOptions($("from"), squares);
addOptions($("to"), squares);
for (let i = 0; i < 8; i++) $("seed").add(new Option("Seed " + i, i));
loadAwards();
passport();
const first = orders.findIndex((o) => !awards.has(o.id));
start(first < 0 ? 0 : first);
loadRace("bakery");
drawChart();
$("play").disabled = $("lab").disabled = false;
$("order").onchange = () => start($("order").selectedIndex);
$("restart").onclick = () => {
  start(level);
  $("map").focus();
};
$("map").onclick = (event) => {
  const node = event.target.closest("button[data-cell]");
  if (!node || phase !== "walk") return;
  const here = trip.moves.at(-1)?.to ?? trip.start;
  const index = Number(node.dataset.cell),
    a = [0, 1, 2, 3].find((dir) => step(here, dir) === index && here !== index);
  if (a === undefined)
    note("Tap a neighboring open square, or use the direction buttons.");
  else walk(a);
};
$("map").onkeydown = (e) => {
  const a = [
    ["ArrowUp", "w", "W"],
    ["ArrowRight", "d", "D"],
    ["ArrowDown", "s", "S"],
    ["ArrowLeft", "a", "A"],
  ].findIndex((keys) => keys.includes(e.key));
  if (a >= 0) {
    e.preventDefault();
    if (!e.repeat) walk(a);
  }
};
for (const b of document.querySelectorAll("[data-a]"))
  b.onclick = () => walk(Number(b.dataset.a));
for (const b of document.querySelectorAll("[data-outcome]"))
  b.onclick = () => sign(b.dataset.outcome === "1");
for (const b of document.querySelectorAll("[data-score]"))
  b.onclick = () => stamp(Number(b.dataset.score));
$("move-index").onchange = $("practice-goal").onchange = preview;
$("train").onclick = train;
$("next").onclick = () => {
  if (level === orders.length - 1) {
    location.hash = "dojo";
    $("episodes").focus();
  } else {
    start(level + 1);
    $("map").focus();
  }
};
for (const id of ["episodes", "seed", "from", "to"])
  $(id).onchange = () => raceSetup();
for (const b of document.querySelectorAll("[data-race]"))
  b.onclick = () => loadRace(b.dataset.race);
for (const b of document.querySelectorAll("[data-pick]"))
  b.onclick = () => predict(b.dataset.pick);
$("single").onclick = () => {
  pauseRace();
  raceStep();
};
$("all").onclick = () => {
  if (timer !== null) {
    pauseRace();
    return;
  }
  $("all").textContent = "Pause the race";
  timer = setInterval(
    raceStep,
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 200 : 525,
  );
  raceStep();
};
$("reset-race").onclick = () => raceSetup(activeRace);
window.addEventListener("storage", (e) => {
  if (e.key?.startsWith(prefix)) {
    loadAwards();
    passport();
  }
});
