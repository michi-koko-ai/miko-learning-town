import { move, startCase } from "./picnic-bench.mjs?v=105";

const dialog = document.getElementById("ticket-turns");
const launch = document.getElementById("ticket-launch");
const key = "miko-ticket-window-v1";
const names = ["plum", "moon", "star"];
const roles = ["Model", "Harness", "Tool", "Runtime", "Next turn"];
const route = ["match", "propose", "scope", "run", "save"];
const labels = {
  inspect: "Ask the model for a lookup",
  guess: "Trust yesterday’s label",
  check: "Check Koko’s permission and run it",
  draft: "Report that the box was found",
  save: "Save the clue for Koko",
  empty: "Give her an empty case",
  bookshop: "Visit the bookshop",
  ferry: "Visit the ferry",
  askBaker: "Ask the baker for help",
  close: "Confirm the return",
  handoff: "Report the handoff",
  another: "Draw the next ticket →",
  trace: "Ask the depot to trace it",
  delivered: "Mark the parcel delivered",
  replay: "Play the three tickets again",
};
const at = (id) => dialog.querySelector("#ticket-" + id);
let day = 0,
  history = [],
  checkpoint = null,
  run = startCase(),
  transferPassed = false,
  tabOnly = false;

function isSavedClue(ticket, saved) {
  return (
    ticket?.day === day &&
    ticket.stage === 5 &&
    ticket.call?.tool === "readSlip" &&
    ticket.call.guest === "Koko" &&
    ticket.allowed === "readSlip" &&
    ticket.receipt === null &&
    ticket.observation?.tag === names[day] &&
    typeof ticket.observation.text === "string" &&
    ["bookshop", "ferry", null].includes(ticket.observation.keeper) &&
    route.every((step, i) => saved.history[i] === step)
  );
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (
      !saved ||
      !Number.isInteger(saved.day) ||
      !names[saved.day] ||
      !Array.isArray(saved.history)
    )
      return;
    day = saved.day;
    run = startCase(day);
    if (isSavedClue(saved.checkpoint, saved)) {
      checkpoint = saved.checkpoint;
      run = structuredClone(checkpoint);
      history = [...route];
    }
    const choices = new Set([
      ...route,
      "bookshop",
      "ferry",
      "askBaker",
      "close",
      "handoff",
    ]);
    for (const action of saved.history.slice(history.length, 7)) {
      if (!choices.has(action)) break;
      const next = move(run, action).state;
      if (next === run) break;
      history.push(action);
      run = next;
    }
    if (run.stage === 1 || run.stage === 3) {
      // These intermediate moves cannot be the end of a complete button press.
      run = startCase(day);
      history = [];
      checkpoint = null;
    }
    transferPassed =
      day === 2 && run.stage === 7 && saved.transferPassed === true;
  } catch {}
}
function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ day, history, checkpoint, transferPassed }),
    );
  } catch {
    tabOnly = true;
  }
}
const parcelCase = () => day === 2 && run.stage === 7;
const buildings = { bookshop: "Bookshop", askBaker: "Bakery", ferry: "Ferry" };
function placeCat(place) {
  at("cat").dataset.place = place;
  at("cat").setAttribute("aria-label", "Koko at the " + buildings[place]);
}
function button(id, label = labels[id]) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.ticket = id;
  b.textContent = label;
  return b;
}
function text(id, value) {
  at(id).textContent = value;
}
function show({ title, goal, label, slip, prompt, actions, active, progress }) {
  text("title", title);
  const aim = document.createElement("b");
  aim.textContent = "What you’re learning";
  at("aim").replaceChildren(aim, " · " + goal);
  at("slip").querySelector("b").textContent = label;
  at("slip").querySelector("p").textContent = slip;
  text("prompt", prompt);
  at("flow").replaceChildren(
    ...roles.map((role, i) => {
      const li = document.createElement("li"),
        badge = document.createElement("span");
      if (i === active) li.setAttribute("aria-current", "step");
      badge.textContent = role;
      li.append(badge);
      return li;
    }),
  );
  const choosingPlace = run.stage === 5;
  placeCat((run.stage >= 6 && run.observation?.keeper) || "askBaker");
  at("buildings").replaceChildren(
    ...Object.entries(buildings).map(([id, title]) => {
      if (choosingPlace) {
        const b = button(id, title);
        b.setAttribute("aria-label", labels[id]);
        return b;
      }
      const sign = document.createElement("span");
      sign.textContent = title;
      return sign;
    }),
  );
  at("choices").replaceChildren(
    ...(choosingPlace ? [] : actions.map((id) => button(id))),
  );
  text("feedback", "");
  text(
    "score",
    progress +
      " · Scripted model and local tools" +
      (tabOnly ? " · Progress kept in this tab" : ""),
  );
}
function draw(focus = false) {
  const { stage, observation, receipt } = run;
  const tag = names[day];
  text(
    "case",
    "Bakery Lane · Ticket " + (day + 1) + " of 3 · " + tag + " lunchbox",
  );
  const base = { progress: day + Number(stage === 7) + " / 3 tickets checked" };
  if (stage === 0)
    show({
      ...base,
      active: 0,
      title: "Where did Koko’s lunchbox go?",
      goal: "An agent can choose what to do next when the answer depends on a fresh clue.",
      label: "Yesterday’s shelf label",
      slip:
        "The " +
        tag +
        " box was at the bakery. Koko has checked the shelf today and it is empty.",
      prompt: "What should Michi do first?",
      actions: ["guess", "inspect"],
    });
  if (stage === 2)
    show({
      ...base,
      active: 1,
      title: "Who opens the register?",
      goal: "A model can propose an action. The harness is the code that checks and dispatches it.",
      label: "Model’s proposal",
      slip:
        run.call.tool +
        "(" +
        run.call.guest +
        ") · The register is still closed.",
      prompt: "Which move gets a current observation?",
      actions: ["check", "draft"],
    });
  if (stage === 4)
    show({
      ...base,
      active: 2,
      title: "Carry the clue into the next shift",
      goal: "A tool is a function. Its actual output is an observation. This runtime can save it across a shift change.",
      label: "Tool observation",
      slip: observation.text,
      prompt:
        "Michi is leaving and the register is closing. What should Koko receive?",
      actions: ["empty", "save"],
    });
  if (stage === 5)
    show({
      ...base,
      active: 3,
      title: "Which way should Koko go?",
      goal: "The runtime carries the saved result into the next model turn. Use the keeper field to choose the next action.",
      label: "Reopened case PIC-" + (day + 1),
      slip: observation.text,
      prompt: "Play the model’s next decision.",
      actions: ["bookshop", "ferry", "askBaker"],
    });
  if (stage === 6)
    show({
      ...base,
      active: 4,
      title: "What can the agent report?",
      goal: "Stop when there is evidence for the outcome. An accepted investigation and a returned lunchbox have different receipts.",
      label: "Outcome from the keeper or baker",
      slip: receipt,
      prompt: "Which message fits this receipt?",
      actions: ["close", "handoff"],
    });
  if (stage === 7 && day < 2)
    show({
      ...base,
      active: 4,
      title:
        run.outcome === "returned"
          ? "Koko got her lunchbox!"
          : "The baker takes the case",
      goal: "The checked lookup gave the agent a reason to choose this keeper. On the next shift the same code reads a different ticket.",
      label:
        run.outcome === "returned" ? "Return receipt" : "Investigation receipt",
      slip: receipt,
      prompt: "Change only the bakery register. Where will the same helper go?",
      actions: ["another"],
    });
  if (parcelCase() && !transferPassed)
    show({
      ...base,
      active: 4,
      title: "Try this at a parcel desk",
      goal: "Decide what an agent can claim when its last observation is incomplete.",
      label: "Carrier’s latest scan",
      slip: "Parcel K7 left the sorting shed. Its pickup desk is blank. There is no delivery signature.",
      prompt: "What can the parcel helper do now?",
      actions: ["delivered", "trace"],
    });
  if (transferPassed)
    show({
      ...base,
      active: 4,
      title: "Koko’s keeper stamp is yours",
      goal: "You followed a model proposal, a harness check, a tool observation and a runtime checkpoint through three different endings.",
      label: "Three lunchbox tickets and a parcel",
      slip: "Plum went to the Bookshop. Moon went to the Ferry. The baker accepted the star case. The parcel still needs a trace.",
      prompt:
        "Build the whole helper next, or read how engineers use this loop.",
      actions: ["replay"],
    });
  at("lane").hidden = parcelCase();
  at("sources").hidden = !transferPassed;
  dialog.classList.toggle("keeper-stamped", transferPassed);
  if (focus) at("title").focus();
}
function act(id) {
  if (id === "replay" && transferPassed) {
    day = 0;
    history = [];
    checkpoint = null;
    run = startCase();
    transferPassed = false;
  } else if (id === "another" && run.stage === 7 && day < 2) {
    day++;
    // Re-run the same model proposal, checked tool and checkpoint for the new ticket.
    history = [...route];
    run = history.reduce(
      (state, step) => move(state, step).state,
      startCase(day),
    );
    checkpoint = structuredClone(run);
  } else if (parcelCase()) {
    if (id !== "trace") {
      text(
        "feedback",
        "The carrier has supplied no delivery signature. Which move can gather the missing evidence?",
      );
      return;
    }
    transferPassed = true;
  } else {
    const steps = { inspect: ["match", "propose"], check: ["scope", "run"] }[
      id
    ] || [id];
    let next = run;
    for (const action of steps) {
      const result = move(next, action);
      if (result.state === next) {
        if (run.stage === 5 && Object.hasOwn(buildings, id)) placeCat(id);
        text(
          "feedback",
          run.stage === 0
            ? "The shelf is empty today. A current register lookup can identify a new lead."
            : run.stage === 2
              ? "A proposed lookup contains no keeper or return receipt. Let the harness run the permitted tool."
              : result.feedback,
        );
        return;
      }
      next = result.state;
    }
    run = next;
    history.push(...steps);
    if (run.stage === 5) checkpoint = structuredClone(run);
  }
  persist();
  draw(true);
}
dialog.addEventListener("click", (event) => {
  const b = event.target.closest("button[data-ticket]");
  if (b) act(b.dataset.ticket);
});
function open() {
  draw();
  dialog.showModal();
  at("title").focus({ preventScroll: true });
}
launch.addEventListener("click", (event) => {
  if (
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  const u = new URL(location.href);
  u.searchParams.set("lesson", "tickets");
  window.history.replaceState(null, "", u);
  open();
});
dialog.addEventListener("close", () => {
  const u = new URL(location.href);
  if (u.searchParams.get("lesson") === "tickets") {
    u.searchParams.delete("lesson");
    window.history.replaceState(null, "", u);
  }
  (launch.getClientRects().length
    ? launch
    : document.querySelector("#street-frame")
  ).focus({ preventScroll: true });
});
restore();
if (new URLSearchParams(location.search).get("lesson") === "tickets") open();
