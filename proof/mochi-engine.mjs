import assert from 'node:assert/strict';
import { repair, fitFestival } from '../dist/mochi-jury.mjs';
import {
  tickets,
  deliver,
  grade,
  pairDeliveries,
  evaluate,
  score,
  echoReport,
  restage,
  pilotOpens,
} from '../dist/mochi-jury.mjs';

for (const fair of ['blossom', 'lantern']) {
  const originals = tickets(fair),
    a = originals.map((t) => deliver(t, 'paper')),
    b = originals.map((t) => deliver(t, 'ribbon'));
  const expected = evaluate(fair);
  assert.deepEqual(pairDeliveries(originals, [...a].reverse(), b), expected);
  assert.throws(() => pairDeliveries(originals, a, b.slice(1)), /Missing/);
  assert.throws(
    () => pairDeliveries(originals, a, [b[1], ...b.slice(1)]),
    /duplicate/,
  );
  assert.throws(
    () =>
      pairDeliveries(originals, a, [{ ...b[0], id: 'X-01' }, ...b.slice(1)]),
    /Unmatched/,
  );
  assert.throws(
    () => pairDeliveries([originals[1], ...originals.slice(1)], a, b),
    /Duplicate/,
  );
  assert.equal(
    grade(originals[0], { ...a[0], box: { ...a[0].box, order: 'other' } }),
    false,
  );
  assert.equal(
    grade(originals[0], {
      id: originals[0].id,
      proposal: originals[0].signed.at(-1),
    }),
    false,
  );
  for (const copies of [1, 2, 4]) {
    const echo = echoReport(expected, copies);
    assert.equal(echo.slips, 20 * copies);
    assert.equal(echo.customers, 20);
    assert.equal(echo.gain, 0.3);
    assert.equal(echo.orderSE, score(expected).se);
  }
}
for (let loss = 0; loss <= 4; loss++) {
  const s = score(restage(loss));
  assert.deepEqual(
    [s.paper, s.ribbon, s.wins, s.losses, s.net],
    [10, 16, 6 + loss, loss, 6],
  );
  assert.equal(pilotOpens(s), loss === 0);
}
assert.throws(() => restage(5), RangeError);
for (const [source, fallback, expected] of [
  ['paper', 'single', [10, 10, 40]],
  ['ribbon', 'single', [16, 16, 40]],
  ['paper', 'always', [16, 20, 80]],
  ['ribbon', 'always', [16, 20, 80]],
  ['paper', 'stale', [16, 20, 60]],
  ['ribbon', 'stale', [16, 20, 48]],
]) {
  const run = fitFestival(source, fallback);
  assert.deepEqual(
    [run.blossom.filled, run.lantern.filled, run.reads],
    expected,
  );
  assert.equal(run.qualifies, source === 'ribbon' && fallback === 'stale');
}
for (const [source, reads] of [
  ['paper', 9],
  ['ribbon', 14],
]) {
  const rain = repair('rain', source, 'stale');
  assert.deepEqual(
    [rain.filled, rain.reads, rain.missing],
    [7, reads, ['R-08']],
  );
}
console.log(
  'PASS All six repair recipes were graded from tool receipts. Only Ribbon-first conditional fallback qualifies on both public fairs. The same frozen recipe misses the fresh rain budget.',
);
assert.throws(() => score([]), RangeError);
assert.equal(score(evaluate('blossom').filter((r) => r.difference === 0)).p, 1);
console.log(
  'PASS Pairing is invariant to receipt order, rejects duplicate and missing IDs, grades the actual box, groups copied slips, and preserves both totals in all five restaged markets.',
);
