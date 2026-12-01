const assert = require('node:assert/strict');
const F = require('../dist/forge-engine.js');
function run(order) {
  const state = F.start();
  assert.equal(F.play(state, { type: 'draw' }), false);
  assert.equal(F.play(state, { type: 'probe', index: 1 }), false);
  assert.ok(F.play(state, { type: 'probe', index: 0 }));
  for (const [type, index] of order) assert.ok(F.play(state, { type, index }));
  assert.equal(state.remaining, 0);
  assert.equal(F.play(state, { type: 'draw' }), false);
  assert.equal(state.final, null);
  assert.ok(F.play(state, { type: 'seal' }));
  const snapshot = JSON.stringify(state);
  assert.equal(F.play(state, { type: 'seal' }), false);
  assert.equal(JSON.stringify(state), snapshot);
  assert.deepEqual(F.replay(state.actions), state);
  return state;
}
const wide = run([['draw'], ['issue', 0], ['draw'], ['issue', 1], ['draw'], ['issue', 2]]);
const deep = run([['draw'], ['issue', 0], ['guard', 0], ['draw'], ['issue', 1], ['guard', 1]]);
assert.deepEqual([wide.final.index, wide.final.passed, wide.final.spent], [0, 2, 12]);
assert.deepEqual([deep.final.index, deep.final.passed, deep.final.spent], [1, 4, 12]);
assert.equal(F.visibleScore(deep.candidates[0]), 2);
assert.equal(F.visibleScore(deep.candidates[1]), 4);
assert.deepEqual(F.replay([{ type: 'probe', index: 0 }, { type: 'seal' }]), F.start());
const repeat = F.replay([
  { type: 'probe', index: 0 },
  { type: 'draw' },
  { type: 'issue', index: 0 },
]);
assert.equal(F.play(repeat, { type: 'issue', index: 0 }), false);
assert.equal(repeat.remaining, 8);
console.log(
  'PASS Executed three candidate functions. Equal 12-lantern approaches scored 2/4 and 4/4. The final selection locks, saved actions replay and repeated evidence earns no extra points.',
);
