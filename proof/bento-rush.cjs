const assert = require('node:assert/strict'),
  E = require('../dist/bento-rush.js'),
  verify = require('../examples/replay-bento.cjs');
function next(g) {
  if (!g.hearts) return 'tea';
  if (g.phase === 'compare')
    return g.step < 6 ? 'serve' : g.policy === 'fifo' ? 'switch' : 'guest:A2';
  if (g.pending.length) return 'refund:' + g.pending[0].refund;
  if (g.retry && !g.retry.filed) return g.retry.due === null ? 'delay:' + (3 + g.shift) : 'file';
  if (g.focus) {
    const i = g.jobs.findIndex((j) => j.id === g.focus);
    if (g.selected !== i) return 'align:' + i;
    if (E.gate(g, g.jobs[i]).ok) return 'lift';
  }
  return 'tick';
}
function run(flag, expired = false) {
  const g = E.initial(flag),
    commands = [];
  const action = (k) => {
    commands.push(k);
    E.apply(g, k);
  };
  for (let i = 0; i < 150 && !g.won && !g.lost; i++) {
    const k = next(g);
    if (k === 'guest:A2') {
      for (let j = 0; j < 3; j++) action('guest:B1');
      assert.equal(g.hearts, 0);
      action('tea');
    }
    if (
      k === 'tick' &&
      g.focus &&
      !g.pending.length &&
      g.jobs[g.selected].id === g.focus &&
      !E.gate(g, g.jobs[g.selected]).ok
    ) {
      const before = JSON.stringify([g.tokens, g.credit, g.focus]);
      action('lift');
      assert.equal(JSON.stringify([g.tokens, g.credit, g.focus]), before);
    }
    if (k === 'file') {
      action('repeat');
      if (!g.hearts) action('tea');
    }
    action(
      expired &&
        !g.pending.length &&
        g.jobs.some((j) => j.latestRetry !== undefined && j.state === 'ready')
        ? 'tick'
        : k,
    );
    assert.ok(g.running.length <= 2);
    assert.ok(g.tokens.every((v, j) => v >= 0 && v <= [3, 8, 6][j]));
  }
  return { g, commands };
}
if (require.main === module) {
  for (let a = 0; a < 3; a++)
    for (let b = 0; b < 2; b++)
      for (let c = 0; c < 3; c++) {
        const flag = 's1-' + a + b + c,
          { g, commands } = run(flag);
        assert.ok(g.won, flag + ' ' + g.note);
        assert.equal(g.receipts.length, 5);
        assert.equal(new Set(g.receipts.map((r) => r.attemptId)).size, 5);
        assert.equal(g.events.filter((v) => v.kind === 'retry scheduled').length, 1);
        assert.equal(g.wards.length, 3);
        assert.deepEqual(
          g.tapes.fifo.filter((v) => v.met).map((x) => x.id),
          ['A1', 'A2'],
        );
        assert.deepEqual(
          g.tapes.drr.filter((v) => !v.met).map((x) => x.id),
          ['A2'],
        );
        const r = E.receipt(g, commands);
        assert.deepEqual(verify(JSON.parse(JSON.stringify(r))), g);
        assert.throws(() => verify({ ...r, clock: g.time + 1 }));
        assert.ok(run(flag, true).g.lost);
      }
  assert.throws(() => E.initial('s1-999'));
  console.log(
    'PASS 18 kitchens, two scheduler receipts, recoverable hearts, atomic holds, overlap caps, bounded retry, duplicate receipt, expiry and replay tamper detection.',
  );
}
module.exports = { next, run };
