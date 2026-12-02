// A local teaching harness. Every page reads an immutable edition of one register.
export const readers = {
  pi: {
    name: "Pi",
    link: "https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/tools/read.ts",
    note: "Pi’s read tool accepts a path, a starting line and a line limit. A bounded read can suggest the next offset.",
  },
  claude: {
    name: "Claude Code",
    link: "https://code.claude.com/docs/en/agent-sdk/typescript#read",
    note: "Claude Code exposes the Read tool. Its SDK describes file_path, offset and limit. The rows below use the town’s display format.",
  },
  codex: {
    name: "Codex",
    link: "https://openai.com/index/unrolling-the-codex-agent-loop/",
    note: "A Codex harness can execute a shell command and return its output to the model. Here the command selects lines from one known text file.",
  },
};
export const floors = [
  {
    name: "The copper shelf",
    ticket: "P-17",
    ask: "Where did P-17 end its journey?",
    goal: "Use a tool observation to answer a question about the world.",
    rule: "A SEALED entry closes this ticket. It has one final pickup desk.",
    reward: "Copper ribbon",
    rows: [
      "P-12 | SEALED | Pier",
      "P-71 | SEALED | Bakery",
      "P-14 | SEALED | Loft",
      "P-15 | SEALED | Loft",
      "P-17 | SEALED | Pier",
      "P-18 | SEALED | Bakery",
      "P-19 | SEALED | Pier",
      "P-20 | SEALED | Loft",
      "P-21 | SEALED | Bakery",
    ],
  },
  {
    name: "The indigo shelf",
    ticket: "B-24",
    ask: "What is the latest desk for B-24?",
    goal: "Recognize when a matching row is too early to support an answer.",
    rule: "Entries run from oldest to newest. A MOVED entry can be superseded. Read every later line before you name the latest desk.",
    reward: "Indigo ribbon",
    rows: [
      "B-24 | MOVED | Pier",
      "B-42 | MOVED | Loft",
      "B-21 | MOVED | Bakery",
      "B-20 | MOVED | Pier",
      "B-24 | MOVED | Loft",
      "B-14 | MOVED | Bakery",
      "B-70 | MOVED | Loft",
      "B-24 | MOVED | Bakery",
      "B-11 | MOVED | Pier",
    ],
  },
  {
    name: "The gold shelf",
    ticket: "S-51",
    ask: "Does the newly bound festival register contain S-51?",
    goal: "Prove a missing entry against one complete edition.",
    rule: "A binder replaces edition 1 after your first read. Old slips keep their edition. Check each part of edition 2 before reporting a missing ticket.",
    reward: "Shiori’s gold bookmark",
    rows: [
      "S-15 | SEALED | Loft",
      "S-51 | SEALED | Pier",
      "S-23 | SEALED | Bakery",
      "S-27 | SEALED | Pier",
      "S-14 | SEALED | Bakery",
      "S-25 | SEALED | Loft",
      "S-33 | SEALED | Pier",
      "S-41 | SEALED | Loft",
      "S-53 | SEALED | Bakery",
    ],
    change: "S-52 | SEALED | Pier",
  },
];
export function editionRows(floor, edition) {
  const rows = [...floor.rows];
  if (floor.change && edition === 2) rows[1] = floor.change;
  return rows;
}
export function request(reader, page) {
  const start = page * 3 + 1;
  if (reader === "pi")
    return (
      "read(" +
      JSON.stringify({ path: "register.txt", offset: start, limit: 3 }) +
      ")"
    );
  if (reader === "claude")
    return (
      "Read(" +
      JSON.stringify({
        file_path: "/town/register.txt",
        offset: start,
        limit: 3,
      }) +
      ")"
    );
  return (
    "exec_command(" +
    JSON.stringify({
      cmd: "sed -n '" + start + "," + (start + 2) + "p' register.txt",
    }) +
    ")"
  );
}
export function start() {
  return { floor: 0, edition: 1, receipts: [], pinned: 0, cleared: false };
}
export function coverage(state) {
  return new Set(
    state.receipts
      .filter((r) => r.edition === state.edition)
      .flatMap((r) => [r.page * 3 + 1, r.page * 3 + 2, r.page * 3 + 3]),
  );
}
export function act(state, kind, value, reader = "pi") {
  const floor = floors[state.floor];
  const fail = (message) => ({ state, message });
  if (!floor) return fail("All three ribbons are in your book.");
  if (kind === "next" && state.cleared)
    return { state: { ...start(), floor: state.floor + 1 }, message: "" };
  if (state.cleared) return fail("Your receipt is already signed.");
  const seen = coverage(state),
    rows = editionRows(floor, state.edition);
  if (
    kind === "read" &&
    [0, 1, 2].includes(value) &&
    Object.hasOwn(readers, reader)
  ) {
    const receipt = { edition: state.edition, page: value, reader };
    const receipts = state.receipts.filter(
      (r) => !(r.edition === receipt.edition && r.page === value),
    );
    const rebind = Boolean(floor.change && state.edition === 1);
    return {
      state: {
        ...state,
        receipts: [...receipts, receipt],
        edition: rebind ? 2 : state.edition,
      },
      message: rebind
        ? "Shiori rebound the register! Your slip says edition 1. Check the current edition before answering."
        : "Koko returned three lines. Pin a relevant line or read another window.",
    };
  }
  if (kind === "pin" && seen.has(value))
    return {
      state: { ...state, pinned: value },
      message: "Pinned line " + value + " from edition " + state.edition + ".",
    };
  if (kind !== "answer")
    return fail("Read a current window to pin its evidence.");
  if (!["Pier", "Bakery", "Loft", "Missing"].includes(value))
    return fail("Choose one of the desk answers.");
  const correctRows = rows
    .map((row, i) => ({ line: i + 1, parts: row.split(" | ") }))
    .filter((r) => r.parts[0] === floor.ticket);
  if (value === "Missing") {
    if (seen.size !== rows.length)
      return fail(
        "An unread window could still hold the ticket. Check all nine lines in this edition.",
      );
    if (correctRows.length)
      return fail(
        "There is a row for " +
          floor.ticket +
          ". Pin its evidence and name the desk.",
      );
  } else {
    const line = state.pinned;
    if (!line || !seen.has(line))
      return fail(
        "The model needs a tool result. Pin a current line that supports this desk.",
      );
    const [ticket, stamp, desk] = rows[line - 1].split(" | ");
    if (ticket !== floor.ticket)
      return fail(
        "The pinned line belongs to " +
          ticket +
          ". Match the entire ticket number.",
      );
    if (desk !== value)
      return fail(
        "Your pinned line names " +
          desk +
          ". Check the desk or change the pin.",
      );
    if (stamp !== "SEALED") {
      if (rows.slice(line).some((_, i) => !seen.has(line + i + 1)))
        return fail(
          "A later handoff could change the desk. Read the rest of this edition.",
        );
      if (line !== correctRows.at(-1).line)
        return fail(
          "A later entry moves this ticket again. Pin the newest matching row.",
        );
    }
  }
  return {
    state: { ...state, cleared: true },
    message:
      value === "Missing"
        ? "Signed. All nine lines in edition " +
          state.edition +
          " were checked. The ticket is absent from this register."
        : "Signed. Line " +
          state.pinned +
          " supports " +
          value +
          " for " +
          floor.ticket +
          ".",
  };
}
export function restore(log) {
  let state = start();
  if (Array.isArray(log))
    for (const step of log)
      if (Array.isArray(step)) state = act(state, ...step).state;
  return state;
}
