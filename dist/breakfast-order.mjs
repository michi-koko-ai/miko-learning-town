import {
  orders,
  runOrder,
  modelProposal,
  dispatch,
  checkpoint,
  resume,
} from "./examples/breakfast-order.mjs";

const $ = (id) => document.getElementById(id);
const key = "miko-breakfast-order-v1";
let progress;
try {
  progress = JSON.parse(localStorage.getItem(key));
} catch {}
const valid = (values) =>
  Array.isArray(values)
    ? [...new Set(values.filter((x) => orders.some((o) => o.id === x)))]
    : [];
const stamps = new Set(valid(progress?.orders));
const jobs = [
  {
    task: "Write a chalkboard sign from the baker’s two supplied facts.",
    right: "model",
    why: "The baker already supplied the item and price. One model reply can put those facts into a friendly sentence.",
  },
  {
    task: "Print one pickup label for every paid order.",
    right: "workflow",
    why: "Every paid order follows the same steps. A fixed workflow reads the order, prints once and records the printer receipt.",
  },
  {
    task: "Find a lost lunchbox. The clerk, ferry keeper and owner each hold different clues.",
    right: "agent",
    why: "A model can choose whom to ask after each new clue. The harness checks each lookup and the agent stops when the owner confirms the return.",
  },
];
let jobIndex = 0;
let badge = progress?.badge === true && stamps.size === orders.length;
let order, phase, observation, saved, evidence, note, refused;
const trace = [];
const answers = {
  offer: "Tell the guest it fits the purse",
  "sold-out": "Ask whether to try another shop",
  "over-budget": "Ask before changing the budget",
};
const part = {
  start: "model",
  draft: "model",
  design: "harness",
  permit: "harness",
  read: "tool",
  file: "runtime",
  handoff: "runtime",
  decide: "reply",
  receipt: "reply",
};
// Let a first-time visitor change one fact and see a complete turn before playing.
const previewTray = $("preview-tray");
const previewShelves = {
  ready: { stock: 2, price: 2 },
  dear: { stock: 2, price: 3 },
  empty: { stock: 0, price: 2 },
};
function previewTurn() {
  const guest = orders.find((row) => row.id === "plum");
  const shelf = { bun: guest.bun, ...previewShelves[previewTray.value] };
  const { call, record, final } = runOrder(guest, [shelf]);
  const { stock, price } = record.observation;
  const endings = {
    offer: "tell Koko she can afford one.",
    "over-budget": "ask Koko before spending more than two coins.",
    "sold-out": "ask Koko whether to try another shop.",
  };
  $("preview-call").textContent = call.tool + "(" + call.bun + ")";
  $("preview-check").textContent = "Allowed lookup for Koko’s " + call.bun + " order.";
  $("preview-reading").textContent = stock + " buns at " + price + " coins each.";
  $("preview-state").textContent = "Order " + record.orderId + " carries this reading and a " + record.budget + "-coin budget into the next turn.";
  $("preview-turn").textContent =
    "Read plum tray → " + stock + " buns at " + price + " coins → " + endings[final.answer];
}
if (previewTray) {
  previewTray.addEventListener("change", previewTurn);
  previewTray.disabled = false;
  previewTurn();
}

function saveProgress() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ orders: [...stamps], badge, activeCase: saved || null }),
    );
  } catch {}
}
function next(which, message = "") {
  phase = which;
  note = message;
  render();
  $("prompt").focus({ preventScroll: true });
}
function start(id) {
  order = orders.find((o) => o.id === id);
  observation = saved = evidence = refused = null;
  saveProgress();
  trace.length = 0;
  next("start");
}
function action(label, callback, style = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.className = style;
  button.addEventListener("click", callback);
  $("choices").append(button);
}
function show(title, teaching, stage) {
  $("prompt").textContent = title;
  $("teach").textContent = teaching;
  $("stage").textContent = stage;
}
function record(line) {
  trace.push(line);
}
function retry(message) {
  $("feedback").textContent = message;
}
function receive(answer) {
  const correct = modelProposal(order, evidence).answer;
  if (answer !== correct) {
    retry(
      evidence.stock === 0
        ? "The tray holds zero buns. An affordable price alone cannot fill this order."
        : evidence.price > order.budget
          ? "The bun is available, but its price exceeds the guest’s limit. The guest decides whether to spend more."
          : "The tray has stock and the price fits. You already have the evidence needed to answer.",
    );
    return;
  }
  record(answers[correct] + ".");
  stamps.add(order.id);
  window.dispatchEvent(
    new CustomEvent("first-walk-receipt", { detail: "tray" }),
  );
  saved = null;
  saveProgress();
  next("receipt");
}
const roles = {
  model:
    "The model proposes a move from the guest’s request and the information it has.",
  harness:
    "The harness checks the requested tool and its arguments before allowing it to run.",
  tool: "The tool looks up the selected tray and returns a price and stock count.",
  runtime:
    "The runtime manages each turn and keeps the goal and the tray slip for the next clerk.",
  reply:
    "The model uses the returned evidence to answer, ask for help, or stop.",
};
function inspectRole(role) {
  const selected = document.querySelector(
    '.counter-route [data-role="' + role + '"]',
  );
  for (const b of document.querySelectorAll(".role-stamp"))
    b.setAttribute("aria-pressed", String(b.dataset.inspect === role));
  $("role-reading").textContent =
    roles[role] + " " + selected.querySelector("span").textContent + ".";
}
for (const button of document.querySelectorAll(".role-stamp")) {
  button.disabled = false;
  button.onclick = () => inspectRole(button.dataset.inspect);
}
$("parts").classList.add("ready");
function drawOrder() {
  const board = ["jobs", "job-slip", "badge"].includes(phase);
  const ended = phase === "receipt";
  const call = "readTray(" + order.bun + ")";
  const proposed = phase === "permit" || Boolean(observation);
  const captions = {
    model: proposed ? "Proposed " + call : "Has yesterday’s menu",
    harness: observation ? "Allowed " + call : refused || "May run a price lookup",
    tool: observation
      ? observation.stock +
        " " +
        observation.bun +
        " left · " +
        observation.price +
        " coins each"
      : "Today’s stock and price are unknown",
    runtime: ended
      ? "Order closed"
      : evidence
        ? "Recovered the filed slip"
        : saved
          ? saved.observation
            ? "Filed the goal and slip"
            : "Filed the name only"
          : "Waiting for a filed slip",
    reply: ended
      ? answers[modelProposal(order, evidence).answer]
      : evidence
        ? "Use the recovered slip to decide"
        : "Waiting for today’s evidence",
  };
  const guide = {
    model: "Propose a lookup",
    harness: "Check the request",
    tool: "Read today’s tray",
    runtime: "Keep the case",
    reply: "Answer or ask",
  };
  $("order-goal").textContent = board
    ? "Your bakery helper can check one tray, hand off its evidence and answer a guest."
    : "Goal · Can " +
      order.guest +
      " buy a " +
      order.bun +
      " bun with " +
      order.budget +
      " coins?";
  for (const node of document.querySelectorAll(".flow [data-role]")) {
    node.querySelector("span").textContent = (board ? guide : captions)[
      node.dataset.role
    ];
    if (node.dataset.role === part[phase])
      node.setAttribute("aria-current", "step");
    else node.removeAttribute("aria-current");
  }
  const active = document.querySelector(".counter-route [aria-current] button");
  $("acting-role").textContent = ended ? "Order complete" : active ? "In play · " + active.textContent : "Design review";
  inspectRole(part[phase] || "model");
}

function render() {
  const first = order.id === "plum";
  $("request").textContent = order.guest + " wants a " + order.bun + " bun";
  $("purse").textContent = "Purse · " + order.budget + " coins";
  $("slip-label").textContent = observation
    ? "Today’s tray slip"
    : "Yesterday’s menu";
  $("slip-text").textContent = observation
    ? observation.bun +
      " · " +
      observation.stock +
      " left · " +
      observation.price +
      " coins"
    : order.bun + " buns · 1 coin";
  const tray = $("bun-count");
  tray.replaceChildren();
  if (observation) {
    for (let i = 0; i < observation.stock; i++) {
      const bun = document.createElement("i");
      tray.append(bun);
    }
  }
  document.querySelector(".illustration").dataset.phase = phase;
  $("after-receipt").hidden = phase !== "receipt" && phase !== "badge";
  $("marks").textContent = stamps.size + " / 3 tray stamps";
  $("choices").replaceChildren();
  $("feedback").textContent = note;
  $("trace").textContent = trace.length
    ? trace.join(" → ")
    : "The guest’s request and yesterday’s menu are all the model has seen.";
  drawOrder();
  const who = order.guest;
  if (phase === "start") {
    show(
      "Can " + who + " afford breakfast?",
      "The tray changes every morning. Your goal is to tell " +
        who +
        " whether a " +
        order.bun +
        " bun fits the purse. A language model generates text from its input. Give it yesterday’s menu and hear its reply.",
      "1 · Meet the model",
    );
    action("Ask the model about breakfast", () => {
      record("Read yesterday’s menu");
      next("draft");
    });
    if (stamps.size)
      action(
        "Run the helper I built",
        () => {
          const proposal = modelProposal(order, null);
          observation = dispatch(proposal, order, orders).observation;
          saved = checkpoint(order, observation);
          evidence = resume(order, saved);
          saveProgress();
          record("Model requested the " + order.bun + " tray");
          record("Harness allowed the lookup");
          record(
            "Tool returned " +
              observation.stock +
              " at " +
              observation.price +
              " coins",
          );
          record("Runtime recovered the filed case");
          next("decide");
        },
        "secondary",
      );
  } else if (phase === "draft") {
    show(
      "“Yesterday, a bun cost one coin.”",
      "A language model generates a reply from its input. That sentence answers a question about yesterday. What would help it answer the guest’s question about today?",
      "1 · Meet the model",
    );
    action("Give the helper a way to look", () => next("design"));
    action(
      "Ask for a more confident answer",
      () =>
        retry(
          "“I’m sure it was one coin yesterday.” The wording changed. Today’s stock and price are still unknown.",
        ),
      "secondary",
    );
  } else if (phase === "design") {
    show(
      "Give the model a tool",
      "A tool is a function the program can run. Attach readTray to the helper. With the goal and the tool description, the model can propose which tray to check.",
      "2 · Build the harness",
    );
    action("Attach the tray reader", () => {
      const proposal = modelProposal(order, null);
      record("Model proposes readTray(" + proposal.bun + ")");
      next("permit");
    });
  } else if (phase === "permit") {
    show(
      "Which request may run?",
      "The harness is the code around the model. It checks the proposed action and its arguments, calls the allowed tool, and returns the result. " +
        who +
        " asked for a price check.",
      "2 · Build the harness",
    );
    action("Run readTray(" + order.bun + ")", () => {
      const checked = dispatch(modelProposal(order, null), order, orders);
      observation = checked.observation;
      record("Harness allowed the lookup");
      record("Tool returned " + observation.stock + " at " + observation.price + " coins");
      next("read");
    });
    action(
      "Try buyBun(" + order.bun + ")",
      () => {
        const attempted = dispatch(
          { tool: "buyBun", bun: order.bun },
          order,
          orders,
        );
        if (!attempted.allowed) {
          refused = "Rejected buyBun(" + order.bun + ")";
          record(refused);
          next("permit", "Blocked by the harness. This guest authorized a lookup. No purchase or charge occurred.");
        }
      },
      "secondary",
    );
  } else if (phase === "read") {
    show(
      "Read the fresh tray slip",
      "The tool read the bakery’s register. Its result says “" +
        $("slip-text").textContent +
        ".” This observation gives the next model turn evidence it could not get from yesterday’s menu.",
      "3 · Observe the world",
    );
    action("Put the slip in the case", () => next("file"));
  } else if (phase === "file") {
    show(
      "The shift bell rings",
      "An agent runtime runs the turns and manages the case. In this bakery it can save the goal and tool result so the next clerk can finish. Try handing over just the guest’s name.",
      "4 · Run and resume",
    );
    action("File the order and tray slip", () => {
      saved = checkpoint(order, observation);
      saveProgress();
      record("Runtime saved the order and slip");
      next("handoff");
    });
    action(
      "Hand over a name only",
      () => {
        saved = { orderId: order.id };
        record("Handed over the name without a tray slip");
        next("handoff");
      },
      "secondary",
    );
  } else if (phase === "handoff") {
    show(
      "Reopen the order at the next shift",
      "The previous clerk has left. A new worker reads only the case file you handed over.",
      "4 · Run and resume",
    );
    action("Ring the shift bell", () => {
      evidence = resume(order, saved);
      if (!evidence) {
        record("Next clerk could not recover the tray slip");
        next(
          "file",
          "The new clerk found a name but no tray slip. Refile the original observation so the next clerk can answer.",
        );
        return;
      }
      record("New clerk recovered " + evidence.bun + " slip");
      next("decide");
    });
  } else if (phase === "decide") {
    show(
      "What should the agent do now?",
      "Act as the model on its next turn. " +
        who +
        " has " +
        order.budget +
        " coins. The recovered slip shows " +
        evidence.stock +
        " buns at " +
        evidence.price +
        " coins each. Which reply follows the evidence?",
      "5 · Decide and stop",
    );
    for (const [id, label] of Object.entries(answers))
      action(label, () => receive(id));
  } else if (phase === "receipt") {
    show(
      "Tray stamp earned",
      who +
        " received an answer grounded in today’s tray. " +
        (first
          ? "Try a new tray. The same helper can choose a different answer when the evidence changes."
          : "Read the run below to see which observation changed the answer."),
      "Order complete",
    );
    for (const ticket of orders.filter((row) => row.id !== order.id))
      action(
        (stamps.has(ticket.id) ? "Replay" : "Take") +
          " the " +
          ticket.bun +
          " order",
        () => start(ticket.id),
        "secondary",
      );
    if (stamps.size === orders.length)
      action("Help at the town job board", () => {
        jobIndex = 0;
        next("jobs");
      });
  } else if (phase === "jobs") {
    const job = jobs[jobIndex];
    show(
      job.task,
      "Pick a design for this town job. A single model reply, a workflow with fixed steps, and a model choosing its next tool solve different problems.",
      "Town job board · " + (jobIndex + 1) + " of 3",
    );
    for (const [id, label] of [
      ["model", "One model reply"],
      ["workflow", "Fixed workflow"],
      ["agent", "Agent with tools"],
    ])
      action(label, () => {
        if (id !== job.right) {
          retry(job.why + " Try the design that fits.");
          return;
        }
        next("job-slip", job.why);
      });
  } else if (phase === "job-slip") {
    show("Job assigned", jobs[jobIndex].task, "Town job board");
    action(
      jobIndex === 2 ? "Collect the bakery bell" : "Take the next town job",
      () => {
        if (++jobIndex === jobs.length) {
          badge = true;
          saveProgress();
          next("badge");
        } else next("jobs");
      },
    );
  } else {
    show(
      "Bakery bell earned",
      "You built a helper, recovered its case, and selected a design for three new jobs. On the next street, use this loop to find a missing lunchbox.",
      "Beginner reward",
    );
    action("Replay the breakfast shift", () => start("plum"), "secondary");
    const link = document.createElement("a");
    link.className = "next";
    link.href = "first-turn.html?study=route-01#register";
    link.textContent = "Follow the lunchbox clue →";
    $("choices").append(link);
  }
}
order = orders.find((o) => !stamps.has(o.id)) || orders[0];
const filedOrder = orders.find(
  (row) => row.id === progress?.activeCase?.orderId,
);
if (filedOrder && resume(filedOrder, progress.activeCase)) {
  order = filedOrder;
  saved = progress.activeCase;
  observation = resume(order, saved);
  record("Runtime reopened the saved " + order.bun + " case");
  phase = "handoff";
  note =
    "Your order file survived the page reload. Ring the bell to pass it to the next clerk.";
  render();
} else if (badge) {
  phase = "badge";
  note = "Your bakery bell is saved on this device.";
  render();
} else if (stamps.size === orders.length) {
  phase = "jobs";
  note = "";
  render();
} else {
  phase = "start";
  note = "";
  render();
}
