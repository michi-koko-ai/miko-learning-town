import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  listBoxes,
  selectRow,
  pickup,
  grade,
  score,
} from "../dist/noren-engine.mjs";
const cases = JSON.parse(
  readFileSync(new URL("../dist/examples/noren-cases.json", import.meta.url)),
);
const native = JSON.parse(
  execFileSync(
    "python3",
    [
      fileURLToPath(
        new URL("../dist/examples/noren_counter.py", import.meta.url),
      ),
      "--all",
    ],
    { maxBuffer: 4_000_000 },
  ),
);
assert.equal(native.length, 48);
for (const result of native)
  assert.deepEqual(score(cases.audit, result.policy), result);
const [a, b, c, d] = cases.practice;
assert.deepEqual(
  listBoxes(a.boxes, {}).map((r) => Object.keys(r)),
  Array(3).fill(["slot", "wrap"]),
);
const other = a.boxes.map((box, i) => ({
  ...box,
  mark: "other",
  ref: "hidden" + i,
}));
assert.deepEqual(listBoxes(a.boxes, {}), listBoxes(other, {}));
const rows = listBoxes(c.boxes, { mark: true, ref: true });
assert.equal(
  selectRow(c.claim, rows, "hold", () => assert.fail()),
  undefined,
);
assert.equal(
  selectRow(c.claim, rows, "ask", () => c.counterfoil).ref,
  c.expected,
);
assert.equal(
  selectRow(c.claim, rows, "ask", () => null),
  undefined,
);
const from = listBoxes(b.boxes, { mark: true, ref: true })[2];
assert.equal(pickup(b.after, from, "slot").ref, "S2");
assert.equal(pickup(b.after, from, "ref").ref, "S3");
assert.deepEqual(pickup(d.after, listBoxes(d.boxes, { ref: true })[1], "ref"), {
  status: "absent",
  ref: null,
});
assert.equal(grade(null, pickup(d.after, { slot: 2 }, "ref")), "tool error");
const robust = { mark: true, ref: true, tie: "ask", clip: "ref" };
const lean = score(cases.audit, robust).counts;
assert.deepEqual(lean, {
  "correct box": 6,
  "safe hold": 2,
  "wrong box": 0,
  "missed box": 0,
  "tool error": 0,
  bytes: 1227,
  questions: 2,
});
assert.equal(score(cases.audit, { ...robust, memo: true }).counts.bytes, 2499);
assert.equal(score(cases.audit, {}).counts["wrong box"], 6);
console.log(
  "PASS 48 policies × 8 unseen orders match independent SQLite staging receipts, projections, selected rows, questions and byte counts. Verified movement, ambiguity, absent boxes, malformed clips and hidden-field isolation.",
);
