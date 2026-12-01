const assert = require('node:assert/strict'),
  B = require('../dist/school-engine.js');
const s = B.fresh();
assert.equal(B.op(s, 'tool'), false);
B.op(s, 'model');
assert.equal(s.fit, 0);
for (const j of B.jobs) assert.ok(B.op(s, j.best));
for (const r of B.roles) assert.ok(B.op(s, r.key));
assert.ok(
  !B.allowed({
    kind: 'tool',
    name: 'reserve_bun',
    args: { item: 'sesame', quantity: 4, order: B.order },
  }),
);
for (const action of ['available', 'guess', 'model', 'tool', 'model', 'tool'])
  assert.ok(B.op(s, action));
assert.equal(s.run.phase, 'recover');
assert.equal(s.run.stock, 0);
assert.deepEqual(B.resume(s.moves), s);
assert.equal(s.run.observations.length, 1);
for (const action of [
  'new-order',
  'recover',
  'model',
  'verify',
  'empty',
  'model',
  'tool',
  'model',
  'verify',
])
  assert.ok(B.op(s, action));
assert.equal(s.mode, 'graduate');
assert.deepEqual(s.completed, ['available', 'empty']);
assert.deepEqual(B.resume(s.moves), s);
assert.equal(s.run.receipt, null);
console.log(
  'PASS task fit, four components, allowed tools, live inventory, recovered receipt, empty tray, transcript replay and two verified outcomes.',
);
