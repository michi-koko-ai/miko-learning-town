import assert from "node:assert/strict";
import {
  market,
  threshold,
  solve,
  replay,
  act,
  fresh,
  comparison,
  simulate,
  dispatchTrial,
  story,
} from "../dist/examples/tsubame.mjs";
// Independent integer-payoff oracle. Carry a set of possible day numbers, a cashable offer,
// and unopened windows. The result sums the best continuation over all of those days.
function oracle(m, days, held, remaining) {
  const values = new Map([["book", held * days.length]]);
  for (const i of remaining) {
    const groups = new Map();
    for (const d of days) {
      const v = m.rows[d][i];
      if (!groups.has(v)) groups.set(v, []);
      groups.get(v).push(d);
    }
    let total = -m.fees[i] * days.length;
    for (const [v, subset] of groups)
      total += Math.max(
        ...oracle(
          m,
          subset,
          Math.max(held, v),
          remaining.filter((j) => j !== i),
        ).values(),
      );
    values.set(i, total);
  }
  return values;
}
let compared = 0,
  markets = 0;
for (const kind of ["independent", "linked", "single"])
  for (let fee = 0; fee <= 8; fee++)
    for (let base = 0; base <= 20; base++) {
      const m = market(kind, fee, base),
        ids = m.fees.map((_, i) => i),
        days = m.rows.map((_, i) => i);
      for (const i of ids) {
        const z = threshold(m, i),
          upside =
            m.rows.reduce((s, row) => s + Math.max(0, row[i] - z), 0) /
            days.length;
        assert.ok(Math.abs(upside - m.fees[i]) < 1e-9);
      }
      function visit(d, held, left, obs) {
        const expected = oracle(m, d, held, left),
          actual = solve(m, obs);
        for (const item of actual.options)
          assert.equal(item.value, expected.get(item.move) / d.length);
        assert.deepEqual(
          new Set(actual.moves),
          new Set(
            [...expected]
              .filter(([, t]) => t === Math.max(...expected.values()))
              .map(([k]) => k),
          ),
        );
        compared++;
        for (const i of left)
          for (const v of new Set(d.map((day) => m.rows[day][i]))) {
            visit(
              d.filter((day) => m.rows[day][i] === v),
              Math.max(held, v),
              left.filter((j) => i !== j),
              [...obs, { i, value: v }],
            );
          }
      }
      visit(days, base, ids, []);
      const stats = comparison(m);
      assert.equal(
        stats.conditional,
        Math.max(...oracle(m, days, base, ids).values()) / days.length,
      );
      if (kind !== "linked") assert.equal(stats.index, stats.conditional);
      assert.ok(
        stats.conditional >= Math.max(stats.stop, stats.all, stats.index),
      );
      markets++;
    }
assert.deepEqual(comparison(market()), {
  stop: 5,
  all: 6.25,
  index: 8.5,
  conditional: 8.5,
});
const linked = market("linked", 1, 3);
assert.deepEqual(comparison(linked), {
  stop: 3,
  all: 5,
  index: 8.5,
  conditional: 10,
});
for (const a of ["book", 1, 2])
  for (const b of ["book", 1, 2]) {
    const trial = dispatchTrial(linked, [a, b]);
    assert.equal(trial.optimal, a === 1 && b === 2);
    assert.equal(trial.mean, (trial.trips[0].net + trial.trips[1].net) / 2);
  }
assert.equal(dispatchTrial(linked, [1, 1]).mean, 3.5);
const receipts = [];
for (const s of story) {
  const m = market(s.kind, s.fee, s.base),
    path = simulate(m, "conditional")[s.day],
    r = replay(m, s.day, path.moves);
  assert.equal(r.regret, 0);
  assert.equal(r.receipt.net, path.net);
  receipts.push(r.receipt.net);
  const final = act(m, s.day, r, "book");
  assert.equal(final, r);
  const start = fresh(),
    seen = act(m, s.day, start, 0);
  assert.equal(act(m, s.day, seen, 0), seen);
  assert.deepEqual(start, fresh());
}
assert.deepEqual(receipts, [12, 3, 7, 5, 10, 10]);
assert.equal(replay(market("single", 2, 5), 1, ["book"]).regret, 2.5);
assert.throws(() => replay(linked, 0, [0, 0]));
assert.throws(() => dispatchTrial(linked, [1, null]));
console.log(
  "PASS",
  markets,
  "fee/fallback markets,",
  compared,
  "observable decision states and all nine dispatch rules; integer oracle, independent search thresholds, shared-ferry counterexample, all six tickets and repeat booking.",
);
