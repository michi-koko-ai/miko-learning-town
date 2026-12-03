import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  inspect,
  orders,
  runClerk,
  search,
  readStall,
  fastestAffordable,
} from "../dist/examples/ensoku/planner.mjs";
const read = (file) =>
  JSON.parse(
    readFileSync(new URL("../dist/examples/ensoku/" + file, import.meta.url)),
  );
const menu = read("menu.json"),
  data = read("solver.json");
assert.equal(data.tickets.length, 189);
const keys = new Set();
for (const r of data.tickets) {
  const { budget, deadline, depth } = r;
  const k = [budget, deadline, depth].join("-");
  assert.ok(!keys.has(k));
  keys.add(k);
  const result = search(menu, budget, deadline, depth);
  assert.equal(result.feasible, r.feasible, k);
  assert.equal(result.best, r.best, k);
  assert.equal(result.winners.length, r.ties, k);
  assert.equal(result.complete, depth === 3);
  if (r.best === null) {
    assert.equal(r.witness, null);
    continue;
  }
  assert.ok(
    result.winners.some(
      (w) => JSON.stringify(w.indices) === JSON.stringify(r.witness),
    ),
    k,
  );
  for (const w of result.winners) {
    const p = inspect(menu, w.indices, budget, deadline);
    assert.ok(p.fits);
    assert.equal(p.hearts, r.best);
  }
}
assert.deepEqual(
  search(menu, 6, 8, 3).winners.map((w) => w.indices),
  [
    [0, 1, 1],
    [2, 0, 1],
  ],
);
assert.equal(search(menu, 6, 5, 1).best, null);
assert.equal(search(menu, 6, 5, 3).best, 6);
assert.equal(search(menu, 6, 4, 3).best, null);
assert.equal(fastestAffordable(menu, 6).bells, 5);
assert.equal(fastestAffordable(menu, 1), null);
assert.equal(inspect(menu, [0, null, 0], 6, 8), null);
assert.throws(() => readStall(menu, 3), RangeError);
console.log(
  "PASS 189 browser searches matched the native solver on feasibility, best hearts, all ties and an optimal witness. Both first-order ties, hidden express outing and impossible final order passed.",
);

for (const depth of [1, 3])
  for (const rule of ["favorite", "first", "rank"])
    for (const order of orders) {
      const r = runClerk(menu, order, depth, rule);
      assert.deepEqual(
        r.observations.map((o) => o.options.length),
        [depth, depth, depth],
      );
      if (r.plan) assert.equal(r.status, r.plan.fits ? "offer" : "blocked");
      else assert.equal(r.status, depth === 3 ? "ask" : "incomplete");
      if (rule === "rank" && depth === 3)
        assert.equal(
          r.plan?.hearts ?? null,
          search(menu, order.budget, order.deadline, 3).best,
        );
    }
assert.throws(() => runClerk(menu, orders[0], 3, "guess"), RangeError);
console.log(
  "PASS 18 read and proposal configurations with verified gate outcomes.",
);
