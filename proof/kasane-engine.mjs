import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  bind,
  bindings,
  recall,
  watch,
  journey,
  routes,
} from "../dist/kasane-engine.mjs";
const file = (n) =>
  fileURLToPath(new URL("../dist/examples/" + n, import.meta.url));
const { floors } = JSON.parse(fs.readFileSync(file("kasane-floors.json"))),
  ids = floors.map((f) => f.id),
  modes = Object.keys(bindings);
const deep = journey(floors, ids, ["shared", "shared", "shared"]);
assert.deepEqual(deep.matrix, [
  [1, 1, 2],
  [2, 3, 1],
  [4, 4, 0],
  [0, 0, 4],
]);
assert.deepEqual(deep.metrics, {
  accuracy: 1 / 3,
  backward: -0.75,
  forward: 0,
  old: [-0.5, -1],
  ahead: [0.5, -0.5],
});
const patched = journey(floors, ids, ["shared", "shared", "layered"]);
assert.deepEqual(patched.matrix.at(-1), [4, 4, 4]);
assert.deepEqual(patched.metrics, {
  accuracy: 1,
  backward: 0.25,
  forward: 0,
  old: [0.5, 0],
  ahead: [0.5, -0.5],
});
assert.deepEqual(
  journey(
    floors,
    ["fox", "moth", "moss"],
    ["layered", "layered", "layered"],
  ).matrix.at(-1),
  [4, 2, 2],
);
const partial = journey(floors, ids, ["shared"]);
assert.ok(!partial.metrics);
assert.deepEqual(partial.matrix, deep.matrix.slice(0, 2));
for (const n of partial.notes) Object.freeze(n);
Object.freeze(partial.notes);
assert.equal(watch(partial.notes, floors[1]).filter((g) => g.ok).length, 3);
const isolated = bind(partial.notes, floors[2], "family");
assert.deepEqual(recall(isolated, "fox", "stripe"), {
  move: "bell",
  source: "fox note",
});
assert.deepEqual(recall(isolated, "moth", "stripe"), {
  move: "fan",
  source: "shared ribbon",
});
assert.equal(partial.notes.length, 2);
const pure = bind([], { ...floors[0], rule: {}, watch: [] }, "shared");
assert.deepEqual(pure, partial.notes);
const expected = [];
for (const seq of routes(ids))
  for (const a of modes)
    for (const b of modes)
      for (const c of modes) expected.push(journey(floors, seq, [a, b, c]));
assert.equal(expected.length, 162);
const python = JSON.parse(
  execFileSync("python3", [file("kasane_notebook.py"), "--all"], {
    maxBuffer: 3e6,
  }),
);
assert.deepEqual(python, expected);
for (const r of python) {
  assert.equal(r.matrix.length, 4);
  assert.equal(r.metrics.old.length, 2);
  assert.equal(r.metrics.ahead.length, 2);
}
console.log(
  "PASS shared, scoped and exception recall; frozen read-only probes; separate training data; complete worked transfer matrix and order reversal.",
);
console.log(
  "PASS all 162 combinations matched an independently executed SQLite notebook, checkpoint counts, record contents and transfer metrics.",
);
