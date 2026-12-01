import assert from "node:assert/strict";
import {
  start,
  move,
  trial,
  restore,
  orders,
  checkAll,
  sound,
  hasConflict,
  settled,
  lamps,
} from "../dist/cranegate-engine.mjs";
const count = (runs, p) => runs.filter((s) => p(s.run)).length;
for (const [floor, guard, recovery, expected, conflicts] of [
  [0, "blind", "replan", 2, 0],
  [1, "resource", "replan", 6, 4],
  [1, "resource", "retag", 2, 4],
  [2, "resource", "replan", 2, 0],
  [2, "bridge", "retag", 2, 4],
  [2, "bridge", "replan", 6, 4],
]) {
  const table = checkAll(floor, guard, recovery);
  assert.equal(new Set(table.map((v) => v.path.join(""))).size, 6);
  assert.equal(count(table, sound), expected);
  assert.equal(count(table, hasConflict), conflicts);
  for (const { run } of table) {
    assert.ok(settled(run));
    assert.deepEqual(restore(run), run);
  }
}
const stale = start(1);
for (const i of [0, 1, 1, 0]) assert.ok(move(stale, i));
assert.equal(hasConflict(stale), true);
assert.equal(stale.receipts.length, 1);
assert.equal(move(stale, 0, "wind"), false);
assert.deepEqual(restore(stale), stale);
assert.ok(move(stale, 0, "replan"));
assert.ok(move(stale, 0));
assert.ok(settled(stale));
assert.equal(stale.seat, 1);
assert.deepEqual(
  restore({
    floor: 2,
    guard: "bridge",
    moves: [
      [0, "wind"],
      [7, "wind"],
      [1, "wind"],
    ],
  }).moves,
  [[0, "wind"]],
);
for (const path of orders) {
  const s = trial(2, "bridge", path);
  assert.equal(lamps(s), 1);
}
console.log(
  "PASS · 36 two-cat schedules and recovery policies, 4 overlapping orders per race, single-seat receipts, split-lantern write skew, fresh-tag failure, saved-run replay",
);
