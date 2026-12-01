const assert = require('node:assert/strict');
const { menuBook, tally, serve } = require('../dist/tea-model.js');
const prefix = ['plum', 'kettle'];
const broad = tally(menuBook, prefix, 1);
const narrow = tally(menuBook, prefix, 2);
assert.deepEqual(
  broad.map((r) => [r.token, r.count, r.total]),
  [
    ['ready', 4, 6],
    ['empty', 2, 6],
  ],
);
assert.deepEqual(
  narrow.map((r) => [r.token, r.count, r.total]),
  [
    ['empty', 2, 3],
    ['ready', 1, 3],
  ],
);
assert.deepEqual(tally(menuBook, ['unknown', 'kettle'], 2), []);
assert.deepEqual(
  tally(menuBook.concat('plum kettle ready', 'plum kettle ready'), prefix, 2).map((r) => r.count),
  [3, 2],
);
const morning = { cups: 1, flavor: 'plum', order: null };
assert.equal(serve(morning, 'read_kettle').cups, 1);
const receipt = serve(morning, 'pour');
assert.equal(receipt.order, 'TEA-1');
assert.equal(serve(receipt, 'pour'), null);
assert.equal(serve({ ...morning, cups: 0 }, 'pour'), null);
assert.deepEqual(tally(menuBook, prefix, 2), narrow);
console.log(
  'PASS Six training examples, exact one- and two-token frequencies, unseen context, changed training evidence, separate live observations and one poured cup.',
);
