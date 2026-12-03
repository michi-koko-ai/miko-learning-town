import { orders, fresh, step } from "./examples/fude/print-floor.mjs";
const el = (id) => document.getElementById(id);
const stations = ["archive", "easel", "press"];
const labels = {
  archive: "Archive drawer",
  easel: "Koko’s wet-ink easel",
  press: "Hand press",
};
const seals = new Set();
for (const job of orders) {
  try {
    if (localStorage.getItem("miko.fude.seal." + job.id) === "true")
      seals.add(job.id);
  } catch {}
}
const firstUnfinished = orders.findIndex((job) => !seals.has(job.id));
let index = firstUnfinished === -1 ? 0 : firstUnfinished;
let state = fresh(orders[index].id);
for (const job of orders) el("replay").add(new Option(job.name, job.id));
el("replay").onchange = () => {
  index = orders.findIndex((job) => job.id === el("replay").value);
  state = fresh(orders[index].id);
  paint();
};
function paint() {
  const job = orders[index];
  el("replay").value = job.id;
  const nextUnstamped = orders.findIndex((order) => !seals.has(order.id));
  for (const option of el("replay").options) {
    option.disabled =
      !seals.has(option.value) && option.value !== orders[nextUnstamped]?.id;
  }
  el("progress").textContent =
    "Guest " +
    (index + 1) +
    " of " +
    orders.length +
    " · " +
    seals.size +
    (seals.size === 1 ? " paper seal" : " paper seals");
  el("guest").textContent = job.name;
  el("assignment").textContent = job.task;
  el("goal").textContent = "Learning goal · " + job.goal;
  el("shop").style.setProperty(
    "--place",
    ["17%", "50%", "83%"][stations.indexOf(state.station)],
  );
  el("here").textContent = labels[state.station];
  for (const b of document.querySelectorAll("[data-station]")) {
    b.setAttribute("aria-pressed", String(b.dataset.station === state.station));
    b.disabled = state.done;
  }
  el("work").textContent = {
    archive: "Read the filed invitation",
    easel: "Read the open draft",
    press: "Stamp the invitation",
  }[state.station];
  el("work").disabled = state.done;
  el("ask").hidden = state.station !== "easel" || job.readable || state.done;
  el("next").hidden = !state.done;
  el("next").textContent =
    index === orders.length - 1
      ? "Visit the editor workshop →"
      : "Call the next guest →";
  el("shop").dataset.done = String(state.done);
  el("print").hidden = !state.done;
  el("print").textContent = state.done ? "✿ " + state.receipt.text : "";
  el("slip").textContent = state.receipt
    ? "Carrying · " + state.receipt.text + " · " + state.receipt.source
    : "You are carrying an empty slip.";
  el("response").textContent = state.feedback;
  el("wanted").textContent =
    job.edition === "saved" ? "Published invitation" : "Open draft";
  el("evidence").textContent = state.receipt
    ? state.receipt.source + " → " + state.receipt.text
    : "Waiting for Michi’s slip";
  el("outcome").textContent = state.done
    ? "Stamped · " + state.receipt.text
    : "Press is waiting";
  el("history").replaceChildren(
    ...state.trace.map((text) => {
      const row = document.createElement("li");
      row.textContent = text;
      return row;
    }),
  );
}
function act(action) {
  state = step(state, action);
  if (state.done) {
    seals.add(state.id);
    try {
      localStorage.setItem("miko.fude.seal." + state.id, "true");
    } catch {}
  }
  paint();
}
function operate() {
  act(state.station === "press" ? "stamp" : "read");
}
for (const b of document.querySelectorAll("[data-station]"))
  b.onclick = () => act(b.dataset.station);
el("work").onclick = operate;
el("ask").onclick = () => act("ask");
el("next").onclick = () => {
  if (index === orders.length - 1) {
    location.hash = "bench";
    return;
  }
  index++;
  state = fresh(orders[index].id);
  paint();
  el("shop").focus({ preventScroll: true });
};
el("shop").onkeydown = (e) => {
  if (e.target !== el("shop") || state.done) return;
  if (e.key === "Enter") {
    e.preventDefault();
    operate();
    return;
  }
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  act(
    stations[
      Math.max(
        0,
        Math.min(
          2,
          stations.indexOf(state.station) + (e.key === "ArrowRight" ? 1 : -1),
        ),
      )
    ],
  );
};
el("replay").disabled = false;
el("pad").disabled = false;
paint();
