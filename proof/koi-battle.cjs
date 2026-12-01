const assert = require('node:assert/strict'),
  G = require('../dist/koi-battle.js');
const routes = {
  ripple: ['E9', 'AF', '89', 'joined'],
  tails: ['fc_7', 'fc_9', 'fc_9', 'fc_7', 'fc_9', 'fc_7', 'seal'],
  kiln: ['cancel', 'catch', 'fresh'],
  dragon: ['finish', 'call_gold', 'apply', 'reuse', 'one'],
};
for (const [floor, route] of Object.entries(routes)) {
  const s = G.init(floor, true);
  const initial = G.hand(s),
    bad = initial.options.find((c) => c.id !== route[0]);
  assert.ok(G.act(s, 'ward'));
  assert.ok(G.act(s, bad.id));
  assert.equal(s.hearts, 3);
  assert.ok(!s.ward);
  assert.ok(!G.act(s, 'unavailable'));
  assert.equal(s.turn, 0);
  route.forEach((id) => assert.ok(G.act(s, id)));
  assert.equal(s.turn, G.steps[floor]);
  assert.deepEqual(G.hand(s).options, []);
  if (floor === 'dragon') {
    assert.equal(s.ledger.size, 1);
    assert.equal(s.result.applied, false);
    assert.equal(s.result.call_id, 'echo_gold');
  }
  if (floor === 'tails') assert.equal(s.run.ready()[1].arguments.color, 'amber');
  if (floor === 'kiln') assert.equal(s.old.late.length, 1);
  const knocked = G.init(floor);
  for (let i = 0; i < 3; i++) G.act(knocked, bad.id);
  assert.equal(knocked.hearts, 0);
  assert.ok(!G.act(knocked, route[0]));
}
console.log(
  'PASS four ordered spirit fights, nineteen seals, charm defense, wrong actions, defeat, earned effects and replay.',
);
module.exports = routes;
