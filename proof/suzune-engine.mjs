import assert from "node:assert/strict";
import {
  calibrate,
  ranked,
  candidates,
  route,
  shifts,
  audit,
  mysteryDraws,
} from "../dist/examples/suzune.mjs";
assert.deepEqual(
  ranked().map((t) => t.miss),
  [10, 20, 25, 30, 35, 40, 45, 55, 65],
);
for (const [target, rank, cutoff, hits] of [
  [70, 7, 55, 7],
  [80, 8, 45, 8],
  [90, 9, 35, 9],
  [95, 10, 0, 10],
]) {
  assert.deepEqual(calibrate(target), { rank, cutoff, all: rank === 10 });
  assert.equal(mysteryDraws(target).filter((x) => x.covered).length, hits);
}
const same = Array.from({ length: 9 }, () => ({
  scores: [55, 45, 0],
  label: 1,
}));
assert.equal(calibrate(80, same).cutoff, 45);
assert.deepEqual(candidates([48, 45, 7], 45), [0, 1]);
for (const [name, set] of [
  ["Day", [5, 3, 0, 2, 0]],
  ["Night", [3, 3, 1, 1, 1]],
]) {
  const v = audit(shifts[name], 45);
  assert.deepEqual([v.covered, v.solo, v.wrongSolo, v.asks, v.manual], set);
  const wide = audit(shifts[name], 0);
  assert.equal(wide.asks, 5);
  assert.equal(wide.covered, 5);
}
let triples = 0;
for (let plum = 0; plum <= 100; plum++)
  for (let moon = 0; moon <= 100 - plum; moon++) {
    const scores = [plum, moon, 100 - plum - moon];
    triples++;
    for (const cutoff of [55, 45, 35, 0]) {
      const set = candidates(scores, cutoff);
      assert.deepEqual(
        set,
        [0, 1, 2].filter((i) => 100 - scores[i] <= 100 - cutoff),
      );
      assert.equal(route(set), ["clerk", "send", "ask", "ask"][set.length]);
    }
  }
assert.equal(triples, 5151);
console.log(
  "PASS 5,151 score triples at four cutoffs; threshold ties, finite ranks, spare hook, per-shift coverage, solo errors, help workload and all ten leave-one-out draws.",
);
