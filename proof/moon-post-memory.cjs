const assert = require('node:assert/strict');
const M = require('../dist/moon-post-memory');
assert.equal(M.tick(2, 4), 5);
assert.equal(M.compare([2, 0], [0, 2]), 'concurrent');
assert.equal(M.compare([1, 0], [2, 1]), 'ancestor');
const n = M.write([], 0, 'Parcel at North', 'Michi’s desk note');
const s = M.write([], 1, 'Parcel at South', 'Koko’s desk note');
const siblings = M.registerJoin(n, s);
assert.equal(siblings.length, 2);
assert.deepEqual(M.registerJoin(s, n), siblings);
const signed = M.write(siblings, 0, 'Parcel at South', 'Physical seal scan');
assert.deepEqual(signed[0].vector, [2, 1]);
assert.deepEqual(M.registerJoin(siblings, signed), signed);
const empty = M.emptySet(),
  a = M.add(empty, 0, 'Festival lantern'),
  cancel = M.remove(a, 'Festival lantern');
const b = M.add(empty, 1, 'Festival lantern'),
  keep = M.setJoin(cancel, b);
assert.deepEqual(keep.live, b.live);
assert.deepEqual(M.setJoin(cancel, a).live, []);
assert.deepEqual(M.setJoin({ ...cancel, seen: [] }, a).live, a.live);
assert.equal(M.add(cancel, 0, 'Festival lantern').live[0].dot, 'Moon.2');
for (const x of [a, b, cancel, keep])
  for (const y of [a, b, cancel, keep])
    for (const z of [a, b, cancel, keep]) {
      assert.deepEqual(M.setJoin(x, x), x);
      assert.deepEqual(M.setJoin(x, y), M.setJoin(y, x));
      assert.deepEqual(M.setJoin(M.setJoin(x, y), z), M.setJoin(x, M.setJoin(y, z)));
    }
const moon = M.add(empty, 0, 'Michi express seat'),
  star = M.add(empty, 1, 'Koko express seat');
assert.equal(M.setJoin(moon, star).live.length, 2);
console.log(
  'PASS logical stamps, vector ordering, sibling inspection, fresh add-dots, state join laws, delayed removal, ghost-mail resurrection and the one-slot counterexample.',
);
