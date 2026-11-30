const assert = require('node:assert/strict');
const E = require('../dist/cafe-engine');
function permutations(xs) {
  return xs.length
    ? xs.flatMap((x) => permutations(xs.filter((y) => y !== x)).map((p) => [x, ...p]))
    : [[]];
}
let cases = 0;
for (const cards of permutations(Object.keys(E.names))) {
  for (const clock of ['off', 'header', 'ticket'])
    for (const group of ['pond', 'hill']) {
      const r = E.press(cards, clock, ['pond', group]);
      const hotBlocks =
        group === 'pond'
          ? Math.min(cards.indexOf('guest'), clock === 'header' ? cards.indexOf('shop') : 4)
          : 0;
      assert.equal(r.reused, hotBlocks * 4);
      assert.equal(r.prefill, 32 - hotBlocks * 4);
      assert.equal(r.decode, 7);
      assert.equal(r.trays[0].length, 4);
      assert.equal(r.trays[1].length, 4);
      cases++;
    }
}
for (let mask = 0; mask < 16; mask++) {
  const ids = [0, 1, 2, 3].filter((i) => mask & (1 << i));
  const paths = new Set(
    ids.flatMap((i) => E.orders[i].map((_, j) => E.orders[i].slice(0, j + 1).join('/'))),
  );
  const tree = E.garden(ids);
  assert.equal(tree.entries, paths.size);
  const roundtrip = new Set();
  function recover(edge) {
    edge.words.forEach((_, i) =>
      roundtrip.add([...edge.prior, ...edge.words.slice(0, i + 1)].join('/')),
    );
    edge.children.forEach(recover);
  }
  tree.edges.forEach(recover);
  assert.deepEqual(roundtrip, paths);
}
assert.equal(E.longest([0, 1, 2], E.orders[3]), 4);
assert.equal(E.garden([0, 1, 2]).entries, 9);
assert.equal(E.garden([0, 1, 2, 3]).entries, 10);
assert.equal(E.garden([1, 2, 3]).entries, 8);
assert.equal(E.longest([1, 2, 3], E.orders[0]), 3);
assert.equal(E.oldest([0, 1, 2, 3], [1, 2, 3, 4], [0, 2]), 1);
for (const a of ['copy', 'share'])
  for (const b of ['copy', 'share']) {
    const m = E.fullBoard([a, b], true);
    assert.equal(m.pages.length, 5 + [a, b].filter((c) => c === 'copy').length * 2);
    assert.equal(m.pages.length * 4 - m.pages.flat().length, 3);
    assert.equal(new Set(Object.values(m.tables).map((t) => t.at(-1))).size, 3);
    for (const id of [0, 1])
      assert.equal(E.references(m, id), 1 + [a, b].filter((c) => c === 'share').length);
  }
const partial = E.partialBoard(true);
assert.deepEqual(partial.tables, { Michi: [0, 1], Koko: [0, 2] });
assert.deepEqual(partial.pages, [
  ['rice', 'flour', 'water', 'steam'],
  ['shape', 'dust', 'plum'],
  ['shape', 'dust', 'mint'],
]);
for (let length = 0; length <= 12; length++) {
  const prompt = Array.from({ length }, (_, i) => 't' + i),
    m = E.newPress(prompt);
  E.fork(m, 'Koko', 'Michi', 'share');
  E.append(m, 'Koko', 'mint');
  E.append(m, 'Michi', 'plum');
  for (const owner of ['Michi', 'Koko'])
    assert.deepEqual(
      m.tables[owner].flatMap((id) => m.pages[id]),
      [...prompt, owner === 'Michi' ? 'plum' : 'mint'],
    );
}
for (let q = 0; q <= 32; q++)
  for (const resident of [true, false]) {
    const r = E.route(q, resident);
    assert.equal(r.warm.total, q + (resident ? 14 : 32));
    assert.equal(r.other.total, 32);
    const crossover = resident ? 18 : 0;
    assert.equal(r.fastest, q === crossover ? 'tie' : q < crossover ? 'warm' : 'other');
  }
console.log(
  'PASS ' +
    cases +
    ' prompt layouts and scopes, 16 radix forests, all four page-fork policies, 13 prompt lengths, and 66 routing conditions.',
);
