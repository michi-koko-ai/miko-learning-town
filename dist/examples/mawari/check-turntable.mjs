import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  paradeOrders,
  pairScore,
  commonPrefixLength,
  redeemCheckpoint,
} from "./turntable.mjs";

assert.deepEqual(
  paradeOrders.map((order) => order.leader),
  ["Koko", "Michi", "Koko"],
);
for (const q of [
  [1, 0],
  [2, -3],
]) {
  for (const k of [
    [0, 1],
    [3, 2],
  ]) {
    for (let qp = 0; qp < 4; qp++) {
      for (let kp = 0; kp < 4; kp++) {
        for (let shift = -4; shift <= 4; shift++) {
          assert.ok(
            pairScore(q, k, qp, kp) === pairScore(q, k, qp + shift, kp + shift),
          );
        }
      }
    }
  }
}
assert.equal(pairScore([1, 0], [1, 0], 0, 0), 1);
assert.ok(pairScore([1, 0], [1, 0], 0, 1) === 0);
assert.equal(commonPrefixLength([], [1]), 0);
const recordings = JSON.parse(
  readFileSync(new URL("./positions.json", import.meta.url)),
);
for (const run of recordings.records) {
  assert.equal(run.ids.length, run.differentIds.length);
  assert.equal(commonPrefixLength(run.ids, run.ids), run.ids.length);
  assert.ok(commonPrefixLength(run.ids, run.differentIds) < run.ids.length);
  const delta = run.logitsMaxAbs;
  assert.ok(delta.wrongCacheVsFresh > delta.correctCacheVsFresh);
  assert.ok(delta.wrongCacheVsFresh > delta.wrongCacheVsItsOwnFresh);
  assert.ok(run.scaledQKMaxAbs.shiftBothFive < 0.002);
  assert.ok(run.scaledQKMaxAbs.onlyShiftKeysFive > 1);
}
console.log(
  "Three parade orders, 576 common rotations and three measured cache comparisons passed.",
);

for (const write of ["menu", "gate"])
  for (const read of ["menu", "gate"]) {
    assert.equal(
      redeemCheckpoint(write, read).hit,
      write === "menu" && read === "menu",
    );
  }
assert.throws(() => redeemCheckpoint("missing", "menu"));
const { first, second, commonTokens } = recordings.tickets;
assert.equal(commonPrefixLength(first.ids, second.ids), commonTokens);
assert.equal(first.tokens[commonTokens], "Willow");
assert.equal(second.tokens[commonTokens], "Cedar");
assert.equal(Math.floor(commonTokens / 4), 27);
for (const r of recordings.records) {
  assert.equal(commonPrefixLength(r.ids, r.differentIds), r.commonTokens);
  assert.equal(r.trimmedTokens, r.differentIds.length - r.commonTokens);
  assert.ok(r.logitsMaxAbs.trimmedVsFresh < r.logitsMaxAbs.wrongCacheVsFresh);
}
console.log(
  "Validated four checkpoint pairs, three actual cache trims and two serialized tool replies.",
);
