import {
  jobs,
  standard,
  validConfig,
  shift,
  receipt,
} from "./examples/night-watch.mjs";
const $ = (id) => document.getElementById(id);
const titles = [
  "Which signal frees the bridge?",
  "Wire two cats to one bridge",
  "Can waiting for everyone cost time?",
];
const briefs = [
  "Ring to the next event. Watch what Michi is doing when Koko finishes reading. Choose the receipt that makes it safe to cross.",
  "Try a set of wires. Get both cats home in 11 bells. Keep each crossing safe and let unrelated work overlap.",
  "Choose two job lengths, then predict the finish. Earn the clock charm by finding one tie and one earlier finish.",
];
const ranks = [
  "Apprentice · Receipt bell",
  "Dispatcher · Plum lantern",
  "Clock keeper · Moon charm",
];
const xy = { A: [14, 61], B: [52, 61], C: [86, 61], D: [47, 46] };
const labels = {
  M1: "Michi to bridge",
  K0: "Koko reads manifest",
  M2: "Michi to bay",
  K1: "Koko to bridge",
  K2: "Koko to amber",
  M3: "Michi returns",
  M4: "Michi to plum",
};
const key = "miko-night-watch-v1";
const initial = (level) => ({ ...standard, bay: false, gate: level === 0 });
let state = {
  level: 0,
  config: initial(0),
  frame: 0,
  attempted: false,
  cleared: [],
  predictions: [],
  note: "",
  compared: false,
};
try {
  const s = JSON.parse(localStorage.getItem(key));
  if (
    s &&
    [0, 1, 2].includes(s.level) &&
    validConfig(s.config) &&
    Number.isInteger(s.frame) &&
    s.frame >= 0 &&
    s.frame < shift(s.config).length
  ) {
    state = {
      level: s.level,
      config: s.config,
      frame: s.frame,
      attempted: s.attempted === true,
      cleared: [0, 1, 2].filter((i) => s.cleared?.includes?.(i)),
      predictions: ["tie", "faster"].filter((v) =>
        s.predictions?.includes?.(v),
      ),
      note: typeof s.note === "string" ? s.note : "",
      compared: s.compared === true,
    };
  }
} catch {}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}
function award(level) {
  if (!state.cleared.includes(level)) state.cleared.push(level);
}
function start(level) {
  Object.assign(state, {
    level,
    config: level === 2 ? { ...standard } : initial(level),
    frame: 0,
    attempted: false,
    note: "",
    compared: false,
  });
  $("prediction").value = "";
  sync();
  render();
  $("mission").focus({ preventScroll: true });
}
for (const id of ["scan", "cart"]) {
  for (let i = 1; i <= 8; i++)
    $(id).add(new Option(i + " " + (i === 1 ? "bell" : "bells"), i));
}
function sync() {
  for (const id of ["bay", "gate", "barrier"]) $(id).checked = state.config[id];
  for (const id of ["scan", "cart"]) $(id).value = state.config[id];
}
function sentence(f) {
  const lines = [];
  if (f.finished.length)
    lines.push(
      "Finished: " + f.finished.map((id) => labels[id]).join(", ") + ".",
    );
  if (f.started.length)
    lines.push(
      "Started: " + f.started.map((id) => labels[id]).join(", ") + ".",
    );
  if (f.conflict)
    lines.push(
      "Held " +
        labels[f.conflict.job] +
        ". " +
        f.conflict.owner +
        " still holds " +
        f.conflict.tile +
        ".",
    );
  return lines.join(" ");
}
function compare() {
  const c = {
    ...standard,
    scan: Number($("scan").value),
    cart: Number($("cart").value),
  };
  const guess = $("prediction").value;
  if (!guess) {
    state.note = "Choose which shift you think will finish first.";
    render();
    return;
  }
  const direct = shift(c).at(-1).bell,
    group = shift({ ...c, barrier: true }).at(-1).bell;
  const actual = direct === group ? "tie" : "faster";
  Object.assign(state, {
    config: c,
    frame: shift(c).length - 1,
    attempted: true,
    compared: true,
  });
  if (guess === actual) {
    if (!state.predictions.includes(actual)) state.predictions.push(actual);
    if (state.predictions.length === 2) award(2);
    state.note =
      state.predictions.length === 2
        ? "Moon charm earned! You predicted a tie and an earlier finish."
        : "Prediction matched! Try for the other ending. Change how long the manifest takes.";
  } else
    state.note =
      "Look at when Michi can start wheeling the cart. Change your prediction and race again.";
  render();
}
function render() {
  const { level, config, frame, note } = state,
    frames = shift(config),
    f = frames[frame],
    atEnd = frame === frames.length - 1;
  if (level === 0 && atEnd && !f.conflict) award(0);
  $("rank").textContent = ranks[level];
  $("mission").textContent = titles[level];
  $("instructions").textContent = briefs[level];
  for (const b of document.querySelectorAll("[data-level]")) {
    b.setAttribute("aria-pressed", String(Number(b.dataset.level) === level));
    b.dataset.won = state.cleared.includes(Number(b.dataset.level));
  }
  $("switchboard").hidden = level !== 1;
  $("race").hidden = level !== 2;
  $("step").hidden = level !== 0 || atEnd;
  $("choose").hidden = level !== 0 || !f.conflict;
  $("next").hidden =
    level === 2 || !state.cleared.includes(level) || !atEnd || !!f.conflict;
  $("next").textContent =
    level === 0 ? "Go wire the bridge →" : "Race the clocks →";
  $("bell-readout").textContent = "Bell " + f.bell;
  $("lamp").textContent = f.conflict
    ? "Gate held"
    : f.running.length
      ? "On shift"
      : "Both home";
  $("lamp").dataset.alert = !!f.conflict;
  const bridgeJob = jobs.find(
    (j) => f.running.includes(j.id) && (j.from === "B" || j.to === "B"),
  );
  const holder =
    bridgeJob?.cat ||
    Object.keys(f.positions).find((cat) => f.positions[cat] === "B");
  $("bridge-light").textContent = holder ? "B · " + holder : "B · Free";
  $("bridge-light").dataset.held = !!holder;
  for (const [cat, cls] of [
    ["Michi", ".token-m"],
    ["Koko", ".token-k"],
  ]) {
    const el = document.querySelector(cls),
      tile = f.positions[cat],
      running = jobs.find((j) => j.cat === cat && f.running.includes(j.id));
    const [x, y] = xy[tile];
    el.style.left = x + "%";
    el.style.top = y + "%";
    el.classList.toggle("travel", !!running && running.to !== tile);
    el.setAttribute(
      "aria-label",
      cat + " at " + tile + (running ? " · " + running.name : ""),
    );
  }
  const wireLines = [
    ["Michi reaches bay", "Koko enters bridge", config.bay],
    ["Koko reaches amber", "Michi returns", config.gate],
    ["Manifest is read", "Michi leaves bridge", config.barrier],
  ];
  $("wires").innerHTML = wireLines
    .map(
      ([left, right, on]) =>
        '<div class="wire ' +
        (on ? "on" : "off") +
        '"><span>' +
        left +
        '</span><b aria-label="' +
        (on ? "connected" : "open") +
        '">' +
        (on ? "→" : "open") +
        "</b><span>" +
        right +
        "</span></div>",
    )
    .join("");
  $("log").innerHTML =
    "<ol>" +
    frames
      .slice(0, frame + 1)
      .reverse()
      .map(
        (row) =>
          "<li><b>Bell " + row.bell + "</b> · " + sentence(row) + "</li>",
      )
      .join("") +
    "</ol>";
  let message = note || sentence(f);
  if (level === 0 && atEnd && !f.conflict) {
    message =
      "Receipt bell earned! Koko entered after the bay receipt. Both cats arrived at bell " +
      f.bell +
      ".";
  }
  $("notice").textContent = message;
  $("finish-chart").hidden = level !== 2 || !state.compared;
  if (!$("finish-chart").hidden) {
    const group = shift({ ...config, barrier: true }),
      direct = shift({ ...config, barrier: false });
    const start = (r) => r.find((row) => row.started.includes("M2")).bell;
    const ends = [direct.at(-1).bell, group.at(-1).bell];
    $("comparison").textContent =
      "Michi starts the cart at bell " +
      start(direct) +
      " with individual signals and bell " +
      start(group) +
      " with a group bell. Reading takes " +
      config.scan +
      (config.scan === 1 ? " bell." : " bells.") +
      " Both policies wait for the bridge to clear.";
    $("bars").innerHTML = ends
      .map(
        (n, i) =>
          "<div><b>" +
          (i ? "Group bell" : "Individual signals") +
          " · " +
          n +
          ' bells</b><div class="bar ' +
          (i ? "group" : "") +
          '" style="width:' +
          Math.round((100 * n) / Math.max(...ends)) +
          '%"></div></div>',
      )
      .join("");
  }
  $("seals").textContent = "Charms " + state.cleared.length + " / 3";
  persist();
}
$("step").onclick = () => {
  state.frame = Math.min(state.frame + 1, shift(state.config).length - 1);
  state.note = "";
  render();
};
for (const b of document.querySelectorAll("[data-slip]"))
  b.onclick = () => {
    if (b.dataset.slip === "finish") {
      state.config.bay = true;
      state.note =
        "Bay receipt connected. At bell 4 the bridge is still held. Ring for the cart’s arrival.";
      sync();
    } else
      state.note =
        b.dataset.slip === "scan"
          ? "The manifest tells Koko about her parcel. Michi is still wheeling the cart off B."
          : "Starting the cart leaves its back wheels on B. Which receipt confirms the whole cart is in the bay?";
    render();
  };
$("test").onclick = () => {
  for (const id of ["bay", "gate", "barrier"]) state.config[id] = $(id).checked;
  const frames = shift(state.config),
    end = frames.at(-1);
  state.frame = frames.length - 1;
  state.attempted = true;
  if (end.conflict)
    state.note =
      "The spirit held the gate at bell " +
      end.bell +
      ". " +
      sentence(end) +
      " Check the wire for that crossing.";
  else if (end.bell > 11)
    state.note =
      "Both cats are safe in " +
      end.bell +
      " bells. Which wire makes Michi wait for a book she never uses?";
  else {
    award(1);
    state.note =
      "Plum lantern earned! Both cats crossed safely in 11 bells. Michi moved her cart while Koko read.";
  }
  render();
};
$("compare").onclick = compare;
$("next").onclick = () => start(state.level + 1);
$("reset").onclick = () => start(state.level);
for (const b of document.querySelectorAll("[data-level]"))
  b.onclick = () => start(Number(b.dataset.level));
$("save").onclick = () => {
  const blob = new Blob(
    [JSON.stringify(receipt(state.config, state.frame), null, 2)],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "night-watch-log.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
sync();
render();
for (const control of document.querySelectorAll(
  "#floors, #desk-controls, #save",
))
  control.hidden = false;
$("opening")?.remove();
