/* Three small, executable versions of Koko's till. All amounts are integer town bells. */
export const formulas = {
  add: { text: "unit + count", total: (unit, count) => unit + count },
  six: { text: "6", total: () => 6 },
  multiply: { text: "unit * count", total: (unit, count) => unit * count },
};
export const fixtures = [
  { id: "Bun", unit: 3, count: 2, expected: 6 },
  { id: "Tea", unit: 4, count: 3, expected: 12 },
  { id: "Gift", unit: 5, count: 0, expected: 0 },
];
export function openTill() {
  return {
    revision: 1,
    formula: "add",
    read: false,
    proposal: null,
    receipts: [],
    pending: null,
    sequence: 0,
    paws: { pi: false, claude: false, codex: false },
    done: false,
    events: [],
  };
}
function add(state, event, message, patch = {}) {
  return {
    ...state,
    ...patch,
    events: [...state.events, { kind: event, message }].slice(-30),
  };
}
export function move(s, key, value) {
  if (s.done) return s;
  if (key === "read")
    return add(
      s,
      "read",
      "read_file(till.js) → r" +
        s.revision +
        " returns " +
        formulas[s.formula].text,
      { read: true },
    );
  if (
    key === "propose" &&
    s.read &&
    Object.hasOwn(formulas, value) &&
    !s.pending
  )
    return add(
      s,
      "proposal",
      "Model proposes " +
        formulas[value].text +
        ". The working file is still r" +
        s.revision +
        ".",
      { proposal: { base: s.revision, formula: value } },
    );
  if (key === "apply" && s.proposal && !s.pending) {
    const { base, formula } = s.proposal;
    if (base !== s.revision)
      return add(
        s,
        "stale",
        "The file changed after this proposal. Read the current version and propose again.",
        { proposal: null, read: false },
      );
    return add(
      s,
      "edit",
      "edit_file → r" +
        (base + 1) +
        " now returns " +
        formulas[formula].text +
        ". Its tests still need to run.",
      { revision: base + 1, formula, proposal: null },
    );
  }
  if (key === "fixture" && !s.pending) {
    if (
      typeof value !== "number" ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > fixtures.length
    )
      return add(
        s,
        "schema",
        "Harness rejected the argument. fixture must be a whole number from 1 to 3. The tool did not run.",
      );
    const f = fixtures[value - 1],
      actual = formulas[s.formula].total(f.unit, f.count),
      seq = s.sequence + 1;
    const receipt = {
      callId: "till-" + seq,
      revision: s.revision,
      fixture: value,
      expected: f.expected,
      actual,
      pass: actual === f.expected,
    };
    return add(
      s,
      "tool",
      "run_test(" + value + ") finished. Its output is waiting for the caller.",
      { sequence: seq, pending: receipt, paws: { ...s.paws, pi: true } },
    );
  }
  if (key === "attach" && s.pending) {
    if (value !== s.pending.callId)
      return add(
        s,
        "unmatched",
        "The runtime has no matching request for that output ID. The current result is still waiting.",
      );
    const r = s.pending,
      f = fixtures[r.fixture - 1];
    return add(
      s,
      "observation",
      r.callId +
        " returned " +
        r.actual +
        " for " +
        f.id +
        " at r" +
        r.revision +
        ". Expected " +
        r.expected +
        " · " +
        (r.pass ? "PASS" : "FAIL") +
        ".",
      {
        pending: null,
        receipts: [
          ...s.receipts.filter(
            (old) => old.revision === s.revision && old.fixture !== r.fixture,
          ),
          r,
        ],
        paws: { ...s.paws, codex: true },
      },
    );
  }
  if (key === "finish") {
    const current = s.receipts.filter((r) => r.revision === s.revision);
    if (
      s.proposal ||
      s.pending ||
      current.length !== fixtures.length ||
      current.some((r) => !r.pass)
    )
      return add(
        s,
        "hold",
        "Koko holds the release. She needs all three passing test outputs for the current file and no unfinished call or edit.",
        {
          paws: {
            ...s.paws,
            claude: s.paws.claude || current.some((r) => !r.pass),
          },
        },
      );
    return add(
      s,
      "complete",
      "Koko signed TILL-r" +
        s.revision +
        ". All three totals are correct for this version.",
      { done: true, paws: { ...s.paws, claude: true } },
    );
  }
  return s;
}
export function restore(actions) {
  return (Array.isArray(actions) ? actions : []).reduce(
    (s, a) => (Array.isArray(a) ? move(s, a[0], a[1]) : s),
    openTill(),
  );
}

// Compare the same arithmetic and checks outside the browser.
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1] &&
  process.argv[1] !== "-"
) {
  const { realpath, readFile } = await import("node:fs/promises");
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(await realpath(process.argv[1])).href) {
    const file = process.argv[2];
    const demonstration = [
      ["read"],
      ["propose", "multiply"],
      ["apply"],
      ["fixture", 1],
      ["attach", "till-1"],
      ["fixture", 2],
      ["attach", "till-2"],
      ["fixture", 3],
      ["attach", "till-3"],
      ["finish"],
    ];
    const saved = file ? JSON.parse(await readFile(file, "utf8")) : null;
    if (file && !Array.isArray(saved?.actions))
      throw Error(
        "Expected a downloaded clockwork till receipt with an actions array",
      );
    const run = restore(file ? saved.actions : demonstration);
    console.log(
      JSON.stringify(
        {
          revision: run.revision,
          formula: formulas[run.formula].text,
          tests: run.receipts,
          done: run.done,
        },
        null,
        2,
      ),
    );
  }
}
