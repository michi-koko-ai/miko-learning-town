import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  mix,
  fitsBoat,
  requests,
  gates,
  causalRows,
  storageBytes,
  groupMap,
} from "./sluice.mjs";
for (const [i, target] of [
  [0, [3, 1]],
  [1, [1, 3]],
  [2, [4, 0]],
]) {
  const q = requests[i],
    o = mix(q.q, gates, q.v);
  assert.ok(Math.abs(o.output[0] - target[0]) < 1e-8);
  for (let a = 0; a <= 4; a++)
    assert.equal(fitsBoat(i, a, 4 - a), a === target[0]);
}
assert.deepEqual(groupMap(4, 2), [0, 0, 1, 1]);
assert.deepEqual(groupMap(4, 1), [0, 0, 0, 0]);
assert.throws(() => groupMap(4, 3));
const native = JSON.parse(
  readFileSync(new URL("./heads.json", import.meta.url)),
);
for (const r of native.records) {
  const [b, h, n, d] = r.kvShape;
  assert.equal(b, 1);
  assert.equal(
    storageBytes({ positions: n, kvHeads: h, width: d, bytes: 2 }),
    r.kvBytes,
  );
  const mask = causalRows(n, 2).map((row) =>
    row.flatMap((yes, i) => (yes ? [i] : [])),
  );
  assert.deepEqual(mask, r.acceptedPositions);
  for (const head of r.weights)
    for (const [index, row] of head.entries()) {
      assert.ok(Math.abs(row.reduce((a, b) => a + b, 0) - 1) < 1e-4);
      assert.ok(row.slice(index + 1).every((n) => n === 0));
    }
}
console.log(
  "Three lantern mixtures, aligned causal masks, grouped heads and native shape arithmetic verified.",
);
