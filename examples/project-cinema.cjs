// Replay the exported fictional studio operations. The projector only reads its local JSON input.
const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  cinema = require('../dist/cinema-engine');
function projectFile(path) {
  const reel = JSON.parse(fs.readFileSync(path, 'utf8'));
  assert.equal(reel.format, 'miko-cinema-reel-v1');
  const studio = cinema.project(reel.events);
  assert.deepEqual(
    studio,
    reel.projection,
    'Recorded operations disagree with the supplied final projection',
  );
  const final = cinema.audit(studio, reel.winner);
  assert.ok(final.ok, 'Winning ticket must still match its passing preview');
  return {
    winner: reel.winner,
    layout: final.file,
    receipt: final.receipt.id,
    threads: Object.keys(studio.threads).length,
    receipts: studio.receipts.length,
  };
}
if (require.main === module) {
  if (process.argv.length !== 3) {
    console.error('Usage: node examples/project-cinema.cjs miko-cinema-reel.json');
    process.exitCode = 2;
  } else {
    try {
      console.log(JSON.stringify(projectFile(process.argv[2]), null, 2));
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
module.exports = { projectFile };
