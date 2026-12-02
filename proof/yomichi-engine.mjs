import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  floors,
  cost,
  firstConflict,
  search,
  priorityPlan,
  split,
  jointTimeline,
  inspect,
  readReceipt,
  step,
} from "../dist/examples/yomichi.mjs";

const check = fileURLToPath(
  new URL("../dist/examples/yomichi-check.py", import.meta.url),
);
const py = process.env.YOMICHI_PYTHON || "python3";
const grids = [
  [0, 1, 0, 0],
  [1, 0, 1, 1],
  [0, 1, 0, 0],
  [0, 1, 0, 0],
];
const cells = "ABCD";
// Enumerate joint positions and accumulated arrival times independently of the two-level planner.
function enumerate(s) {
  let states = new Map([[s.start.join(""), 0]]),
    best = Infinity,
    earliest = Infinity;
  for (let time = 1; time <= s.limit; time++) {
    const next = new Map();
    for (const [pair, total] of states)
      for (let m = 0; m < 4; m++)
        for (let k = 0; k < 4; k++) {
          const dest = cells[m] + cells[k];
          if (m === k || (dest[0] === pair[1] && dest[1] === pair[0])) continue;
          if (s.closed.includes(time) && dest.includes("D")) continue;
          const valid = [0, 1].every(
            (i) =>
              dest[i] === pair[i] ||
              (pair[i] !== s.goals[i] &&
                grids[cells.indexOf(pair[i])][cells.indexOf(dest[i])]),
          );
          if (!valid) continue;
          const score =
            total +
            Number(pair[0] !== s.goals[0]) +
            Number(pair[1] !== s.goals[1]);
          if (score < (next.get(dest) ?? Infinity)) next.set(dest, score);
          if (dest === s.goals.join("")) {
            best = Math.min(best, score);
            earliest = Math.min(earliest, time);
          }
        }
    states = next;
  }
  return Number.isFinite(best) ? { best, earliest } : null;
}
const variants = [...floors];
for (let closure = 0; closure <= 3; closure++)
  for (let limit = 3; limit <= 7; limit++)
    variants.push({ ...floors[1], limit, closed: closure ? [closure] : [] });
const referenceCode = `import json,runpy,sys
solver=runpy.run_path(sys.argv[1])["optimal"]
settings=json.load(sys.stdin)
print(json.dumps([solver("".join(s["start"]),"".join(s["goals"]),next(iter(s["closed"]),0),s["limit"]) for s in settings]))`;
const references = JSON.parse(
  execFileSync(py, ["-c", referenceCode, check], {
    input: JSON.stringify(variants),
    encoding: "utf8",
  }),
);
let solvable = 0;
for (const [i, s] of variants.entries()) {
  const actual = search(s),
    independent = enumerate(s),
    library = references[i];
  assert.equal(Boolean(actual.solution), Boolean(independent));
  assert.equal(Boolean(actual.solution), Boolean(library));
  if (!actual.solution) continue;
  const timeline = jointTimeline(actual.solution);
  const score = inspect(s, timeline);
  assert.ok(score.ok && score.done);
  assert.equal(score.sum, independent.best);
  assert.equal(score.sum, library.sum);
  if (i < 3) {
    assert.equal(score.bells, independent.earliest);
    assert.equal(score.bells, library.bells);
  }
  assert.deepEqual(actual.explored.at(-1).hit, null);
  let previous = -1;
  for (const node of actual.explored) {
    assert.ok(cost(node.paths) >= previous);
    previous = cost(node.paths);
    if (!node.hit) continue;
    assert.deepEqual(
      node.children.map((x) => x.rule),
      split(node.hit),
    );
    for (const child of node.children)
      if (child.id !== null) {
        const popped = actual.explored.find((n) => n.id === child.id);
        if (popped)
          assert.deepEqual(
            popped.paths[1 - child.rule.cat],
            node.paths[1 - child.rule.cat],
          );
      }
  }
  solvable++;
}
assert.equal(
  firstConflict([
    ["B", "C"],
    ["C", "B"],
  ]).kind,
  "swap",
);
assert.equal(step(floors[1], ["B", "C"], ["D", "B"], 2), null);
assert.equal(step(floors[2], ["B", "C"], ["D", "B"], 2).kind, "shutter");
assert.ok(priorityPlan(floors[0], 0).every(Boolean));
assert.equal(priorityPlan(floors[0], 1)[0], null);
for (const lead of [0, 1])
  assert.equal(priorityPlan(floors[1], lead)[1 - lead], null);
assert.equal(
  inspect(floors[1], [
    ["A", "C"],
    ["B", "C"],
    ["C", "B"],
  ]).reason,
  "swap",
);
assert.equal(
  readReceipt({ mode: "workshop", closure: 2, limit: 4, history: null })
    .routeFits,
  false,
);
assert.equal(
  readReceipt({ mode: "workshop", closure: 2, limit: 5, history: null }).ok,
  false,
);
console.log(
  "PASS",
  variants.length,
  "floor and workshop settings,",
  solvable,
  "solvable. CBS costs match independent joint-state enumeration and w9-pathfinding. Fixed-priority failures, branch isolation, edge and tile rules, timed shutter and receipt checks passed.",
);
