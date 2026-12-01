const assert = require('node:assert/strict');
const S = require('../dist/koi-stream.js'),
  T = require('../dist/koi-trace.js');
const encode = (text) => new TextEncoder().encode(text);
for (const newline of ['\n', '\r', '\r\n']) {
  const bytes = encode(
    [': hello', 'event: koi', 'data: 鯉', 'data:  two spaces', '', ''].join(newline),
  );
  for (let cut = 0; cut <= bytes.length; cut++) {
    const found = [],
      reader = S.reader((f) => found.push(f));
    reader.push(bytes.slice(0, cut));
    reader.push(bytes.slice(cut));
    reader.end();
    assert.deepEqual(found, [{ event: 'koi', data: '鯉\n two spaces' }]);
  }
}
const found = [],
  r = S.reader((f) => found.push(f));
r.push(encode('data: abandoned\n'));
r.end();
assert.deepEqual(found, []);
assert.equal(T.glaze(T.shards, true).data, 'Moon bowl\n鯉');
assert.equal(T.glaze(T.shards, false).data, 'Moon bowl\n���');
const run = T.begin('one'),
  parts = T.ribbons();
parts.forEach((e) => run.accept(e));
run.accept({ type: 'response.future_lantern' });
T.seal(run, 1);
T.seal(run, 0);
assert.deepEqual(run.ready(), []);
T.finish(run);
const calls = run.ready();
assert.deepEqual(
  calls.map((c) => [c.item, c.call_id, c.arguments]),
  [
    ['fc_7', 'call_blue', { text: '鯉 Moon' }],
    ['fc_9', 'call_gold', { color: 'amber' }],
  ],
);
assert.deepEqual(run.warnings, ['response.future_lantern']);
T.finish(run);
assert.equal(run.late.length, 1);
const ledger = new Map();
calls.forEach((c, i) => assert.equal(S.redeem(ledger, T.jobs[i], c).applied, true));
const retry = T.replay('two');
retry
  .ready()
  .forEach((c, i) =>
    assert.equal(S.redeem(ledger, T.jobs[i], { ...c, call_id: 'new_' + i }).applied, false),
  );
assert.equal(ledger.size, 2);
assert.throws(() => S.redeem(ledger, T.jobs[0], calls[1]));
for (const stop of ['eof', 'cancel', 'failed', 'incomplete', 'error']) {
  const other = T.begin(stop);
  other.accept(parts[0]);
  if (stop === 'eof' || stop === 'cancel') other[stop]();
  else if (stop === 'error') other.accept({ type: 'error' });
  else other.accept({ type: 'response.' + stop, response: { id: other.responseId } });
  parts.slice(1).forEach((e) => other.accept(e));
  T.finish(other);
  assert.deepEqual(other.ready(), []);
  assert.ok(other.late.length);
  assert.equal(other.calls.get('fc_7').raw, parts[0].delta);
}
for (const mutate of [
  (r) => r.accept({ ...parts[0], output_index: 1 }),
  (r) => T.finish(r),
  (r) =>
    r.accept({
      type: 'response.function_call_arguments.done',
      item_id: 'fc_7',
      output_index: 0,
      arguments: 'x',
    }),
  (r) => {
    r.accept({ ...parts[0], delta: '{}' });
    r.accept({
      type: 'response.function_call_arguments.done',
      item_id: 'fc_7',
      output_index: 0,
      arguments: '{}',
    });
  },
  (r) => {
    parts.forEach((e) => r.accept(e));
    T.seal(r, 0);
    T.seal(r, 1);
    r.accept({ type: 'response.completed', response: { id: 'foreign' } });
  },
]) {
  const bad = T.begin('bad');
  mutate(bad);
  assert.equal(bad.status, 'protocol_error');
  assert.deepEqual(bad.ready(), []);
}
console.log(
  'PASS UTF-8 split at every byte, LF/CR/CRLF, interleaved calls, valid seals, terminal errors, cancelled attempts, late events and stable local receipts.',
);
