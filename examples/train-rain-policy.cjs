// Run from the repository root with Node.js 18+: node examples/train-rain-policy.cjs
const dojo = require('../dist/dojo-policy.js');
const assert = require('node:assert/strict');
for (const [name, cards] of [
  ['First lesson', dojo.schoolCards],
  ['Corrected lesson', [...dojo.schoolCards, dojo.repairCard]],
]) {
  const model = dojo.fit(cards);
  console.log(name, '• split on', model.feature);
  console.table(model.scores);
  const scores = dojo.evaluate(model);
  console.log(
    'Held-out board and charm pairs:',
    scores.filter((x) => x.correct).length,
    '/',
    scores.length,
  );
  for (const i of [0, 1]) {
    const guest = dojo.guest(i);
    for (let step = 0; step < 2 && !guest.crossing; step++) {
      const action = dojo.propose(model, { board: guest.board, charm: guest.charm });
      const result = dojo.execute(guest, action);
      console.log(guest.name, action, '→', result.kind, result.detail);
      if (result.kind === 'denied') break;
    }
    if (cards.length === 4) assert.equal(guest.crossing, dojo.guide[guest.river]);
  }
}
