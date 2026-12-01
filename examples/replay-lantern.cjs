const assert = require('node:assert/strict');
const fs = require('node:fs');
const E = require('../dist/lantern-engine.js');
function verify(packet) {
  const config = E.decodeFlag(packet.flag);
  assert.ok(config, 'Unknown festival flag');
  const result = E.replay(config, packet.commands);
  assert.deepEqual(result, packet, 'Replay differs from the recorded festival');
  return result;
}
if (require.main === module) {
  const p = verify(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
  console.log(
    p.flag,
    '·',
    p.claims.length,
    'shrines ·',
    p.final.won ? 'Foxfire Bell earned' : 'still exploring',
  );
}
module.exports = verify;
