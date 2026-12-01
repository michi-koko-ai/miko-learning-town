const assert = require('node:assert/strict'),
  T = require('../dist/trio-rehearsal.js');
const s = T.initial();
const go = (...v) => assert.ok(T.apply(s, ...v));
function play(policy, timing, match) {
  go('hire', policy);
  go('red');
  go('cue', timing);
  if (timing === 'early') go('gold');
  const f = T.frame(s);
  assert.equal(f.beat, 'gold fails');
  const lamp = f.borrowed.includes('blue') ? 'blue' : 'none';
  assert.equal(T.apply(s, 'lamp', 'red'), false);
  go('lamp', lamp);
  go('settle');
  assert.deepEqual(T.frame(s).borrowed, []);
  assert.equal(T.apply(s, 'report', 'all passed'), false);
  go('report', T.reportKind(T.frame(s)));
  assert.equal(s.stage, match ? 'reward' : 'repeat');
  go(match ? 'next' : 'again');
}
play('gather', 'early', false);
play('collect', 'early', false);
for (const m of T.missions) play(m.policy, m.timing, true);
assert.equal(s.stage, 'won');
assert.equal(s.completed.length, 4);
assert.equal(s.attempts.length, 6);
assert.deepEqual(T.replay(s.moves), s);
console.log(
  'PASS Six policy and timing combinations, checked-out lamp evidence, honest parent reports, four mission seals and replay.',
);
