const assert = require('node:assert/strict'),
  D = require('../dist/ink-rules.js'),
  s = D.initial();
const act = (...m) => assert.ok(D.move(s, ...m));
for (const c of D.book.cards) {
  const k = D.compare(c);
  assert.ok(Math.abs(k.gain - c.gain) < 1e-8);
  assert.deepEqual(c.scores.plain.ids, c.scores.result.ids);
  assert.deepEqual(c.scores.plain.ids, c.scores.call.ids);
  for (const t of D.lenses) assert.ok(Math.abs(c.scores[t].loss - D.loss(c.scores[t])) < 1e-8);
}
const red = D.book.cards.find((c) => c.id === 'red'),
  r = D.compare(red);
assert.ok(r.plain - r.result > 0.2 && r.gain < 0);
for (const room of D.rooms) {
  for (const lens of ['result', 'plain', 'call']) act('lens', lens);
  const c = D.compare(D.cardAt(s));
  assert.equal(D.move(s, 'baseline', c.best === 'call' ? 'plain' : 'call'), false);
  act('baseline', c.best);
  act('judge', c.gain >= room.threshold ? 'keep' : 'skip');
  act('descend');
}
assert.equal(D.kept(0.25).length, 4);
assert.equal(D.move(s, 'bind'), false);
act('dial', 2);
assert.equal(D.kept(2).length, 1);
act('dial', 1);
act('bind');
assert.equal(D.move(s, 'trust', 'always'), false);
act('trust', 'verify');
assert.equal(s.stage, 'won');
assert.deepEqual(D.replay(s.moves), s);
console.log(
  'PASS All 105 token losses, identical target tokens, two-baseline filter, three floors, threshold sweep and replayed spellbook.',
);
