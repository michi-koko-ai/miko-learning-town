const assert = require('node:assert/strict');
const T = require('../dist/clocktower-engine.js');
for (const first of ['old', 'fence']) {
  const s = T.begin();
  function run(cmd, status) {
    const event = T.act(s, cmd);
    assert.ok(event, cmd + ' in ' + s.room);
    if (status) assert.equal(event.result.status, status);
    return event;
  }
  run('claim_m', 'claimed');
  run('claim_k', 'busy');
  run('tick2', 'advanced');
  run('renew', 'renewed');
  run('tick3', 'advanced');
  run('renew', 'no_live_lease');
  run('claim_k', 'claimed');
  for (const [index, branch] of [first, first === 'old' ? 'fence' : 'old'].entries()) {
    if (branch === 'old') {
      run('old', 'rang');
      run('new', 'replayed');
    } else {
      run('fence', 'fenced');
      run('old', 'stale_epoch');
      run('new', 'rang');
    }
    if (index === 0) {
      run('rewind', 'rewind');
      assert.equal(T.book[s.room].state.chimes.length, 0);
      assert.equal(T.act(s, branch), null);
    }
  }
  run('proceed', 'proceed');
  run('new', 'replayed');
  run('changed', 'intent_conflict');
  run('ack_old', 'no_live_lease');
  run('ack_changed', 'missing_matching_receipt');
  run('ack', 'acked');
  assert.equal(s.room, 'done');
  assert.equal(T.book[s.room].state.chimes.length, 1);
  assert.deepEqual(T.replay(s.steps).s, s);
}
console.log(
  'PASS Both race orders, lease extension and expiry, a stale bell command, same-key retry, changed payload, stale acknowledgement, matching receipt and persisted replay.',
);
