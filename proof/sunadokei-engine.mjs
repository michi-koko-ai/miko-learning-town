import assert from "node:assert/strict";
import fs from "node:fs";
import {
  floors,
  models,
  start,
  stands,
  gates,
  neighbors,
  pathTo,
  mission,
  judge,
  horizon,
  probability,
} from "../dist/examples/sunadokei/keep.mjs";
const d = JSON.parse(
  fs.readFileSync(
    new URL("../dist/examples/sunadokei/records.json", import.meta.url),
  ),
);
for (const f of floors) {
  const walls = [...f.walls, 13],
    open = Array.from({ length: 45 }, (_, i) => i).filter(
      (i) => !walls.includes(i),
    );
  for (const from of open)
    for (const to of open) {
      let current = from;
      const path = pathTo(from, to, walls);
      assert.ok(path);
      for (const n of path) {
        assert.ok(neighbors(current, walls).includes(n));
        current = n;
      }
      assert.equal(current, to);
    }
  for (const to of [...stands, ...gates])
    assert.ok(pathTo(start, to, walls).length > 0);
}
const seals = [
  [0, 0, 1, null],
  [1, 0, 0, null],
  [2, 0, 1, "tasks"],
  [3, 0, 1, "0.5"],
  [3, 1, 0, "0.8"],
];
for (const [stage, round, correct, dial] of seals) {
  const m = mission(stage, round, d);
  for (let gate = 0; gate < 3; gate++)
    for (const setting of [null, "runs", "tasks", "0.5", "0.8"])
      for (const clues of [[], [0], [1], [0, 1]]) {
        assert.equal(
          judge(m, gate, setting, new Set(clues)).ok,
          gate === correct &&
            (dial === null || setting === dial) &&
            clues.length === 2,
        );
      }
}
for (const model of models)
  for (const target of [0.5, 0.8]) {
    const fit = d.models[model].curve;
    assert.ok(
      Math.abs(probability(fit, horizon(fit, target)) - target) < 1e-10,
    );
  }
for (const [minutes, target, wanted] of [
  [32, 0.5, 2],
  [32, 0.8, 0],
  [4, 0.5, 3],
])
  assert.equal(
    models.reduce(
      (mask, n, i) =>
        mask + (probability(d.models[n].curve, minutes) >= target ? 2 ** i : 0),
      0,
    ),
    wanted,
  );
console.log(
  "PASS all open-tile pairs, five seal decisions, wrong or missing evidence, four curve inversions and three two-agent policies.",
);
