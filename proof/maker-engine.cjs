const assert = require('node:assert/strict');
const E = require('../dist/maker-engine.js')();
const intended = {
  sorter: { ordinary: 'wrap', fragile: 'ask', unknown: 'hold' },
  repair: { sense: 'read', adjust: 'turn', listen: 'test', report: 'finish', limit: '8' },
  relay: { thread: 'original', key: 'parcel', printer: 'reuse' },
};
let total = 0;
for (const id of Object.keys(intended)) {
  function all(part, entries) {
    if (entries.length) {
      const [[port, options], ...rest] = entries;
      for (const v of options) all({ ...part, [port]: v }, rest);
      return;
    }
    total++;
    const runs = E.fixtures[id].map((_, i) => E.run(id, part, i));
    assert.ok(runs.every((r) => r.done));
    const solved = Object.keys(part).every((k) => part[k] === intended[id][k]);
    assert.equal(
      runs.every((r) => r.passed),
      solved,
      JSON.stringify({ id, part }),
    );
  }
  all({}, Object.entries(E.sockets[id]));
}
const relay = E.start('relay', 1);
while (!relay.paused) E.step(relay, intended.relay);
assert.equal(relay.effects.length, 2);
assert.equal(relay.reply, null);
const saved = JSON.parse(JSON.stringify(relay));
E.resume(saved, intended.relay);
while (!saved.done) E.step(saved, intended.relay);
assert.ok(saved.passed);
assert.deepEqual(saved.effects, relay.effects);
assert.equal(E.run('repair', intended.repair, 2).turn, 6);
console.log(
  'PASS Exhaustively checked ' +
    total +
    ' wirings across nine cases; read/test and approval contracts, collision and duplicate receipt failures, bounded loops, and replay from a serialized checkpoint.',
);
module.exports = intended;
