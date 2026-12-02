import assert from "node:assert/strict";
import {
  shifts,
  run,
  kitchensAt,
  pick,
  score,
  trace,
  festival,
  record,
  replay,
} from "../dist/examples/tenbin.mjs";
const [solo, twin, boss] = shifts;
for (const [s, rule, picks, finish, waiting] of [
  [solo, "board", [0, 0, 0, 0], 4, 6],
  [solo, "private", [0, 1, 0, 1], 2, 2],
  [twin, "private", [0, 0, 1, 2, 0], 3, 3],
  [twin, "shared", [0, 1, 0, 2, 1], 2, 2],
  [boss, "shared", [0, 2, 0, 1], 8, 18],
  [boss, "work", [1, 1, 2, 1], 7, 13],
]) {
  const result = run(s, rule);
  assert.deepEqual(
    [result.picks, result.lastBell, result.waiting],
    [picks, finish, waiting],
  );
  assert.deepEqual(replay(record(s, picks)), trace(s, picks));
}
assert.equal(pick(twin, [0], "private"), 0);
assert.deepEqual(score(twin, [0], "shared"), [1, 0, 0]);
assert.deepEqual(kitchensAt([[2, 3], [1, 1], []], 3), [[2], [], []]);
const f = festival([1, 4, 2, 9], 3);
assert.deepEqual(f, festival([1, 4, 2, 9], 3));
assert.notDeepEqual(f.jobs, festival([1, 4, 2, 9], 7).jobs);
assert.ok(f.jobs.every((j) => new Set(j.pair).size === 2));
assert.throws(() => festival([1, 0], 7));
assert.throws(() => festival([2, 1], 0));
const rec = record(f, run(f, "work").picks);
rec.result.lastBell = 999;
assert.notEqual(replay(rec).lastBell, 999);
assert.throws(() => replay({ ...rec, picks: [] }));
assert.throws(() => replay({ ...rec, picks: rec.picks.map(() => 7) }));
assert.throws(() =>
  replay({
    ...rec,
    shift: { ...f, jobs: [{ clerk: 0, pair: [1, 1], cost: 1 }] },
  }),
);
console.log(
  "PASS six independently calculated queue traces, two clerks, mixed service times, seeded pairs, invalid inputs and recomputed receipts.",
);
