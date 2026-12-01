const assert = require('node:assert/strict'),
  E = require('../dist/post-duel'),
  verify = require('../examples/replay-post.cjs');
function aim(g, desired) {
  const center = E.bins[desired]?.x ?? 90;
  let best,
    err = Infinity;
  for (let l = 0; l < 3; l++)
    for (let p = 0; p < 12; p++) {
      const route = E.trajectory(l, p, E.wind(g)),
        x = route.at(-1).x,
        d = Math.abs(x - center);
      if (desired < 0 && E.bins.some((b) => Math.abs(b.x - x) <= b.r)) continue;
      if (d < err) {
        err = d;
        best = [l, p];
      }
    }
  return best;
}
function solve(flag, noisy = false) {
  const g = E.initial(flag),
    log = [],
    act = (k) => {
      log.push(k);
      E.apply(g, k);
    };
  function throwAt(target, echo = 'same') {
    const [l, p] = aim(g, target);
    act('loft:' + l);
    act('pull:' + p);
    act('fire');
    assert.ok(g.flight);
    while (g.flight) act(g.flight.awaitEcho ? 'echo:' + echo : 'beat');
  }
  const deliver = () => throwAt(E.mail(g).to);
  if (noisy) {
    act('forget');
    deliver();
    deliver();
    assert.equal(g.bad, true);
    assert.deepEqual(g.sets[1].live, [{ dot: 'Moon.1', value: 'Lantern club' }]);
    act('retry');
  }
  act('keep');
  if (noisy) {
    throwAt(2);
    assert.match(g.note, /address/);
    throwAt(-1);
    assert.equal(g.hearts, 0);
    act('tea');
    deliver();
    throwAt(2, 'new');
    assert.equal(g.bad, true);
    assert.deepEqual(g.sets[1].live, [{ dot: 'Moon.2', value: 'Lantern club' }]);
    act('retry');
    act('keep');
  }
  deliver();
  deliver();
  assert.equal(g.wave, 1);
  deliver();
  assert.equal(g.registers[0].length, 2);
  deliver();
  if (noisy) {
    act(g.scanned === 'North' ? 'South' : 'North');
    assert.equal(g.phase, 'resolve');
  }
  act(g.scanned);
  deliver();
  assert.equal(g.wave, 2);
  if (noisy) {
    act('local');
    deliver();
    deliver();
    assert.equal(g.bell.live.length, 2);
    assert.equal(g.bad, true);
    if (!g.hearts) act('tea');
    act('retry');
  }
  act('right');
  act('from:1');
  deliver();
  deliver();
  assert.equal(g.won, true);
  const receipt = E.receipt(g, log);
  assert.deepEqual(g, E.replay(flag, log));
  assert.ok(verify(receipt).confirmed);
  return receipt;
}
if (require.main === module) {
  for (let w = 0; w < 3; w++)
    for (let site = 0; site < 2; site++)
      for (let ink = 0; ink < 3; ink++) {
        const flag = E.flagFor(w, site, ink),
          good = solve(flag),
          bad = solve(flag, true);
        assert.equal(good.shots.length, 7);
        assert.ok(bad.shots.length > 7);
      }
  const forged = JSON.parse(JSON.stringify(solve('m1-000')));
  forged.final.express.push({ dot: 'Fake.1', value: 'extra rider' });
  assert.throws(() => verify(forged));
  assert.throws(() => E.initial('m1-999'));
  console.log(
    'PASS 18 wind/route/ink designs, 36 duels, seven addressed deliveries per clean shift, splash and wrong-address recovery, ghost reappearance, sibling correction, duplicate local seats, a single right, exact replay and forgery rejection.',
  );
}
module.exports = { aim, solve };
