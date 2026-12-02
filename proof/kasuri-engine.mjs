import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  base,
  project,
  serve,
  train,
  gradients,
  training,
  freshTicket,
  outer,
  plus,
  weave,
  determinant,
  tiedFactors,
  patternMatches,
  params,
  register,
  init,
  emptyRack,
  orders,
  adapterPages,
  usedPages,
  move,
  legal,
  solveRack,
  shopScores,
} from "../dist/examples/kasuri.mjs";
const near = (a, b, t = 1e-8) => assert.ok(Math.abs(a - b) < t, a + " ≠ " + b);
const loss = (model) =>
  training.reduce(
    (n, t) =>
      n +
      serve(model, t.x).reduce((l, score, i) => l + (score - t.y[i]) ** 2, 0),
    0,
  ) /
  (2 * training.length);
const frozen = JSON.stringify(base),
  h = 1e-5;
for (const model of [init(), { a: [0.1, 0.6, 0.3], b: [-0.8, 0.2] }]) {
  const g = gradients(model);
  near(g.loss, loss(model));
  for (const key of ["a", "b"])
    model[key].forEach((_, i) => {
      const left = structuredClone(model),
        right = structuredClone(model);
      left[key][i] -= h;
      right[key][i] += h;
      near(g["d" + key][i], (loss(right) - loss(left)) / (2 * h));
    });
}
assert.deepEqual(train(1).a, init().a);
assert.notDeepEqual(train(1).b, init().b);
const dead = { a: [0, 0, 0], b: [0, 0] };
assert.deepEqual(train(80, dead), dead);
assert.deepEqual(project(base, freshTicket.x), [3, 0]);
const trained = train(80);
freshTicket.y.forEach((v, i) => near(serve(trained, freshTicket.x)[i], v));
assert.ok(
  serve(train(8), freshTicket.x)[0] > serve(train(8), freshTicket.x)[1],
);
assert.ok(
  serve(train(16), freshTicket.x)[0] < serve(train(16), freshTicket.x)[1],
);
for (const n of [0, 1, 8, 16, 80]) {
  const m = train(n);
  for (let x = 0; x < 4; x++)
    for (let y = 0; y < 4; y++)
      for (let z = 0; z < 4; z++) {
        const input = [x, y, z];
        for (const gain of [0, 0.5, 1, 2]) {
          const merged = project(
            plus(
              base,
              outer(
                m.b.map((b) => gain * b),
                m.a,
              ),
            ),
            input,
          );
          serve(m, input, gain).forEach((v, i) => near(v, merged[i]));
        }
      }
}
assert.equal(JSON.stringify(base), frozen);
assert.deepEqual(params(4096, 4096, 8), { base: 16777216, adapter: 65536 });
assert.notEqual(register("K17", "market"), register("K17", "festival"));
assert.throws(() => register("K71", "festival"));
const dirs = [
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  choices = dirs.flatMap((a) => dirs.map((b) => ({ a, b })));
for (const s of choices) {
  assert.equal(determinant(weave([s])), 0);
  assert.ok(!patternMatches(weave([s])));
}
assert.equal(
  choices
    .flatMap((a) => choices.map((b) => weave([a, b])))
    .filter(patternMatches).length,
  2,
);
for (const one of choices)
  for (const two of choices) {
    const actual = tiedFactors([one, two]);
    const intended = weave([one, two]),
      cross = plus(outer(one.b, two.a), outer(two.b, one.a));
    assert.deepEqual(actual, plus(intended, cross));
  }
assert.deepEqual(shopScores("bakery"), [1, 0]);
assert.deepEqual(shopScores("ferry"), [0, 1]);
// Independent page inventory and legal-action oracle at every schedule prefix.
const totals = {};
function check(s) {
  const used = s.loaded
    .map((k) => adapterPages[k])
    .concat(s.active.map((k) => orders[k].kv))
    .reduce((n, v) => n + v, 0);
  assert.equal(used, usedPages(s));
  assert.ok(used <= 6);
  assert.ok(s.active.every((k) => s.loaded.includes(orders[k].shop)));
  assert.ok(s.active.every((k) => !s.done.includes(k)));
  if (s.done.length === 3) {
    const k = s.loads + "/" + s.peak;
    totals[k] = (totals[k] || 0) + 1;
    return;
  }
  const cmds = [];
  for (const [k, v] of Object.entries(orders)) {
    if (s.active.includes(k)) cmds.push("finish/" + k);
    else if (
      !s.done.includes(k) &&
      used + v.kv + (s.loaded.includes(v.shop) ? 0 : adapterPages[v.shop]) <= 6
    )
      cmds.push("admit/" + k);
  }
  for (const shop of s.loaded)
    if (s.active.every((k) => orders[k].shop !== shop))
      cmds.push("lift/" + shop);
  assert.deepEqual(legal(s).sort(), cmds.sort());
  for (const cmd of cmds) check(move(s, cmd));
}
check(emptyRack());
const atlas = solveRack();
assert.equal(
  Object.values(totals).reduce((n, x) => n + x),
  27,
);
assert.equal(atlas.schedules, 27);
assert.deepEqual(Object.keys(atlas.examples).sort(), ["2/1", "2/2", "3/1"]);
for (const [k, route] of Object.entries(atlas.examples)) {
  const end = route.reduce(move, emptyRack());
  assert.equal(end.done.length, 3);
  assert.equal(end.loads + "/" + end.peak, k);
}
const lab = fileURLToPath(
  new URL("../dist/examples/kasuri.mjs", import.meta.url),
);
const demo = JSON.parse(execFileSync(process.execPath, [lab]));
assert.deepEqual(demo.rack, atlas);
assert.deepEqual(demo.trainedScores, demo.mergedScores);
console.log(
  "PASS central-difference gradients, zero-factor trap, frozen base, validation flip after 16 passes, 1,280 merged equivalence cases, nine rank-one swatches, 81 two-shuttle pairs, independent rack oracle, 27 schedules and downloadable CLI.",
  totals,
);
