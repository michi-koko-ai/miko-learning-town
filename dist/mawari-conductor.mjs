const jobs = [
  {
    stamp: "bun",
    goal: "Koko has two coins. Can she buy a plum bun today?",
    proposal: "Propose read_tray(plum)",
    call: "Dispatch tray call 8",
    current: "Call 8 · plum bun costs three coins",
    stale: "Call 7 · plum bun costs two coins",
    answer: "Ask Koko about another bun",
    tempting: "Promise Koko the plum bun",
    why: "The three-coin price exceeds Koko’s two-coin budget.",
  },
  {
    stamp: "blue",
    goal: "Koko needs the blue ferry’s departure gate for this sailing.",
    proposal: "Propose read_gate(blue ferry)",
    call: "Dispatch gate call 12",
    current: "Call 12 · depart at Cedar",
    stale: "Call 11 · depart at Willow",
    answer: "Send Koko to Cedar",
    tempting: "Send Koko to Willow",
    why: "The current gate tool returned Cedar for this sailing.",
  },
];
const stages = [
  {
    prompt: "Which lookup should the model propose?",
    key: "proposal",
    role: "Model proposal",
  },
  {
    prompt: "Which action should the harness check and run?",
    key: "call",
    role: "Checked tool call",
  },
  {
    prompt: "Which observation should the runtime append?",
    key: "current",
    role: "Tool receipt saved by runtime",
  },
  {
    prompt: "What should the model say on its next turn?",
    key: "answer",
    role: "Next model turn",
  },
];
export function startConductor(award, rewards) {
  const id = (name) => document.getElementById(name);
  let ticket = 0,
    step = 0;
  function draw() {
    const job = jobs[ticket],
      cards = id("slips");
    id("job").textContent = job.goal;
    cards.replaceChildren();
    id("change-job").hidden = step !== stages.length;
    if (step === stages.length) {
      id("needed").textContent =
        "The guest’s current observation reached the next turn.";
      id("change-job").textContent =
        ticket === 0 ? "Take the ferry order →" : "Replay the bakery order";
      return;
    }
    const active = stages[step];
    id("needed").textContent = step + 1 + " / 4 · " + active.prompt;
    const choices = [
      ["answer", "proposal", "stale"],
      ["stale", "current", "call"],
      ["stale", "current", "tempting"],
      ["tempting", "answer", "stale"],
    ][step];
    for (const key of choices) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = job[key];
      b.dataset.slip = key;
      cards.append(b);
      b.onclick = () => {
        if (key !== active.key) {
          id("trace-result").textContent =
            key === "stale"
              ? "That receipt belongs to the preceding call. Match this guest’s lookup first."
              : key === "tempting"
                ? "That answer uses the echo sprite’s old receipt. Read the current tool result."
                : "This card belongs at another step. " + active.prompt;
          return;
        }
        const log = document.createElement("li"),
          role = document.createElement("b");
        role.textContent = active.role + " · ";
        log.append(role, document.createTextNode(job[key]));
        id("history").append(log);
        step++;
        id("trace-result").textContent = step === stages.length ? job.why : "";
        if (step === stages.length) {
          award(job.stamp);
          if (rewards.has("bun") && rewards.has("blue"))
            id("trace-result").textContent +=
              " Echo sprite befriended. Conductor’s bell earned.";
        }
        draw();
        (cards.querySelector("button") || id("change-job")).focus({
          preventScroll: true,
        });
      };
    }
  }
  id("change-job").onclick = () => {
    ticket = 1 - ticket;
    step = 0;
    id("history").replaceChildren();
    id("trace-result").textContent = "";
    draw();
    id("slips").querySelector("button").focus({ preventScroll: true });
  };
  draw();
}
