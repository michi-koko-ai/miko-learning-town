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
  if (answer === "offer") {
    addStep("Next model turn", "Two coins cover the two-coin price.");
    return "Koko can buy one. Michi’s job was to answer, so the run ends here.";
  }
  addStep("Next model turn", "Three coins exceed Koko’s two-coin budget.");
  return "Ask Koko whether she wants another kind. The fresh price changed the next move.";
}

function clearRun() {
  trace.replaceChildren();
  result.textContent = "Ready. Ring the bell to try this setup.";
}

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
  result.textContent = play();
});
