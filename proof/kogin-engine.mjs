import assert from "node:assert/strict";
import {
  audit,
  energy,
  flips,
  majority,
  orders,
  parallelStep,
  recipes,
  repair,
  replay,
  ribbon,
  splitRibbon,
  stitch,
  unstable,
  vote,
  weights,
} from "../dist/examples/kogin.mjs";
const patterns = recipes.map((r) => r.tiles),
  loom = weights(patterns);
const bits = (n) => n.toString(2).padStart(16, "0");
const masks = patterns.map((p) => parseInt(p, 2));
const counts = new Uint8Array(65536);
for (let i = 1; i < counts.length; i++) counts[i] = counts[i >>> 1] + (i & 1);
const sign = (cue, place) => ((cue >>> (15 - place)) & 1 ? 1 : -1);
const overlap = (cue, pattern) => 16 - 2 * counts[cue ^ pattern];
// Compute the field from whole-pattern overlaps, independently of the link matrix.
function reference(cue) {
  const dots = masks.map((m) => overlap(cue, m));
  const e = -(dots.reduce((sum, v) => sum + v * v, 0) - 48) / 32;
  let first = cue,
    parallel = cue;
  for (let i = 0; i < 16; i++) {
    const current = sign(cue, i),
      field =
        dots.reduce((s, d, k) => s + d * sign(masks[k], i), 0) - 3 * current;
    if (current * field < 0) {
      const toggle = 1 << (15 - i);
      parallel ^= toggle;
      if (first === cue) first = cue ^ toggle;
    }
  }
  return { e, first, parallel };
}
const stable = [];
for (let cue = 0; cue < 65536; cue++) {
  const r = reference(cue),
    s = bits(cue);
  assert.equal(energy(loom, s), r.e);
  assert.equal(parallelStep(loom, s), bits(r.parallel));
  const changes = unstable(loom, s);
  assert.equal(changes.length ? stitch(loom, s, changes[0]) : s, bits(r.first));
  if (r.first === cue) stable.push(s);
  else assert.ok(reference(r.first).e < r.e);
}
assert.ok(stable.includes(majority));
assert.ok(!patterns.includes(majority));
assert.ok(patterns.every((p) => stable.includes(p)));
assert.deepEqual(repair([ribbon], splitRibbon, "parallel").history, [
  "1001",
  "0110",
  "1001",
]);
assert.equal(
  repair([ribbon], stitch(weights([ribbon]), splitRibbon, 0)).cloth,
  "0011",
);
assert.equal(
  repair([ribbon], stitch(weights([ribbon]), splitRibbon, 1)).cloth,
  "1100",
);
assert.equal(vote(weights(["10", "11"]), "10", 0).total, 0);
assert.equal(vote(weights(["10", "11"]), "10", 0).next, "1");
const solo = weights([patterns[0]]);
assert.equal(vote(solo, orders[0].cue, 0).total, -13);
assert.deepEqual(
  [orders[0].cue, flips(orders[0].cue, [0]), patterns[0]].map((s) =>
    energy(solo, s),
  ),
  [-4, -5.625, -7.5],
);
const targets = [0, -1, 1];
for (const [i, o] of orders.entries())
  assert.equal(repair(patterns, o.cue).match[0] ?? -1, targets[i]);
const expected = {
  cases: 1680,
  recovered: 1560,
  other: 54,
  unwritten: 66,
  cycle: 0,
  nearestCorrect: 1680,
  nearestWrong: 0,
  nearestTie: 0,
};
assert.deepEqual(audit(patterns, 3), expected);
for (const tears of [1, 2, 3])
  for (const mode of ["sequential", "parallel"]) {
    const a = audit(patterns, tears, mode);
    assert.equal(a.recovered + a.other + a.unwritten + a.cycle, a.cases);
    assert.equal(a.nearestCorrect + a.nearestWrong + a.nearestTie, a.cases);
  }
const fourth = flips(patterns[0], [0]);
const changed = audit([...patterns, fourth], 1);
assert.ok(changed.nearestWrong > 0);
const rec = {
  format: "kogin-1",
  cue: orders[1].cue,
  patterns,
  mode: "sequential",
  result: { cloth: "forged" },
};
assert.equal(replay(rec).cloth, majority);
for (const bad of [
  { ...rec, mode: "" },
  { ...rec, cue: "x" },
  { ...rec, patterns: ["0", patterns[0]] },
])
  assert.throws(() => replay(bad));
assert.throws(() => audit(patterns, 9));
assert.throws(() => stitch(loom, majority, 99));
console.log(
  "PASS all 65,536 gallery cues match independent overlap-based energy, single-flip and parallel-update calculations; " +
    stable.length +
    " fixed points, " +
    patterns.length +
    " stored. Both ribbon endings, the two-cycle, all three orders, 1,680 three-tear cases, fourth-crest competition, invalid records and source-independent replay verified.",
);
