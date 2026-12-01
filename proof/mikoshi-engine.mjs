import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  shifts,
  solutions,
  quickestOpen,
  shortage,
  start,
  replay,
  step,
  run,
} from "../dist/mikoshi-engine.mjs";
const matrices = shifts.map((s) => s.bids);
let seed = 19;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
for (let n = 1; n <= 5; n++)
  for (let i = 0; i < 32; i++) {
    const width = i % 4 === 0 ? Math.max(1, n - 1) : i % 4 === 1 ? n + 1 : n;
    matrices.push(
      Array.from({ length: n }, () =>
        Array.from({ length: width }, () =>
          rand() < 0.24 ? null : Math.floor(rand() * 16),
        ),
      ),
    );
  }
const file = fileURLToPath(
  new URL("../dist/examples/mikoshi_assignment.py", import.meta.url),
);
const native = JSON.parse(
  execFileSync(process.env.SCIPY_PYTHON || "python3", [file, "--json"], {
    input: JSON.stringify(matrices),
    encoding: "utf8",
  }),
);
for (const [i, cost] of matrices.entries()) {
  const opts = solutions(cost),
    n = native[i];
  assert.equal(n.feasible, opts.length > 0);
  if (n.feasible) {
    assert.equal(n.work, Math.min(...opts.map((s) => s.work)));
    assert.equal(n.last, Math.min(...opts.map((s) => s.last)));
    for (const [field, order] of [
      ["work", n.work_order],
      ["last", n.clock_order],
    ]) {
      assert.equal(new Set(order).size, cost.length);
      const times = order.map((w, r) => cost[r][w]);
      assert.ok(times.every((t) => t !== null));
      assert.equal(
        field === "work"
          ? times.reduce((s, v) => s + v, 0)
          : Math.max(...times),
        n[field],
      );
    }
  } else {
    let proof = false;
    for (let mask = 1; mask < 2 ** cost.length; mask++) {
      const rows = cost.map((_, j) => j).filter((j) => mask & (1 << j));
      if (shortage(cost, rows).proved) proof = true;
    }
    assert.ok(proof);
  }
}
const crews = JSON.parse(
  execFileSync(process.env.SCIPY_PYTHON || "python3", [file, "--crew-json"], {
    input: JSON.stringify(shifts),
    encoding: "utf8",
  }),
);
for (const [i, shift] of shifts.entries()) {
  const c = crews[i];
  assert.deepEqual(
    c.notice.jobs,
    shift.jobs.map((_, j) => j),
  );
  assert.equal(c.bids.length, 3);
  for (const offer of c.bids) {
    const eligible = shift.bids.flatMap((row, j) =>
      row[offer.worker] === null ? [] : [[j, row[offer.worker]]],
    );
    assert.deepEqual(offer.offers, eligible);
  }
  if (!native[i].feasible) {
    assert.deepEqual(c.awards, []);
    assert.deepEqual(c.receipts, []);
    continue;
  }
  const picks = c.awards.map((a) => a.worker);
  const r = run(shift, { picks });
  assert.equal(r.rows.length, c.awards.length);
  assert.equal(new Set(picks).size, c.awards.length);
  assert.deepEqual(
    c.receipts,
    r.rows
      .map((x) => ({
        kind: "receipt",
        worker: x.cat,
        job: x.job,
        finish: x.actual,
      }))
      .sort((a, b) => a.finish - b.finish || a.job - b.job),
  );
}
assert.deepEqual(quickestOpen(shifts[1].bids), [0, 1, 2]);
const rain = shifts.at(-1),
  actions = [
    ["post"],
    ["tie", 0, 1],
    ["tie", 1, 0],
    ["tie", 2, 2],
    ["award"],
    ["tick"],
    ["tick"],
    ["tick"],
    ["sign", 10, 6],
  ];
let state = start(rain);
for (const [i, a] of actions.entries()) {
  const changed = step(rain, state, a);
  assert.notEqual(changed.state, state);
  state = changed.state;
  if (i === 5) assert.equal(state.time, 2);
  if (i === 6) {
    assert.equal(state.time, 3);
    assert.match(changed.note, /not arrived/);
  }
  assert.deepEqual(replay(rain, actions.slice(0, i + 1)).state, state);
}
assert.equal(state.phase, "sealed");
console.log(
  "PASS",
  matrices.length,
  "native SciPy comparisons for feasibility, total labor and earliest finish; all six authored shifts, seeded rectangular boards, shortage certificates, rain deadline, replay and six local asyncio crew exchanges.",
);
