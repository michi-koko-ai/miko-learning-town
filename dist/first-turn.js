(() => {
  const byId = (id) => document.getElementById(id);
  const ticket = "K17";
  const cases = {
    ferry: {
      label: "Ferry slip",
      place: "Ferry keeper has the plum box. Return signature is empty.",
      action: "follow",
      result:
        "Visit the ferry keeper. A location is a lead. The box still needs to reach Koko.",
      stamp: "Follow a lead",
    },
    blank: {
      label: "Blank slip",
      place: "The keeper field is blank. Return signature is empty.",
      action: "ask",
      result:
        "Ask the bakery clerk for a fresh lead. Keep Koko’s case open while you wait.",
      stamp: "Ask for help",
    },
    signed: {
      label: "Signed return",
      place: "Tag plum/K17 matches. Koko signed for the return.",
      action: "close",
      result:
        "Close this case. The tag matches Koko’s ticket and her signature confirms the return.",
      stamp: "Stop with evidence",
    },
  };
  const pages = [
    [
      "Your goal",
      "What would count as success?",
      "The agent needs a goal and a way to tell it has finished. What should Michi try to establish?",
      "Koko asks, “Could you bring my plum lunchbox back?”",
    ],
    [
      "Model",
      "What should the model propose?",
      "A language model generates a possible next move using the goal and available tools. Today’s keeper is still unknown.",
      "Yesterday’s shelf label · Bakery · No return signature",
    ],
    [
      "Harness",
      "Which call may the harness run?",
      "The harness is the code that checks a proposed action, dispatches the allowed tool and gives its result back to the model.",
      "Tool available · readRegister(ticket) · Koko owns K17",
    ],
    [
      "Tool",
      "Read the result from the register",
      "A tool is a function. The harness just called this one with K17. Its reply is an observation the agent can use.",
      "",
    ],
    [
      "Runtime",
      "Save enough to resume",
      "The runtime carries the case from turn to turn. Record the ticket and today’s actual observation so the next turn can use them.",
      "",
    ],
    [
      "Next decision",
      "What should Michi do now?",
      "Use the observation saved in Koko’s case. Choose an action that moves her toward the goal.",
      "",
    ],
    ["Turn complete", "", "", ""],
  ];
  const key = "miko-first-turn-v1";
  const read = (store, k) => {
    try {
      return window[store].getItem(k);
    } catch {
      return null;
    }
  };
  const write = (store, k, v) => {
    try {
      window[store].setItem(k, v);
    } catch {}
  };
  const make = (day) => ({ day, step: 0, observation: null, record: null });
  function restore() {
    try {
      const val = JSON.parse(read("sessionStorage", key));
      if (
        val &&
        Object.hasOwn(cases, val.day) &&
        Number.isInteger(val.step) &&
        val.step >= 0 &&
        val.step <= 6
      ) {
        const state = make(val.day);
        state.step = val.step;
        if (state.step >= 3) {
          if (val.observation !== cases[val.day].place) return make(val.day);
          state.observation = val.observation;
        }
        if (state.step >= 5) {
          if (
            val.record?.ticket !== ticket ||
            val.record.observation !== val.observation
          )
            return make(val.day);
          state.record = { ticket, observation: val.record.observation };
        }
        return state;
      }
    } catch {}
    return make("ferry");
  }
  function readRegister(day, id) {
    return id === ticket ? cases[day].place : null;
  }
  // One fixed request crosses a shift boundary. Each switch affects the actual handoff.
  function previewHandoff() {
    const connected = byId("wire-tool").checked, save = byId("wire-save").checked;
    const observation = connected ? readRegister("ferry", ticket) : null;
    const handoff = save ? { ticket, observation } : null;
    const lookup = connected ? "harness runs register → ferry clue" : "harness reports tool unavailable";
    const next = handoff?.observation ? "Koko opens K17 and follows the ferry clue." :
      handoff ? "Koko opens K17 with no clue and asks the clerk." :
      "Koko opens a fresh shift with no saved ticket. She must recover the case.";
    byId("wire-trace").textContent = "Model proposes K17 lookup → " + lookup + " → shift change. " + next;
  }
  for (const id of ["wire-tool", "wire-save"]) byId(id).addEventListener("change", previewHandoff);
  previewHandoff();
  let state = restore();
  const labels = [
    [
      ["guess", "Name any shelf"],
      ["goal", "Return Koko’s matching box"],
    ],
    [
      ["claim", "Say it is at the bakery"],
      ["propose", "Propose readRegister(K17)"],
    ],
    [
      ["wrong", "Run a lookup for K71"],
      ["dispatch", "Check and run K17"],
    ],
    [["inspect", "Carry the tool reply into the run"]],
    [
      ["guess-save", "Save yesterday’s bakery label"],
      ["save", "Save ticket and observation"],
    ],
    [
      ["follow", "Visit the ferry keeper"],
      ["ask", "Ask the bakery clerk"],
      ["close", "Close the case"],
    ],
  ];
  const correct = ["goal", "propose", "dispatch", "inspect", "save"];
  const tips = {
    guess:
      "A shelf name alone cannot tell Koko that her box came back. Look for a matching tag and a confirmed return.",
    claim:
      "That label is from yesterday. The model has generated a place without checking today’s register.",
    wrong:
      "K71 belongs to another guest. The harness rejected the request before calling the tool. Koko has K17.",
    "guess-save":
      "That note loses the tool result. A new shift would inherit yesterday’s location.",
  };
  function draw(focus) {
    const s = state.step,
      day = cases[state.day],
      p = pages[s];
    byId("part").textContent =
      (s < 6 ? "Panel " + (s + 1) + " of 6 · " : "") + p[0];
    byId("case-title").textContent = s === 6 ? day.stamp : p[1];
    byId("explain").textContent = s === 6 ? day.result : p[2];
    const earned = (d) =>
      (d === state.day && s === 6) ||
      read("localStorage", key + "/" + d) === "true";
    const stamps = byId("turn-stamps");
    stamps.hidden = s !== 6;
    if (!stamps.hidden)
      stamps.replaceChildren(
        ...Object.entries(cases).map(([d, c]) => {
          const item = document.createElement("li");
          item.classList.toggle("inked", earned(d));
          item.textContent = c.stamp;
          item.setAttribute(
            "aria-label",
            c.stamp + (earned(d) ? " earned" : " still to earn"),
          );
          return item;
        }),
      );
    const moving = byId("moving-ticket");
    moving.style.left = 8 + 14 * s + "%";
    moving.textContent = s === 6 ? "✓" : s >= 3 ? "▤" : "✉";
    byId("slip").textContent =
      s === 6
        ? "Today’s evidence · " + state.record.observation
        : s === 5
          ? state.record.ticket + " · " + state.record.observation
          : s >= 3
            ? ticket + " · " + state.observation
            : p[3];
    byId("record").textContent = state.record
      ? state.record.ticket + " · " + state.record.observation
      : "No observation saved yet.";
    const buttons =
      s === 6
        ? Object.entries(cases)
            .filter(([d]) => d !== state.day)
            .map(([d, c]) => [
              "again-" + d,
              "Play the " + c.label.toLowerCase(),
            ])
        : labels[s];
    byId("options").replaceChildren(
      ...buttons.map(([k, t]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.move = k;
        b.textContent = t;
        return b;
      }),
    );
    byId("courier-job").hidden = s !== 6;
    byId("answer").textContent = "";
    [...byId("turn-flow").children].forEach((el, i) => {
      el.classList.toggle("done", i < s);
      if (i === s) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    if (focus) byId("case-title").focus({ preventScroll: true });
  }
  byId("options").addEventListener("click", (e) => {
    const b = e.target.closest("[data-move]");
    if (!b) return;
    const k = b.dataset.move,
      s = state.step,
      day = cases[state.day];
    if (s === 6) {
      const d = k.slice(6);
      if (!Object.hasOwn(cases, d)) return;
      state = make(d);
    } else {
      if (s === 2 && (k === "wrong" || k === "dispatch")) {
        const requested = k === "wrong" ? "K71" : ticket;
        if (requested !== ticket) {
          byId("answer").textContent = tips.wrong;
          return;
        }
        state.observation = readRegister(state.day, requested);
      }
      if (k !== (s === 5 ? day.action : correct[s])) {
        byId("answer").textContent =
          tips[k] ||
          (state.day === "signed"
            ? "Koko already signed for this matching box. Check whether the goal has been met."
            : state.day === "blank"
              ? "This slip gives no keeper or signed return. Which action could give you fresh evidence?"
              : "The ferry keeper is named, but Koko has no signed return. Follow that specific lead.");
        return;
      }
      if (s === 4) state.record = { ticket, observation: state.observation };
      if (s === 5) write("localStorage", key + "/" + state.day, "true");
      state.step++;
    }
    write("sessionStorage", key, JSON.stringify(state));
    draw(true);
  });
  draw(false);
})();
