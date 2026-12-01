const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  E = require('../dist/flight-engine.js');
if (!process.argv[2]) throw Error('Supply the JSON replay from a completed willow airshow race.');
const saved = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')),
  course = E.readCode(saved.course);
assert.equal(saved.format, 'firefly-flight-v1');
assert.ok(
  Array.isArray(saved.moves) &&
    saved.moves.length >= 1 &&
    saved.moves.length <= 6 &&
    saved.moves.every((a) => E.directions.includes(a)),
);
const replay = E.ledger(course.gusts, course.policy, saved.moves);
assert.ok(replay.player.finished);
assert.deepEqual(saved, replay);
console.log(
  'Verified ' +
    replay.player.rows.length +
    ' player wingbeats, ' +
    replay.ghost.rows.length +
    ' ghost wingbeats, and the instructor’s independent flight.',
);
