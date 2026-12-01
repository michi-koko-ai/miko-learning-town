import assert from "node:assert/strict";
import {
  festivals,
  score,
  solve,
  itinerary,
  amend,
} from "../dist/mistbridge-engine.mjs";
function enumerate(worlds, tools, key = "gate") {
  const trees = ["west", "east", "path"].map((a) => ({ [key]: a }));
  for (const tool of tools) {
    let part = [{ [key]: tool }];
    for (const value of new Set(worlds.map((w) => w[tool]))) {
      const subset = worlds.filter((w) => w[tool] === value);
      const children = enumerate(
        subset,
        tools.filter((t) => t !== tool),
        key + "/" + tool + "=" + value,
      );
      part = part.flatMap((p) => children.map((c) => ({ ...p, ...c })));
    }
    trees.push(...part);
  }
  return trees;
}
function audit(f, p, w) {
  let key = "gate",
    paid = 0,
    n = 0;
  while (Object.hasOwn(f.toll, p[key])) {
    const t = p[key];
    paid += f.toll[t];
    n++;
    key += "/" + t + "=" + w[t];
  }
  const action = p[key];
  assert.ok(["east", "west", "path"].includes(action));
  return {
    net: (action === "path" ? 3 : action === w.target ? 10 : -8) - paid,
    n,
  };
}
const benchmarks = [
  [3, 9, 9],
  [3, 3, 8],
  [5.5, 5.5, 8.5],
  [3, 3, 3.5],
  [3, 3, 3],
];
let plans = 0,
  plays = 0;
for (const [i, f] of festivals.entries()) {
  const best = [-Infinity, -Infinity, -Infinity],
    bestRoot = new Set();
  let optimum = -Infinity;
  for (const plan of enumerate(f.deck, Object.keys(f.toll))) {
    const outcomes = f.deck.map((w) => audit(f, plan, w));
    const depth = Math.max(...outcomes.map((o) => o.n)),
      sum = outcomes.reduce((s, o) => s + o.net, 0);
    const trial = score(f, plan);
    assert.equal(trial.total, sum);
    for (let k = depth; k < 3; k++)
      best[k] = Math.max(best[k], sum / f.deck.length);
    if (sum > optimum) {
      optimum = sum;
      bestRoot.clear();
    }
    if (sum === optimum) bestRoot.add(plan.gate);
    outcomes.forEach((o, j) =>
      assert.equal(itinerary(f, plan, j).steps.at(-1).net, o.net),
    );
    plans++;
    plays += f.deck.length;
  }
  assert.deepEqual(best, benchmarks[i]);
  assert.deepEqual(
    [0, 1, 2].map((h) => solve(f, h).mean),
    best,
  );
  assert.deepEqual(new Set(solve(f).best), bestRoot);
  assert.equal(score(f, {}).total, null);
}
const before = {
  gate: "map",
  "gate/map=straight": "flag",
  "gate/map=straight/flag=peach": "west",
  "gate/map=mirror": "path",
};
assert.deepEqual(amend(before, "gate/map=straight", "east"), {
  gate: "map",
  "gate/map=straight": "east",
  "gate/map=mirror": "path",
});
assert.equal(before["gate/map=straight"], "flag");
assert.deepEqual(amend(before, "gate", "map"), before);
console.log(
  "PASS " +
    plans +
    " complete policies and " +
    plays +
    " individual crossings checked against independently enumerated outcomes. Exact zero-, one- and two-read values agree on all five festivals, including tied first reads, early stopping, a losing walk and a toll reversal.",
);
