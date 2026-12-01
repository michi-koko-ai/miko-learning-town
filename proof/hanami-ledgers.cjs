const assert = require('node:assert/strict'),
  L = require('../dist/hanami-ledgers.js');
const good = L.start();
assert.equal(L.plan(good, 'ferry'), false);
L.plan(good, 'bento');
assert.equal(L.send(good, 'bento', { loseReply: true }).status, 'timeout');
assert.equal(L.occupied(good.shops.bento), 2);
assert.equal(L.send(good, 'bento').status, 'already_held');
L.plan(good, 'ferry');
assert.equal(L.send(good, 'ferry').status, 'held');
assert.equal(L.finish(good), 'booked');
const fail = L.start({ ferry: 1 });
L.change(fail.shops.bento, 'fig', 1, 'reserve');
L.plan(fail, 'bento');
L.send(fail, 'bento');
L.plan(fail, 'ferry');
assert.equal(L.send(fail, 'ferry').status, 'sold_out');
L.stop(fail);
assert.equal(L.undo(fail).shop, 'ferry');
assert.equal(L.undo(fail, { loseReply: true }).status, 'timeout');
assert.equal(L.finish(fail), 'pending');
assert.equal(L.undo(fail).status, 'already_released');
assert.equal(L.finish(fail), 'cancelled');
assert.equal(L.occupied(fail.shops.bento), 1);
assert.equal(fail.shops.bento.orders.fig.state, 'held');
for (const delivered of [false, true]) {
  const s = L.start();
  L.plan(s, 'bento');
  const opts = delivered ? { loseReply: true } : { offline: true };
  assert.equal(L.send(s, 'bento', opts).status, 'timeout');
  L.stop(s);
  assert.equal(L.undo(s, { offline: true }).status, 'timeout');
  assert.equal(L.finish(s), 'pending');
  assert.equal(L.undo(s).status, delivered ? 'released' : 'cancelled_before_arrival');
  assert.equal(L.finish(s), 'cancelled');
  assert.equal(L.change(s.shops.bento, L.keyFor('bento'), 2, 'reserve').status, 'order_closed');
  assert.equal(L.occupied(s.shops.bento), 0);
}
console.log(
  'PASS Independent shop bookings, scoped compensation, unrelated guest preservation, lost forward and compensation replies, and cancellation arriving before a delayed hold.',
);
