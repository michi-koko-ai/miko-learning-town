(function () {
  const assert = require('node:assert/strict'),
    E = require('../dist/flight-engine.js'),
    near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) < t, `${a} vs ${b}`);
  const bc = E.fit(E.demos);
  assert.deepEqual(bc.policy, [0, 0, 0]);
  assert.deepEqual(bc.counts, [
    [0, 0, 0],
    [0, 8, 0],
    [0, 0, 0],
  ]);
  assert.equal(E.evaluate(E.calm, bc.policy).landed, 2);
  assert.equal(E.evaluate(E.test, bc.policy).landed, 0);
  const d = E.aggregate(['teacher', 'teacher']);
  assert.deepEqual(d.counts, [
    [0, 0, 3],
    [0, 10, 0],
    [3, 0, 0],
  ]);
  assert.deepEqual(d.policy, [1, 0, -1]);
  assert.equal(d.examples, 16);
  assert.equal(E.evaluate(E.test, E.aggregate(['teacher', 'pilot']).policy).landed, 2);
  assert.equal(E.evaluate(E.test, d.policy).landed, 4);
  assert.equal(E.evaluate(E.fresh, d.policy).landed, 3);
  assert.deepEqual(
    E.tapes(false)[0].rows.map((r) => r.x),
    [0, 1, 1, 1],
  );
  assert.deepEqual(
    E.tapes(true)[0].rows.map((r) => r.x),
    [0, 1, 0, 0],
  );
  assert.equal(
    E.fit([
      { x: 1, target: -1 },
      { x: 1, target: 1 },
    ]).policy[2],
    -1,
  );
  assert.equal(
    E.fit([
      { x: 0, target: -1 },
      { x: 0, target: 0 },
    ]).policy[1],
    0,
  );
  for (let k = 0; k < 729; k++) {
    let v = k;
    const wind = Array.from({ length: 6 }, () => {
      const g = (v % 3) - 1;
      v = Math.floor(v / 3);
      return g;
    });
    const f = E.simulate(wind, d.policy);
    assert.equal(f.x, wind.at(-1));
    assert.equal(f.crash, false);
    assert.equal(f.success, wind.at(-1) === 0);
    const code = E.raceCode(wind, d.policy);
    assert.deepEqual(E.readCode(code), { gusts: wind, policy: d.policy });
  }
  const fail = E.simulate([1, 1, 0, 0], [0, 0, 0]);
  assert.equal(fail.rows.length, 2);
  assert.ok(fail.crash);
  assert.equal(E.simulate([1, 0, 0, 0], d.policy, null, 1).finished, false);
  for (const invalid of ['', 'v1-000000000x', 'v1-00000000', 'v1-333333333'])
    assert.throws(() => E.readCode(invalid));
  const soft = E.softmax([2, 1, 0], 2);
  near(soft[0], 0.5064804);
  near(soft[2], 0.1863237);
  const hardLoss = E.models.map((q) => E.ce(E.hard, q)),
    softLoss = E.models.map((q) => E.ce(soft, q));
  assert.ok(hardLoss[0] < hardLoss[1]);
  assert.ok(softLoss[0] > softLoss[1]);
  const lamp = E.trainGlow(soft, 64);
  assert.ok(lamp.curve.slice(1).every((x, i) => x <= lamp.curve[i]));
  assert.ok(lamp.q.reduce((s, q, i) => s + Math.abs(q - soft[i]), 0) < 0.01);
  const both = E.weave(['LS', 'LR'], 'L');
  assert.equal(both.coverage, 85);
  near(both.probs[1], 55 / 85);
  assert.deepEqual(E.weave(['LS'], 'S').next, [0, 0, 0]);
  assert.deepEqual(E.weave(['LS', 'LR', 'SL'], 'S').probs, [1, 0, 0]);
  assert.equal(E.inspect(E.traces.gap).trainable, false);
  assert.equal(E.inspect(E.traces.messy).trainable, false);
  const masked = E.inspect(E.traces.messy, ['west']);
  assert.ok(masked.trainable);
  assert.deepEqual(masked.tokenMask, [0, 1, 0, 0, 0, 1, 0, 1]);
  assert.deepEqual(E.replayCorrection(), E.traces.clean);
  assert.ok(E.inspect(E.traces.clean).trainable);
  for (const dock of ['east', 'west']) {
    assert.ok(E.delivery(dock, 'lookup').world.delivered);
    assert.equal(E.delivery(dock, 'memorize').world.delivered, dock === 'east');
  }
  console.log(
    'PASS learned counts, tie handling, calm/learner/teacher distributions, held-out landings, all 729 six-gust schedules, partial flights and collision stops.',
  );
  console.log(
    'PASS student gradient, soft targets, hard/soft ranking reversal, conditional ribbons, action masks, regenerated observations and independent dock effects.',
  );
})();
