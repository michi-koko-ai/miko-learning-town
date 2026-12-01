const K = require('../dist/bento-kitchen'),
  assert = require('node:assert/strict');
const f = K.schedule(K.lunch, 'fifo'),
  d = K.schedule(K.lunch, 'drr');
const values = (r) => r.service.map((v) => [v.id, v.start, v.end, v.met]);
assert.deepEqual(values(f), [
  ['A1', 0, 8, true],
  ['A2', 8, 9, true],
  ['B1', 9, 10, false],
  ['B2', 10, 11, false],
  ['B3', 11, 12, false],
  ['B4', 12, 13, false],
]);
assert.deepEqual(values(d), [
  ['B1', 0, 1, true],
  ['B2', 1, 2, true],
  ['B3', 2, 3, true],
  ['B4', 3, 4, true],
  ['A1', 4, 12, true],
  ['A2', 12, 13, false],
]);
assert.deepEqual(
  d.events.filter((x) => x.kind === 'visit' && x.tenant === 'A').map((x) => x.balance),
  [2, 4, 6, 8, 2],
);
const j = (id, tenant, arrival, work) => ({ id, tenant, arrival, work, deadline: 100 });
const idle = K.schedule(
  [j('short', 'A', 0, 1), j('slow', 'B', 0, 5), j('back', 'A', 3, 4)],
  'drr',
  { A: 3, B: 5 },
);
assert.deepEqual(
  idle.events.filter((x) => x.kind === 'visit' && x.tenant === 'A').map((x) => x.balance),
  [3, 3, 6],
);
assert.equal(K.schedule([], 'drr').finish, 0);
assert.throws(() => K.schedule(K.lunch, 'drr', { A: 0, B: 2 }));
const base = {
  tokens: [1, 4, 6],
  capacity: [3, 5, 6],
  refill: [1, 1, 0],
  last: 0,
  now: 1,
  running: 2,
  slots: 2,
  price: [1, 5, 3],
};
assert.deepEqual(K.gate(base), {
  ok: false,
  reasons: ['slot'],
  available: [2, 5, 6],
  after: [2, 5, 6],
});
assert.deepEqual(K.gate({ ...base, running: 1 }).after, [1, 0, 3]);
assert.deepEqual(K.gate({ ...base, running: 0, price: [1, 6, 7] }).reasons, ['input', 'output']);
const a = K.retry({
  now: 100,
  latestStart: 160,
  retryAfter: 30,
  backoff: 10,
  jitter: 2,
  remaining: 2,
});
assert.deepEqual(a, { action: 'retry', at: 132, remaining: 1 });
const b = K.retry({
  now: a.at,
  latestStart: 160,
  retryAfter: 20,
  backoff: 20,
  jitter: 4,
  remaining: a.remaining,
});
assert.deepEqual(b, { action: 'retry', at: 156, remaining: 0 });
assert.equal(
  K.retry({
    now: b.at,
    latestStart: 160,
    retryAfter: 0,
    backoff: 0,
    jitter: 0,
    remaining: b.remaining,
  }).action,
  'stop',
);
assert.equal(
  K.retry({ now: 155, latestStart: 160, retryAfter: 10, backoff: 0, jitter: 0, remaining: 1 })
    .reason,
  'dispatch deadline',
);
console.log(
  'PASS FIFO and DRR service timelines, inactive-flow credit reset, head blocking, deadline tradeoffs, independent quota and concurrency gates, and bounded retry times 13.2 and 15.6.',
);
