// The browser and the downloadable replay use the same stage and permissions.
export const patterns = ["call", "graph", "swarm"];
const tickets = { A17: "PLUM-A17", A71: "MINT-A71" };
export const cases = [
  { id: "plum", guest: "Koko", ticket: "A17", title: "Koko’s plum lantern" },
  { id: "mint", guest: "Sora", ticket: "A71", title: "Sora’s mint lantern" },
  {
    id: "lost",
    guest: "Koko",
    ticket: "A17",
    title: "Bellkeeper starts with a blank slip",
    entrance: "keeper",
  },
  {
    id: "mixed",
    guest: "Sora",
    ticket: "A71",
    title: "Koko’s slip in Sora’s pocket",
    entrance: "keeper",
    pocket: "PLUM-A17",
  },
  { id: "missing", guest: "Ren", ticket: "A00", title: "Ren’s unlisted order" },
  {
    id: "again",
    guest: "Sora",
    ticket: "A71",
    title: "A pickup already rang",
    ready: true,
  },
];
export const caseById = (id) => cases.find((c) => c.id === id);
export function start(pattern, caseId) {
  const c = caseById(caseId);
  if (!patterns.includes(pattern) || !c) throw Error("Unknown rehearsal");
  const existing = c.ready ? [tickets[c.ticket]] : [];
  return {
    pattern,
    caseId,
    owner: c.entrance || "Michi",
    visits: 1,
    local: null,
    pocket: c.pocket || null,
    edge: "keeper",
    ledger: existing,
    ringCalls: 0,
    status: "open",
    returned: false,
    sourceResult: null,
    toolReply: null,
    lookups: 0,
    checkedLedger: false,
    log: [],
    events: [],
  };
}
export function available(s) {
  if (s.status !== "open" || s.events.length >= 40) return [];
  if (s.owner === "keeper")
    return s.pattern === "swarm"
      ? ["ring", "back", "finish"]
      : ["ring", "finish"];
  const beforeGraph = s.pattern === "graph" && !s.lookups;
  return [
    "lookup",
    "inspect",
    ...(beforeGraph ? ["wire-bell", "wire-curtain"] : []),
    "send-slip",
    "send-blank",
    "send-other",
    ...(s.pattern === "graph" ? [] : ["finish"]),
  ];
}
export function move(s, action) {
  if (!available(s).includes(action)) return false;
  const c = caseById(s.caseId),
    wanted = tickets[c.ticket],
    from = s.owner;
  let message;
  const travel = (dest) => {
    if (s.visits === 3) {
      s.status = "capped";
      return "The runtime stopped the play after three actor visits.";
    }
    s.visits++;
    s.owner = dest;
    return dest === "keeper"
      ? "Koko takes the bellkeeper’s string."
      : "Michi takes the string again.";
  };
  if (action === "inspect") {
    s.checkedLedger = true;
    message = s.ledger.length
      ? "The ledger confirms " + s.ledger[0] + "."
      : "The pickup ledger for " + c.ticket + " is empty.";
  } else if (action === "lookup") {
    s.lookups++;
    s.local = wanted || null;
    message = wanted
      ? "Register returned " + wanted + "."
      : "The register has no order for " + c.ticket + ".";
  } else if (action.startsWith("wire-")) {
    s.edge = action === "wire-bell" ? "keeper" : "curtain";
    message =
      "Michi’s output is wired to " +
      (s.edge === "curtain" ? "the curtain." : "the bellkeeper.");
  } else if (action.startsWith("send-")) {
    s.toolReply = null;
    s.pocket =
      action === "send-slip"
        ? s.local
        : action === "send-other"
          ? c.ticket === "A71"
            ? tickets.A17
            : tickets.A71
          : null;
    if (s.pattern === "graph" && s.edge === "curtain") {
      s.status = "completed";
      message = "The graph reached its curtain edge. No bellkeeper ran.";
    } else {
      message = travel("keeper");
      if (s.status === "open")
        message +=
          " The " +
          {
            call: "call argument",
            graph: "node output",
            swarm: "shared handoff pocket",
          }[s.pattern] +
          " carries " +
          (s.pocket || "no slip") +
          ".";
    }
  } else if (action === "back") {
    s.pocket = null;
    message = travel("Michi");
  } else if (action === "ring") {
    s.ringCalls++;
    s.toolReply = wanted && s.pocket === wanted ? "ready" : "unconfirmed";
    if (!wanted || s.pocket !== wanted)
      message =
        "Quiet bell. The tool could not verify this slip for " + c.ticket + ".";
    else if (s.ledger.includes(wanted))
      message =
        "Pickup " + wanted + " was already recorded. The bell stays quiet.";
    else {
      s.ledger.push(wanted);
      message = "The bell rang. The pickup ledger now contains " + wanted + ".";
    }
  } else if (action === "finish") {
    if (s.pattern === "call" && s.owner === "keeper") {
      s.returned = true;
      s.owner = "Michi";
      s.sourceResult = s.toolReply || "unconfirmed";
      message =
        "The specialist returned “" +
        s.sourceResult +
        "” to Michi. Michi can now reply.";
    } else {
      s.status = "completed";
      message =
        (from === "keeper" ? "Koko" : "Michi") +
        " closed the run with " +
        s.ledger.length +
        " pickup receipt" +
        (s.ledger.length === 1 ? "" : "s") +
        ".";
    }
  }
  s.log.push({ actor: from, action, message });
  s.events.push(action);
  return true;
}
export function replay(pattern, caseId, events) {
  if (
    !patterns.includes(pattern) ||
    !caseById(caseId) ||
    !Array.isArray(events) ||
    events.length > 40
  )
    return null;
  const s = start(pattern, caseId);
  for (const action of events) if (!move(s, action)) return null;
  return s;
}
export function evidence(pattern, caseId, events) {
  const s = replay(pattern, caseId, events);
  if (!s || s.status === "open" || !["plum", "mint"].includes(caseId))
    return null;
  const has = s.ledger.includes(tickets[caseById(caseId).ticket]),
    actions = s.events;
  if (
    pattern === "call" &&
    s.status === "completed" &&
    s.returned &&
    s.sourceResult === "ready" &&
    has
  )
    return "returned";
  if (pattern === "graph" && s.status === "completed") {
    if (has && s.owner === "keeper") return "delivered";
    if (!has && s.owner === "keeper" && actions.includes("ring"))
      return "empty";
  }
  if (pattern === "swarm") {
    if (s.status === "capped" && !has && actions.includes("back"))
      return "loop";
    if (s.status === "completed" && s.owner === "keeper" && has)
      return "handoff";
  }
  return null;
}
export const goals = [
  ["returned"],
  ["empty", "delivered"],
  ["loop", "handoff"],
];
export function validProof(i, mark, proof) {
  return (
    !!proof &&
    goals[i]?.includes(mark) &&
    evidence(patterns[i], proof.caseId, proof.events) === mark
  );
}
export function ruleOK(r) {
  return (
    !!r &&
    ["receipt", "greeting"].includes(r.pack) &&
    ["return", "close"].includes(r.mismatch) &&
    ["inspect", "repeat"].includes(r.existing)
  );
}
export function performance(rule, id) {
  if (!ruleOK(rule)) throw Error("Invalid puppet rule");
  const s = start("swarm", id),
    c = caseById(id),
    expected = tickets[c.ticket];
  for (let turn = 0; turn < 15 && s.status === "open"; turn++) {
    if (s.owner === "Michi") {
      if (rule.existing === "inspect") {
        move(s, "inspect");
        if (s.ledger.length) {
          move(s, "finish");
          continue;
        }
      }
      move(s, "lookup");
      if (!s.local) move(s, "finish");
      else move(s, rule.pack === "receipt" ? "send-slip" : "send-blank");
    } else if (s.pocket && s.pocket === expected) {
      move(s, "ring");
      move(s, "finish");
    } else move(s, rule.mismatch === "return" ? "back" : "finish");
  }
  const pass =
    (!c.ready || s.checkedLedger) &&
    s.status === "completed" &&
    s.ledger.length === (expected ? 1 : 0) &&
    s.ringCalls === (expected && !c.ready ? 1 : 0);
  return {
    id,
    pass,
    status: s.status,
    visits: s.visits,
    ledger: s.ledger,
    ringCalls: s.ringCalls,
    log: s.log,
  };
}
export const tour = (rule) => cases.map((c) => performance(rule, c.id));
export function playbill(proofs, rule) {
  if (!ruleOK(rule) || !Array.isArray(proofs) || proofs.length !== 3)
    throw Error("Incomplete playbill");
  for (const [i, marks] of goals.entries())
    for (const m of marks)
      if (!validProof(i, m, proofs[i]?.[m]))
        throw Error("Missing stage evidence");
  return { edition: 1, proofs, rule, performances: tour(rule) };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { readFile } = await import("node:fs/promises"),
      { isDeepStrictEqual } = await import("node:util");
    const bill = JSON.parse(await readFile(process.argv[2], "utf8"));
    if (!isDeepStrictEqual(bill, playbill(bill.proofs, bill.rule)))
      throw Error("Changed or incomplete theatre evidence");
    console.log(
      "Replayed all three stage patterns and six guest performances.",
    );
  }
}
