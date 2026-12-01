const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  E = require('../dist/puppet-engine');
function check(book) {
  assert.equal(book.format, 'miko-puppet-arcade/1');
  const show = book.show;
  assert.equal(show.beats.length, 4);
  assert.ok(
    E.roles.every(
      (k) =>
        show.beats.every((beat) => E.moves.includes(beat[k])) &&
        show.beats.some((beat) => beat[k] !== 'hold'),
    ),
  );
  assert.deepEqual(
    book.booths.map((d) => d.desk),
    ['A', 'B'],
  );
  for (const desk of book.booths) {
    const key = E.key(show, desk);
    assert.equal(desk.status, 'verified');
    assert.equal(desk.approval.key, key);
    assert.equal(desk.approval.showId, show.id);
    assert.equal(desk.approval.action, 'seal');
    assert.equal(desk.effects, 1);
    assert.equal(desk.receipts.length, 1);
    assert.equal(desk.receipts[0].key, key);
    assert.deepEqual(desk.receipts[0].show, show);
    assert.equal(desk.attempts, desk.desk === 'A' ? 1 : 2);
    assert.ok(desk.inspections.some((i) => i.key === key && i.found));
    if (desk.desk === 'B')
      assert.ok(desk.inspections.some((i) => i.key === key && !i.found && i.attempts === 1));
  }
  for (const p of book.pulls) {
    const r = E.pull(E.shots[p.round], p.model, p.mode, p.transform);
    assert.deepEqual(r.at, p.at);
    assert.equal(r.grounded, p.grounded);
    assert.equal(r.executed, p.executed);
    if (p.verified) {
      assert.ok(p.grounded && p.executed);
      assert.equal(p.observed.pulled, E.shots[p.round].actor);
    }
  }
  return (
    show.id +
    ' · revision ' +
    show.version +
    ' · 4 beats · 2 separately verified booth copies · ' +
    book.pulls.length +
    ' recorded pointer attempts.'
  );
}
if (require.main === module) {
  try {
    if (!process.argv[2])
      throw Error('Usage: node examples/check-puppet-show.cjs miko-puppet-receipts.json');
    console.log(check(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = { check };
