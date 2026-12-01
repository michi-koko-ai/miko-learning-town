const assert = require('node:assert/strict');
const E = require('../dist/news-engine.js'),
  verify = require('../examples/replay-newsroom.cjs');
for (const mode of ['whole', 'cut', 'oversize']) {
  const tape = E.copyTape(mode),
    prefix = E.copyState(tape.slice(0, 5));
  assert.equal(prefix.status, 'open');
  assert.equal(prefix.args, null);
  assert.ok(JSON.parse(prefix.buffer));
  const last = E.copyState(tape);
  assert.equal(last.text, 'Tonight in Miko Town.');
  assert.equal(
    last.status,
    { whole: 'ready for permission', cut: 'interrupted', oversize: 'invalid' }[mode],
  );
}
for (const p of ['A', 'B']) {
  const { arrivals, calls } = E.tubes(p);
  assert.equal(arrivals.at(-1).receipt, 'sheet_' + p);
  assert.deepEqual(
    E.reassemble(calls, arrivals).map((x) => x.copies),
    [2, 1],
  );
}
for (const s of ['steering', 'follow-up'])
  for (const f of ['steering', 'follow-up'])
    assert.equal(E.editorPlan(s, f).correct, s === 'steering' && f === 'follow-up');
const finalView = E.project(E.socketEvents),
  lossy = E.project(E.socketEvents.filter((e) => e.kind !== 'text/delta'));
assert.deepEqual(finalView, lossy);
assert.deepEqual(lossy.pending, {});
assert.equal(lossy.turn, 'interrupted');
assert.match(lossy.items.item_8.text, /sheet_A/);
assert.equal(lossy.items.item_9.text, 'Two sheets printed at Moon Desk.');
assert.deepEqual(E.project(E.socketEvents.slice(0, 3)).pending, { 402: 'item_8' });
for (const key of ['', 'n1-23322', 'n2-00020', 'n1-00000', 'n1-00025', 'n1-000201', 'n1-☽'])
  assert.equal(E.readTicket(key), null);
let runs = 0;
for (let h = 0; h < 4; h++)
  for (let d = 0; d < 3; d++)
    for (let c = 0; c < 3; c++)
      for (let n = 1; n <= 4; n++)
        for (let stop = 0; stop < 4; stop++) {
          const order = [h, d, c, n, stop],
            run = E.edition(order),
            receipt = stop === 0 || stop === 3;
          assert.deepEqual(E.readTicket(E.ticket(order)), order);
          assert.equal(run.ledger.length, Number(receipt));
          assert.equal(run.ledger[0]?.copies || 0, receipt ? n : 0);
          assert.equal(run.messages[1].callId, run.messages[2].callId);
          assert.equal(run.messages[2].role, 'tool');
          assert.equal(run.messages.length, stop < 2 ? 4 : 3);
          assert.equal(run.state.turn, stop < 2 ? 'completed' : 'interrupted');
          const win = Array.from({ length: 9 }, (_, i) => i + 1).find(
            (p) => E.toss(order, p).caught,
          );
          const miss = Array.from({ length: 9 }, (_, i) => i + 1).find(
            (p) => !E.toss(order, p).caught,
          );
          assert.ok(win && miss);
          if (receipt) {
            const b = E.bundle(order, [miss, win]);
            assert.equal(b.delivered, n);
            verify(b);
            assert.throws(() => E.bundle(order, [win, win]));
          } else assert.throws(() => E.bundle(order, [win]));
          runs++;
        }
assert.equal(runs, 576);
const modified = E.bundle([1, 1, 1, 2, 3], [5]);
modified.run.ledger[0].copies = 99;
assert.throws(() => verify(modified));
console.log(
  'PASS all ' +
    runs +
    ' editions, exact envelopes, press effects and model observations, recoverable preview loss, every delivery window and replay tampering.',
);
