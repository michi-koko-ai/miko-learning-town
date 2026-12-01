const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  E = require('../dist/post-duel');
function audit(record) {
  assert.equal(record.format, 'twin-moon/1');
  const g = E.replay(record.design, record.commands);
  assert.deepEqual(E.receipt(g, record.commands), record);
  assert.equal(g.won, true);
  assert.deepEqual(g.sets[0], g.sets[1]);
  assert.equal(g.sets[0].live.length, 0);
  assert.deepEqual(g.sets[1].seen, ['Moon.1']);
  assert.deepEqual(g.registers[0], g.registers[1]);
  assert.deepEqual(g.registers[0][0].vector, [2, 1]);
  assert.equal(g.registers[0][0].note, g.scanned);
  assert.equal(g.bell.live.length, 1);
  assert.equal(g.slips.filter((x) => x.status === 'queued').length, 1);
  return {
    design: g.flag,
    delivered: g.shots.filter((s) => s.landed === s.to).length,
    parcel: g.scanned,
    confirmed: g.bell.live[0].value,
    queued: g.slips.find((s) => s.status === 'queued').request,
  };
}
if (require.main === module) {
  if (!process.argv[2]) throw Error('Pass the downloaded postal replay JSON file');
  console.log(audit(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))));
}
module.exports = audit;
