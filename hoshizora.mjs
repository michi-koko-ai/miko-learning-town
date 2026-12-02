import { allTrials, strategies } from "./examples/hoshizora/route-trials.mjs";
import {
  places,
  rides,
  title,
  start,
  act,
  mastered,
  validTicket,
} from "./examples/hoshizora/engine.mjs";
const el = (id) => document.getElementById(id);
const icons = {
  depot: "⌂",
  bridge: "≈",
  fork: "Y",
  upper: "☽",
  lower: "❀",
  moon: "☾",
  bloom: "✿",
};
const records = new Map(),
  storage = "miko-hoshizora-tickets-v1";
let state, commands, feedback;
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    if (Array.isArray(saved))
      for (const record of saved) {
        if (validTicket(record)) records.set(record.id, record.commands);
      }
  } catch {}
}
function exportBook() {
  return [...records].map(([id, commands]) => ({ id, commands }));
}
function restart() {
  state = start(el("ride").value);
  commands = [];
  feedback = "Koko is aboard. Ask Michi to propose the first move.";
  draw();
}
function move(command) {
  if (state.delivered) return;
  feedback = act(state, command);
  commands.push(command);
  if (state.delivered) {
    if (mastered(state)) {
      restore();
      records.set(state.id, [...commands]);
      try {
        localStorage.setItem(storage, JSON.stringify(exportBook()));
      } catch {}
      feedback += " A starlight ticket for your book!";
    } else feedback += " Replay to earn the ticket. " + rides[state.id].learn;
  }
  draw();
}
function updatePassport() {
  try {
    if (records.size === 3 && !document.getElementById("paper-export").hidden)
      localStorage.setItem("miko-hoshizora-complete-v1", "true");
    else localStorage.removeItem("miko-hoshizora-complete-v1");
  } catch {}
}
document.addEventListener("railway-stamps", updatePassport);
function draw() {
  const stop = places[state.place],
    trip = rides[state.id];
  el("ride-name").textContent = trip.name;
  el("lesson").textContent = trip.grade + " · " + trip.learn;
  el("cab").style.left = stop.x + "%";
  el("cab").style.top = stop.y + "%";
  el("note").textContent =
    state.note + " Ticket revision " + state.revision + ".";
  for (const b of el("map").querySelectorAll("button")) {
    const n = b.dataset.stop;
    b.disabled =
      state.delivered || state.owner !== "player" || !stop.links.includes(n);
    b.dataset.next = state.pending?.to === n ? "yes" : "no";
  }
  el("position").textContent =
    "Cart · " +
    stop.title +
    "   /   Lever · " +
    (state.owner === "player" ? "You" : "Michi") +
    "   /   Moves · " +
    state.steps;
  el("proposal").textContent = state.pending
    ? "Waiting · " +
      title(state.pending.from) +
      " → " +
      title(state.pending.to) +
      " · ticket " +
      state.pending.revision
    : "No move is waiting.";
  el("reply").textContent = feedback;
  let hint;
  if (state.delivered) hint = "Open your conductor’s log to review the turns.";
  else if (state.pending && state.pending.revision !== state.revision)
    hint =
      "An old move is waiting. Try dispatching it for a harness check, or take back the lever to withdraw it.";
  else if (state.place === state.target && state.known)
    hint = "You reached the named station. Deliver Koko’s lantern.";
  else if (state.pending)
    hint =
      state.owner === "player"
        ? "Michi proposed the glowing stop. Give her the lever and run the move, or drive a connected track yourself."
        : "Run the proposed move, or take back the lever to dismiss it.";
  else if (state.place === "fork" && !state.known)
    hint =
      "Both roofs still fit. Ask Koko which roof she meant, or try the guessing helper and watch its route.";
  else
    hint =
      state.owner === "player"
        ? "You can drive to " +
          stop.links.map(title).join(" or ") +
          ". Choose Propose a move to see Michi’s route first."
        : "Choose Propose a move. The movement tool runs when you dispatch it.";
  el("guide").textContent = hint;
  const spirit = el("echo-monster");
  spirit.hidden = state.id !== "echo";
  spirit.dataset.defeated = String(state.blockedStale || state.withdrewStale);
  el("ghost").hidden = state.id !== "echo";
  el("guess").hidden = state.id !== "mist";
  el("guess").disabled = state.delivered || state.known;
  el("ghost").textContent =
    state.blockedStale || state.withdrewStale
      ? "Echo conductor · the old ticket faded."
      : state.pending && state.pending.revision !== state.revision
        ? "Echo conductor · revision 1 is still queued!"
        : "Echo conductor · a second voice waits by the Moon curve.";
  for (const id of ["delegate", "take", "ask", "dispatch", "propose", "ring"])
    el(id).disabled = state.delivered;
  el("dispatch").disabled = state.delivered || !state.pending;
  el("delegate").disabled = state.delivered || state.owner === "helper";
  el("take").disabled = state.delivered || state.owner === "player";
  el("ring").disabled =
    state.delivered || !["bloom", "moon"].includes(state.place);
  el("log").replaceChildren(
    ...state.log.map((item) => {
      const li = document.createElement("li");
      li.textContent = item.msg;
      return li;
    }),
  );
  el("book").textContent =
    "Starlight tickets · " +
    records.size +
    " / 3" +
    (records.size
      ? " · " + [...records.keys()].map((k) => rides[k].name).join(" · ")
      : "");
  el("next").hidden = !mastered(state) || state.id === "echo";
  el("save").hidden = records.size !== 3;
  updatePassport();
}
for (const [id, place] of Object.entries(places)) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.stop = id;
  button.title = place.title;
  button.setAttribute("aria-label", "Drive to " + place.title);
  button.style.left = place.x + "%";
  button.style.top = place.y + "%";
  button.textContent = icons[id];
  button.onclick = () => move("drive:" + id);
  el("map").append(button);
}
for (const cmd of [
  "ask",
  "take",
  "delegate",
  "dispatch",
  "ring",
  "propose",
  "guess",
])
  el(cmd).onclick = () => move(cmd);
el("ride").onchange = el("again").onclick = restart;
el("next").onclick = () => {
  el("ride").selectedIndex++;
  restart();
};
el("save").onclick = () => {
  if (records.size !== 3) return;
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([JSON.stringify({ edition: 1, rides: exportBook() }, null, 2)], {
        type: "application/json",
      }),
    );
  a.href = url;
  a.download = "hoshizora-tickets.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
restore();
restart();

const signals = JSON.parse(document.getElementById("signal-data").textContent);
function showSignal() {
  const row = signals.find(
    (r) => r.case === el("event").value && r.policy === el("policy").value,
  );
  el("signal-result").textContent =
    "Saved proposal · " +
    row.pause.proposed +
    " (ticket " +
    row.pause.revision +
    "). On resume · " +
    row.result.status +
    ". Actual departures · " +
    (row.result.departures.join(", ") || "none") +
    ". Expected · " +
    (row.expected.join(", ") || "none") +
    ".";
}
el("event").onchange = el("policy").onchange = showSignal;
showSignal();

el("rail-controls").disabled = false;

const experiments = allTrials();
function compareRoutes() {
  const visits = experiments.filter(
    (r) =>
      r.destination === el("trial-goal").value &&
      r.announcement === (el("trial-clue").value === "heard"),
  );
  el("trial-rows").replaceChildren(
    ...visits.map((r) => {
      const tr = document.createElement("tr");
      for (const value of [
        strategies[r.strategy],
        r.edges,
        r.questions,
        r.wrong,
      ]) {
        const cell = document.createElement("td");
        cell.textContent = value;
        tr.append(cell);
      }
      return tr;
    }),
  );
  const trace = visits.find((r) => r.strategy === el("trial-rule").value).trace;
  el("trial-log").replaceChildren(
    ...trace.map((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      return li;
    }),
  );
}
for (const id of ["trial-goal", "trial-clue", "trial-rule"])
  el(id).onchange = compareRoutes;
compareRoutes();

if (location.hash === "#route-lab" || location.hash === "#signal-box")
  document.getElementById(location.hash.slice(1)).open = true;
