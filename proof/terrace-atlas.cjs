const assert = require('node:assert/strict'),
  E = require('../dist/terrace-atlas.js'),
  V = require('../dist/vector-search.js'),
  A = require('../dist/vector-agent.js'),
  verify = require('../examples/replay-vector.cjs');
function next(g) {
  if (!g.hearts) return 'refill';
  if (g.route.length) return 'step';
  const dest = E.destination(g);
  if (E.at(g) !== dest) return 'go:' + dest;
  if (g.phase === 'rank') return 'rank:' + V.rerank(g.candidateSeal, E.scores(g))[0];
  if (g.phase === 'filter') return 'red:' + (g.slips.length ? 'C' : 'empty');
  if (g.phase === 'revision') return 'record:' + (g.night ? 'suppress' : 'overlay');
  return 'use';
}
function run(flag) {
  const g = E.initial(flag),
    commands = [],
    send = (k) => {
      commands.push(k);
      E.apply(g, k);
    };
  const m = E.layout(g.terrain);
  for (const p of Object.values(m.pads)) assert.ok(m.walk.has(p.join()));
  for (const [k, p] of Object.entries(m.pads)) {
    const list = E.path(g.terrain, g.pos, p);
    assert.ok(k === 'Gate' || list.length);
  }
  for (let i = 0; i < 420 && !g.won; i++) {
    const k = next(g);
    if (k === 'rank:C' && g.ef === 1) {
      for (let j = 0; j < 3; j++) send('rank:N');
      assert.equal(g.hearts, 0);
      send('refill');
    }
    if (k === 'record:overlay' || k === 'record:suppress') send('record:old');
    send(k);
    assert.ok(m.walk.has(g.pos.join()));
  }
  assert.ok(g.won, g.note);
  assert.deepEqual(g.wards, ['Coarse moon', 'Frontier moon', 'Revision moon']);
  const [one, two, narrow, ns, wide, ws] = g.experiments;
  assert.deepEqual([one.winner, two.winner], ['P', 'X']);
  assert.deepEqual(narrow.expanded, ['E', 'A', 'C']);
  assert.deepEqual(wide.expanded, ['E', 'A', 'C', 'B', 'N']);
  assert.equal(ns.candidateRecall, 0);
  assert.equal(ws.candidateRecall, 1);
  assert.equal(ws.finalRecall, Number(g.ink === 1));
  assert.equal(g.events.at(-1).state, g.night ? 'unavailable' : 'fresh');
  assert.ok(g.footprints.length > 25);
  const receipt = E.receipt(g, commands);
  assert.deepEqual(verify(JSON.parse(JSON.stringify(receipt))), g);
  assert.throws(() => verify({ ...receipt, footsteps: 0 }));
  return { g, commands };
}
if (require.main === module) {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) run('v1-' + i + j + k);
  assert.equal(A.answer({ width: 1 }).answer, null);
  assert.equal(A.answer({ width: 3 }).answer, 'The tea balcony closes at six.');
  assert.equal(A.answer({ width: 3, update: 'deleted' }).answer, null);
  assert.deepEqual(A.answer({ scope: 'Unknown' }).calls, []);
  assert.throws(() => E.initial('v1-999'));
  console.log(
    'PASS all 18 atlas designs, connected paths, two probes, one and three bowls, scoped answers, three ranking lenses, recoverable hearts, replay and revision checks.',
  );
}
module.exports = { run, next };
