// From the repository root: node examples/book-hanami.cjs
const assert = require('node:assert/strict');
const picnic = require('../dist/hanami-ledgers.js');

// One simulated booking spans two independently owned inventories.
const trip = picnic.start({ bento: 3, ferry: 1 });
picnic.plan(trip, 'bento');
assert.equal(picnic.send(trip, 'bento').status, 'held');
picnic.change(trip.shops.bento, 'fig', 1, 'reserve');
picnic.plan(trip, 'ferry');
assert.equal(picnic.send(trip, 'ferry').status, 'sold_out');

// Cancel most recently registered steps first. Keep each request scoped to its order.
picnic.stop(trip);
assert.equal(picnic.undo(trip).shop, 'ferry');
const missingReply = picnic.undo(trip, { loseReply: true });
assert.equal(missingReply.status, 'timeout');
assert.equal(picnic.finish(trip), 'pending');
console.log('After the missing reply:', trip.journal, trip.shops.bento.orders);

// The shop can return a receipt for a release that already happened.
const recovered = picnic.undo(trip);
assert.equal(recovered.status, 'already_released');
assert.equal(picnic.finish(trip), 'cancelled');
assert.equal(picnic.occupied(trip.shops.bento), 1);
assert.equal(trip.shops.bento.orders.fig.state, 'held');
console.log('After retry:', recovered.receipt, '• picnic cancelled • Fig keeps her lunch.');
