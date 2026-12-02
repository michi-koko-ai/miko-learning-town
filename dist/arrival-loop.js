import { showDesk } from "./parcel-desk.mjs";

// The paper slip is the observation. Each role sees the same selected case.
(() => {
  const trace = document.querySelector(".arrival-trace");
  if (!trace) return;
  const panel = trace.querySelector("#arrival-inspector");
  const slips = {
    ferry: {
      note: "Ferry keeper has the box",
      action: "visit the ferry keeper",
      state: "open",
      event: "ferry lead",
    },
    blank: {
      note: "No keeper listed",
      action: "ask the baker for another lead",
      state: "waiting for a clue",
      event: "missing lead",
    },
    signed: {
      note: "Koko signed for the matching plum lunchbox",
      action: "finish the case",
      state: "closed",
      event: "signed return",
    },
  };
  const parts = {
    Model(s) {
      return [
        "A language model learns patterns in text and predicts the next token. Here it gets Koko’s goal and the observation “" +
          s.note +
          "”. It proposes the next move, “" +
          s.action +
          "”.",
        "Goal + observation → proposed move",
      ];
    },
    Harness(s) {
      return [
        "The harness checks that readRegister is allowed and that K17 is Koko’s ticket. It calls the tool and returns “" +
          s.note +
          "” to the model.",
        "Proposed readRegister(K17) → check arguments → call tool → return observation",
      ];
    },
    Tool(s) {
      return [
        "The bakery register looks up ticket K17. Its recorded result is “" +
          s.note +
          "”. That is the clue Michi can act on.",
        "Ticket K17 → register lookup → " + s.event,
      ];
    },
    Runtime(s) {
      return [
        "The runtime records the " +
          s.event +
          " for K17. The case is now " +
          s.state +
          ". Reopening the case restores that state.",
        "Case K17 → record " + s.event + " → " + s.state,
      ];
    },
  };
  const buttons = [];
  let role = null;
  function show() {
    panel.hidden = !role;
    buttons.forEach((b) =>
      b.setAttribute("aria-expanded", String(b.dataset.part === role)),
    );
    if (!role) return;
    const slip = trace.querySelector("input:checked").id.replace("slip-", "");
    const [event, flow] = parts[role](slips[slip]);
    showDesk(role, slip);
    trace.querySelector("#arrival-role").textContent =
      role + " · Koko’s ticket K17";
    trace.querySelector("#arrival-event").textContent = event;
    trace.querySelector("#arrival-flow").textContent = flow;
  }
  for (const title of trace.querySelectorAll("ol li b")) {
    const name = title.textContent;
    if (!parts[name]) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.part = name;
    button.setAttribute(
      "aria-label",
      "Trace the " + name.toLowerCase() + " on this slip",
    );
    button.setAttribute("aria-controls", "arrival-inspector");
    button.append(...title.childNodes);
    title.append(button);
    buttons.push(button);
    button.onclick = () => {
      role = role === name ? null : name;
      show();
      if (role) panel.scrollIntoView({block: "nearest"});
    };
  }
  trace.addEventListener("change", show);
  trace.querySelector("#arrival-close").onclick = () => {
    const previous = buttons.find((b) => b.dataset.part === role);
    role = null;
    show();
    previous?.focus();
  };
  if (new URLSearchParams(location.search).get("lesson") === "parcel-desk" && !location.hash) {
    role = "Model";
    show();
    buttons[0].focus();
  } else show();
})();
