import {
  models,
  shelves,
  width,
  height,
  start,
  stands,
  gates,
  floors,
  neighbors,
  pathTo,
  mission,
  judge,
  percent,
  probability,
  horizon,
} from "./examples/sunadokei/keep.mjs";
const data = JSON.parse(document.getElementById("keep-data").textContent),
  $ = (id) => document.getElementById(id);
const key = "miko.sunadokei.v1.",
  earned = new Set(),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
let index = 0,
  round = 0,
  cell = start,
  seen = new Set(),
  cleared = false,
  walkId = 0,
  quest;
const keeperCell = 13;
const walls = () => [...floors[index].walls, keeperCell];
const option = (v, label) => new Option(label, v);
function saved() {
  for (const f of floors) {
    try {
      if (JSON.parse(localStorage.getItem(key + f.id)) === true)
        earned.add(f.id);
    } catch {}
  }
}
function unlocked(i) {
  return i === 0 || floors.slice(0, i).every((f) => earned.has(f.id));
}
function passport() {
  for (const [i, f] of floors.entries()) {
    const o = $("floor").options[i];
    o.disabled = !unlocked(i);
    o.textContent =
      i +
      1 +
      ". " +
      f.name +
      (earned.has(f.id) ? " ✓" : o.disabled ? " · locked" : "");
  }
  $("treasures").textContent =
    earned.size +
    " / 4 charms" +
    (earned.size
      ? " · " +
        floors
          .filter((f) => earned.has(f.id))
          .map((f) => f.gift)
          .join(", ")
      : "");
}
function say(text, kind = "") {
  const note = $("keeper-note");
  note.textContent = text;
  note.dataset.kind = kind;
}
function actor(el, to) {
  el.style.left = (((to % width) + 0.5) / width) * 100 + "%";
  el.style.top = ((Math.floor(to / width) + 0.5) / height) * 100 + "%";
}
function position(to) {
  actor($("companion"), cell);
  cell = to;
  actor($("cat"), cell);
  $("board").dataset.position = cell;
}
function routeButton(type, num, label) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.cell = String(num);
  b.textContent = label;
  b.className = type;
  return b;
}
function paintRoom() {
  const f = floors[index];
  $("squares").replaceChildren();
  for (let i = 0; i < width * height; i++) {
    const s = stands.indexOf(i),
      g = gates.indexOf(i),
      wall = walls().includes(i),
      n = document.createElement(wall ? "div" : "button");
    n.className =
      "tile" +
      (i === keeperCell
        ? " guardian"
        : wall
          ? " wall"
          : s >= 0
            ? " stand"
            : g >= 0
              ? " gate"
              : "");
    if (wall) {
      if (i === keeperCell) {
        n.setAttribute("role", "img");
        n.setAttribute("aria-label", f.guardian);
        n.textContent = ["🐭", "🏮", "🦝", "🦝"][index];
      } else n.setAttribute("aria-hidden", "true");
    } else {
      n.type = "button";
      n.dataset.cell = i;
      n.tabIndex = -1;
      n.setAttribute(
        "aria-label",
        s >= 0
          ? "Walk to " + f.stands[s]
          : g >= 0
            ? "Enter gate " + f.gates[g]
            : "Walk to tile " + (i + 1),
      );
      if (s >= 0 || g >= 0) {
        const sign = document.createElement("span");
        sign.className = "glyph";
        sign.textContent = s >= 0 ? ["A", "B"][s] : g + 1;
        n.append(sign);
      }
    }
    $("squares").append(n);
  }
  $("clue-buttons").replaceChildren(
    ...stands.map((v, i) =>
      routeButton("clue-link", v, ["A", "B"][i] + " · " + f.stands[i]),
    ),
  );
  $("gate-buttons").replaceChildren(
    ...gates.map((v, i) =>
      routeButton("gate-link", v, i + 1 + " · " + f.gates[i]),
    ),
  );
  const dial = $("dial");
  dial.replaceChildren();
  if (index === 2) {
    dial.add(option("runs", "One vote per run"));
    dial.add(option("tasks", "One vote per task"));
  }
  if (index === 3) {
    dial.add(option("0.5", "50% predicted success"));
    dial.add(option("0.8", "80% predicted success"));
  }
  $("dial-wrap").hidden = quest.dial === null;
}
function begin(i, nextRound = 0) {
  walkId++;
  index = i;
  round = nextRound;
  quest = mission(index, round, data);
  seen = new Set();
  cleared = false;
  $("skill").textContent = [
    "Distinguish human task duration from agent running time.",
    "Measure a success rate from attempts and outcomes.",
    "Compare pooled runs with an equal vote for each task.",
    "Read a task horizon at a stated reliability threshold.",
  ][index];
  $("floor").value = index;
  $("floor-title").textContent = index + 1 + " · " + floors[index].name;
  $("goal").textContent = quest.goal;
  $("award").hidden = true;
  $("again").hidden = true;
  $("next").hidden = true;
  $("clue-book").replaceChildren();
  $("cat").classList.remove("moving");
  paintRoom();
  $("board").dataset.won = "false";
  cell = start - 1;
  position(start);
  passport();
  say(
    floors[index].guardian +
      " guards the stairs. Walk to a lantern to pick up a clue.",
  );
}
function visit() {
  if (cleared) return;
  const s = stands.indexOf(cell),
    g = gates.indexOf(cell),
    f = floors[index];
  if (s >= 0) {
    if (!seen.has(s)) {
      seen.add(s);
      const item = document.createElement("li");
      item.textContent = f.stands[s] + " · " + quest.clues[s];
      $("clue-book").append(item);
    }
    $("squares").querySelector('[data-cell="' + cell + '"]').dataset.visited =
      "true";
    $("clue-buttons").children[s].classList.add("visited");
    say(quest.clues[s]);
    return;
  }
  if (g < 0) return;
  const result = judge(quest, g, $("dial").value, seen);
  say(result.message, result.ok ? "win" : "wrong");
  if (!result.ok) return;
  cleared = true;
  $("board").dataset.won = "true";
  $("next").hidden = false;
  $("again").hidden = false;
  $("award").hidden = false;
  if (index === 3 && round === 0) {
    $("award").textContent =
      "First moon seal lit. The keeper raises the required reliability.";
    $("next").textContent = "Challenge the 80% seal →";
    return;
  }
  earned.add(f.id);
  let persisted = true;
  try {
    localStorage.setItem(key + f.id, "true");
  } catch {
    persisted = false;
  }
  $("award").textContent =
    f.guardian +
    " bows. You earned the " +
    f.gift +
    "!" +
    (persisted ? "" : " This charm lasts for this visit.");
  passport();
  $("next").textContent =
    index === floors.length - 1
      ? "Enter the curve observatory →"
      : "Climb the next stair ↑";
}
async function walk(to) {
  if (cleared) return;
  const route = pathTo(cell, to, walls());
  if (!route) return;
  const ticket = ++walkId;
  $("cat").classList.add("moving");
  for (const next of route) {
    if (ticket !== walkId) return;
    position(next);
    if (!reduced.matches)
      await new Promise((resolve) => setTimeout(resolve, 95));
  }
  if (ticket === walkId) {
    $("cat").classList.remove("moving");
    visit();
  }
}
function travel(event) {
  const b = event.target.closest("button[data-cell]");
  if (b) walk(Number(b.dataset.cell));
}
$("squares").onclick = travel;
$("clue-buttons").onclick = travel;
$("gate-buttons").onclick = travel;
const directions = {
  ArrowLeft: -1,
  a: -1,
  ArrowRight: 1,
  d: 1,
  ArrowUp: -width,
  w: -width,
  ArrowDown: width,
  s: width,
};
$("board").addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (Object.hasOwn(directions, e.key)) {
    e.preventDefault();
    if (cleared) return;
    walkId++;
    $("cat").classList.remove("moving");
    const next = cell + directions[e.key];
    if (neighbors(cell, walls()).includes(next)) {
      position(next);
      visit();
    } else
      say(
        "A gear or wall blocks this step. Try the next tile along the aisle.",
      );
  } else if ((e.key === "Enter" || e.key === " ") && e.target === $("board")) {
    e.preventDefault();
    visit();
  }
});
$("floor").onchange = () => {
  const n = Number($("floor").value);
  if (unlocked(n)) begin(n);
};
$("again").onclick = () => begin(index);
$("next").onclick = () => {
  if (index === 3 && round === 1) {
    location.hash = "observatory";
    $("model").focus();
    return;
  }
  if (index === 3) begin(index, 1);
  else begin(index + 1);
  $("board").focus();
};
for (const [i, f] of floors.entries()) $("floor").add(option(i, f.name));
$("floor").remove(0);
const companion = document.createElement("div");
companion.className = "actor pal";
companion.id = "companion";
companion.setAttribute("aria-hidden", "true");
$("board").insertBefore(companion, $("cat"));
$("cat").className = "actor";
saved();
const next = floors.findIndex((f) => !earned.has(f.id));
begin(
  next < 0 ? 0 : floors.findIndex((f, i) => !earned.has(f.id) && unlocked(i)),
);
$("play").disabled = false;
window.addEventListener("storage", (event) => {
  if (!event.key || event.key.startsWith(key)) {
    earned.clear();
    saved();
    if (!unlocked(index)) begin(0);
    else passport();
  }
});
function drawPlot(curve, p, minutes) {
  const canvas = $("plot"),
    dpr = window.devicePixelRatio || 1,
    W = canvas.clientWidth,
    H = canvas.clientHeight;
  if (!W || !H) return;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  const l = 39,
    r = W - 20,
    t = 15,
    b = H - 28,
    x = (n) => l + ((r - l) * Math.log2(n)) / 10,
    y = (n) => b - (b - t) * n;
  ctx.font = "12px system-ui";
  ctx.lineWidth = 1;
  ctx.textAlign = "right";
  ctx.fillStyle = "#435c58";
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    ctx.strokeStyle = "#e2d6bc";
    ctx.beginPath();
    ctx.moveTo(l, y(v));
    ctx.lineTo(r, y(v));
    ctx.stroke();
    ctx.fillText(v * 100 + "%", l - 3, y(v) + 4);
  }
  ctx.textAlign = "center";
  for (const m of [1, 4, 16, 64, 256, 1024])
    ctx.fillText(String(m), x(m), b + 18);
  ctx.strokeStyle = "#21635a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k <= 120; k++) {
    const m = 2 ** (k / 12);
    if (k) ctx.lineTo(x(m), y(probability(curve, m)));
    else ctx.moveTo(x(m), y(probability(curve, m)));
  }
  ctx.stroke();
  const h = horizon(curve, p);
  ctx.strokeStyle = "#844864";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(l, y(p));
  ctx.lineTo(x(h), y(p));
  ctx.lineTo(x(h), b);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [m, v, color] of [
    [h, p, "#844864"],
    [minutes, probability(curve, minutes), "#9b6014"],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x(m), y(v), 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
function lab() {
  const model = $("model").value,
    m = data.models[model],
    target = Number($("target").value),
    minutes = 2 ** Number($("duration").value),
    cut = horizon(m.curve, target);
  $("crossing").textContent =
    percent(target) +
    " crossing · " +
    cut.toFixed(1) +
    " human-minutes in this classroom fit.";
  $("estimate").textContent =
    minutes.toFixed(1) +
    " human-minutes → " +
    percent(probability(m.curve, minutes)) +
    " predicted success. This duration is " +
    (minutes <= cut ? "within" : "beyond") +
    " the selected horizon.";
  $("plot").setAttribute(
    "aria-label",
    model +
      " fitted curve. " +
      $("crossing").textContent +
      " " +
      $("estimate").textContent,
  );
  drawPlot(m.curve, target, minutes);
  $("table-label").textContent =
    model +
    " · " +
    ($("weight").value === "tasks" ? "one vote per task" : "one vote per run");
  $("rows").replaceChildren(
    ...m.bins.map((row, i) => {
      const tr = document.createElement("tr");
      for (const [j, value] of [
        shelves[i],
        row.tasks,
        row.successes + " / " + row.runs,
        percent(
          $("weight").value === "tasks"
            ? row.equalTaskSuccess
            : row.successes / row.runs,
        ),
      ].entries()) {
        const td = document.createElement(j === 0 ? "th" : "td");
        if (!j) td.scope = "row";
        td.textContent = value;
        tr.append(td);
      }
      return tr;
    }),
  );
}
for (const m of models) $("model").add(option(m, m));
$("model").value = models[1];
$("model").onchange = lab;
$("target").onchange = lab;
$("weight").onchange = lab;
$("duration").oninput = lab;
$("lab-controls").disabled = false;
lab();
new ResizeObserver(() => {
  const m = data.models[$("model").value];
  drawPlot(
    m.curve,
    Number($("target").value),
    2 ** Number($("duration").value),
  );
}).observe($("plot"));

const tickets = [
  { who: "Michi", minutes: 32, target: 0.5 },
  { who: "Koko", minutes: 32, target: 0.8 },
  { who: "The tanuki", minutes: 4, target: 0.5 },
];
const reviewKey = "miko.sunadokei.review.v1.",
  stamped = new Set(),
  pins = new Map();
let guest = 0;
function syncReviews() {
  for (const [i] of tickets.entries()) {
    try {
      if (JSON.parse(localStorage.getItem(reviewKey + i)) === true)
        stamped.add(i);
    } catch {}
  }
  $("review-progress").textContent =
    "Review seals · " + stamped.size + " / " + tickets.length;
}
function openTicket(i) {
  guest = i;
  pins.clear();
  $("pins").replaceChildren();
  const t = tickets[i];
  $("review-order").textContent =
    t.who +
    " has a " +
    t.minutes +
    " human-minute task and needs at least " +
    percent(t.target) +
    " predicted success. Which agents clear that target in this classroom fit?";
  $("review-note").textContent = "Collect both curve readings for this order.";
  $("review-next").hidden = true;
  syncReviews();
}
$("set-ticket").onclick = () => {
  const t = tickets[guest];
  $("target").value = String(t.target);
  $("duration").value = String(Math.log2(t.minutes));
  lab();
  $("review-note").textContent =
    "Dials set. Pin this agent’s reading, then change the agent and pin the other.";
};
$("pin").onclick = () => {
  const t = tickets[guest];
  if (
    Number($("target").value) !== t.target ||
    2 ** Number($("duration").value) !== t.minutes
  ) {
    $("review-note").textContent =
      "This reading has a different duration or target. Set the guest’s dials first.";
    return;
  }
  const name = $("model").value;
  pins.set(name, probability(data.models[name].curve, t.minutes));
  $("pins").replaceChildren(
    ...models
      .filter((n) => pins.has(n))
      .map((n) => {
        const li = document.createElement("li");
        li.textContent =
          n +
          " · " +
          percent(pins.get(n)) +
          " at " +
          t.minutes +
          " minutes, target " +
          percent(t.target) +
          ".";
        return li;
      }),
  );
  $("review-note").textContent =
    pins.size === 2
      ? "Both readings are on the desk. Choose which curves clear the target."
      : "The first reading is pinned. Switch agents to collect the other one.";
};
$("review-choices").onclick = (e) => {
  const b = e.target.closest("button[data-pick]");
  if (!b) return;
  if (pins.size !== 2) {
    $("review-note").textContent =
      "Pin both agents at this guest’s settings before deciding.";
    return;
  }
  const t = tickets[guest],
    answer = models.reduce(
      (mask, n, i) => mask + (pins.get(n) >= t.target ? 2 ** i : 0),
      0,
    );
  if (Number(b.dataset.pick) !== answer) {
    $("review-note").textContent =
      "Compare each pinned percentage with " +
      percent(t.target) +
      ". Include every curve at or above the target.";
    return;
  }
  stamped.add(guest);
  let persisted = true;
  try {
    localStorage.setItem(reviewKey + guest, "true");
  } catch {
    persisted = false;
  }
  $("review-note").textContent =
    "Review seal earned. " +
    t.who +
    " can use this fitted comparison to decide which attempts need review. A single task may still fail." +
    (persisted ? "" : " Your seal lasts for this visit.");
  syncReviews();
  $("review-next").hidden = false;
  $("review-next").textContent =
    stamped.size === tickets.length
      ? "Replay the guest orders"
      : "Next guest →";
};
$("review-next").onclick = () => {
  const i = tickets.findIndex((_, i) => !stamped.has(i));
  openTicket(i < 0 ? 0 : i);
};
window.addEventListener("storage", (e) => {
  if (!e.key || e.key.startsWith(reviewKey)) {
    stamped.clear();
    syncReviews();
  }
});
syncReviews();
const missing = tickets.findIndex((_, i) => !stamped.has(i));
openTicket(missing < 0 ? 0 : missing);
