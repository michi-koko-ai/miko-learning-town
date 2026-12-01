const assert = require('node:assert/strict');
const E = require('../dist/onsen-engine'),
  verify = require('../examples/replay-onsen.cjs');
const wins = new Set();
for (let bath = 0; bath < 3; bath++)
  for (let side = 0; side < 2; side++)
    for (let pattern = 0; pattern < 3; pattern++) {
      const flag = E.flagFor(bath, side, pattern),
        g = E.initial(flag),
        commands = [],
        f = E.data[bath],
        s = f.snap;
      const doIt = (cmd) => {
        commands.push(cmd);
        E.apply(g, cmd);
      };
      const go = (key) => E.path(g.x, g.y, ...E.stations[key]).forEach(doIt);
      assert.deepEqual(s.join.parents, [s.michi.sha, s.koko.sha]);
      assert.deepEqual(s.michi.parents, s.koko.parents);
      assert.equal(s.michi.parents[0], s.base.sha);
      assert.equal(s.michi.fits, true);
      assert.equal(s.koko.fits, true);
      assert.equal(s.join.fits, false);
      assert.equal(s.fox.tree, s.foxStamp.tree);
      assert.notEqual(s.fox.sha, s.foxStamp.sha);
      assert.deepEqual(f.slats, [
        ['09:00', '08:30', '10:00'],
        ['09:00', '10:00', '08:30'],
      ]);
      assert.equal(E.path(6, 6, 4, 4), null);
      go('W');
      doIt('start:0:0');
      go('E');
      doIt('start:0:1');
      assert.match(g.note, /collision/);
      doIt('start:1:0');
      assert.match(g.note, /collision/);
      doIt('start:1:1');
      assert.ok(g.jobs.W.end > g.jobs.E.start);
      go('L');
      doIt('join');
      assert.equal(g.candidate, '');
      while (g.tick < g.jobs.E.end) doIt('wait');
      doIt('join');
      go('V');
      doIt('test');
      assert.equal(g.wards, 2);
      const delta = s.join.morning + s.join.evening - f.capacity;
      go(side ? 'E' : 'W');
      doIt('defer:' + delta);
      assert.equal(g.wards, 2);
      go(side ? 'W' : 'E');
      doIt('defer:0');
      assert.equal(g.wards, 2);
      doIt('defer:' + delta);
      go('L');
      doIt('review');
      doIt('stitch:morning');
      assert.equal(g.weave, 0);
      go('V');
      doIt('test');
      go('L');
      const cards = E.scaleCards(g),
        hit = cards.findIndex((v) => v.clean && v.sha === g.review),
        miss = (hit + 1) % 3;
      for (let i = 0; i < 3; i++) doIt('parry:' + miss);
      assert.equal(g.hearts, 0);
      doIt('parry:' + hit);
      assert.equal(g.parried, false);
      go('W');
      doIt('tea');
      go('L');
      doIt('parry:' + hit);
      assert.ok(g.parried);
      doIt('stitch:' + E.threadOrder(g)[0]);
      doIt('stitch:seal');
      assert.equal(g.weave, 0);
      E.threadOrder(g).forEach((k) => doIt('stitch:' + k));
      assert.ok(g.won);
      const receipt = E.receipt(g, commands);
      assert.deepEqual(g, E.replay(flag, commands));
      const result = verify(receipt);
      assert.equal(result.today, f.capacity);
      assert.equal(result.today + result.tomorrow, s.join.morning + s.join.evening);
      const forged = JSON.parse(JSON.stringify(receipt));
      forged.events.find((v) => v.action === 'clean acceptance').exit = 0;
      assert.throws(() => verify(forged));
      wins.add(flag);
    }
assert.equal(wins.size, 18);
assert.equal(E.inspection('strict')[0].got, false);
assert.equal(E.inspection('yes')[0].got, true);
assert.ok(E.inspection('yes').some((x) => x.got !== x.want));
assert.ok(E.inspection('fixed').every((x) => x.got === x.want));
assert.throws(() => E.initial('o1-999'));
console.log(
  'PASS 18 deterministic koi duels, three independent Git fixtures, resource collisions, water barriers, volunteer consent, stage reversal, false-green candidates, receipt forgery, recovery and replay.',
);
