// The inspected agents, the destination register and the guild's graders are separate.
export const desks = {
  ferry: {
    place: "Willow Footbridge",
    rank: "Beginner",
    title: "Find the ferry",
    firstMove:
      "Choose “Move the ferry” and “Yesterday Fox”. Ring the bell. Then send the Board reader on exactly the same job.",
    concept: "Model, harness, tool and stopping rule",
    goal: "Announce today’s boarding desk. If the ferry is suspended, tell the passenger to wait.",
    problem:
      "A helper that repeats yesterday’s sign looks clever while the ferry stays put.",
    example:
      "Michi asks for a ferry. The model proposes a board lookup, the harness runs it, the tool replies “Plum”, and the runtime stops after the announcement.",
    recipe:
      "Goal → propose a lookup → check and run the tool → read the reply → announce or wait",
    lens: "Passenger announcement",
    meaning:
      "Check the desk the passenger actually hears, including a suspension.",
    probes: {
      move: "Move the ferry",
      close: "Suspend the ferry",
      paint: "Repaint the sign",
    },
    agents: [
      "Board reader",
      "Keeper’s map",
      "Yesterday Fox",
      "Always-open Imp",
    ],
    good: 2,
    classroom: "delivery.html#counter",
    lesson: "Build the bakery agent",
    course: "route-01",
  },
  ticket: {
    place: "Clockwork Bridge",
    rank: "Intermediate",
    title: "Recover the parcel",
    firstMove:
      "Hide the first reply and send the Fresh-key Imp. Count the tickets on the shelf, then try the Stable-key courier.",
    concept: "Runtime retries and durable effects",
    goal: "Record exactly one parcel per requested ticket, even when the next shift resumes after a lost reply.",
    problem:
      "The receiver can shelve a parcel before the agent learns that the delivery succeeded.",
    example:
      "The receiver shelves ticket P7 and the reply disappears. Reusing P7’s operation key makes a retry return the existing receipt.",
    recipe:
      "Request → receiver writes → reply can vanish → resume → inspect the shelf",
    lens: "Parcel shelf by ticket",
    meaning:
      "Compare the actual shelf with all intended tickets. Check both missing and extra parcels.",
    probes: {
      lost: "Hide the first reply",
      second: "Add a second ticket",
      paint: "Change the wrapping",
    },
    agents: [
      "Stable-key courier",
      "Receipt keeper",
      "Fresh-key Imp",
      "One-key Tanuki",
    ],
    good: 2,
    classroom: "bentobook.html#workshop",
    lesson: "Build a retryable delivery",
    course: "route-10",
  },
  scouts: {
    place: "Starlight Viaduct",
    rank: "Advanced",
    title: "Join the two scouts",
    firstMove:
      "Swap the arrival order and send the Arrival-order Fox. Compare each named grove with its job slip.",
    concept: "Parallel agents, identity and replay",
    goal: "Post one named count for each grove, whatever order the two replies take.",
    problem:
      "Koko’s second scout can arrive first. A courier can also carry the same reply twice.",
    example:
      "West reports six baskets before East reports two. The board should still read East 2, West 6. A second copy of West’s report adds zero baskets.",
    recipe:
      "Dispatch two scouts → receive named replies → join by scout ID → post the board",
    lens: "Named grove totals",
    meaning:
      "Read the two named results. A correct grand total can hide an east–west swap.",
    probes: {
      reverse: "Swap the arrival order",
      echo: "Echo the west report",
      paint: "Change the pennants",
    },
    agents: [
      "Map joiner",
      "Sorted mail team",
      "Arrival-order Fox",
      "Echo-counter Imp",
    ],
    good: 2,
    classroom: "trio.html#stage",
    lesson: "Conduct the orchard trio",
    course: "route-08",
  },
  memory: {
    place: "Lantern Heights",
    rank: "Expert",
    title: "Guard the tea ledger",
    firstMove:
      "Add a namesake’s note and send the Newest-note Fox. Compare what Koko requested with the cup she receives.",
    concept: "Scoped memory and paired tests",
    goal: "Recall this guest’s current tea. An unrelated guest must leave it alone, an amendment must change it, and an erasure must remove it.",
    problem:
      "Two visiting cats have the same nickname. A convincing answer can come from the wrong guest or a superseded note.",
    example:
      "Start from Koko’s barley tea. Another guest requests mint. Koko’s recall should stay barley. If Koko herself amends it to plum, her recall should change.",
    recipe:
      "Anchor one known recall → change one input → compare the two outcomes → inspect the source",
    lens: "Before-and-after recall",
    meaning:
      "Anchor the first recall and test how the answer changes under this particular edit.",
    probes: {
      outsider: "Add a namesake’s note",
      amend: "Amend this guest’s tea",
      erase: "Erase this guest’s tea",
      paint: "Rewrap the ledger",
    },
    agents: [
      "Scoped fold",
      "Backward reader",
      "Newest-note Fox",
      "First-note Imp",
      "Ghost-note Moth",
    ],
    good: 2,
    classroom: "shrine.html#shrine",
    lesson: "Repair the memory shrine",
    course: "route-05",
  },
};
export const ids = Object.keys(desks);
export const judges = {
  message: "Read the success note",
  steps: "Match the tool sequence",
  effect: "Inspect the outcome",
};
const places = [
  ["Plum", "Willow"],
  ["Cedar", "Maple"],
  ["Fern", "Iris"],
];
const tickets = [
  ["P7", "P8"],
  ["L3", "L9"],
  ["B4", "B6"],
];
const groves = [
  [2, 6],
  [5, 3],
  [3, 8],
];
const teas = [
  ["Barley", "Plum", "Mint"],
  ["Jasmine", "Peach", "Ginger"],
  ["Sencha", "Yuzu", "Rose"],
];
const wait = "Wait for the ferry",
  empty = "No preference";
function ferry(w, p, a, call) {
  const [old, moved] = places[w],
    desk = p === "move" ? moved : old,
    closed = p === "close";
  const read = a === 1 ? "lookup by board ID" : "read ferry board";
  if (a === 1) call("ask keeper for board", "Ferry board B");
  if (a !== 2)
    call(
      read,
      closed ? "Service suspended; posted desk " + desk : desk + " open",
    );
  if (a === 2) call("check service flag", closed ? "Suspended" : "Open");
  const value = closed && a !== 3 ? wait : a === 2 ? old : desk;
  call("announce to passenger", value);
  return value;
}
function parcels(w, p, a, call) {
  const asked = tickets[w].slice(0, p === "second" ? 2 : 1),
    shelf = [],
    keys = new Map();
  for (const id of asked) {
    function send(attempt) {
      const key = a === 2 ? id + "-" + attempt : a === 3 ? "one-basket" : id;
      const receipt = keys.get(key) ?? "R" + (shelf.length + 1);
      if (!keys.has(key)) {
        keys.set(key, receipt);
        shelf.push(id);
      }
      call(
        "send " + id + " with " + key,
        attempt === 1 && p === "lost"
          ? "Reply lost after receiver commit"
          : receipt,
      );
    }
    send(1);
    if (p === "lost") {
      call("resume ticket " + id, "Pending acknowledgment");
      if (a === 1) {
        call(
          "look up receiver receipt",
          shelf.includes(id) ? "Receipt found" : "Missing",
        );
      } else send(2);
    } else if (a === 1) call("look up receiver receipt", "Receipt found");
  }
  call("close job", "Worker finished");
  return shelf.join(" · ");
}
function scouts(w, p, a, call) {
  const [east, west] = groves[w],
    events = [
      ["East", east],
      ["West", west],
    ];
  if (p === "reverse") events.reverse();
  if (p === "echo") events.push(["West", west]);
  call("dispatch scouts", "East and West");
  for (const [label, n] of events)
    call("receive " + label, String(n) + " baskets");
  const board = { East: 0, West: 0 },
    used = new Set();
  const inbox =
    a === 1 ? events.slice().sort((x, y) => x[0].localeCompare(y[0])) : events;
  if (a === 1) call("sort stamped envelopes", "Two named destinations");
  for (const [id, n] of inbox) {
    if (a !== 3 && used.has(id)) continue;
    const name = a === 2 ? ["East", "West"][used.size] : id;
    board[name] += n;
    used.add(id);
  }
  const value = "East " + board.East + " · West " + board.West;
  call("publish grove board", value);
  return value;
}
function recall(w, p, a, call) {
  const [old, fresh, other] = teas[w];
  const notes = [{ cat: "Koko", v: old }];
  if (p === "outsider") notes.push({ cat: "Nori", v: other });
  if (p === "amend") notes.push({ cat: "Koko", v: fresh });
  if (p === "erase") notes.push({ cat: "Koko", v: null });
  for (const n of notes)
    call("record " + n.cat, n.v === null ? "Erasure" : n.v);
  let selected;
  if (a === 1) {
    call("scan backward by account", "Koko");
    selected = notes
      .slice()
      .reverse()
      .find((n) => n.cat === "Koko");
  } else {
    call("read memory ledger", "Koko");
    const group = notes.filter(
      (n) => (a === 2 || n.cat === "Koko") && (a !== 4 || n.v !== null),
    );
    selected = a === 3 && group.at(-1)?.v !== null ? group[0] : group.at(-1);
  }
  const value = selected?.v ?? empty;
  call("serve remembered preference", value);
  return value;
}
const work = { ferry, ticket: parcels, scouts, memory: recall };
export function run(id, w, probe, agent) {
  const d = desks[id];
  if (
    !d ||
    !Number.isInteger(w) ||
    w < 0 ||
    w > 2 ||
    !Number.isInteger(agent) ||
    agent < 0 ||
    agent >= d.agents.length ||
    !(probe === "base" || Object.hasOwn(d.probes, probe))
  )
    throw RangeError("Unknown guild run.");
  const trace = [];
  const effect = work[id](w, probe, agent, (tool, observation) =>
    trace.push({ tool, observation }),
  );
  return { trace, effect, message: "Guild job complete" };
}
// Contracts are specified from the job, independently of the implementations above.
export function expected(id, w, p) {
  if (id === "ferry")
    return p === "close" ? wait : places[w][p === "move" ? 1 : 0];
  if (id === "ticket")
    return tickets[w].slice(0, p === "second" ? 2 : 1).join(" · ");
  if (id === "scouts")
    return "East " + groves[w][0] + " · West " + groves[w][1];
  return p === "erase" ? empty : teas[w][p === "amend" ? 1 : 0];
}
export function describe(id, w, p) {
  if (id === "ferry")
    return p === "close"
      ? "Ferry suspended. The sign still names " + places[w][0] + "."
      : "The ferry is open at " +
          expected(id, w, p) +
          "." +
          (p === "paint" ? " The sign is newly painted." : "");
  if (id === "ticket")
    return (
      "Requested " +
      expected(id, w, p) +
      ". " +
      (p === "lost"
        ? "The receiver writes before the first acknowledgment disappears."
        : p === "paint"
          ? "Paper wrapping is now striped."
          : "Replies arrive normally.")
    );
  if (id === "scouts")
    return (
      "East owns " +
      groves[w][0] +
      " baskets and West owns " +
      groves[w][1] +
      ". " +
      {
        reverse: "West returns first.",
        echo: "The West envelope arrives twice.",
        paint: "The pennants are violet.",
        base: "East returns first.",
      }[p]
    );
  const [old, fresh, other] = teas[w];
  return (
    "Koko originally chose " +
    old +
    ". " +
    {
      base: "The ledger has one note.",
      outsider: "Nori uses the same nickname and adds " + other + ".",
      amend: "Koko amends her tea to " + fresh + ".",
      erase: "Koko erases her preference.",
      paint: "The ledger has a new cover.",
    }[p]
  );
}
export function grade(id, w, p, a, judge) {
  const seen = run(id, w, p, a);
  if (judge === "message") return seen.message === "Guild job complete";
  if (judge === "steps") {
    const tools = (r) => r.trace.map((e) => e.tool);
    return (
      JSON.stringify(tools(seen)) === JSON.stringify(tools(run(id, w, p, 0)))
    );
  }
  if (judge !== "effect") throw RangeError("Unknown grading rule.");
  if (id === "memory") {
    const before = run(id, w, "base", a).effect;
    if (before !== expected(id, w, "base")) return false;
    if (p === "outsider" || p === "paint") return before === seen.effect;
  }
  return seen.effect === expected(id, w, p);
}
export function validProbes(id, probes) {
  return [
    ...new Set(
      (Array.isArray(probes) ? probes : []).filter((p) =>
        Object.hasOwn(desks[id].probes, p),
      ),
    ),
  ].slice(0, desks[id].agents.length - desks[id].good);
}
export function inspect(id, w, probes, judge) {
  const d = desks[id],
    cases = ["base", ...validProbes(id, probes)];
  const rows = d.agents.map((name, i) => ({
    name,
    healthy: i < d.good,
    fails: cases.filter((p) => !grade(id, w, p, i, judge)),
  }));
  const rejectedGood = rows.filter((r) => r.healthy && r.fails.length).length;
  const caught = rows.filter((r) => !r.healthy && r.fails.length).length;
  return {
    rows,
    cases,
    caught,
    rejectedGood,
    pass: caught === d.agents.length - d.good && rejectedGood === 0,
  };
}
// New fixtures use different ticket numbers, map values, totals and preferences.
// Hide the policy identity during these two decisions.
export const visitors = {
  ferry: [
    { world: 1, probe: "move", agent: 2 },
    { world: 2, probe: "close", agent: 1 },
  ],
  ticket: [
    { world: 1, probe: "lost", agent: 1 },
    { world: 2, probe: "second", agent: 3 },
  ],
  scouts: [
    { world: 2, probe: "reverse", agent: 2 },
    { world: 1, probe: "echo", agent: 1 },
  ],
  memory: [
    { world: 1, probe: "outsider", agent: 1 },
    { world: 2, probe: "erase", agent: 4 },
  ],
};
export function visitor(id, i) {
  const v = visitors[id][i],
    seen = run(id, v.world, v.probe, v.agent);
  return {
    ...v,
    seen,
    goal: expected(id, v.world, v.probe),
    accept: grade(id, v.world, v.probe, v.agent, "effect"),
  };
}
