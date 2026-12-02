import {
  clock,
  morningLines,
  prepare,
  start,
  dispatch,
  replay,
  completes,
} from "./examples/yume/railway.mjs";
const { station, readings } = JSON.parse(
  document.getElementById("station-data").textContent,
);
const $ = (id) => document.getElementById(id);
const badges = {
  festival: "Blossom Lantern",
  fog: "Silver Reed",
  moth: "Clock Moth",
};
const key = (id) => "miko.yume.v1." + id;
let shift, board, selected, nightWork, state, receipt, awake;
const earned = new Map();
function readBadges() {
  for (const s of station.shifts) {
    try {
      const saved = JSON.parse(localStorage.getItem(key(s.id)));
      if (replay(station, s, saved)) earned.set(s.id, saved);
    } catch {}
  }
  $("album").textContent =
    "My station stamps · " +
    (earned.size
      ? [...earned.keys()].map((k) => badges[k]).join(" · ")
      : "0 of 3");
}
function saveBadge() {
  if (!replay(station, shift, receipt)) return;
  earned.set(shift.id, receipt);
  let persisted = true;
  try {
    localStorage.setItem(key(shift.id), JSON.stringify(receipt));
  } catch {
    persisted = false;
  }
  readBadges();
  if (earned.size === station.shifts.length) {
    try {
      localStorage.setItem("miko.yume.v1.complete", "true");
    } catch {}
  }
  return persisted;
}
function counters() {
  $("night-work").textContent = nightWork;
  $("day-work").textContent = state.day;
  $("all-work").textContent = nightWork + state.day;
  $("notes").replaceChildren();
  for (const [line, note] of Object.entries(state.notes)) {
    const p = document.createElement("p");
    p.textContent =
      station.lines[line].name +
      " · " +
      note.arrivals
        .map((t, i) => station.lines[line].stops[i] + " " + clock(t))
        .join(" → ");
    $("notes").append(p);
  }
  if (!$("notes").childElementCount)
    $("notes").textContent =
      "Blank board. Koko can still calculate from the depot.";
}
function reset() {
  shift = station.shifts.find((s) => s.id === $("shift").value);
  awake = false;
  board = null;
  selected = null;
  state = start(station.lines, "none").state;
  nightWork = 0;
  $("shift-name").textContent = shift.name;
  $("forecast").textContent = shift.forecast;
  $("mission").textContent = shift.goal;
  $("night").hidden = false;
  $("day").hidden = true;
  $("finish").hidden = true;
  $("bell").disabled = true;
  $("preview").textContent = "Pick a board to preview the night’s work.";
  $("feedback").textContent = "";
  $("book").open = false;
  document
    .querySelectorAll("[data-board]")
    .forEach((b) => b.setAttribute("aria-pressed", "false"));
  counters();
  readBadges();
}
function setBoard(choice) {
  board = choice;
  const p = prepare(station.lines, choice);
  $("preview").textContent = p.work
    ? "Michi will write " +
      p.notes[choice].arrivals.map(clock).join(" → ") +
      " for four additions."
    : "Michi will sleep. No arrivals will be prepared.";
  document
    .querySelectorAll("[data-board]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.board === choice)),
    );
  $("bell").disabled = false;
}
function platformMap() {
  const lines = morningLines(station.lines, shift);
  $("platforms").replaceChildren();
  for (const [id, line] of Object.entries(lines)) {
    const row = document.createElement("div"),
      title = document.createElement("h4"),
      track = document.createElement("div");
    row.className = "line " + id;
    track.className = "tracks";
    title.textContent =
      (id === "plum" ? "✿ " : "♧ ") +
      line.name +
      " · leaves " +
      clock(line.origin);
    row.append(title, track);
    line.stops.forEach((name, i) => {
      const b = document.createElement("button"),
        small = document.createElement("small");
      b.dataset.line = id;
      b.dataset.stop = i + 1;
      b.append(name);
      small.textContent = "+" + line.legs[i] + " min";
      b.append(small);
      b.setAttribute("aria-pressed", "false");
      track.append(b);
    });
    $("platforms").append(row);
  }
}
function choosePlatform(b) {
  selected = { line: b.dataset.line, stop: Number(b.dataset.stop) };
  for (const target of $("platforms").querySelectorAll("button")) {
    target.setAttribute("aria-pressed", String(target === b));
    target.querySelector(".cat")?.remove();
  }
  const cat = document.createElement("span");
  cat.className = "cat";
  cat.textContent = "🐈 ";
  cat.setAttribute("aria-hidden", "true");
  b.prepend(cat);
  $("platform-choice").textContent =
    "Koko is at " +
    station.lines[selected.line].stops[selected.stop - 1] +
    ". Choose a method to issue the ticket.";
  $("methods")
    .querySelectorAll("button")
    .forEach((el) => (el.disabled = false));
}
function nextOrder() {
  const [guest, id, stop] = shift.guests[state.served];
  $("order").textContent =
    guest +
    " asks for " +
    station.lines[id].stops[stop - 1] +
    " on the " +
    station.lines[id].name +
    ".";
  selected = null;
  $("platform-choice").textContent = "Choose a stop for " + guest + ".";
  $("platforms")
    .querySelectorAll("button")
    .forEach((b) => {
      b.setAttribute("aria-pressed", "false");
      b.querySelector(".cat")?.remove();
    });
  $("methods")
    .querySelectorAll("button")
    .forEach((b) => (b.disabled = true));
}
function dawn() {
  if (board === null || awake) return;
  awake = true;
  const initialized = start(station.lines, board);
  state = initialized.state;
  nightWork = initialized.night;
  receipt = { board, steps: [] };
  $("night").hidden = true;
  $("day").hidden = false;
  $("notice").textContent = shift.change
    ? "Clock moth notice · Mill → Bathhouse now takes 11 minutes. The night board used 5."
    : "Dawn notice · All journey legs match last night’s timetable.";
  platformMap();
  nextOrder();
  counters();
  $("order").focus();
}
function issue(method) {
  if (!selected || !awake || state.served === shift.guests.length) return;
  const step = { ...selected, method };
  receipt.steps.push(step);
  const out = dispatch(station, shift, state, step);
  const [, target, destination] = shift.guests[state.served];
  state = out;
  const r = out.result;
  if (!r)
    $("feedback").textContent =
      "There is no saved time for that stop. Add from the depot or check and build a board.";
  else {
    const arithmetic =
      method === "check"
        ? "Checked " + r.reused + " matching legs and added " + r.work + "."
        : method === "walk"
          ? "Added " + r.work + " legs from the depot."
          : "Copied a saved time with zero additions.";
    const place = station.lines[step.line].stops[step.stop - 1];
    if (out.correct)
      $("feedback").textContent =
        out.guest +
        " caught the train at " +
        place +
        " · " +
        clock(r.minute) +
        ". " +
        arithmetic;
    else if (step.line !== target || step.stop !== destination)
      $("feedback").textContent =
        "That ticket is for " +
        place +
        ". " +
        out.guest +
        " is waiting for " +
        station.lines[target].stops[destination - 1] +
        ". " +
        arithmetic;
    else
      $("feedback").textContent =
        "The clock moth returns the " +
        clock(r.minute) +
        " ticket. The changed leg makes it stale. Check the board against the live track. " +
        arithmetic;
  }
  counters();
  if (!out.correct) return;
  if (state.served < shift.guests.length) {
    nextOrder();
    $("order").focus();
    return;
  }
  $("finish").hidden = false;
  $("order").textContent = "Every guest has a correct ticket.";
  $("order-help").hidden = true;
  $("platform-choice").textContent = "";
  $("platforms")
    .querySelectorAll("button")
    .forEach((b) => (b.disabled = true));
  $("methods")
    .querySelectorAll("button")
    .forEach((b) => (b.disabled = true));
  const won = completes(shift.id, nightWork, state.day);
  $("prize").textContent = won
    ? badges[shift.id] + " stamp earned!"
    : "Guests served · another shift for the stamp?";
  const raw = shift.guests.reduce((total, g) => total + g[2], 0);
  $("comparison").textContent =
    "Starting fresh for every guest would take " +
    raw +
    " additions during service. Your shift used " +
    nightWork +
    " at night and " +
    state.day +
    " during service. " +
    (won ? shift.goal : "Stamp goal · " + shift.goal);
  if (won && !saveBadge())
    $("comparison").textContent +=
      " This stamp lasts for this visit because browser storage is unavailable.";
  $("prize").focus();
}
function initializeShift(id) {
  $("shift").value = id;
  $("order-help").hidden = false;
  reset();
}
for (const s of station.shifts) $("shift").add(new Option(s.name, s.id));
$("shift").onchange = () => initializeShift($("shift").value);
$("boards").onclick = (e) => {
  const b = e.target.closest("[data-board]");
  if (b) setBoard(b.dataset.board);
};
$("bell").onclick = dawn;
$("platforms").onclick = (e) => {
  const b = e.target.closest("[data-line]");
  if (b) choosePlatform(b);
};
$("methods").onclick = (e) => {
  const b = e.target.closest("[data-method]");
  if (b) issue(b.dataset.method);
};
$("retry").onclick = () => initializeShift(shift.id);
$("next").onclick = () =>
  initializeShift(
    station.shifts[(station.shifts.indexOf(shift) + 1) % station.shifts.length]
      .id,
  );
for (const [i, row] of readings.entries())
  $("guest").add(
    new Option(
      station.shifts.find((s) => s.id === row.shift).name + " · " + row.guest,
      i,
    ),
  );
function showReader() {
  const row = readings[Number($("guest").value)],
    r = row.readings[$("mode").value];
  $("question").textContent = row.question;
  $("context").textContent = r.context;
  $("span").textContent = "“" + r.span + "”";
  $("expected").textContent = row.expected;
  $("verdict").textContent = "";
}
$("guest").onchange = showReader;
$("mode").onchange = showReader;
$("lab").onclick = (e) => {
  const b = e.target.closest("[data-vote]");
  if (!b) return;
  const row = readings[Number($("guest").value)],
    r = row.readings[$("mode").value];
  $("verdict").textContent =
    ((b.dataset.vote === "yes") === r.supportedTime
      ? "Correct. "
      : "Try again. ") +
    (r.supportedTime
      ? "The selected passage carries the live arrival, " + row.expected + "."
      : "The reader selected “" +
        r.span +
        "”. The current arrival is " +
        row.expected +
        ". Check the passage and its revision.");
};
window.addEventListener("storage", (e) => {
  if (!e.key || e.key.startsWith("miko.yume.")) {
    earned.clear();
    readBadges();
  }
});
initializeShift(station.shifts[0].id);
showReader();
$("controls").disabled = false;
$("lab").disabled = false;
