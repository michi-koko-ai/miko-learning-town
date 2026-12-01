const E = require('../dist/dome-duel'),
  B = require('../dist/dome-belief'),
  audit = require('../examples/replay-dome.cjs'),
  assert = require('node:assert/strict');
function turns(g, branch, action) {
  const old = g.mirrors[branch];
  let best = null;
  for (let bits = 0; bits < 8; bits++) {
    const m = old.map((v, i) => (bits & (1 << i) ? (v === '/' ? '\\' : '/') : v)),
      copy = { ...g, mirrors: { ...g.mirrors, [branch]: m } };
    if (E.trace(copy, branch).action === action) {
      const cs = old.map((v, i) => (m[i] === v ? null : 'turn:' + i)).filter(Boolean);
      if (!best || cs.length < best.length) best = cs;
    }
  }
  assert.ok(best);
  return best;
}
function solve(flag, rough) {
  const g = E.initial(flag),
    commands = [],
    act = (k) => {
      commands.push(k);
      E.apply(g, k);
    },
    wire = (b, a) => {
      act('view:' + b);
      for (const k of turns(g, b, a)) act(k);
      act('trace');
      assert.equal(E.trace(g, b).action, a);
    };
  if (rough) {
    act('bypass');
    wire('bypass', 'Moon');
    for (let i = 0; i < 3; i++) act('lock');
    assert.equal(g.hearts, 0);
    assert.equal(g.first, null);
    act('milk');
    act('listen');
  }
  wire('high', 'Moon');
  wire('low', 'Star');
  act('lock');
  assert.equal(g.phase, 'focus');
  const locked = JSON.stringify(g.clearPlan);
  act('turn:0');
  assert.equal(JSON.stringify(g.clearPlan), locked);
  if (rough) {
    act('focus:3/5');
    assert.equal(g.phase, 'focus');
  }
  act('focus:' + B.show(B.evidence(E.prior, B.clear, g.first.sound).moon));
  assert.ok(g.beam);
  while (g.beam) act('step');
  const firstBelief = B.show(g.belief.moon);
  while (g.phase === 'echo') {
    const item = g.carousel.filter((e) => !g.sorted.includes(e.delivery))[g.selected],
      bin = item.sound === 'timeout' ? 'error' : item.sample === 'obs-17' ? 'repeat' : 'fresh';
    if (rough && bin === 'repeat') {
      const before = JSON.stringify(g.belief);
      act('file:fresh');
      assert.equal(JSON.stringify(g.belief), before);
    }
    act('file:' + bin);
  }
  assert.ok(g.belief.samples.length === 2 && B.show(g.belief.moon) !== firstBelief);
  act('price:9/10');
  assert.equal(g.phase, 'fog');
  if (rough) {
    act('lock');
    assert.equal(g.phase, 'fog');
    if (!g.hearts) act('milk');
  }
  act('bypass');
  wire('bypass', 'Moon');
  act('lock');
  while (g.beam) act('step');
  assert.equal(g.won, true);
  const receipt = E.receipt(g, commands);
  audit(receipt);
  return receipt;
}
if (require.main === module) {
  for (let l = 0; l < 3; l++)
    for (let t = 0; t < 2; t++)
      for (let i = 0; i < 3; i++) {
        const flag = E.flagFor(l, t, i);
        for (const b of E.names) {
          const s = E.initial(flag);
          for (const target of ['Moon', 'Star', null]) turns(s, b, target);
        }
        solve(flag, false);
        solve(flag, true);
      }
  const r = solve('b1-112', false);
  r.fogPlan.net = [10, 1];
  assert.throws(() => audit(r));
  assert.throws(() => E.initial('b1-973'));
  console.log(
    'PASS 18 chart designs, 36 complete optical duels, both branch paths, off-table rays, locked policies, unlucky outcomes, duplicate exposure decisions, fog revaluation, heart recovery, and exact replay integrity.',
  );
}
module.exports = { turns, solve };
