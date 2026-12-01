const assert = require('node:assert/strict');
const B = require('../src/moonvault/native.json'),
  E = require('../dist/moonvault-engine.js');
(async () => {
  const winners = [];
  for (const [id, c] of Object.entries(B.candidates)) {
    await E.identify(c, B.parent);
    for (const [suite, r] of Object.entries(c.receipts)) {
      assert.equal(r.suiteSha, await E.sha(JSON.stringify(B.suites[suite])));
      assert.equal(r.revision, c.revision);
      assert.equal(
        E.admissible(B, id, { ...r, id, suite }, suite),
        r.results.every((x) => x.pass),
      );
    }
    if (Object.values(c.receipts).every(E.full)) winners.push(id);
    let active = id;
    for (let n = 0; n < 4; n++) {
      const results = B.candidates[active].receipts.shelves.results,
        fail = results.find((x) => !x.pass);
      if (!fail) break;
      const lesson = B.suites.shelves.find((x) => x.id === fail.id).lesson,
        next = E.proposal(active, lesson);
      assert.ok(E.permits(active, next));
      active = next;
    }
    assert.equal(active, 'shelf-keep-sequence');
  }
  assert.deepEqual(winners, ['shelf-keep-sequence']);
  const good = B.candidates[winners[0]],
    old = B.candidates['shelf-skip-arrival'];
  assert.equal(
    E.admissible(B, good.id, { ...old.receipts.gate, id: old.id, suite: 'gate' }, 'gate'),
    false,
  );
  for (const damaged of [
    { ...good, source: good.source + ' ' },
    { ...good, tree: old.tree },
    { ...good, commitText: old.commitText },
  ])
    await assert.rejects(E.identify(damaged, B.parent));
  console.log(
    'PASS Rebuilt 12 source/blob/tree/commit chains and 36 suite bindings, rejected stale and altered evidence, and converged from every fixture using observed failed cases.',
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
