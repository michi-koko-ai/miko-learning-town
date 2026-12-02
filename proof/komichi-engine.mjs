import assert from "node:assert/strict";
import {
  step,
  tea,
  bakery,
  bank,
  bridge,
  pathFrom,
  mapModel,
  replay,
  validSeal,
  fleet,
  cases,
  race,
  train,
} from "../dist/examples/komichi.mjs";
for (const east of [false, true]) {
  const model = mapModel(east);
  for (let s = 0; s < 35; s++)
    for (let a = 0; a < 4; a++) {
      const { next, reward } = step(s, a, east);
      assert.deepEqual(model[s][a], { next, reward });
      assert.equal(reward, Number(next === tea && next !== s));
      const distance =
        Math.abs((next % 7) - (s % 7)) +
        Math.abs(Math.floor(next / 7) - Math.floor(s / 7));
      assert(distance <= 1);
      if (Math.floor(next / 7) === 2 && next !== s)
        assert(next % 7 === 0 || (east && next % 7 === 5));
    }
  const walk = pathFrom(bakery, model);
  assert.equal(walk.length, east ? 7 : 13);
  assert.equal(
    walk.reduce((s, a) => step(s, a, east).next, bakery),
    tea,
  );
}
const route = [0, 1, 1, 0, 0, 0, 1];
const paper = route.map((a) => ["paper", a]),
  real = route.map((a) => ["real", a]);
const ink = replay(1, paper);
assert(ink.ink && !ink.delivered && ink.real === bakery);
assert(!validSeal(0, { events: paper }));
assert(!validSeal(0, { events: real }));
assert(validSeal(0, { events: [...paper, ...real] }));
assert(!replay(2, [["bell", null]]));
assert(!replay(0, [["real", 7]]));
assert(
  !replay(
    0,
    Array.from({ length: 121 }, () => ["fold", null]),
  ),
);
const witness = [
  ["real", 0],
  ["bell", null],
  ["paper", 0],
  ["real", 0],
  ["fold", null],
  ["paper", 0],
];
assert(replay(2, witness).confirmed);
assert.equal(replay(2, witness.slice(0, 3)).paper, bank);
assert.equal(replay(2, witness.slice(0, 4)).real, bridge);
const finish = [
  ["real", 0],
  ["real", 0],
  ["real", 1],
];
assert(validSeal(1, { events: [...witness, ...finish] }));
assert(!validSeal(1, { events: [...witness.slice(0, 4), ...finish] }));
for (const probe of [false, true])
  for (const repair of [false, true]) {
    const runs = fleet(probe, repair);
    assert.equal(
      runs.every((r) => r.served),
      probe && repair,
    );
    for (const [i, run] of runs.entries()) {
      let state = cases[i].start;
      for (const [index, e] of run.log.entries()) {
        assert.equal(e.from, state);
        const outcome = step(state, e.action, cases[i].live);
        assert.deepEqual(
          [e.actual, e.delivered],
          [outcome.next, outcome.reward],
        );
        state = e.actual;
        assert.equal(
          validSeal(2, { probe, repair, caseIndex: i, receiptIndex: index }),
          probe && repair && e.predicted !== e.actual,
        );
      }
      assert.equal(run.served, state === tea);
      assert(run.calls <= cases[i].budget);
    }
  }
assert.deepEqual(
  fleet(true, true).map((r) => r.calls),
  [7, 18, 13, 7, 4, 12, 16],
);
for (const change of ["shortcut", "closure", "steady"]) {
  const o = { seed: 1, change, backups: 0, bonus: 0 };
  const runs = Object.values(race(o));
  for (const r of runs) assert.deepEqual(r, runs[0]);
  const plus = [],
    dyna = [];
  for (let seed = 1; seed <= 32; seed++)
    for (const [mode, rows] of [
      ["dyna", dyna],
      ["plus", plus],
    ])
      rows.push(train(mode, { seed, change, backups: 12, bonus: 0.003 }));
  const average = (rows) => rows.reduce((s, r) => s + r.after, 0) / rows.length;
  const expected = {
    shortcut: [55.40625, 41.34375],
    closure: [12.96875, 18.21875],
    steady: [50, 23.75],
  };
  assert.deepEqual([average(dyna), average(plus)], expected[change]);
  if (change === "shortcut")
    assert.deepEqual(
      [dyna, plus].map(
        (rows) => rows.filter((r) => r.first_use !== null).length,
      ),
      [16, 32],
    );
}
console.log(
  "PASS 280 transitions, shortest routes, validated spirit evidence, all 28 guest/rule combinations, no-planning controls and 192 seeded Dyna comparisons.",
);
