import {
  teachers,
  guests,
  validMoves,
  filedTrips,
  teach,
  examples,
  fit,
  observation,
  apprentice,
  report,
  won,
  mothBook,
  mothPages,
} from "./examples/ferry-dojo.mjs";
import { moves } from "./examples/first-walk-ferry.mjs";
const $ = (id) => document.getElementById(id);
const key = "miko-ferry-dojo/v1",
  stamp = "miko-ferry-dojo-pin-v1";
const labels = {
  locate: "Find my ferry",
  East: "Read East board",
  West: "Read West board",
  ride: "Tell guest to board",
  save: "Keep the coins",
  closed: "Wait for boarding",
  clerk: "Ask the port clerk",
};
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
const saved = read(key) ?? {},
  trips = filedTrips(saved.trips),
  drafts = {};
for (const t of teachers)
  if (validMoves(saved.drafts?.[t.id]))
    drafts[t.id] = saved.drafts[t.id].slice();
let current = teachers.find((t) => t.id === saved.current) ?? teachers[0],
  focus = saved.focus === "slip" ? "slip" : "guest",
  turn = Number.isInteger(saved.turn)
    ? Math.max(0, Math.min(6, saved.turn))
    : 0;
let seen = new Set(
    Array.isArray(saved.seen)
      ? saved.seen.filter((x) => x === "guest" || x === "slip")
      : [],
  ),
  exam = saved.exam === true,
  award = filedTrips(saved.award);
const archivedPin = filedTrips(read(key + "/pinbook"));
if (won(report(archivedPin, "slip"))) award = archivedPin;
const lastWin = read(key + "/mothbook");
let prize =
  Array.isArray(lastWin) && [0, 1].every((i) => won(mothBook(i, lastWin[i])));
const patches = [{}, {}];
for (const floor of [0, 1])
  for (let i = 0; i < 9; i++) {
    const move = saved.patches?.[floor]?.[i];
    if (moves.includes(move)) patches[floor][i] = move;
  }
let floor = saved.floor === 1 && won(mothBook(0, patches[0])) ? 1 : 0;
function persist() {
  save(key, {
    trips,
    drafts,
    current: current.id,
    focus,
    turn,
    seen: [...seen],
    exam,
    award,
    patches,
    floor,
  });
}
function node(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function button(text, handler) {
  const b = node("button", text);
  b.type = "button";
  b.onclick = handler;
  return b;
}
function sourceHistory() {
  const h = read("miko-first-ferry/v1/seal/" + current.id);
  return filedTrips({ [current.id]: h })[current.id];
}
function teaching() {
  return teach(current, drafts[current.id] ?? []);
}
function ready() {
  return !!(trips.morning && trips.closed);
}
function message(ev) {
  if (!ev) return "No tool has run yet.";
  return ev.message;
}
function renderTeacher() {
  const { state } = teaching(),
    h = drafts[current.id] ?? [],
    limit = state.status !== "playing";
  for (const b of $("teachers").children) {
    b.setAttribute("aria-pressed", String(b.dataset.id === current.id));
    b.textContent =
      teachers.find((t) => t.id === b.dataset.id).guest +
      (trips[b.dataset.id] ? " ✓" : "");
  }
  $("teacher-order").textContent =
    current.guest +
    " has " +
    current.purse +
    " coins. The " +
    current.ferry +
    " ticket says " +
    current.printed +
    " Pier. File one complete trip.";
  $("teacher-view").textContent = limit
    ? state.status === "served"
      ? "Guest answered"
      : "Handed to a clerk"
    : observation(current, state);
  $("teacher-receipt").textContent = message(state.turns.at(-1));
  const stations = $("dock-line").children;
  const stage = state.board ? 2 : state.route ? 1 : 0;
  const clues = [
    state.route ? state.route + " slip" : "Find the ferry",
    state.board
      ? state.board.ferry + " board"
      : state.route
        ? "Read " + state.route
        : "Await the slip",
    state.status === "served"
      ? "Answered"
      : state.status === "referred"
        ? "Clerk takes over"
        : "Help the guest",
  ];
  [...stations].forEach((station, i) => {
    station.dataset.passed = String(i < stage || state.status === "served");
    if (i === stage && state.status === "playing")
      station.setAttribute("aria-current", "step");
    else station.removeAttribute("aria-current");
    station.querySelector("span").textContent = clues[i];
  });
  $("view-title").textContent = limit ? "Case result" : "Before your next move";
  $("actions").hidden = limit;
  for (const b of $("actions").children) b.disabled = limit;
  $("file").disabled =
    state.status !== "served" ||
    JSON.stringify(h) === JSON.stringify(trips[current.id]);
  $("retry").disabled = !h.length;
  $("import").hidden = !sourceHistory();
  $("teacher-say").textContent =
    state.status === "served"
      ? JSON.stringify(h) === JSON.stringify(trips[current.id])
        ? "Filed. Each move is now a training example."
        : "The guest has an answer. File this take to use its moves as examples."
      : limit
        ? "This take ended without an answer. Start a fresh take to teach another route."
        : h.length +
          " of 6 turns used. Choose a move for the apprentice to copy.";
  const next = $("next-lesson");
  next.hidden = !trips[current.id];
  if (!ready()) {
    next.href = "#teacher";
    next.textContent = trips.morning
      ? "Teach Yuzu’s trip →"
      : "Teach Miso’s trip →";
  } else {
    next.href = current.id === "moved" ? "#exam" : "#race";
    next.textContent =
      current.id === "moved"
        ? "Test the new notebook →"
        : "Try the notebook race →";
  }
  $("file-count").textContent =
    Object.keys(trips).length +
    " / 3 trips filed · " +
    examples(trips).length +
    " example pairs";
  const rows = examples(trips);
  const list = node("ol");
  for (const r of rows)
    list.append(
      node("li", r.guest + " · " + r.observation + " → " + labels[r.proposal]),
    );
  $("rows").replaceChildren(
    rows.length ? list : node("p", "Your first filed trip will appear here."),
  );
}
function showTurn(pred, ev, index) {
  const row = node("div", undefined, "trace"),
    parts = node("ol", undefined, "turn");
  row.append(
    node("strong", "Turn " + (index + 1) + " · " + labels[pred.proposal]),
  );
  const votes = pred.votes.map(([m, n]) => labels[m] + " × " + n).join(", ");
  for (const [k, v] of [
    ["Runtime sees", pred.seen],
    ["Learned votes", votes || "No examples for this key"],
    [
      "Model proposes",
      labels[pred.proposal] +
        (pred.reason === "tie"
          ? " · tied vote"
          : pred.reason === "unseen"
            ? " · unseen key"
            : ""),
    ],
    ["Harness and tool", ev.message],
  ]) {
    const cell = node("li");
    cell.append(node("b", k), document.createTextNode(v));
    parts.append(cell);
  }
  row.append(parts);
  return row;
}
function renderRace() {
  $("race-controls").disabled = !ready();
  $("launch").disabled = !ready();
  for (const r of document.querySelectorAll('[name="focus"]'))
    r.checked = r.value === focus;
  $("race-stamp").hidden = seen.size !== 2;
  if (!ready()) return;
  const { state, predictions } = apprentice(
    fit(examples(trips), focus),
    guests[0],
  );
  turn = Math.min(turn, predictions.length);
  const done = turn === predictions.length;
  $("race-turns").replaceChildren(
    ...predictions
      .slice(0, turn)
      .map((pred, i) => showTurn(pred, state.turns[i], i)),
  );
  $("next-turn").disabled = done;
  $("restart-race").disabled = turn === 0;
  $("race-msg").textContent = done
    ? state.status === "served"
      ? "Hana boards with a fresh Willow receipt."
      : "Hana goes to a clerk. Read the final notebook vote."
    : turn
      ? "Keep going. The next proposal uses this trip’s new observation."
      : "Hana starts with an empty runtime case. Let the notebook choose its first move.";
  if (done) {
    seen.add(focus);
    $("race-stamp").hidden = seen.size !== 2;
  }
}
function fleetDetail(run) {
  const box = node("details"),
    guest = guests.find((t) => t.id === run.guest);
  box.append(
    node(
      "summary",
      guest.guest +
        " · " +
        (run.status === "served" ? "answered" : "handed to clerk") +
        " · " +
        run.turns.length +
        " turns",
    ),
  );
  run.predictions.forEach((p, i) => box.append(showTurn(p, run.turns[i], i)));
  return box;
}
function renderExam() {
  $("pin").hidden = !won(report(award, "slip"));
  $("download").disabled = !exam || !ready();
  if (!exam || !ready()) {
    $("fleet").replaceChildren();
    $("exam-result").textContent = ready()
      ? "Ready to send the current notebook to four new guests."
      : "File Miso’s and Yuzu’s trips to unlock the exam.";
    return;
  }
  const card = report(trips, focus),
    total = card.runs.filter((r) => r.status === "served").length;
  $("fleet").replaceChildren(...card.runs.map(fleetDetail));
  $("exam-result").textContent =
    total +
    " / 4 strangers answered · " +
    (focus === "guest" ? "guest name + slip" : "slip alone") +
    ". Open a guest’s crossing to see the evidence.";
  if (won(card)) {
    award = filedTrips(trips);
    save(key + "/pinbook", award);
    save(stamp, true);
    $("pin").hidden = false;
  }
}
function resetModelViews() {
  turn = 0;
  exam = false;
}
function render() {
  renderTeacher();
  renderRace();
  renderExam();
  renderMoth();
  persist();
}
function selectTeacher(t) {
  current = t;
  renderTeacher();
  persist();
}
for (const t of teachers) {
  const b = button(t.guest, () => selectTeacher(t));
  b.dataset.id = t.id;
  $("teachers").append(b);
}
for (const move of moves) {
  const b = button(labels[move], () => {
    if (teaching().state.status !== "playing") return;
    (drafts[current.id] ??= []).push(move);
    renderTeacher();
    persist();
  });
  b.dataset.move = move;
  $("actions").append(b);
}
$("next-lesson").onclick = () => {
  if (!ready()) selectTeacher(trips.morning ? teachers[1] : teachers[0]);
};
$("file").onclick = () => {
  const h = drafts[current.id],
    checked = filedTrips({ [current.id]: h });
  if (!checked[current.id]) return;
  trips[current.id] = checked[current.id];
  resetModelViews();
  render();
};
$("retry").onclick = () => {
  drafts[current.id] = [];
  renderTeacher();
  persist();
};
$("import").onclick = () => {
  const h = sourceHistory();
  if (h) {
    drafts[current.id] = h;
    renderTeacher();
    persist();
  }
};
document.querySelectorAll('[name="focus"]').forEach(
  (r) =>
    (r.onchange = () => {
      focus = r.value;
      resetModelViews();
      render();
    }),
);
$("next-turn").onclick = () => {
  turn++;
  renderRace();
  persist();
};
$("restart-race").onclick = () => {
  turn = 0;
  renderRace();
  persist();
};
$("correct").disabled = false;
$("correct").onclick = () => {
  selectTeacher(teachers[2]);
  location.hash = "teacher";
  $("teachers")
    .querySelector('[aria-pressed="true"]')
    .focus({ preventScroll: true });
};
$("launch").onclick = () => {
  exam = true;
  renderExam();
  renderMoth();
  persist();
};
$("download").onclick = () => {
  if (!exam || !ready()) return;
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report(trips, focus), null, 2)], {
      type: "application/json",
    }),
  );
  const a = node("a");
  a.href = url;
  a.download = "hotaru-notebook.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

function renderMoth() {
  const unlocked = won(report(award, "slip"));
  $("moth-tools").disabled = !unlocked;
  $("moth-link").hidden = !unlocked;
  if (!unlocked) return;
  const book = mothBook(floor, patches[floor]),
    lit = won(book);
  const first = won(mothBook(0, patches[0])),
    second = won(mothBook(1, patches[1]));
  const count = book.runs.filter((r) => r.status === "served").length;
  $("moth-score").textContent =
    Number(first) +
    Number(second) +
    " / 2 lanterns relit · " +
    mothPages[floor].title +
    " · " +
    count +
    " / 4 guests answered";
  $("fare-lamp").classList.toggle("on", first);
  $("pier-lamp").classList.toggle("on", second);
  if (first && second && !prize) {
    prize = true;
    save(key + "/mothbook", patches);
  }
  $("moth-prize").hidden = !prize;
  $("rematch").hidden = !(first && second);
  $("climb").hidden = !(floor === 0 && lit);
  document.querySelector(".arena").classList.toggle("lit", lit);
  const selection = $("moth-row").value || "0";
  $("moth-row").replaceChildren();
  for (const [i, row] of book.rows.entries()) {
    const o = node(
      "option",
      row.guest + " · " + row.observation + " → " + labels[row.proposal],
    );
    o.value = i;
    $("moth-row").append(o);
  }
  $("moth-row").value = selection;
  $("moth-fleet").replaceChildren(...book.runs.map(fleetDetail));
  $("moth-tools").disabled = lit;
  if (lit)
    $("moth-msg").textContent =
      first && second
        ? "The moth folds its wings. Both repaired books served every passenger."
        : "One lantern glows. Take the stairs for a book with two damaged moves.";
  if (first && second) save("miko-ferry-dojo-moth-v1", true);
}
for (const move of moves) {
  const o = node("option", labels[move]);
  o.value = move;
  $("moth-move").append(o);
}
$("climb").onclick = () => {
  floor = 1;
  $("moth-msg").textContent =
    "One mistake hides another. Open Riku’s crossing and find the first blocked read.";
  renderMoth();
  persist();
};
$("patch").onclick = () => {
  const before = mothBook(floor, patches[floor]),
    index = Number($("moth-row").value),
    move = $("moth-move").value;
  patches[floor][index] = move;
  const after = mothBook(floor, patches[floor]),
    n = (b) => b.runs.filter((r) => r.status === "served").length;
  $("moth-msg").textContent =
    before.rows[index].proposal === move
      ? "The book already teaches that move for this example. Choose a different action to try another policy."
      : "The old book answered " +
        n(before) +
        " of four guests. The new book answered " +
        n(after) +
        ". Inspect the first failed guest’s final observation.";
  renderMoth();
  persist();
};
$("unfold").onclick = () => {
  patches[floor] = {};
  $("moth-msg").textContent = "Michi unfolded the original damaged copy.";
  renderMoth();
  persist();
};
$("rematch").onclick = () => {
  patches[0] = {};
  patches[1] = {};
  floor = 0;
  $("moth-msg").textContent =
    "A fresh book awaits. Your origami moth stays on the prize shelf.";
  renderMoth();
  persist();
};
$("studio").disabled = false;
render();
