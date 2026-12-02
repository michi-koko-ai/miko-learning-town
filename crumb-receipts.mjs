import { orders } from "./examples/breakfast-order.mjs";
import {
  windows,
  replayWindow,
  checkWindow,
} from "./examples/crumb-receipts.mjs";

const $ = (id) => document.getElementById(id);
const labels = {
  offer: "It fits the purse.",
  "over-budget": "Ask before raising the budget.",
  "sold-out": "Ask whether to try another shop.",
};
const fixes = {
  source:
    "The tool read yesterday’s tray. Connecting it to the live register gives both the runtime and the model today’s price.",
  case: "The tool already returned today’s price. Filing that returned slip keeps the current observation with the guest across the shift change.",
  reply:
    "Both incoming slips already show the current tray. Making the model compare the slip with the guest’s budget changes its decision.",
};
const saveKey = "miko.flourSprite.v1.";
const earned = new Set();
const peach = orders.find((order) => order.id === "peach");
let desk;
function readStamps() {
  for (const w of windows) {
    try {
      if (JSON.parse(localStorage.getItem(saveKey + w.id)) === w.fault)
        earned.add(w.id);
    } catch {}
  }
  $("crumb-graduated").hidden = earned.size !== windows.length;
  $("crumb-next").textContent =
    earned.size === windows.length
      ? "Replay this window"
      : "Visit the next unstamped window →";
  $("crumb-stamps").textContent =
    "Window stamps · " +
    earned.size +
    " / " +
    windows.length +
    (earned.size
      ? " · " +
        windows
          .filter((w) => earned.has(w.id))
          .map((w) => w.name)
          .join(", ")
      : "");
}
function slip(o) {
  return (
    o.edition +
    " · " +
    o.stock +
    " " +
    o.bun +
    " " +
    (o.stock === 1 ? "bun" : "buns") +
    " at " +
    o.price +
    " " +
    (o.price === 1 ? "coin" : "coins") +
    " each"
  );
}
function paint(run, before, fixed) {
  const cells = [
    [
      "crumb-tool",
      "source",
      slip(run.observed),
      before && slip(before.observed),
    ],
    ["crumb-file", "case", slip(run.received), before && slip(before.received)],
    [
      "crumb-reply",
      "reply",
      labels[run.answer],
      before && labels[before.answer],
    ],
  ];
  for (const [id, part, now, was] of cells) {
    const value = $(id),
      cell = value.parentElement;
    value.textContent = now;
    cell.querySelector(".earlier-slip")?.remove();
    cell.querySelector(".caught-sprite")?.remove();
    if (was && was !== now) {
      const earlier = document.createElement("small");
      earlier.className = "earlier-slip";
      earlier.textContent = "Before the repair · " + was;
      cell.append(earlier);
    }
    if (fixed === part) {
      const seal = document.createElement("small");
      seal.className = "caught-sprite";
      const sprite = document
        .querySelector(".crumb-sign .flour-sprite")
        .cloneNode(true);
      seal.append(sprite, "Caught here");
      cell.append(seal);
    }
  }
}
function reset() {
  desk = windows.find((w) => w.id === $("crumb-window").value);
  paint(replayWindow(desk, null, peach));
  $("crumb-result").textContent =
    "Pick a repair to rerun this window from its broken setup.";
  $("crumb-checks").hidden = true;
  $("crumb-next").hidden = true;
  for (const button of $("crumb-repairs").children)
    button.setAttribute("aria-pressed", "false");
  readStamps();
}
function repair(id) {
  const trials = checkWindow(desk, id),
    main = trials.find((t) => t.order.id === peach.id).run;
  const solved = trials.every((t) => t.run.passed);
  paint(main, replayWindow(desk, null, peach), solved ? id : null);
  for (const b of $("crumb-repairs").children)
    b.setAttribute("aria-pressed", String(b.dataset.repair === id));
  $("crumb-guests").replaceChildren(
    ...trials.map(({ order, run }) => {
      const li = document.createElement("li");
      li.textContent =
        order.bun +
        " · " +
        order.stock +
        " left, " +
        order.price +
        " coins, purse " +
        order.budget +
        " → " +
        labels[run.answer] +
        " " +
        (run.passed
          ? "✓ Current evidence and correct reply."
          : run.answer === run.expected
            ? "The reply fits, but its evidence is stale."
            : "The reply conflicts with today’s tray.");
      return li;
    }),
  );
  $("crumb-checks").hidden = false;
  if (solved) {
    let saved = true;
    earned.add(desk.id);
    try {
      localStorage.setItem(saveKey + desk.id, JSON.stringify(id));
    } catch {
      saved = false;
    }
    $("crumb-result").textContent =
      "Sprite caught at " +
      desk.name +
      "! " +
      fixes[id] +
      (saved ? "" : " Your stamp lasts for this visit.");
  } else {
    const hint =
      main.observed.edition === "Yesterday"
        ? "The first slip already shows yesterday’s price."
        : main.received.edition === "Yesterday"
          ? "Compare the dates before and after the shift change."
          : "Both slips show four coins. Compare that evidence with the final reply.";
    $("crumb-result").textContent =
      "Koko still hears the wrong answer. " +
      hint +
      " Try one different repair on the original broken window.";
  }
  $("crumb-next").hidden = !solved;
  readStamps();
}
$("crumb-window").onchange = reset;
$("crumb-repairs").onclick = (e) => {
  const b = e.target.closest("[data-repair]");
  if (b) repair(b.dataset.repair);
};
$("crumb-next").onclick = () => {
  $("crumb-window").value = (windows.find((w) => !earned.has(w.id)) || desk).id;
  reset();
  $("crumb-window").focus();
};
window.addEventListener("storage", (e) => {
  if (!e.key || e.key.startsWith(saveKey)) {
    earned.clear();
    readStamps();
  }
});
reset();
$("crumb-example").open = false;
$("crumb-play").disabled = false;
