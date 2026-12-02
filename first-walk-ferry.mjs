import {
  buildPostcard,
  validWiring,
  tickets,
  moves,
  turnLimit,
  step,
  replay,
  automate,
} from "./examples/first-walk-ferry.mjs";
const el = (id) => document.getElementById(id),
  buttons = [...el("ferry-actions").querySelectorAll("button")];
const labels = Object.fromEntries(
  buttons.map((button) => [button.dataset.move, button.textContent]),
);
const prefix = "miko-first-ferry/v1/",
  cache = new Map();
function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(prefix + key));
    if (value !== null) return value;
  } catch {}
  return cache.get(key);
}
function store(key, value) {
  cache.set(key, value);
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {}
}
function history(key) {
  const data = read(key);
  return Array.isArray(data)
    ? data.slice(0, turnLimit).filter((move) => moves.includes(move))
    : [];
}
function sealed(ticket) {
  return replay(ticket, history("seal/" + ticket.id)).status === "served";
}
let ticket = tickets.find((t) => t.id === read("current")) || tickets[0],
  actions,
  state;
function coins(amount) {
  return amount + (amount === 1 ? " coin" : " coins");
}
function receipt() {
  return state.board
    ? state.board.ferry +
        " · " +
        state.board.pier +
        " · " +
        (state.board.open ? coins(state.board.price) : "closed")
    : "No matching board yet";
}
function trace(events) {
  return events.map((event) => {
    const item = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = labels[event.proposal] + " → ";
    item.append(strong, document.createTextNode(event.message));
    return item;
  });
}
function inspect(index) {
  const after = replay(ticket, actions.slice(0, index + 1)),
    ev = after.turns.at(-1);
  if (!ev) return;
  el("inspect-model").textContent = labels[ev.proposal] + ".";
  el("inspect-harness").textContent =
    ev.kind === "refused"
      ? ev.message.split(" The six-turn")[0]
      : ev.kind === "retry"
        ? "The reply does not follow the saved board."
        : ev.tool === "readBoard"
          ? "The call names the pier on the saved directory slip."
          : ev.tool === "locateFerry"
            ? "The directory lookup is allowed for this ticket."
            : ev.kind === "served"
              ? "The answer agrees with the matching board and purse."
              : "The ticket may be handed to a port clerk.";
  el("inspect-tool").textContent =
    ev.tool === "locateFerry"
      ? ev.observation.ferry + " → " + ev.observation.pier + " Pier."
      : ev.tool === "readBoard"
        ? ev.observation.ferry +
          " at " +
          ev.observation.pier +
          " · " +
          (ev.observation.open
            ? coins(ev.observation.price) + "."
            : "boarding closed.")
        : "No tool ran this turn.";
  el("inspect-runtime").textContent =
    after.status === "served"
      ? "Closed this guest’s case."
      : after.status === "referred"
        ? "Stopped and sent the case to a clerk."
        : ev.kind === "changed"
          ? "Cleared the aged directory slip and board. The next turn needs a lookup."
          : after.board
            ? "Keeps the matching " +
              after.board.ferry +
              " board for the next decision."
            : after.route
              ? "Keeps " + after.route + " Pier for the next call."
              : "No verified pier yet. The order stays open.";
}
el("inspect-turn").onchange = () => inspect(Number(el("inspect-turn").value));
function refresh() {
  const total = tickets.filter(sealed).length;
  if (total === tickets.length) {
    try {
      localStorage.setItem("miko-first-ferry-bell-v1", "true");
    } catch {}
  }
  el("ferry-marks").textContent =
    total === tickets.length
      ? "🔔 Harbor bell · 4 / 4 seals"
      : total + " / 4 passenger seals";
  for (const b of el("case-list").children) {
    b.setAttribute("aria-pressed", String(b.dataset.id === ticket.id));
    b.dataset.sealed = String(
      sealed(tickets.find((t) => t.id === b.dataset.id)),
    );
  }
  el("ticket").textContent =
    ticket.guest +
    " holds " +
    coins(ticket.purse) +
    " and a " +
    ticket.ferry +
    " ferry ticket. The printed slip names " +
    ticket.printed +
    " Pier.";
  el("route-slip").textContent = state.route
    ? ticket.ferry + " → " + state.route + " Pier"
    : "No current directory slip";
  el("board-slip").textContent = receipt();
  el("turn-count").textContent =
    state.turns.length +
    " / " +
    turnLimit +
    " turns · " +
    (state.status === "served"
      ? "guest answered"
      : state.status === "referred"
        ? "clerk takes over"
        : "in progress");
  el("log").replaceChildren(...trace(state.turns));
  el("turn-inspector").hidden = !state.turns.length;
  const select = el("inspect-turn");
  select.replaceChildren(
    ...state.turns.map(
      (event, i) =>
        new Option(i + 1 + " · " + labels[event.proposal], String(i)),
    ),
  );
  if (state.turns.length) {
    select.value = String(state.turns.length - 1);
    inspect(state.turns.length - 1);
  }
  const last = state.turns.at(-1);
  el("ferry-message").textContent = last
    ? (state.status === "served" ? "Passenger seal earned. " : "") +
      last.message
    : "First find the pier assigned to this guest’s ferry.";
  el("map-cat").dataset.pier =
    last?.tool === "readBoard" ? last.proposal : "directory";
  el("ferry-actions").disabled = state.status !== "playing";
  el("reset-ticket").disabled = false;
  el("race").disabled = false;
}
function choose(id) {
  ticket = tickets.find((t) => t.id === id) || tickets[0];
  store("current", ticket.id);
  actions = history("history/" + ticket.id);
  state = replay(ticket, actions);
  el("race-traces").replaceChildren();
  refresh();
}
for (const [index, t] of tickets.entries()) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.id = t.id;
  b.textContent = index + 1 + " · " + t.guest;
  b.onclick = () => choose(t.id);
  el("case-list").append(b);
}
for (const b of buttons)
  b.onclick = () => {
    if (state.status !== "playing") return;
    const move = b.dataset.move;
    state = step(ticket, state, move);
    actions.push(move);
    store("history/" + ticket.id, actions);
    if (state.status === "served") store("seal/" + ticket.id, [...actions]);
    refresh();
  };
el("reset-ticket").onclick = () => {
  store("history/" + ticket.id, []);
  choose(ticket.id);
};
el("race").onclick = () => {
  const results = ["printed", "observed"].map((policy) => {
    const result = automate(ticket, policy),
      article = document.createElement("article"),
      heading = document.createElement("h3"),
      list = document.createElement("ol"),
      ending = document.createElement("p");
    heading.textContent =
      policy === "printed"
        ? "Printed-pier workflow"
        : "Observation-driven agent";
    list.append(...trace(result.turns));
    ending.textContent =
      (result.status === "served" ? "Guest answered" : "Clerk takes over") +
      " · " +
      result.turns.length +
      " turns.";
    article.append(heading, list, ending);
    return article;
  });
  el("race-traces").replaceChildren(...results);
};
window.addEventListener("pageshow", () => choose(ticket.id));
choose(ticket.id);

const form = el("wiring"),
  settings = () => Object.fromEntries(new FormData(form));
el("wiring-controls").disabled = false;
let lastPostcard = null;
function launch(wiring) {
  const card = buildPostcard(wiring),
    count = card.passengers.filter((run) => run.status === "served").length;
  lastPostcard = card;
  store("wiring-tested", wiring);
  if (count === card.passengers.length) {
    store("engineer", wiring);
    el("engineer-seal").hidden = false;
  }
  el("launch-msg").textContent =
    (count === 4 ? "Harbor engineer seal earned! " : "") +
    count +
    " / 4 guests answered. Open a passenger receipt to inspect every move.";
  const slips = card.passengers.map((run, i) => {
    const detail = document.createElement("details"),
      title = document.createElement("summary"),
      list = document.createElement("ol");
    title.textContent =
      tickets[i].guest +
      " · " +
      (run.status === "served" ? "answered" : "clerk takes over") +
      " · " +
      run.turns.length +
      " turns";
    list.append(...trace(run.turns));
    detail.append(title, list);
    return detail;
  });
  el("fleet").replaceChildren(...slips);
  el("postcard").disabled = false;
}
function draft() {
  lastPostcard = null;
  el("postcard").disabled = true;
  el("fleet").replaceChildren();
  store("wiring-draft", settings());
  el("launch-msg").textContent =
    "Launch these settings to see which passengers reach an answer.";
}
const badge = read("engineer");
if (
  validWiring(badge) &&
  buildPostcard(badge).passengers.every((run) => run.status === "served")
)
  el("engineer-seal").hidden = false;
const prior = read("wiring-draft");
if (validWiring(prior))
  for (const part of ["pier", "mismatch", "answer"])
    form.elements[part].value = prior[part];
const tested = read("wiring-tested");
if (
  validWiring(tested) &&
  Object.entries(settings()).every(([k, v]) => tested[k] === v)
)
  launch(settings());
else draft();
form.addEventListener("change", draft);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  store("wiring-draft", settings());
  launch(settings());
});
el("postcard").onclick = () => {
  if (!lastPostcard) return;
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(lastPostcard, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "hotaru-postcard.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
