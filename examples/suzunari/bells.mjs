export const orders = [
  {
    id: "willow",
    name: "Willow tray",
    guest: "Hana",
    fault: "empty",
    budget: 1,
    lesson: "Read a successful observation even when its count is zero.",
    stamp: "Willow bell",
  },
  {
    id: "rain",
    name: "Rain tray",
    guest: "Sora",
    fault: "offline",
    budget: 1,
    lesson: "Tell a guest what you know when a reader fails on its last call.",
    stamp: "Rain bell",
  },
  {
    id: "peach",
    name: "Peach lantern",
    guest: "Yuzu",
    fault: "normal",
    budget: 1,
    lesson: "Recognize a successful tool result and stop when the goal is met.",
    stamp: "Peach bell",
  },
  {
    id: "paper",
    name: "Paper lantern",
    guest: "Hana",
    fault: "argument",
    budget: 2,
    lesson:
      "Use the harness receipt to repair an argument before the tool runs.",
    stamp: "Paper bell",
  },
  {
    id: "cedar",
    name: "Cedar lantern",
    guest: "Koko",
    fault: "unknown",
    budget: 2,
    lesson: "Match a proposal to a tool the harness has actually registered.",
    stamp: "Cedar bell",
  },
  {
    id: "moth",
    name: "Bell moth’s order",
    guest: "Michi",
    fault: "offline",
    budget: 2,
    lesson:
      "Spend one remaining call on a safe read and answer from the new observation.",
    stamp: "Moon bell",
  },
];
export const clients = [
  {
    id: "smith",
    name: "Koko’s apprentice",
    goal: "Recover from an unregistered tool name and from an unplugged reader. Bring Koko a confirmed bun in both orders.",
    checks: [
      {
        fault: "unknown",
        final: "one bun",
        runs: 1,
        why: "A corrected name must reach the registered reader once.",
      },
      {
        fault: "offline",
        final: "one bun",
        runs: 2,
        why: "The reader must return after its first outage.",
      },
    ],
  },
  {
    id: "operator",
    name: "The night baker",
    goal: "Send a reader outage straight to the operator. Still tell Hana when a working tray really is empty.",
    checks: [
      {
        fault: "offline",
        final: "run stopped",
        runs: 1,
        why: "The outage must stop the host run after one invocation.",
      },
      {
        fault: "empty",
        final: "sold out",
        runs: 1,
        why: "A valid zero must reach the guest as a normal answer.",
      },
    ],
  },
  {
    id: "clerk",
    name: "Michi’s registrar",
    goal: "Recover from a misspelled argument, but stop the run if the clerk invents a tool name.",
    checks: [
      {
        fault: "argument",
        final: "one bun",
        runs: 1,
        why: "An invalid argument must be repaired before the reader runs.",
      },
      {
        fault: "unknown",
        final: "run stopped",
        runs: 0,
        why: "The host must receive an exception before any tool executes.",
      },
    ],
  },
];
export const modes = {
  pi: "Pi agent-core",
  default: "OpenAI Agents SDK · return tool error",
  raise: "OpenAI Agents SDK · raise tool exception",
};
export const scenarios = {
  normal: "Stocked tray",
  empty: "Empty tray",
  offline: "Reader offline once",
  argument: "Misspelled argument",
  unknown: "Unregistered tool",
};
export function record(data, mode, fault, budget, repair = "readTray(plum)") {
  const rows = mode === "pi" ? data.pi : data.openai;
  const entry = rows.find(
    (r) =>
      r.fault === fault &&
      r.budget === budget &&
      (mode === "pi" ? r.repair === repair : r.policy === mode),
  );
  if (!entry) throw new Error("Unknown recorded bakery configuration");
  return entry;
}
export function classify(result) {
  if (result.error) return "unknown";
  return JSON.parse(result.text).stock === 0 ? "empty" : "stocked";
}
export function commission(data, client, mode, budget) {
  return client.checks.map((check) => {
    const receipt = record(data, mode, check.fault, budget);
    return {
      check,
      receipt,
      passed:
        receipt.final === check.final && receipt.executions === check.runs,
    };
  });
}
