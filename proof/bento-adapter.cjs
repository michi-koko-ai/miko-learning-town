const assert = require('node:assert/strict'),
  A = require('../dist/bento-adapter.js');
(async () => {
  for (const n of [1, 2, 3]) {
    const r = await A.demo(n);
    assert.ok(r.first.held);
    assert.equal(!!r.second.held, n === 3);
    assert.equal(r.calls, n === 3 ? 2 : 3);
    assert.deepEqual(r.balances, n === 3 ? [1, 2, 1] : [0, 0, 2 - n]);
  }
  const c = A.counter(),
    ticket = { id: 'test', input: 2, reserve: 2, prompt: 'test' };
  const failed = c.start(ticket, async () => {
    throw Error('result unknown');
  });
  assert.equal(
    c.start(ticket, async () => ({ output: 0 })),
    failed,
  );
  assert.throws(() => c.start({ ...ticket, prompt: 'changed' }, async () => ({ output: 1 })));
  await assert.rejects(failed, /unknown/);
  assert.deepEqual(c.balances(), [2, 10, 4]);
  console.log(
    'PASS concurrent admissions, duplicate joins, held tickets, three reconciliation values and unknown usage.',
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
