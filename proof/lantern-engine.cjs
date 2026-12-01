const assert = require('node:assert/strict'),
  E = require('../dist/lantern-engine'),
  verify = require('../examples/replay-lantern.cjs');
/* Find real pushes and walking paths for each shrine. Other crates stay in place. */
function routeCrate(map, state, boxId, goal) {
  const box = state.crates.find((b) => b.id === boxId),
    other = state.crates.filter((b) => b.id !== boxId),
    q = [[state.player, box.pos, []]],
    seen = new Set();
  for (let i = 0; i < q.length; i++) {
    const [p, b, path] = q[i],
      key = p + ',' + b;
    if (seen.has(key)) continue;
    seen.add(key);
    const sim = { player: p, crates: [...other, { pos: b }] };
    if (b === goal) {
      for (const d of Object.keys(E.dirs)) {
        const n = E.step(map, b, d);
        if (n === -1) continue;
        const walk = E.walkPath(map, sim, n);
        if (walk) return [...path, ...walk];
      }
    }
    for (const [d, [dx, dy]] of Object.entries(E.dirs)) {
      const [x, y] = E.xy(b),
        behind = (y - dy) * 9 + x - dx,
        dest = E.step(map, b, d);
      if (dest < 0 || other.some((z) => z.pos === dest) || map.grid[y - dy]?.[x - dx] !== '.')
        continue;
      const walk = E.walkPath(map, sim, behind);
      if (walk) q.push([b, dest, [...path, ...walk, d]]);
    }
  }
  return null;
}
function finish(g) {
  const result = [];
  for (let k = 0; k < 3; k++) {
    const path = routeCrate(g.map, g.state, k, g.map.pads[k]);
    assert.ok(path, 'Reach shrine ' + k);
    for (const cmd of [...path, 'strike']) {
      const event = E.play(g, cmd);
      assert.ok(['walk', 'push', 'hit', 'win'].includes(event), event);
      result.push(cmd);
    }
  }
  return result;
}
function check() {
  for (const slots of [0, 1, 5, 10])
    for (let seed = 1; seed <= 40; seed++) {
      const run = E.newCohort(seed, slots);
      assert.deepEqual(run, E.newCohort(seed, slots));
      assert.equal(run.log.length, 8);
      assert.equal(run.estimate.identified, slots > 0);
      for (const r of run.log) {
        assert.equal(r.p, r.mu[r.a]);
        assert.equal(r.a, Number(r.slip <= slots));
        assert.equal(r.answer.day, r.a ? r.id : 8);
        assert.equal(r.r, Number(r.answer.day === r.id));
      }
    }
  const noMatch = E.newCohort(2, 1);
  assert.equal(noMatch.matches, 0);
  assert.equal(noMatch.estimate.ips, 0);
  assert.equal(noMatch.estimate.snips, null);
  assert.throws(() => E.newCohort(1, -1));
  const f = E.fraction,
    rows = E.log(),
    res = E.evaluate(rows.slice(0, 6));
  assert.deepEqual([res.ips, res.snips, res.dr, res.ess, res.posted, res.utility].map(f), [
    '2/3',
    '3/4',
    '67/90',
    '4',
    '2',
    '7/15',
  ]);
  assert.deepEqual(
    res.terms.map((t) => f(t.dr)),
    ['17/15', '3/5', '-1/5', '16/15', '4/5', '16/15'],
  );
  assert.deepEqual(E.evaluate(rows).missing, [7, 8]);
  assert.deepEqual(
    E.mail.map((m) => E.mailAt(m, 10)),
    ['1', 'pending', 'pending'],
  );
  assert.deepEqual(
    E.mail.map((m) => E.mailAt(m, 13)),
    ['1', '0', 'pending'],
  );
  for (const wheel of [5, 10, 15]) {
    const draws = Array.from({ length: 20 }, (_, draw) =>
      E.dispatch({ wheel, draw, context: 'Fresh', reward: 1 }),
    );
    assert.equal(draws.filter((x) => x.a === 0).length, wheel);
    assert.ok(draws.every((x) => x.observed.includes(null) && x.p === x.mu[x.a]));
  }
  for (let a = 0; a < 3; a++)
    for (let b = 0; b < 3; b++)
      for (let k = 0; k < 3; k++) {
        const c = [a, b, k],
          g = E.session(c),
          run = finish(g),
          result = verify(E.replay(c, run));
        assert.equal(result.final.won, true);
        assert.equal(result.claims.length, 3);
        assert.deepEqual(result.final, g.state);
        assert.equal(g.map.full.identified, b === 1);
        assert.equal(E.flag(E.decodeFlag(E.flag(c))), E.flag(c));
      }
  const g = E.session([0, 0, 0]),
    wrong = routeCrate(g.map, g.state, 1, g.map.pads[0]);
  assert.ok(wrong);
  for (const m of wrong) E.play(g, m);
  for (let i = 0; i < 3; i++) assert.equal(E.play(g, 'strike'), 'miss');
  assert.equal(g.state.hearts, 0);
  assert.equal(E.play(g, 'up'), 'tired');
  assert.equal(E.play(g, 'rest'), 'rest');
  assert.equal(E.play(g, 'rewind'), 'rewind');
  assert.deepEqual(g.state.crates, E.start([0, 0, 0]).crates);
  assert.equal(g.state.rests, 1);
  assert.equal(E.play(g, 'down'), 'wall');
  assert.throws(() => E.replay([0, 0, 0], ['down']));
  assert.throws(() => verify({ ...E.replay([0, 0, 0], []), claims: ['forged'] }));
  console.log(
    'PASS 27 festival flags, every physical push puzzle, full and partial support, delayed outcomes, IPS/SNIPS/DR and cost, mistaken strikes, repair, undo and ledger verification.',
  );
}
if (require.main === module) check();
module.exports = { routeCrate, finish };
