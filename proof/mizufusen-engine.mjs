import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  best,
  trial,
  fish,
  floors,
  legalPlan,
  cleared,
  sail,
  choose,
  policies,
  race,
  pilot,
} from "../dist/examples/mizufusen.mjs";
const grader = fileURLToPath(
  new URL("../dist/examples/mizufusen_exact.py", import.meta.url),
);
const exact = JSON.parse(
  execFileSync(
    "python3",
    [
      "-B",
      "-c",
      `import runpy,sys,json,itertools
g=runpy.run_path(sys.argv[1])
print(json.dumps([[float(g["score"](i,p)) for p in itertools.product([0,1],repeat=2**r[0]-1)] for i,r in enumerate(g["ROOMS"])]))`,
      grader,
    ],
    { encoding: "utf8" },
  ),
);
const close = (a, b) => assert(Math.abs(a - b) < 1e-9, a + " vs " + b);
let plans = 0,
  transfers = 0,
  passing = [];
for (const [level, values] of exact.entries()) {
  const width = 2 ** floors[level].turns - 1,
    top = Math.max(...values);
  let winners = 0;
  for (const [number, expected] of values.entries()) {
    const plan = number.toString(2).padStart(width, "0").split("").map(Number),
      r = trial(level, plan);
    close(r.value, expected);
    close(r.target, top);
    assert.equal(r.won, Math.abs(expected - top) < 1e-10);
    if (r.won) winners++;
    for (let seed = 1; seed <= 32; seed++) {
      const rows = pilot(seed, level, plan);
      let node = 0;
      for (const [t, row] of rows.entries()) {
        assert.equal(row.index, node);
        assert.equal(row.tool, plan[node]);
        assert.equal(row.accepted, row.query.edition === row.reply.edition);
        assert.equal(row.query.ticket, row.reply.ticket);
        node = 2 * node + (row.accepted ? 1 : 2);
        assert.equal(row.next, t === rows.length - 1 ? null : node);
      }
      transfers++;
    }
    plans++;
  }
  passing.push(winners);
}
assert.deepEqual(passing, [1, 1, 2]);
close(best(floors[1].arms, 2).choices[1], 133 / 120);
close(best(floors[1].arms, 2).choices[0], 11 / 10);
assert.equal(cleared([[0], [1, 1, 0], [1, 1, 0, 1, 0, 0, 0]]), 3);
assert.equal(cleared([[0], [0, 0, 0], [1, 1, 0, 1, 0, 0, 0]]), 1);
assert(!legalPlan(2, [0]));
assert.throws(() => fish(1, [{ hook: 1, balloon: 4 }]));
for (let seed = 1; seed <= 48; seed++)
  for (const first of [0, 1])
    for (const second of [0, 1]) {
      const x = [
          { hook: first, balloon: 0 },
          { hook: second, balloon: 1 },
        ],
        r = fish(seed, x);
      assert.equal(r.left, 0);
      assert.deepEqual(r, fish(seed, x));
      assert.deepEqual(
        fish(seed, x.slice(0, 1)).receipts,
        r.receipts.slice(0, 1),
      );
      const reed = r.receipts.filter((t) => t.hook === 1);
      assert.deepEqual(r.arms[1], {
        a: 1 + reed.filter((t) => t.caught).length,
        b: 1 + reed.filter((t) => !t.caught).length,
      });
      assert.equal(r.arms[0].fixed, 0.55);
    }
let receipts = 0;
for (const weather of ["calm", "turning"]) {
  const totals = new Map();
  for (const policy of Object.keys(policies)) {
    let total = 0,
      gap = 0;
    for (let seed = 1; seed <= 64; seed++) {
      const r = sail(seed, weather, policy),
        short = sail(seed, weather, policy, 13);
      assert.deepEqual(r.receipts.slice(0, 13), short.receipts);
      let loss = 0,
        hits = 0;
      for (const [t, step] of r.receipts.entries()) {
        const history = r.receipts.slice(
          policy === "window" ? Math.max(0, t - 12) : 0,
          t,
        );
        assert.deepEqual(
          step.pulls,
          [0, 1].map((i) => history.filter((s) => s.tool === i).length),
        );
        assert.deepEqual(
          step.hits,
          [0, 1].map(
            (i) => history.filter((s) => s.tool === i && s.accepted).length,
          ),
        );
        assert.equal(
          step.accepted,
          step.reply.edition === step.query.edition &&
            step.reply.ticket === step.query.ticket,
        );
        assert.equal(
          step.answer,
          step.accepted
            ? "Board at " + step.reply.gate + " Gate."
            : "Ask the harbor master for a current slip.",
        );
        if (policy === "posterior") {
          assert(step.scores.every((s) => s >= 0 && s <= 1));
        } else {
          for (const [i, n] of step.pulls.entries())
            if (n) {
              const mean = step.hits[i] / n;
              close(
                step.scores[i],
                mean +
                  (policy === "greedy"
                    ? 0
                    : Math.sqrt(
                        (2 * Math.log(Math.max(2, history.length + 1))) / n,
                      )),
              );
            } else assert.equal(step.scores[i], null);
        }
        const scores = step.scores.map((s) => s ?? Infinity);
        assert.equal(step.tool, scores[1] > scores[0] ? 1 : 0);
        const rates =
          weather === "turning" && t >= 40 ? [0.22, 0.81] : [0.69, 0.39];
        loss += Math.max(...rates) - rates[step.tool];
        hits += Number(step.accepted);
        receipts++;
      }
      close(loss, r.regret);
      assert.equal(hits, r.catches);
      total += hits;
      gap += loss;
    }
    totals.set(policy, [total / 64, gap / 64]);
  }
  for (const record of race(weather, 1)) {
    close(record.catches, totals.get(record.policy)[0]);
    close(record.regret, totals.get(record.policy)[1]);
  }
}
assert.throws(() => choose([], "lost", Math.random));
assert.throws(() => sail(0, "calm", "ucb"));
assert.throws(() => race("calm", 999999, 64));
console.log(
  "PASS",
  plans,
  "decision trees checked against exact Python leaf probabilities,",
  transfers,
  "native branch-agent deployments,",
  receipts,
  "independently audited online receipts, two environments, four routers, paired race means and pond posterior updates.",
);
