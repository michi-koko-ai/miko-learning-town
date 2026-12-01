import { createPartsTray } from "./picnic-parts.mjs?v=102";

// The stand-in model proposes a call. Only the harness can dispatch the local town tools.
const shifts = [
  { tag: "plum", keeper: "bookshop", desk: "Bookshop" },
  { tag: "moon", keeper: "ferry", desk: "Ferry" },
  { tag: "star", keeper: null, desk: null },
];
const stages = [
  "goal",
  "model",
  "harness",
  "tool",
  "runtime",
  "decision",
  "finish",
  "earned",
];
const parts = [
  "Goal",
  "Model",
  "Harness",
  "Tool",
  "Runtime",
  "Model",
  "Stop",
  "Receipt",
];
const storeKey = "miko-first-agent-workbench-v1";

export function startCase(day = 0) {
  return { day, stage: 0, call: null, observation: null, receipt: null };
}
function readSlip(day, guest) {
  if (guest !== "Koko") throw Error("This ticket belongs to Koko.");
  const { tag, keeper, desk } = shifts[day];
  return {
    tag,
    keeper,
    text: desk
      ? "Koko’s " + tag + " box went to the " + desk + "."
      : "Koko’s star box left the shelf. The keeper field is blank.",
  };
}
function propose(state) {
  if (!state.observation) return { tool: "readSlip", guest: "Koko" };
  return state.observation.keeper
    ? { tool: "readKeeper", keeper: state.observation.keeper }
    : { tool: "askBaker" };
}
// A register clue and a keeper's signed return are separate pieces of evidence.
const keeperReturns = {
  bookshop: { desk: "Bookshop", guest: "Koko", tag: "plum" },
  ferry: { desk: "Ferry", guest: "Koko", tag: "moon" },
};
function resolveCall(call, observation, day) {
  if (call.tool === "readKeeper" && call.keeper === observation.keeper) {
    const record =
      Object.hasOwn(keeperReturns, call.keeper) && keeperReturns[call.keeper];
    if (record && record.guest === "Koko" && record.tag === observation.tag) {
      return {
        outcome: "returned",
        receipt:
          "Keeper returned the " +
          record.tag +
          " box to " +
          record.guest +
          " at the " +
          record.desk +
          ".",
      };
    }
  }
  return {
    outcome: "handoff",
    receipt:
      "Baker accepted case PIC-" +
      (day + 1) +
      " for investigation. Location still unknown.",
  };
}
export function move(state, action) {
  const next = { ...state },
    phase = stages[state.stage],
    shift = shifts[state.day];
  const mistake = (text) => ({ state, feedback: text });
  if (phase === "goal" && action !== "match")
    return mistake(
      "A cheerful answer leaves the box missing. Pick a goal that the keeper can verify.",
    );
  if (phase === "model") {
    if (action !== "propose")
      return mistake(
        "A model can put “bakery shelf” into a sentence. Yesterday’s note gives it no way to check today’s shelf.",
      );
    next.call = propose(state);
  }
  if (phase === "harness") {
    if (action !== "scope")
      return mistake(
        "Michi closes the guest register. This case only allows a read of Koko’s own ticket.",
      );
    if (state.call?.tool !== "readSlip" || state.call.guest !== "Koko")
      return mistake("The proposed call does not match this ticket.");
    next.allowed = "readSlip";
  }
  if (phase === "tool") {
    if (action !== "run")
      return mistake(
        "The proposed call is still on Michi’s desk. Run it to get a current observation.",
      );
    if (state.allowed !== state.call?.tool)
      return mistake("This tool needs a checked permission before it can run.");
    next.observation = readSlip(state.day, state.call.guest);
  }
  if (phase === "runtime" && action !== "save")
    return mistake(
      "A blank case leaves Koko without the ticket or clue. Save this case so she can take the next turn.",
    );
  if (phase === "decision") {
    const call = propose(state);
    if (action !== (call.keeper || "askBaker"))
      return mistake(
        shift.keeper
          ? "Check the saved slip. It names the " +
              shift.desk +
              " as the next keeper."
          : "The keeper field is blank. Ask the baker for the missing lead before claiming a pickup.",
      );
    next.call = call;
    Object.assign(next, resolveCall(call, state.observation, state.day));
  }
  if (
    phase === "finish" &&
    action !== (state.outcome === "returned" ? "close" : "handoff")
  )
    return mistake(
      state.outcome === "returned"
        ? "The keeper’s receipt matches the guest and tag. Check it and stop."
        : "The baker accepted the investigation. There is still no receipt for a returned box.",
    );
  if (phase === "earned") return mistake("");
  next.stage++;
  return { state: next, feedback: "" };
}
// A trial reuses the playable agent's decisions and tools. Each shift has one register read.
export function runPartsTrial(day, unplugged = null) {
  let state = move(startCase(day), "match").state;
  const trace = ["Goal pinned · find Koko’s matching lunchbox."];
  const stop = (end, note) => ({ end, trace: [...trace, note], receipt: null });
  if (unplugged === "model")
    return stop(
      "goal",
      "The goal is here. The empty model socket supplies no proposed move.",
    );
  state = move(state, "propose").state;
  trace.push("Model → readSlip(Koko) proposed.");
  if (unplugged === "harness")
    return stop(
      "proposal",
      "The call is on paper. With the harness unplugged, nobody checks or dispatches it.",
    );
  state = move(state, "scope").state;
  trace.push("Harness → Koko’s ticket is allowed. Dispatch the lookup.");
  if (unplugged === "tool")
    return stop(
      "missing",
      "The register tool is unplugged. The lookup has no reader to return a slip.",
    );
  state = move(state, "run").state;
  trace.push("Tool → " + state.observation.text);
  // The next worker starts with only the persisted case, after the register has closed.
  const checkpoint =
    unplugged === "checkpoint"
      ? null
      : JSON.stringify(move(state, "save").state);
  if (!checkpoint)
    return stop(
      "lost",
      "Shift change → the new worker finds no saved clue and the register has closed.",
    );
  state = JSON.parse(checkpoint);
  trace.push(
    "Runtime → restored this case and its clue after the shift change.",
  );
  const action = propose(state);
  state = move(state, action.keeper || "askBaker").state;
  state = move(state, state.outcome === "returned" ? "close" : "handoff").state;
  trace.push("Stop → " + state.receipt);
  return {
    end: state.outcome,
    trace,
    receipt: state.receipt,
  };
}
const scripts = [
  [
    "Give your agent a goal",
    "An AI agent uses a model to choose a next action toward a goal. Koko lost her lunchbox. The right place to search depends on what the bakery finds.",
    "What would prove the job is done?",
    [
      ["nice", "Write a friendly answer"],
      ["match", "Return Koko’s matching box"],
    ],
  ],
  [
    "Let the model propose a move",
    "A language model generates text or a proposed action from its input. Yesterday’s note says the box was on the bakery shelf.",
    "What should the model propose?",
    [
      ["propose", "Look up Koko’s ticket"],
      ["guess", "Say the box is on the shelf"],
    ],
  ],
  [
    "Give the harness one permission",
    "The harness is the code around the model. It prepares the input, checks proposed calls, runs allowed tools and gives the results back.",
    "Michi has a proposed lookup. Which records may this case read?",
    [
      ["all", "Open every guest’s record"],
      ["scope", "Allow Koko’s ticket only"],
    ],
  ],
  [
    "Run the tool and get evidence",
    "A tool is a function the agent can call. This one reads today’s bakery register. Its output is an observation the next turn can use.",
    "How will Koko get a fresh clue?",
    [
      ["run", "Read the bakery register"],
      ["draft", "Copy the proposed call"],
    ],
  ],
  [
    "Keep the run through a shift change",
    "The runtime executes turns and manages the running job. This one has a checkpoint, a saved case that Koko can reopen when Michi’s shift ends.",
    "What should travel to the next shift?",
    [
      ["empty", "Start a blank ticket"],
      ["save", "Save the case and its clue"],
    ],
  ],
  [
    "Follow the clue on the next turn",
    "Koko reopens the same case. The saved result goes into the next model input. You play that decision, then the harness runs the allowed lookup or asks for help.",
    "Where should Koko go?",
    [
      ["bookshop", "Visit the bookshop"],
      ["ferry", "Visit the ferry"],
      ["askBaker", "Ask the baker"],
    ],
  ],
  [
    "Check the stopping rule",
    "The harness compares the outcome with the goal. A matching return receipt finishes the job. An unresolved case needs a person who can investigate.",
    "What can you honestly tell the customer?",
    [
      ["close", "Box returned · close case"],
      ["handoff", "Still missing · hand off"],
    ],
  ],
];
function restore() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(storeKey));
  } catch {}
  const earned = new Set(
    Array.isArray(data?.earned)
      ? data.earned.filter((n) => Number.isInteger(n) && shifts[n])
      : [],
  );
  let state = startCase(
    Number.isInteger(data?.day) && shifts[data.day] ? data.day : 0,
  );
  const history = [];
  for (const action of Array.isArray(data?.history)
    ? data.history.slice(0, 7)
    : []) {
    const choice = scripts[state.stage]?.[3].some(([id]) => id === action);
    if (!choice) break;
    const result = move(state, action);
    if (state === result.state) break;
    state = result.state;
    history.push(action);
  }
  return { state, earned, history };
}
export function createBench(stage, enterPractice) {
  let { state, earned, history } = restore(),
    stored = true;
  const tray = createPartsTray(stage, runPartsTrial);
  function persist() {
    try {
      localStorage.setItem(
        storeKey,
        JSON.stringify({ day: state.day, earned: [...earned], history }),
      );
    } catch {
      stored = false;
    }
  }
  function render() {
    const { day, stage: i, observation, receipt, call } = state,
      shift = shifts[day];
    const done = i === 7,
      next = scripts[i];
    const heading = done
      ? state.outcome === "returned"
        ? "Koko has her lunchbox!"
        : "The baker takes the case"
      : next[0];
    const evidence =
      receipt ||
      observation?.text ||
      (call
        ? state.allowed
          ? "Harness approved readSlip(Koko). The register is still closed."
          : "Model proposal · readSlip(Koko)"
        : "Old shelf label · Yesterday, Koko’s box was here.");
    const diagram = ["Goal", "Model", "Harness", "Tool", "Observation"]
      .map((word, j) => {
        const active = [0, 1, 2, 3, 4, 1, 2, 4][i] === j;
        return (
          "<li" + (active ? ' aria-current="step"' : "") + ">" + word + "</li>"
        );
      })
      .join("");
    const choices = done
      ? '<button data-bench="practice">Play the picnic jobs →</button><button data-bench="another">Try a changed register</button>'
      : next[3]
          .map(
            ([id, title]) =>
              '<button data-bench="' + id + '">' + title + "</button>",
          )
          .join("");
    const onStreet = i === 5 || i === 6 || done;
    const place =
      state.outcome === "returned" ? observation.keeper : "askBaker";
    const walk =
      '<div class="bench-street" aria-label="Bakery Lane search map"><span class="bench-koko" data-place="' +
      place +
      '" role="img" aria-label="Koko at the ' +
      (place === "askBaker" ? "bakery" : place) +
      '"></span><div class="bench-houses">' +
      [
        ["bookshop", "Bookshop"],
        ["askBaker", "Bakery"],
        ["ferry", "Ferry"],
      ]
        .map(([id, title]) =>
          i === 5
            ? '<button data-bench="' + id + '">' + title + "</button>"
            : "<span>" + title + "</span>",
        )
        .join("") +
      "</div></div>";
    stage.innerHTML =
      '<section class="picnic-bench"><div class="bench-ink"><div class="bench-title"><small>Bakery Lane · Build a first agent</small><h2 id="shift-title" tabindex="-1">' +
      heading +
      "</h2><p>" +
      (done
        ? "You built a loop that changes its next move when a new clue arrives. Try the same helper with a different shelf entry, or take it to the picnic."
        : next[1]) +
      '</p></div><figure class="bench-art"><img src="assets/lantern-picnic.webp" alt="Koko and Michi waiting at the picnic counter."><figcaption>Case PIC-' +
      (day + 1) +
      " · " +
      shift.tag +
      " lunchbox</figcaption></figure></div>" +
      '<section class="bench-board" aria-label="Agent diagram"><small>Inside your agent</small><ol>' +
      diagram +
      '</ol><p>↳ The observation feeds the next model decision.</p><div class="bench-rail"' +
      (i === 4 || i === 5 ? ' data-current="true"' : "") +
      "><b>Runtime</b> runs the loop and saves the case between shifts.</div></section>" +
      '<div class="bench-slip"><b>' +
      (receipt
        ? "Outcome"
        : observation
          ? "Tool observation"
          : call
            ? "Proposed tool call"
            : "Koko’s problem") +
      "</b><p>" +
      evidence +
      "</p></div>" +
      "<h3>" +
      (done ? "Picnic seals · " + earned.size + " of 3" : next[2]) +
      "</h3>" +
      (onStreet ? walk : "") +
      (i === 5 ? "" : '<div class="bench-picks">' + choices + "</div>") +
      '<p class="bench-feedback" role="status"></p>' +
      (done
        ? '<p class="bench-next"><a href="karakuri.html#bench">Take your helper to Karakuri Repair Shop →</a> Wind the wooden courier and find the first step where its ticket goes wrong.</p><p class="bench-next"><b>Outside town</b> A parcel helper can use a carrier scan to choose a pickup desk. If the scan has no desk, it can hand the investigation to a person.</p><p class="bench-next"><a href="school.html#roadmap">See the four-stage curriculum</a> · <a href="school.html#first-agent">Build the bakery agent in code</a> · <a href="field-note-98.html">Read the worked example and sources</a></p>'
        : '<p class="bench-foot">Step ' +
          (i + 1) +
          " of 7 · " +
          parts[i] +
          " · Local simulation with a scripted model</p>") +
      (stored ? "" : "<p>Checkpoint available for this tab only.</p>") +
      "</section>";
    const board = stage.querySelector(".bench-board");
    tray.mount(board, day);
    stage.querySelector("#shift-title").focus({ preventScroll: true });
    stage.closest("dialog").scrollTop = 0;
  }
  function handle(action) {
    if (action === "practice") {
      enterPractice();
      return;
    }
    if (action === "another") {
      state = startCase((state.day + 1) % shifts.length);
      history = [];
    } else {
      const result = move(state, action);
      if (result.feedback) {
        const cat = stage.querySelector(".bench-koko");
        if (cat && ["bookshop", "askBaker", "ferry"].includes(action))
          cat.dataset.place = action;
        stage.querySelector(".bench-feedback").textContent = result.feedback;
        return;
      }
      history.push(action);
      state = result.state;
      if (stages[state.stage] === "earned") earned.add(state.day);
    }
    persist();
    render();
  }
  return {
    render,
    handle,
    get started() {
      return history.length > 0;
    },
    get passed() {
      return earned.size > 0;
    },
  };
}
