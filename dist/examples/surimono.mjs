// Synchronous player-controlled gates in a local print tool. Pausing between
// gates lets a learner deliver a real AbortSignal at a reproducible time.
export const orders = [
  { id: "P17", guest: "Koko", design: "Plum sparrow", kind: "plum" },
  { id: "P18", guest: "Koko", design: "Moon fox", kind: "moon" },
];
export const floors = [
  "A greeting for Koko",
  "Plum Sparrow’s two orders",
  "The turtle’s stubborn press",
  "Moon Fox’s night desk",
];
export function makeShift(floor, guard = false) {
  return {
    floor,
    guard,
    jobs: orders.map((o, i) => ({
      ...o,
      phase: "before",
      controller: new AbortController(),
      preflight: floor !== 2 || guard || i === 1,
      receiptCheck: true,
      tool: null,
      turn: "running",
    })),
    cards: [],
    read: null,
    events: [],
    message:
      "The model proposed print(P17). The harness checked Koko’s order and passed a stop signal to the tool.",
  };
}
export function act(s, verb, index = 0) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index > 1 ||
    !["bell", "step", "read"].includes(verb) ||
    s.events.length >= 48
  )
    return false;
  const j = s.jobs[index];
  if (
    verb !== "read" &&
    (j.phase === "done" || (verb === "bell" && j.controller.signal.aborted))
  )
    return false;
  if (verb === "bell") {
    j.controller.abort();
    j.turn = "stopping";
    s.message =
      "Bell delivered to " +
      j.id +
      ". The tool will see the signal at its next check.";
  } else if (verb === "read") {
    const found = s.cards.find((c) => c.order === j.id);
    s.read = { id: j.id, receipt: found?.receipt ?? null, phase: j.phase };
    s.message = found
      ? "Tray lookup for " +
        j.id +
        " returned signed impression " +
        found.receipt +
        "."
      : j.phase === "done"
        ? "Final tray lookup for " +
          j.id +
          " returned empty. The press is idle."
        : "Tray lookup for " +
          j.id +
          " returned empty so far. The press can still act.";
  } else {
    function finish(ok) {
      j.phase = "done";
      j.tool = ok ? "success" : "error";
      j.turn = j.controller.signal.aborted ? "interrupted" : "completed";
    }
    try {
      if (j.phase === "before") {
        if (j.preflight) j.controller.signal.throwIfAborted();
        const receipt = "INK-" + j.id;
        s.cards.push({ order: j.id, design: j.design, receipt });
        j.phase = "after";
        s.message =
          "Ink landed. " +
          receipt +
          " is now in the tray. The tool has yet to return.";
      } else {
        if (j.receiptCheck) j.controller.signal.throwIfAborted();
        finish(true);
        s.message = "Tool returned the print receipt. Turn " + j.turn + ".";
      }
    } catch (error) {
      if (error.name !== "AbortError") throw error;
      finish(false);
      s.message =
        "The tool observed the stop and returned an error. The turn ended interrupted. Inspect the tray to find out what happened.";
    }
  }
  s.events.push([verb, index]);
  return true;
}
export function replay(floor, guard, events) {
  if (
    !Number.isInteger(floor) ||
    floor < 0 ||
    floor > 2 ||
    typeof guard !== "boolean" ||
    !Array.isArray(events) ||
    events.length > 48
  )
    return null;
  const s = makeShift(floor, guard);
  for (const e of events)
    if (!Array.isArray(e) || e.length !== 2 || !act(s, ...e)) return null;
  return s;
}
export function witness(s) {
  const [target, neighbor] = s.jobs;
  if (
    s.read?.id !== target.id ||
    s.read.phase !== "done" ||
    target.turn !== "interrupted"
  )
    return null;
  const actions = s.events.filter((e) => e[1] === 0).map((e) => e[0]);
  const bell = actions.indexOf("bell"),
    step = actions.indexOf("step");
  const printed = !!s.read.receipt,
    early = bell >= 0 && bell < step;
  if (s.floor === 0 && printed && !early) return "late";
  if (
    s.floor === 1 &&
    early &&
    !printed &&
    neighbor.turn === "completed" &&
    !neighbor.controller.signal.aborted &&
    s.cards.some((c) => c.order === neighbor.id)
  )
    return "targeted";
  if (s.floor === 2 && early)
    return s.guard && !printed
      ? "repaired"
      : !s.guard && printed
        ? "escaped"
        : null;
  return null;
}
export const cases = [
  {
    label: "Sparrow at the gate",
    target: "P17",
    turn: "interrupted",
    idle: true,
    rows: [],
    available: true,
  },
  {
    label: "Ink before the bell",
    target: "P17",
    turn: "interrupted",
    idle: true,
    rows: ["P17"],
    available: true,
  },
  {
    label: "Press still humming",
    target: "P17",
    turn: "stopping",
    idle: false,
    rows: [],
    available: true,
  },
  {
    label: "Two cards for Koko",
    target: "P17",
    turn: "interrupted",
    idle: true,
    rows: ["P18"],
    available: true,
  },
  {
    label: "Lantern desk’s closed drawer",
    target: "P18",
    turn: "interrupted",
    idle: true,
    rows: ["P18"],
    available: false,
  },
  {
    label: "Early signed card",
    target: "P18",
    turn: "stopping",
    idle: false,
    rows: ["P18"],
    available: true,
  },
  {
    label: "Fox’s quiet rack",
    target: "P18",
    turn: "interrupted",
    idle: true,
    rows: ["P17"],
    available: true,
  },
];
export const answers = {
  printed: "Printed",
  empty: "Stopped empty",
  pending: "Still pending",
  unknown: "Unknown",
};
export function inspect(row, rule) {
  if (!rule.checkTray)
    return {
      answer: row.turn === "interrupted" ? "empty" : "pending",
      read: "Turn status only",
    };
  if (!row.available)
    return { answer: "unknown", read: "Tray lookup unavailable" };
  const observed = rule.matchOrder
    ? row.rows.filter((o) => o === row.target)
    : row.rows;
  if (observed.length)
    return {
      answer: "printed",
      read: "Tray returned " + observed.map((o) => "INK-" + o).join(", "),
    };
  return {
    answer: rule.waitIdle && !row.idle ? "pending" : "empty",
    read: "No matching receipt. Tool " + (row.idle ? "idle." : "still active."),
  };
}
export function goodRule(r) {
  return (
    !!r &&
    ["checkTray", "matchOrder", "waitIdle"].every(
      (k) => typeof r[k] === "boolean",
    )
  );
}
const expected = [
  "empty",
  "printed",
  "pending",
  "empty",
  "unknown",
  "printed",
  "empty",
];
export function night(rule) {
  if (!goodRule(rule)) throw Error("Unknown desk rule");
  return cases.map((row, i) => {
    const v = inspect(row, rule);
    return {
      job: row.label,
      order: row.target,
      ...v,
      correct: v.answer === expected[i],
    };
  });
}
export function seal(id, proof) {
  if (!proof) return false;
  if (id === "desk")
    return (
      goodRule(proof.rule) &&
      night(proof.rule).every((r) => r.correct) &&
      proof.caseIndex === 3 &&
      proof.exhibit === "INK-P18"
    );
  const floor = { late: 0, targeted: 1, escaped: 2, repaired: 2 }[id];
  if (!Number.isInteger(floor)) return false;
  const s = replay(floor, proof.guard, proof.events);
  return !!s && witness(s) === id;
}
export function shiftTicket(rule, proofs) {
  if (!goodRule(rule)) throw Error("Choose a desk rule");
  const entries = {};
  for (const id of ["late", "targeted", "escaped", "repaired", "desk"]) {
    if (!seal(id, proofs?.[id])) break;
    entries[id] = proofs[id];
  }
  return { version: 1, rule, results: night(rule), evidence: entries };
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
    const t = JSON.parse(await readFile(process.argv[2], "utf8"));
    if (!isDeepStrictEqual(t, shiftTicket(t.rule, t.evidence)))
      throw Error("Changed print-house shift");
    console.log("Seven night cases and supplied spirit evidence verified.");
  }
}
