const assert = require('node:assert/strict');
const O = require('../dist/origami-folds.js');
const s = O.begin();
for (const model of ['zephyr', 'mistral'])
  assert.equal(O.print(model, [0, 1, 2]), O.tapes[model].history.serialized);
assert.ok(O.play(s, { type: 'place', value: 2 }));
assert.equal(O.play(s, { type: 'launch' }), false);
assert.ok(O.play(s, { type: 'lift' }));
for (const value of [0, 1, 2]) assert.ok(O.play(s, { type: 'place', value }));
assert.ok(O.play(s, { type: 'launch' }));
assert.equal(O.play(s, { type: 'stamp', value: 'leave' }), false);
assert.ok(O.play(s, { type: 'stamp', value: 'open' }));
assert.ok(O.play(s, { type: 'stamp', value: 'leave' }));
assert.deepEqual(O.tapes.mistral.start.encoded_with_extra_specials.slice(0, 2), [1, 1]);
assert.equal(O.play(s, { type: 'encode', value: 'extra' }), false);
assert.ok(O.play(s, { type: 'encode', value: 'direct' }));
assert.ok(O.tapes.zephyr.continue.serialized.endsWith('One ticket for'));
assert.equal(O.play(s, { type: 'finish', value: 'start' }), false);
assert.ok(O.play(s, { type: 'finish', value: 'continue' }));
assert.equal(s.phase, 'sail');
for (const lane of [2, 1, 0]) {
  assert.equal(O.play(s, { type: 'cross' }), false);
  assert.ok(O.play(s, { type: 'steer', value: lane }));
  assert.ok(O.play(s, { type: 'cross' }));
}
assert.equal(s.phase, 'done');
assert.deepEqual(O.replay(s.moves), s);
console.log(
  'PASS Built byte-identical history ribbons for two real tokenizer fixtures, matched generation boundaries, rejected duplicate BOS, and retained an unfinished assistant turn.',
);
