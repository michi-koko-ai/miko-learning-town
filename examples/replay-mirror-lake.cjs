const fs = require('node:fs'),
  { replay } = require('../dist/lake-game.js');
if (require.main === module) {
  try {
    const tape = replay(JSON.parse(fs.readFileSync(process.argv[2] || 0, 'utf8')));
    console.log(
      'Verified ' +
        tape.relic +
        ' · tide ' +
        tape.seed +
        ' · ' +
        tape.receipts.length +
        ' crossings · ' +
        tape.effects +
        ' festival effects.',
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = replay;
