const assert = require('node:assert/strict'),
  B = require('../dist/dome-belief');
const prior = [3, 5],
  cost = [1, 1],
  p = B.optimalObservation(prior, B.clear, cost);
assert.deepEqual(p.now, { actions: ['Moon'], value: [14, 5] });
assert.deepEqual(p.notes.high.moon, [6, 7]);
assert.deepEqual(p.notes.low.moon, [3, 11]);
assert.deepEqual(p.notes.high.probability, [14, 25]);
assert.deepEqual(p.notes.low.probability, [11, 25]);
assert.deepEqual(p.branches, { high: 'Moon', low: 'Star' });
assert.deepEqual(p.gross, [32, 5]);
assert.deepEqual(p.voi, [18, 5]);
assert.deepEqual(p.net, [27, 5]);
assert.deepEqual(B.plan(prior, B.clear, p.branches, p.voi).net, p.now.value);
const stale = B.plan(prior, B.fog, p.branches, cost),
  updated = B.optimalObservation(prior, B.fog, cost);
assert.deepEqual(stale.net, [9, 10]);
assert.deepEqual(B.minus(p.now.value, stale.net), [19, 10]);
assert.deepEqual(updated.branches, { high: 'Moon', low: 'Moon' });
assert.deepEqual(updated.voi, [0, 1]);
assert.deepEqual(
  B.best(prior, [
    [10, -40],
    [-8, 10],
  ]).actions,
  ['Star'],
);
const high = { sample: 'obs-17', sound: 'high', calibration: 'clear' },
  lenses = { clear: B.clear, fog: B.fog };
const observed = B.read({ moon: prior, samples: [] }, high, lenses);
assert.deepEqual(observed.moon, [6, 7]);
assert.deepEqual(B.read(observed, { ...high, delivery: 'retry-2' }, lenses), observed);
assert.deepEqual(B.read(observed, { ...high, sample: 'obs-18' }, lenses).moon, [24, 25]);
assert.throws(() => B.read(observed, { ...high, sound: 'low' }, lenses));
const silent = { id: 'silent', high: [0, 0] };
assert.equal(B.evidence(prior, silent, 'high').moon, null);
assert.deepEqual(B.optimalObservation(prior, silent, cost).voi, [0, 1]);
console.log(
  'PASS exact two-state belief updates, contingent utilities, sensing thresholds, asymmetric actions, fog mismatch, independent samples, duplicate exposure receipts, and impossible observations.',
);
