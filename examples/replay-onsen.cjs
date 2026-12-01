const fs = require('node:fs');
const assert = require('node:assert/strict');
const E = require('../dist/onsen-engine');
function verify(receipt) {
  assert.equal(receipt.format, 'miko-onsen/1');
  const s = E.replay(receipt.flag, receipt.commands);
  assert.deepEqual(E.receipt(s, receipt.commands), receipt);
  if (!s.won) throw Error('Unfinished duel');
  return {
    bath: E.data[s.bath].name,
    accepted: s.review,
    today: receipt.final.morning + receipt.final.evening,
    tomorrow: receipt.final.tomorrow,
    beats: s.tick,
  };
}
if (require.main === module) {
  if (!process.argv[2]) throw Error('Pass the downloaded replay JSON path');
  console.log(verify(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))));
}
module.exports = verify;
