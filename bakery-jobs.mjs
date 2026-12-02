const jobs = [
  {
    order:
      "Koko has written the ingredients on a card. She wants a friendly one-sentence description for the menu.",
    fit: "model",
    clue: "The complete input is already on the card. One model response can rewrite it.",
  },
  {
    order:
      "Every paid bun has an order number. For every pickup, the clerk must scan it, look up the shelf and print that shelf number.",
    fit: "workflow",
    clue: "The baker already knows the sequence for every pickup. A fixed workflow can run those steps.",
  },
  {
    order:
      "Hana’s lunchbox is missing. The first lookup may reveal a locker, an unsigned handoff, or a signed return. Each clue could require a different search.",
    fit: "agent",
    clue: "The search path is open. The model can choose a permitted next action from the latest clue. The harness controls the tools and the runtime carries the case forward.",
  },
];
const orders = [
  [
    {
      ticket: "Plum and rice",
      flow: [
        "Read plum and rice",
        "Draft ‘A soft rice bun with a plum center’",
        "Michi checks the description",
      ],
    },
    {
      ticket: "Peach and rice",
      flow: [
        "Read peach and rice",
        "Draft ‘A soft rice bun with a peach center’",
        "Michi checks the description",
      ],
    },
  ],
  [
    {
      ticket: "Order 7, east shelf",
      flow: ["Scan order 7", "Read shelf → east", "Print east pickup slip"],
    },
    {
      ticket: "Order 7, west shelf",
      flow: ["Scan order 7", "Read shelf → west", "Print west pickup slip"],
    },
  ],
  [
    {
      ticket: "Locker 3 clue",
      flow: [
        "Model asks for the register",
        "Harness calls the register tool",
        "Runtime saves locker 3",
        "Model requests the locker log",
        "Stop at Hana’s matching receipt",
      ],
    },
    {
      ticket: "Unsigned handoff",
      flow: [
        "Model asks for the register",
        "Harness calls the register tool",
        "Runtime saves the unsigned handoff",
        "Model requests the courier log",
        "Ask Hana to confirm the candidate parcel",
      ],
    },
    {
      ticket: "Signed return",
      flow: [
        "Model asks for the register",
        "Harness calls the register tool",
        "Runtime saves Hana’s signed receipt",
        "Model reports the confirmed return",
        "Stop the search",
      ],
    },
  ],
];
const get = (id) => document.getElementById(id);
let index = 0;
function draw() {
  get("job-count").textContent = "Order " + (index + 1) + " of " + jobs.length;
  get("job-problem").textContent = jobs[index].order;
  get("job-result").textContent = "";
  get("job-flow").replaceChildren();
  get("job-next").hidden = true;
  get("job-variant").hidden = true;
}
get("job-options").addEventListener("click", (e) => {
  const button = e.target.closest("[data-fit]");
  if (!button) return;
  const job = jobs[index];
  if (button.dataset.fit !== job.fit) {
    get("job-result").textContent = [
      "Look at the ingredient card. Does Michi need any new facts or actions?",
      "Check the steps printed on the pickup ticket. Who decides the sequence?",
      "The order leaves several next steps open. Who can choose a tool when a new clue arrives?",
    ][index];
    get("job-flow").replaceChildren();
    get("job-next").hidden = true;
    get("job-variant").hidden = true;
    return;
  }
  get("job-result").textContent = job.clue;
  get("job-ticket").replaceChildren(
    ...orders[index].map((order, i) => new Option(order.ticket, i)),
  );
  get("job-variant").hidden = false;
  showFlow();
  get("job-next").textContent =
    index === jobs.length - 1
      ? "Play the orders again"
      : "Take the next order →";
  get("job-next").hidden = false;
});
function showFlow() {
  const order = orders[index][Number(get("job-ticket").value)];
  get("job-flow").replaceChildren(
    ...order.flow.map((step) => {
      const li = document.createElement("li");
      li.textContent = step;
      return li;
    }),
  );
}
get("job-ticket").onchange = showFlow;
get("job-next").onclick = () => {
  index = (index + 1) % jobs.length;
  draw();
  get("job-problem").focus({ preventScroll: true });
};
draw();
get("job-game").disabled = false;
