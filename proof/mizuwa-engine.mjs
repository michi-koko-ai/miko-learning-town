import assert from "node:assert/strict";
import fs from "node:fs";
import {
  mills,
  attempt,
  share,
  rooms,
  place,
  run,
  possibilities,
  charterMill,
} from "../dist/examples/mizuwa.mjs";
const morning = run(mills.morning),
  expect = [1, 0, 0, 1, 0];
assert.deepEqual(
  morning.steps.slice(0, 5).map((s) => s.who),
  expect,
);
assert.deepEqual(morning.counts, [3, 2]);
assert.deepEqual(morning.free, [0, 4]);
assert.equal(morning.steps[5].kind, "held");
assert.deepEqual(morning.steps[5].short, [3, 0]);
assert.equal(
  share(mills.morning, [3, 2], 0).rank,
  share(mills.morning, [3, 2], 1).rank,
);
assert.equal(attempt(mills.morning, [0, 0], "share", 0).kind, "turn");
assert.deepEqual(run(mills.rain, "share", 4).counts, [1, 3]);
assert.deepEqual(run(mills.rain, "turns", 4).counts, [1, 2]);
const winning = [];
for (const upgrade of ["cpu", "ram"])
  for (const weight of [1, 2, 3]) {
    const result = run(charterMill(upgrade, weight), "share", 5);
    if (result.counts[0] === 4 && result.counts[1] === 1)
      winning.push([upgrade, weight]);
  }
assert.deepEqual(winning, [["ram", 3]]);
const native = JSON.parse(
  fs.readFileSync(new URL("../dist/mizuwa-native.json", import.meta.url)),
);
assert.deepEqual(native.receiptOrder, ["Seal proof", "Crane print"]);
assert.equal(native.initiallyPending, true);
assert.equal(native.allFreeSlotsProbed, true);
assert.deepEqual(rooms("east", false), Object.values(native.before));
assert.deepEqual(possibilities(rooms("east", false)), []);
assert.deepEqual(
  possibilities(rooms("east", true)).map((pair) =>
    pair.map((i) => ["East", "West"][i]),
  ),
  [native.workerReceipts],
);
let tried = 0;
for (let a = 0; a <= 4; a++)
  for (let b = 0; b <= 4; b++)
    for (let c = 0; c <= 4; c++)
      for (let d = 0; d <= 4; d++) {
        const shelves = [
          [a, b],
          [c, d],
        ];
        const expected = [];
        if (a >= 3 && b >= 3 && c >= 1 && d >= 1) expected.push([0, 1]);
        if (c >= 3 && d >= 3 && a >= 1 && b >= 1) expected.push([1, 0]);
        assert.deepEqual(possibilities(shelves), expected);
        for (const layout of [
          [null, 1],
          [0, 0],
          [1, 1],
          [0, 1],
          [1, 0],
        ]) {
          const before = structuredClone(shelves);
          const result = place(shelves, layout);
          assert.deepEqual(shelves, before);
          if (result.kind === "printed") {
            assert.ok(
              expected.some((plan) =>
                plan.every((seat, i) => seat === layout[i]),
              ),
            );
            assert.equal(result.free[0][0] + result.free[1][0], a + c - 4);
            assert.equal(result.free[0][1] + result.free[1][1], b + d - 4);
          } else assert.deepEqual(result.free, before);
        }
        tried++;
      }
console.log(
  "PASS paper Table 1, blocked and legal choices, both four-bell replays, actual Ray worker receipts, and",
  tried,
  "two-bench layouts with atomic reservations.",
);
