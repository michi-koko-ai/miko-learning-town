const assert = require('node:assert/strict'),
  G = require('../dist/lake-game.js'),
  B = require('../dist/lake-book.js');
function route(s, lane) {
  const target = G.docks(s).indexOf(lane),
    q = [{ x: s.x, y: s.y, beat: s.beat, path: [] }],
    seen = new Set();
  for (let i = 0; i < q.length; i++) {
    const cur = q[i],
      key = [cur.x, cur.y, cur.beat % 12].join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    if (cur.x === target && cur.y === 3) return cur.path;
    const splash = G.wake({ ...s, beat: cur.beat });
    for (const [name, [dx, dy]] of Object.entries(G.moves)) {
      const x = cur.x + dx,
        y = cur.y + dy;
      if (x >= 0 && x < 3 && y >= 0 && y < 4 && (x !== splash.x || y !== splash.y))
        q.push({ x, y, beat: cur.beat + 1, path: cur.path.concat(name) });
    }
  }
  throw Error('Unreachable moon dock');
}
function clear(s) {
  while (s.phase !== 'won') {
    const v = G.sample(s);
    for (const m of route(s, v.lane)) assert.ok(G.act(s, m));
    assert.ok(G.act(s, 'cast'));
    if (s.phase === 'address') assert.ok(G.act(s, 'reply/' + v.field + '/' + v.chosen));
    if (s.phase === 'effect') assert.ok(G.act(s, s.ledger.has(v.job) ? 'reuse' : 'apply'));
  }
  return G.ribbon(s);
}
if (require.main === module) {
  for (let seed = 0; seed < 100; seed++)
    for (const room of G.rooms) {
      const s = G.init(room, seed);
      for (let w = 0; w < B[room].waves.length; w++) {
        const a = G.sample({ ...s, wave: w }, 'anthropic'),
          p = G.sample({ ...s, wave: w }, 'pi');
        assert.equal(a.lane, p.lane);
        assert.equal(a.status, p.status);
        assert.deepEqual(
          a.ready.map((c) => [c.name, c.arguments]),
          p.ready.map((c) => [c.name, c.arguments]),
        );
        if (a.kind === 'short') {
          assert.equal(a.status, 'incomplete');
          assert.equal(p.status, 'incomplete');
        }
        if (a.kind === 'late') assert.deepEqual([a.late.length, p.late.length], [1, 1]);
      }
      const tape = clear(s);
      assert.equal(s.hearts, 3);
      assert.deepEqual(G.replay(tape), tape);
      if (room === 'eclipse') {
        assert.equal(tape.effects, 1);
        assert.equal(tape.receipts[2].returned.applied, true);
        assert.equal(tape.receipts[3].returned.applied, false);
        assert.equal(tape.receipts[2].returned.slip, tape.receipts[3].returned.slip);
      }
    }
  const s = G.init('reeds', 1);
  assert.ok(!G.act(s, 'down'));
  assert.ok(!G.act(s, 'cast'));
  route(s, 'fire').forEach((m) => G.act(s, m));
  for (let i = 0; i < 3; i++) G.act(s, 'cast');
  assert.equal(s.phase, 'rest');
  G.act(s, 'rest');
  assert.equal(s.hearts, 3);
  const r = clear(s);
  r.receipts[0].dock = 'fire';
  assert.throws(() => G.replay(r));
  console.log(
    'PASS 400 seeded rooms, 1,200 reachable crossings, two stream shapes, safe paddle routes, return IDs, limited/cancelled runs and one effect for two eclipse replies.',
  );
}
module.exports = { route, clear };
