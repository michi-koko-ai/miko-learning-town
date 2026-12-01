const assert = require('node:assert/strict'),
  d = require('../dist/dojo-policy.js');
const base = d.fit(d.schoolCards),
  fixed = d.fit([...d.schoolCards, d.repairCard]);
assert.equal(base.feature, 'charm');
assert.equal(fixed.feature, 'board');
assert.equal(base.scores[0].gain, base.scores[1].gain);
assert.equal(d.evaluate(base).filter((x) => x.correct).length, 0);
assert.equal(d.evaluate(fixed).filter((x) => x.correct).length, 5);
for (const board of d.boards)
  for (const charm of d.charms) assert.equal(d.propose(fixed, { board, charm }), d.guide[board]);
const g = d.guest(0);
assert.equal(d.execute(g, 'ferry').kind, 'denied');
assert.equal(g.board, 'unknown');
assert.equal(g.crossing, null);
assert.equal(d.execute(g, 'inspect').detail, 'closed');
assert.equal(d.execute(g, 'bridge').kind, 'stopped');
const s = d.initial();
const move = (...args) => assert.ok(d.move(s, ...args));
move('fit');
move('try');
assert.equal(s.practice.log[0].kind, 'denied');
assert.equal(d.move(s, 'label', 'ferry'), false);
move('label', 'inspect');
for (const a of ['bridge', 'ferry']) {
  move('start');
  move('predict', 'bridge');
  move('dispatch');
  move('predict', a);
  move('dispatch');
  move('next');
}
assert.deepEqual(
  s.runs.map((x) => x.crossing),
  ['bridge', 'ferry'],
);
assert.deepEqual(
  s.runs.map((x) => x.log.length),
  [2, 2],
);
assert.equal(s.phase, 'ticket');
assert.equal(d.move(s, 'graduate', 'turns'), false);
move('graduate', 'guard');
assert.equal(s.phase, 'won');
assert.deepEqual(d.replay(s.moves), s);
console.log(
  'PASS Fit a one-split policy from demonstrations, guard missing observations, preserve five held-out pairs, run two correct two-step crossings and replay the dojo.',
);
