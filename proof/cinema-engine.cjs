const assert = require('node:assert/strict'),
  E = require('../dist/cinema-engine');
const paths = {
  '01': '01',
  '02': '01 02',
  '03': '01 02 03',
  '04': '01 02 03 04',
  '05': '01 02 03 04 05',
  '06': '01 02 06',
  '07': '01 02 06 07',
  '08': '01 02 06 07 08',
};
const entries = E.originals.map((f) => ({ ...f }));
for (const [leaf, path] of Object.entries(paths))
  assert.equal(
    E.ancestry(entries, leaf)
      .map((f) => f.id)
      .join(' '),
    path,
  );
const a = E.splice(entries, '02', '05', false),
  b = E.splice(entries, '02', '05', true);
assert.deepEqual(
  E.ancestry(entries, a).map((f) => f.id),
  ['01', '02', '09'],
);
assert.deepEqual(
  E.ancestry(entries, b).map((f) => f.id),
  ['01', '02', '10', '11'],
);
assert.deepEqual(entries.slice(0, 8), E.originals);
assert.equal(entries[9].from, '05');
assert.throws(() => E.ancestry([{ id: 'f', parent: 'f' }], 'f'), /Broken/);
assert.throws(() => E.ancestry(entries, 'broken'), /Broken/);
for (let tick = 0; tick <= 5; tick++) {
  const live = E.checkpoint(tick),
    copy = JSON.stringify(live);
  for (const [mode, want] of Object.entries({
    chat: 'C0',
    both: 'C0',
    code: live.chat,
    summary: 'summary',
  })) {
    const r = E.restore(live, mode);
    assert.equal(r.chat, want);
    assert.equal(r.notice, live.notice);
    assert.equal(r.count, live.count);
    assert.deepEqual(r.poster, ['code', 'both'].includes(mode) ? [E.opening] : live.poster);
    r.poster.push('probe');
    assert.equal(JSON.stringify(live), copy);
  }
}
const st = E.studio();
assert.equal(E.fork(st, 'P', 't3', false), null);
assert.equal(E.fork(st, 'P', 'missing', false), null);
assert.equal(st.next, 1);
const parent = structuredClone(st.threads.P);
for (const own of [false, true])
  for (const through of ['t1', 't2']) {
    const x = E.fork(st, 'P', through, own),
      y = E.fork(st, 'P', through, own);
    assert.equal(st.threads[x].turns.at(-1).id, through);
    assert.notEqual(x, y);
    const n = st.receipts.length;
    const rx = E.runCut(st, x, 'coral');
    assert.equal(rx.pass, true);
    assert.equal(rx.overlap, 0);
    const ry = E.runCut(st, y, 'violet');
    assert.equal(ry.pass, false);
    assert.equal(ry.overlap, 2);
    assert.equal(E.audit(st, x).ok, own);
    assert.equal(E.audit(st, y).ok, false);
    assert.equal(E.resume(st, x), true);
    assert.equal(E.runCut(st, x, 'coral').id, rx.id);
    assert.equal(st.receipts.length, n + 2);
    assert.equal(st.threads[x].turns.length, st.threads[y].turns.length);
    assert.throws(() => E.runCut(st, x, 'violet'), /different artwork/);
    assert.deepEqual(st.threads.P, parent);
  }
console.log(
  'PASS all eight original leaf paths, two summary choices, 24 rewind conditions, four fork configurations, shared-file collisions, unique receipts and replay-safe operation keys.',
);
