import assert from "node:assert/strict";
import {
  actions,
  kitchen,
  scratch,
  learnRecipe,
  validChart,
  validWord,
  copy,
  walk,
  accepted,
  receipt,
  compare,
  shortest,
  planShift,
  report,
  probe,
  seals,
  validSeal,
} from "../dist/examples/monaka.mjs";
function words(limit) {
  const result = [[]];
  for (const past of result)
    if (past.length < limit) for (const a of actions) result.push([...past, a]);
  return result;
}
function physical(history) {
  let shell = false,
    filled = false,
    closed = false;
  for (const a of history) {
    if (a === "shell") {
      shell = true;
      filled = false;
      closed = false;
    }
    if (a === "fill" && shell && !closed) filled = true;
    if (a === "press" && shell && !closed) {
      if (filled) closed = true;
      else shell = false;
    }
  }
  return closed;
}
const sequences = words(7);
assert.equal(sequences.length, 3280);
for (const w of sequences) assert.equal(accepted(kitchen, w), physical(w));
assert.equal(validChart({ rows: [], ready: [] }), false);
assert.equal(validWord(["toString"]), false);
assert.throws(() => planShift(kitchen, ["steam"], 2, true));
assert.throws(() => planShift(kitchen, [], 0, true));
assert.throws(() => compare({}));
const perfect = compare(kitchen);
assert.deepEqual(perfect, { equal: true, word: null, visited: 4 });
assert.deepEqual(compare(scratch).word, ["shell", "press"]);
const seen = words(2).filter((w) => probe(w)[0].ready !== probe(w)[1].ready);
assert.deepEqual(seen, [["fill", "press"]]);
assert.deepEqual(shortest(kitchen, 2), ["press"]);
assert.deepEqual(shortest(kitchen, 0), actions);
const edits = [];
for (let i = 0; i < 4; i++) {
  const lamp = copy(kitchen);
  lamp.ready[i] = !lamp.ready[i];
  edits.push(lamp);
  for (let j = 0; j < 3; j++)
    for (let n = 0; n < 4; n++)
      if (n !== kitchen.rows[i][j]) {
        const candidate = copy(kitchen);
        candidate.rows[i][j] = n;
        edits.push(candidate);
      }
}
for (const chart of edits) {
  const e = compare(chart);
  assert.equal(e.equal, false);
  const shortestMismatch = sequences.find(
    (w) => accepted(chart, w) !== physical(w),
  );
  assert.deepEqual(e.word, shortestMismatch);
}
const perm = [0, 2, 3, 1],
  renamed = copy(kitchen);
for (let i = 0; i < 4; i++) {
  renamed.rows[perm[i]] = kitchen.rows[i].map((x) => perm[x]);
  renamed.ready[perm[i]] = kitchen.ready[i];
}
assert.equal(compare(renamed).equal, true);
const seal1 = { action: "press", evidence: "receipt" },
  seal2 = { word: ["fill", "press"] },
  seal3 = { before: scratch, after: renamed, witness: ["shell", "press"] };
assert.equal(seals([seal1, seal2, seal3]).length, 3);
assert.equal(
  seals([{ action: "press", evidence: "valid" }, seal2, seal3]).length,
  0,
);
assert.equal(validSeal(2, { ...seal3, witness: [] }), false);
assert.equal(validSeal(2, { ...seal3, after: scratch }), false);
for (const [budget, targets] of [
  [
    1,
    [
      [7, 114],
      [25, 114],
    ],
  ],
  [
    2,
    [
      [7, 228],
      [65, 210],
    ],
  ],
  [
    3,
    [
      [121, 342],
      [121, 266],
    ],
  ],
]) {
  for (const chart of [kitchen, renamed]) {
    const r = report(chart, ["shell", "fill"], budget, true);
    assert.deepEqual(
      r.panel.map((s) => [s.served, s.calls]),
      targets,
    );
    assert.deepEqual(r.run.log, [{ action: "press", lamp: "Ready" }]);
    assert(r.run.served);
  }
}
for (const chart of [scratch, kitchen, renamed, ...edits])
  for (const w of words(4))
    for (const b of [1, 2, 3])
      for (const recall of [true, false]) {
        const r = planShift(chart, w, b, recall);
        let journal = [...w];
        assert.ok(r.log.length <= b);
        for (const call of r.log) {
          assert(!physical(journal));
          journal.push(call.action);
          assert.equal(call.lamp, physical(journal) ? "Ready" : "Waiting");
        }
        assert.equal(r.served, physical(journal));
        assert.deepEqual(
          r.log.map((l) => l.action),
          (r.plan ?? []).slice(0, r.log.length),
        );
      }
console.log(
  "PASS 3,280 physical histories, 40 one-edit diagrams and shortest witnesses, an equivalent renaming, three dungeon receipts and 31,218 guest/budget/memory runs.",
);

const learned = learnRecipe();
assert.equal(learned.queries, 31);
assert.deepEqual(learned.chart, kitchen);
const experiments = learned.events.filter((e) => e.kind === "query");
assert.equal(new Set(experiments.map((e) => JSON.stringify(e.word))).size, 31);
assert(experiments.every((e) => e.ready === physical(e.word)));
assert.deepEqual(
  learned.events
    .filter((e) => e.kind === "hypothesis")
    .map((e) => [e.size, e.witness]),
  [
    [1, actions],
    [4, null],
  ],
);
assert.deepEqual(learned.suffixes, [[], ["press"], ["fill", "press"]]);
console.log(
  "PASS live learner queries, observations, exact counterexample, suffixes and deployment chart.",
);
