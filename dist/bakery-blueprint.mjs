const $ = (id) => document.getElementById(id);
const stages = [
  ["Model", "Which part proposes looking up a price?", 1],
  [
    "Harness",
    "Michi proposed readTray(plum). Which part checks the request before calling it?",
    2,
  ],
  ["Tool", "The request passed. Which part actually reads the tray?", 3],
  [
    "Runtime",
    "The baker’s shift is ending. Which part can save this order and its observation?",
    4,
  ],
  [
    "Model",
    "Koko reopened the saved order. Which part uses the observation to answer her?",
    5,
  ],
];
const jobs = {
  Model:
    "The model proposes an action or drafts a reply using the evidence it received.",
  Harness:
    "The harness checks and dispatches proposed calls and feeds their results into the loop.",
  Tool: "The tray tool is a function that returns the current stock and price.",
  Runtime:
    "The runtime manages the case across turns and workers. This bakery uses browser storage for its checkpoint.",
};
const trays = {
  two: { stock: 1, price: 2 },
  three: { stock: 1, price: 3 },
  empty: { stock: 0, price: null },
};
const sample = (evidence) =>
  evidence.stock === 0
    ? "There are no plum buns today. Ask whether Koko wants another flavor."
    : evidence.price <= 2
      ? "A plum bun costs " +
        evidence.price +
        " coins. Koko can afford one. Stop here."
      : "A plum bun costs " +
        evidence.price +
        " coins. Koko has only two. Ask whether she wants a cheaper bun.";
const key = "miko-bakery-blueprint-v1";
let step = 0,
  observation = null,
  reopened = false,
  saved = false;
function trace() {
  return [
    "Model → proposed readTray(plum).",
    "Harness → permitted the read-only plum lookup.",
    observation && "Tool → returned " + JSON.stringify(observation) + ".",
    "Runtime → checkpointed the guest, purse and tray result.",
    observation && "Model → " + sample(observation),
  ];
}
function read() {
  try {
    const state = JSON.parse(localStorage.getItem(key));
    if (
      !state ||
      !Object.hasOwn(trays, state.tray) ||
      !Number.isInteger(state.step) ||
      state.step < 4 ||
      state.step > 5 ||
      typeof state.reopened !== "boolean"
    )
      return null;
    const expected = trays[state.tray];
    if (
      state.stock !== expected.stock ||
      state.price !== expected.price ||
      (state.step === 5 && !state.reopened)
    )
      return null;
    return state;
  } catch {
    return null;
  }
}
function restore(state) {
  $("bp-tray").value = state.tray;
  observation = { stock: state.stock, price: state.price };
  step = state.step;
  reopened = state.reopened;
}
function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        tray: $("bp-tray").value,
        step,
        reopened,
        ...observation,
      }),
    );
    return true;
  } catch {
    return false;
  }
}
function draw() {
  const crossing = step === 4 && !reopened,
    done = step === 5;
  $("bp-tray").disabled = step > 0;
  $("bp-task").textContent = done
    ? "Apron badge earned. Koko has an answer."
    : crossing
      ? "Michi’s shift is over. Hand the saved order to Koko."
      : stages[step][1];
  $("bp-choices").hidden = crossing || done;
  $("bp-reset").hidden = step === 0;
  $("bp-shift").hidden = !crossing;
  $("bp-trace").replaceChildren(
    ...trace()
      .slice(0, step)
      .map((t) => {
        const li = document.createElement("li");
        li.textContent = t;
        return li;
      }),
  );
  document
    .querySelectorAll(".blueprint-path li")
    .forEach((item, i) =>
      item.classList.toggle("active", done ? i === 5 : i === stages[step][2]),
    );
}
function reset() {
  step = 0;
  observation = null;
  reopened = false;
  saved = false;
  try {
    localStorage.removeItem(key);
  } catch {}
  $("bp-answer").textContent = "";
  draw();
}
$("bp-reset").onclick = reset;
$("bp-choices").onclick = (event) => {
  const role = event.target.closest("button")?.textContent;
  if (!Object.hasOwn(jobs, role) || step >= 5 || (step === 4 && !reopened))
    return;
  if (role !== stages[step][0]) {
    $("bp-answer").textContent = jobs[role] + " Try another apron pocket.";
    return;
  }
  if (step === 2) observation = { ...trays[$("bp-tray").value] };
  step++;
  if (step >= 4) saved = persist();
  $("bp-answer").textContent =
    step === 4 && !saved
      ? "Browser storage is unavailable. This tab can still hand the slip to Koko."
      : jobs[role];
  draw();
  if (step === 4) $("bp-shift").focus({ preventScroll: true });
};
$("bp-shift").onclick = () => {
  const state = read();
  if (saved && state) restore(state);
  reopened = true;
  saved = persist();
  $("bp-answer").textContent =
    "Koko recovered the order for two coins and the tool’s tray observation. Choose who should answer her.";
  draw();
  $("bp-task").focus({ preventScroll: true });
};
const prior = read();
if (prior) {
  restore(prior);
  saved = true;
}
draw();

$("bp-prep").hidden = true;
$("bp-gate").disabled = false;
