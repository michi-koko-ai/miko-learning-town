const assert = require('node:assert/strict'),
  E = require('../dist/kite-derby.js'),
  L = require('../dist/kite-lab.js'),
  P = require('../dist/kite-program.js'),
  verify = require('../examples/replay-kite.cjs');
function next(g) {
  if (!g.hearts) return 'mend';
  if (g.phase === 'contract') {
    const pin = ['metric', 'budget', 'test'].find((s) => !g.pins.includes(s));
    return pin ? 'pin:' + pin : 'seal';
  }
  if (g.phase === 'launch') return 'launch:' + E.nextOp(g)[2];
  if (g.phase === 'craft') {
    const id = E.nextOp(g)[1];
    if (id === 'K3') {
      const trace = ['v2', 'v3'].find((v) => !g.reading.includes(v));
      if (trace) return 'read:' + trace;
      if (g.line !== 'storm') return 'line:storm';
    } else {
      const demo = L.artifact(id).demos.find((v) => !g.ribbons.includes(v));
      if (demo) return 'tie:' + demo;
    }
    return 'craft';
  }
  if (g.phase === 'flight') {
    const f = g.flight,
      r = E.weather(g),
      trim = Math.sign(E.lanes[r.prediction] - f.x - f.wind[f.beat]),
      spool = Math.sign(f.height - f.y);
    if (f.trim !== trim) return 'trim:' + trim;
    if (f.spool !== spool) return 'spool:' + spool;
    return 'beat';
  }
  if (g.phase === 'receipt') return 'stamp:' + (E.weather(g).score ? 'match' : 'miss');
  if (g.phase === 'miss') return 'rewind';
  if (g.phase === 'promotion') return 'promote';
  if (g.phase === 'compare') return 'compare:tie';
  if (g.phase === 'select') return 'lock:' + (g.branch === 'joint' ? 'K2' : 'K3');
  if (g.phase === 'test') return 'final';
  throw Error('Unexpected race phase ' + g.phase);
}
function run(flag) {
  const g = E.initial(flag),
    commands = [],
    doIt = (k) => {
      commands.push(k);
      E.apply(g, k);
    };
  let crash = false,
    short = false,
    lock = false;
  for (let i = 0; i < 500 && !g.won; i++) {
    const k = next(g);
    if (!crash && g.phase === 'flight') {
      const counts = { ...g.lab.counts };
      for (let j = 0; j < 4; j++) doIt('beat');
      assert.equal(g.phase, 'miss');
      assert.deepEqual(g.lab.counts, counts);
      doIt('rewind');
      assert.deepEqual(g.lab.counts, counts);
      crash = true;
      continue;
    }
    if (!short && g.phase === 'promotion') {
      for (let j = 0; j < 3; j++) doIt('crown');
      assert.equal(g.hearts, 0);
      doIt('mend');
      short = true;
    }
    if (!lock && g.phase === 'select') {
      doIt('lock:K0');
      assert.equal(g.lab.selected, null);
      lock = true;
    }
    doIt(k);
    if (g.flight) {
      assert.ok(Math.abs(g.flight.x) <= 2);
      assert.ok(g.flight.y >= 0 && g.flight.y <= 2);
    }
  }
  assert.ok(g.won, flag + ' ' + g.phase + ' ' + g.note);
  assert.equal(g.misses, 1);
  assert.equal(g.stamps.length, 19);
  assert.equal(g.stamps.filter((t) => t.course === 'test').length, 3);
  assert.deepEqual(g.lab.counts, { student: 16, metric: 16, proposal: 2, test: 3, testMetric: 3 });
  assert.deepEqual(
    g.lab.final.map((t) => t.score),
    [1, 1, 1],
  );
  assert.equal(g.stamps[0].prediction, 'LAUNCH');
  assert.equal(g.stamps[0].score, 0);
  for (const t of g.stamps) assert.deepEqual(t.trail.at(-1), [E.lanes[t.prediction], t.height]);
  const r = E.receipt(g, commands);
  assert.deepEqual(verify(JSON.parse(JSON.stringify(r))), g);
  assert.throws(() => verify({ ...r, pilotMisses: 8 }));
  return { g, commands };
}
if (require.main === module)
  (async () => {
    for (let t = 0; t < 3; t++)
      for (let w = 0; w < 2; w++) for (let i = 0; i < 3; i++) run('k1-' + t + w + i);
    for (const c of ['K0', 'K1', 'K2', 'K3']) {
      const p = P.pack(c),
        w = { gust: 12, rain: true, storm: false },
        r = await P.call(p, w, async (messages) => {
          assert.equal(messages.length, 2 + 2 * p.demonstrations.length);
          return L.predict(L.artifact(c), w).action;
        });
      assert.ok(p.outputs.includes(r.action));
    }
    await assert.rejects(
      P.call(P.pack('K0'), { gust: 9, rain: true, storm: false }, async () => 'unknown'),
    );
    assert.throws(() => E.initial('k1-999'));
    console.log(
      'PASS 18 derby designs, 19 flight pennants each, independent pilot retries, reachable wind trajectories, paid trials, locked test, prompt messages, and replay tamper checks.',
    );
  })().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
module.exports = { next, run };
