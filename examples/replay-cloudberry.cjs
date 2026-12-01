const fs = require('node:fs');
const assert = require('node:assert/strict');
const engine = require('../dist/port-engine.js');
function verify(packet) {
  const config = engine.decodeFlag(packet.flag);
  assert.ok(config, 'Unknown weather flag');
  const replay = engine.replay(config, packet.commands);
  assert.deepEqual(packet, replay, 'Flight ledger differs from the deterministic replay');
  return replay;
}
if (require.main === module) {
  const packet = verify(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
  console.log(
    packet.flag,
    '·',
    packet.state.cleared,
    'convoys delivered ·',
    packet.state.landed ? 'Sunrise Compass earned' : 'in flight',
  );
}
module.exports = verify;
