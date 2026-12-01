const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  E = require('../dist/clue-engine.js');
function verify(data) {
  const replay = E.replay(data.config, data.actions);
  assert.deepEqual(
    replay,
    data,
    'The walk, rank ledger or filing state differs from the supplied record.',
  );
  return replay;
}
if (require.main === module) {
  try {
    if (!process.argv[2])
      throw Error('Usage: node examples/replay-clue-map.cjs miko-clue-expedition.json');
    const d = verify(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
    console.log(
      'Verified ' +
        d.state.steps +
        ' walked tiles, ' +
        d.state.read.length +
        ' opened folios and ' +
        (d.state.delivered ? 'a filed case.' : 'an unfinished expedition.'),
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = verify;
