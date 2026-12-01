import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  regatta,
  row,
  standard,
  unit,
  valid,
  points,
} from "../dist/minamo-engine.mjs";
assert.equal(row(standard, "W"), null);
assert.equal(row(standard, "EEEE"), null);
assert.equal(row(standard, "Z"), null);
assert.equal(row(standard, "EWEWEWE"), null);
assert.equal(valid({ ...standard, discount: 1 }), false);
const ordinary = regatta(standard);
assert.equal(ordinary.rows.length, 11);
assert.deepEqual(ordinary.best.base.moves, ["EEE"]);
assert.equal(ordinary.best.base.points, 7 * unit);
assert.equal(ordinary.best.ring.points, 36 * unit);
assert.equal(ordinary.best.ring.moves.length, 8);
assert.ok(ordinary.best.ring.moves.every((m) => !row(standard, m).won));
assert.equal(ordinary.min, 3 * unit);
assert.equal(ordinary.max, 3 * unit);
assert.equal(ordinary.changed, 0);
assert.deepEqual(
  row(standard, "EW").slips.map((s) => s.lightTenths),
  [10, -10],
);
assert.equal(row(standard, "EWEEE").shaped, 8 * unit);
const bad = regatta({ ...standard, terminal: "carry" });
assert.equal(bad.changed, 16);
assert.deepEqual(bad.witness, ["EWEWEW", "EWEWEE"]);
const file = fileURLToPath(
  new URL("../dist/examples/minamo_rally.py", import.meta.url),
);
const native = JSON.parse(
  execFileSync("python3", [file, "--all"], { maxBuffer: 5e6 }),
);
let i = 0,
  routes = 0;
for (const start of [0, 1])
  for (const horizon of [4, 6, 8])
    for (const discount of [8, 9, 10])
      for (const bonus of [0, 4, 14])
        for (const terminal of ["clear", "carry"]) {
          const result = regatta({ start, horizon, discount, bonus, terminal });
          if (terminal === "clear") {
            assert.equal(result.min, (3 - start) * unit);
            assert.equal(result.max, result.min);
            assert.deepEqual(result.best.base.moves, result.best.shaped.moves);
          }
          result.rows = result.rows.map(
            ({ moves, won, base, ring, shaped }) => ({
              moves,
              won,
              base,
              ring,
              shaped,
            }),
          );
          assert.deepEqual(native[i++], result);
          routes += result.rows.length;
        }
assert.equal(i, 108);
assert.equal(points(row({ ...standard, discount: 9 }, "EEE").base), "5.39");
console.log(
  "PASS legal paddles, signed receipt and timeout; floor-specific potentials, discounted travel, all optimal ties, and a 16-pair terminal counterexample.",
);
console.log(
  "PASS Python fractions and backward induction agree with the integer browser engine on " +
    i +
    " settings and " +
    routes +
    " completed voyages, including all three scores, all optimal paths and tie witnesses.",
);
