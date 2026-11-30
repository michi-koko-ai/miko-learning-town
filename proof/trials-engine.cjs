const assert = require('node:assert/strict');
const E = require('../dist/trials-engine.js');
const move = (s, i, j, op) => {
  for (const [a, v] of [
    ['stone', i],
    ['stone', j],
    ['op', op],
    ['combine', ''],
  ])
    E.act(s, a, String(v));
};
const third = { n: 1, d: 3 };
assert.equal(E.show(E.combine(E.combine([third, third, third], 0, 1, '+'), 0, 1, '+')[0]), '1');
assert.equal(E.combine([third, { n: 0, d: 1 }], 0, 1, '÷'), null);
const conditions = new Set(),
  changedQuantities = new Set();
for (let seed = 1; seed <= 160; seed++) {
  const s = E.make('search', seed);
  E.act(s, 'submit');
  assert.equal(s.won, false);
  const original = s.stones.slice(),
    solution = E.solve(original, s.target);
  assert.equal(solution.length, 3);
  move(s, 0, 1, '+');
  E.act(s, 'mark');
  const marked = s.stones.slice();
  E.act(s, 'back');
  assert.deepEqual(s.stones, original);
  move(s, 0, 1, '−');
  assert.equal(s.firsts.length, 2);
  E.act(s, 'restore');
  assert.deepEqual(s.stones, marked);
  E.act(s, 'root');
  for (const args of solution) move(s, ...args);
  E.act(s, 'submit');
  assert.equal(s.won, true);
  const c = E.make('chorus', seed),
    mode = c.samples.find((x) => c.samples.filter((v) => x === v).length === 3);
  assert.equal(mode === c.boxes * c.each - c.away, seed % 2 === 0);
  c.samples.forEach((v, i) => {
    E.act(c, 'slip', String(i));
    E.act(c, 'bin', String(v));
  });
  E.act(c, 'mode', String(mode));
  E.act(c, 'audit', '-1');
  assert.equal(c.won, false);
  E.act(c, 'audit', String(c.boxes * c.each - c.away));
  assert.equal(c.won, true);
  const r = E.make('reflect', seed);
  conditions.add(r.next);
  const h = E.hazards[r.incident];
  assert.equal(r.next === r.incident, seed % 2 === 0);
  E.act(r, 'baseline');
  E.act(r, 'cue', h.cue);
  E.act(r, 'tool', h.tool);
  E.act(r, 'seal');
  E.act(r, 'cross', E.hazards[r.next].tool);
  assert.equal(r.won, true);
  const p = E.make('verify', seed);
  const candidates = [];
  p.scrolls.forEach((scroll, j) => {
    const checks = scroll.map(([exp, truth], i) => {
      const [a, op, b, , n] = exp.split(' ');
      const valid = (op === '×' ? Number(a) * Number(b) : Number(a) - Number(b)) === Number(n);
      assert.equal(valid, truth);
      E.act(p, 'label', 2 * j + i + '/' + (valid ? 'valid' : 'invalid'));
      return valid;
    });
    if (checks.every(Boolean)) candidates.push(j);
    if (!checks[0]) changedQuantities.add(checks[1]);
  });
  assert.deepEqual(candidates, [p.good]);
  E.act(p, 'choose', String(1 - p.good));
  assert.equal(p.won, false);
  E.act(p, 'choose', String(candidates[0]));
  assert.equal(p.won, true);
}
assert.equal(conditions.size, 3);
assert.equal(changedQuantities.size, 2);
console.log(
  'PASS 160 seeds × 4 boards: exact rational solutions, backtracking, vote modes, conditional transfer and independent arithmetic grading. Both kinds of misleading scrolls covered.',
);
