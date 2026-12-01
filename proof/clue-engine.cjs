const assert = require('node:assert/strict'),
  E = require('../dist/clue-engine.js'),
  verify = require('../examples/replay-clue-map.cjs');
function close(a, b, tol = 1e-10) {
  assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
}
const expected = E.links.map((x) => x.target);
assert.equal(E.bindings(expected).complete, true);
const merged = [...expected];
merged[0] = 'S';
assert.deepEqual(E.bindings(merged).index.S, ['P1', 'P2']);
assert.deepEqual(E.bindings(merged).query, ['K', 'Q']);
assert.deepEqual(
  E.step(E.seed).map((x) => x * 64),
  [21, 18, 18, 7],
);
close(
  E.step(E.seed, { dangling: 'drop' }).reduce((a, b) => a + b),
  52 / 64,
);
for (const [mode, fractions, den] of [
  ['baseline', [384, 144, 252, 65], 845],
  ['unlinkStation', [48, 0, 36, 7], 91],
]) {
  const run = E.walk({ edit: mode });
  run.p.forEach((x, i) => close(x, fractions[i] / den));
  close(
    run.p.reduce((a, b) => a + b),
    1,
  );
  assert.ok(run.delta <= 1e-12);
}
assert.equal(E.ranked(E.walk().p)[0].id, 'P1');
assert.deepEqual(E.claim('key', 'Moon Bell', 'P4', 0), {
  answer: true,
  evidence: false,
  pass: false,
});
assert.equal(E.claim('notes', 'Bell Station', 'P2', 1).pass, true);
assert.deepEqual(E.mend('unlinkStation').checks, [true, true, true]);
assert.deepEqual(E.mend('removePage').checks, [false, false, false]);
assert.ok(!E.mend('unlinkBell').checks.every(Boolean));
assert.equal(E.ledger('2026-06-11', '2026-06-11').selected.id, 'E1');
assert.equal(E.ledger('2026-06-11', '2026-06-13').selected.id, 'E2');
assert.equal(E.ledger('2026-05-01', '2026-05-01').selected, null);
assert.equal(E.ledger('2026-06-10', '2026-06-12').selected.id, 'E2');
assert.equal(E.ledger('2026-05-20', '2026-06-13').selected.id, 'E1');
assert.deepEqual(
  E.reduceReports([0, 0, 1, 2])
    .filter((p) => p.origins.length === 2)
    .map((p) => p.theme),
  ['Name confusion', 'Rain damage'],
);
let maps = 0;
for (let t = 0; t < 3; t++)
  for (let r = 0; r < 4; r++)
    for (let p = 0; p < 3; p++)
      for (let w = 0; w < 3; w++) {
        const c = [t, r, p, w],
          world = E.expedition(c);
        assert.deepEqual(E.decode(E.ticket(c)), c);
        const shelf = E.rooms[world.pages[0].room],
          out = E.pathTo(E.home, shelf),
          back = E.pathTo(shelf, E.home);
        const actions = [...out, 'read', 'pin', 'answer/' + world.where, ...back, 'file'];
        const result = verify(E.replay(c, actions));
        assert.equal(result.state.delivered, true);
        assert.equal(result.state.steps, out.length + back.length);
        assert.equal(result.state.pinned, 'V1');
        assert.throws(() => E.replay(c, ['file']));
        maps++;
      }
assert.equal(maps, 108);
assert.equal(E.decode('m1-9421'), null);
assert.equal(E.decode('m1-01290'), null);
console.log(
  'PASS all 108 expeditions, every legal walk to its source and back, exact PageRank fractions, dangling loss, source spans, edit counterfactuals, bitemporal intervals and community reductions.',
);
