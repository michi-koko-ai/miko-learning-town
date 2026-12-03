import {
  checkpoint,
  dispatch,
  modelProposal,
  orders,
  resume,
} from "./examples/breakfast-order.mjs";

const order = orders.find((entry) => entry.id === "plum");
const lab = document.querySelector("#first-agent-lab");
const build = document.querySelector("#first-agent-build");
const trace = document.querySelector("#first-agent-trace");
const result = document.querySelector("#first-agent-result");
const notebooks = document.querySelector("#two-notebooks");
const recallResult = document.querySelector("#recall-result");
const footstepsResult = document.querySelector("#footsteps-result");
let savedReceipt = null;

function addStep(role, action) {
  const row = document.createElement("li");
  const label = document.createElement("strong");
  label.textContent = role + " · ";
  row.append(label, action);
  trace.append(row);
}

function play() {
  trace.replaceChildren();
  const removed = build.value;
  if (removed === "model") {
    addStep("Goal", "Koko has two coins. Can she afford the plum bun?");
    return "No proposal. In this helper the model chooses what to look up, so the order waits here.";
  }

  const proposal = modelProposal(order, null);
  addStep(
    "Model",
    "Proposes readTray(" + proposal.bun + ") to find today’s price.",
  );
  if (removed === "harness") {
    return "Only a proposal. The code that checks the request and dispatches it to the tray reader is missing.";
  }
  addStep("Harness", "Allows a read of Koko’s requested tray.");
  if (removed === "tool") {
    addStep("Tool", "The tray reader is unplugged.");
    return "Price unknown. Permission to look is only the first step. Michi needs an observation from the bakery.";
  }

  const price = document.querySelector("#today-three").checked ? 3 : 2;
  const shelf = [{ bun: order.bun, stock: 1, price }];
  const { observation } = dispatch(proposal, order, shelf);
  addStep(
    "Tool",
    "Returns " +
      observation.stock +
      " plum bun at " +
      observation.price +
      " coins.",
  );
  const saved = removed === "runtime" ? null : checkpoint(order, observation);
  const recovered = resume(order, saved);
  if (!recovered) {
    addStep("Shift change", "The next clerk reopens an empty case.");
    return "The price was read and then lost. Save the order and receipt together, or read the tray again before answering.";
  }
  addStep(
    "Runtime",
    "Reopens Koko’s order and the saved tray receipt after the bell.",
  );
  const answer = modelProposal(order, recovered).answer;
  savedReceipt = saved;
  notebooks.hidden = false;
  if (answer === "offer") {
    addStep("Next model turn", "Two coins cover the two-coin price.");
    return "Koko can buy one. Michi’s job was to answer, so the run ends here.";
  }
  addStep("Next model turn", "Three coins exceed Koko’s two-coin budget.");
  return "Ask Koko whether she wants another kind. The fresh price changed the next move.";
}

function clearRun() {
  trace.replaceChildren();
  savedReceipt = null;
  notebooks.hidden = true;
  recallResult.replaceChildren();
  footstepsResult.replaceChildren();
  result.textContent = "Ready. Ring the bell to try this setup.";
}

document.querySelector("#recall-receipt").addEventListener("click", () => {
  const observation = resume(order, savedReceipt);
  if (!observation) return;
  const lookup = modelProposal(order, null);
  const next = modelProposal(order, observation).answer;
  recallResult.textContent =
    "Empty case → " +
    lookup.tool +
    "(" +
    lookup.bun +
    "). Saved " +
    observation.price +
    "-coin receipt → " +
    (next === "offer" ? "offer the bun." : "ask Koko about a cheaper bun.") +
    " The runtime supplied a fact. Michi used the same model rule both times.";
});

document
  .querySelector("#train-footsteps")
  .addEventListener("click", async () => {
    const receipt = savedReceipt;
    if (!receipt) return;
    try {
      const { orders, nextStep, trainNotebook, lookupRoute, places } =
        await import("./examples/sugoroku/routes.mjs");
      if (savedReceipt !== receipt) return;
      const trip = { ...orders.find((o) => o.id === "apprentice"), moves: [] };
      for (const direction of [2, 2, 3, 3])
        trip.moves.push(nextStep(trip, direction));
      const mailbox = 18;
      const original = lookupRoute(
        trainNotebook(trip, false),
        trip.start,
        mailbox,
      );
      const practiced = lookupRoute(
        trainNotebook(trip, true),
        trip.start,
        mailbox,
      );
      footstepsResult.textContent =
        "Michi passed the red mailbox on a delivery to the rail station. Now both couriers get a new order for that mailbox. " +
        "Practiced the station only → ends at " +
        places[original.at(-1)] +
        ". " +
        "Also practiced the places she passed → " +
        practiced.map((tile) => places[tile]).join(" → ") +
        ". Training updated the table that chooses a move for each place and goal.";
    } catch {
      if (savedReceipt === receipt)
        footstepsResult.textContent =
          "The courtyard lesson could not load. Try the training button again.";
    }
  });

lab.hidden = false;
function openLinkedExperiment() {
  if (location.hash === "#first-agent-parts")
    lab.closest("details").open = true;
}
openLinkedExperiment();
window.addEventListener("hashchange", openLinkedExperiment);
build.addEventListener("change", clearRun);
for (const price of document.querySelectorAll('input[name="arrival-price"]')) {
  price.addEventListener("change", clearRun);
}
document.querySelector("#first-agent-run").addEventListener("click", () => {
  clearRun();
  result.textContent = play();
});
