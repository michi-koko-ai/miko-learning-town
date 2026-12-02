import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  tree,
  gate,
  children,
  beamStep,
  runBeam,
  runCourier,
  probability,
  inspect,
  matches,
  deliver,
  startWatch,
  expandWatch,
  certificate,
  bestFirst,
  mirror,
  summary,
} from "../dist/examples/kagaribi.mjs";
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-11, a + " ≠ " + b);
const registry = new Map();
function visit(id = "root", weight = 1, depth = 0, path = []) {
  const row = { id, weight, depth, path };
  registry.set(id, row);
  if (!tree[id]) return;
  assert.equal(
    tree[id].reduce((n, [, w]) => n + w, 0),
    100,
  );
  for (const [next, p] of tree[id]) {
    assert.ok(p > 0 && p <= 100);
    assert.ok(!registry.has(next));
    visit(next, weight * p, depth + 1, [...path, next]);
  }
}
visit();
const leaves = [...registry.values()].filter((p) => !tree[p.id]);
assert.equal(leaves.length, 14);
assert.ok(leaves.every((n) => n.depth === 3));
assert.equal(
  leaves.reduce((n, p) => n + p.weight, 0),
  1e6,
);
const byWeight = (a, b) =>
  b.weight - a.weight || a.id.localeCompare(b.id, "en");
for (const width of [1, 2, 3, 4, 5, 14, Infinity])
  for (const hint of [null, "market", "pier", "roof"]) {
    const run = runBeam(width, hint);
    let parents = [registry.get("root")],
      exp = 0;
    for (const frame of run.frames) {
      exp += parents.length;
      let all = [...registry.values()]
        .filter((n) =>
          parents.some(
            (p) =>
              n.path.length === p.path.length + 1 &&
              n.path.slice(0, -1).join("/") === p.path.join("/"),
          ),
        )
        .sort(byWeight);
      let kept = all.slice(0, width);
      const first = all.find((p) => p.path[0] === hint);
      if (first && !kept.includes(first)) {
        kept.pop();
        kept.push(first);
        kept.sort(byWeight);
      }
      assert.deepEqual(
        frame.kept.map((n) => n.id),
        kept.map((n) => n.id),
      );
      assert.deepEqual(
        frame.cut.map((n) => n.id),
        all.filter((n) => !kept.includes(n)).map((n) => n.id),
      );
      for (const p of frame.candidates)
        near(probability(p), registry.get(p.id).weight / 100 ** p.path.length);
      parents = kept;
    }
    assert.equal(run.expansions, exp);
  }
assert.throws(() => beamStep([gate()], 0));
assert.throws(() => beamStep([], 1));
assert.throws(() => beamStep([gate()], 2, "absent"));
assert.throws(() => inspect(runBeam(2).final, "crane"));
// Rescore the complete tree from integer branch products. Only the three gate weights change.
for (let roof = 5; roof <= 65; roof += 5) {
  const raw = { roof, pier: 30, market: 70 - roof };
  const totals = leaves.map((l) => ({
    ...l,
    altWeight:
      (l.weight * raw[l.path[0]]) /
      tree.root.find(([id]) => id === l.path[0])[1],
  }));
  const all = runBeam(Infinity, null, roof);
  near(
    totals.reduce((sum, p) => sum + p.altWeight / 1e6, 0),
    1,
  );
  for (const p of all.final)
    near(probability(p), totals.find((l) => l.id === p.id).altWeight / 1e6);
  assert.deepEqual(
    all.final.map((p) => p.id),
    totals
      .sort(
        (a, b) => b.altWeight - a.altWeight || a.id.localeCompare(b.id, "en"),
      )
      .map((p) => p.id),
  );
}
assert.throws(() => runBeam(2, null, 70));
assert.equal(runBeam(2, null, 50).final[0].id, "crane");
const cases = [
  [1, 3, "apple", false],
  [2, 5, "ferry", false],
  [3, 7, "ferry", false],
  [4, 8, "ferry", true],
  [Infinity, 11, "ferry", true],
];
for (const [width, exp, winner, valid] of cases) {
  const r = runBeam(width);
  assert.equal(r.expansions, exp);
  assert.equal(r.final[0].id, winner);
  assert.equal(
    r.final.some((n) => matches(inspect(r.final, n.id))),
    valid,
  );
}
const four = runBeam(4),
  slip = inspect(four.final, "crane"),
  receipt = deliver(slip, []);
assert.equal(receipt.length, 1);
assert.equal(deliver(slip, receipt), receipt);
for (const bad of [
  null,
  inspect(four.final, "ferry"),
  inspect(four.final, "plum"),
  { ...slip, site: "plum" },
])
  assert.throws(() => deliver(bad, []));
assert.deepEqual(
  runBeam(2, "roof").final.map((p) => p.id),
  ["crane", "apple"],
);
const maximum = [...leaves].sort(byWeight)[0].id;
const seen = new Set();
let certified = 0;
function auditWatch(w) {
  const key = [...w.expanded].sort().join("/");
  if (seen.has(key)) return;
  seen.add(key);
  const c = certificate(w);
  for (const p of w.open) {
    const descendants = leaves.filter(
      (l) => l.path.slice(0, p.path.length).join("/") === p.path.join("/"),
    );
    assert.ok(descendants.length);
    for (const leaf of descendants)
      assert.ok(leaf.weight / 1e6 <= probability(p) + 1e-12);
  }
  if (c.proven) {
    certified++;
    assert.equal(c.best.id, maximum);
  }
  for (const p of w.open) auditWatch(expandWatch(w, p.id));
}
auditWatch(startWatch());
const optimal = bestFirst();
assert.deepEqual(optimal.state.expanded, [
  "root",
  "market",
  "pier",
  "awning",
  "wharf",
]);
near(probability(optimal.proof.best), 0.2106);
near(probability(optimal.proof.bound), 0.176);
for (let k = 0; k <= 4; k++) {
  const m = mirror(k);
  near(m.raw, 0.4 * 0.99 ** k);
  near(m.normalized ** m.length, m.raw);
}
assert.ok(mirror(1).normalized > 0.6);
assert.ok(mirror(4).raw < 0.6);
assert.throws(() => mirror(-1));
for (const width of [1, 2, 3, 4, Infinity])
  for (const hint of [null, "market", "pier", "roof"]) {
    const r = runCourier(width, hint),
      usable = runBeam(width, hint).final.map((p) => p.id),
      match = usable.indexOf("crane");
    assert.deepEqual(
      r.observations.map((o) => o.site),
      match < 0 ? usable : usable.slice(0, match + 1),
    );
    assert.equal(r.receipts.length, match < 0 ? 0 : 1);
    assert.equal(r.trace.at(-1).action, match < 0 ? "ask" : "dispatch");
  }
const src = fileURLToPath(
  new URL("../dist/examples/kagaribi.mjs", import.meta.url),
);
assert.deepEqual(JSON.parse(execFileSync(process.execPath, [src])), summary());
for (const [name, width, hint] of [
  ["narrow", 2, null],
  ["guided", 2, "roof"],
  ["wide", 4, null],
]) {
  assert.deepEqual(
    JSON.parse(execFileSync(process.execPath, [src, "--courier", name])),
    runCourier(width, hint),
  );
}
console.log(
  "PASS exact integer oracle on 14 leaves, 28 width/hint settings and every kept/cut row;",
  seen.size,
  "reachable frontier states,",
  certified,
  "valid stopping certificates; forged and repeated dispatch, normalization counterexample, native lab.",
);
