const assert = require('node:assert/strict'),
  { spawnSync } = require('node:child_process');
const E = require('../examples/orchard-relay.cjs'),
  B = require('../src/relay/trails.json');
const times = [
  [2, 3, 5],
  [2, 12, 14],
  [4, 18, 11],
  [2, 9, 11],
  [4, 15, 17],
];
const winners = ['workflow', 'solo', 'team', 'solo', 'none'];
for (const [i, c] of B.contracts.entries()) {
  const m = B.maps[c.map],
    results = E.crews.map((crew) => {
      const s = E.begin(m.manifest, crew, c.width, 'test-' + i + '-' + crew, c.slots);
      E.finish(s, m.world);
      const score = E.score(s, m.expected, c);
      assert.equal(s.calls, s.received.length);
      assert.equal(new Set(s.received).size, s.calls);
      assert.ok(s.log.every((x) => x.request.id === x.reply.id));
      return score;
    });
  assert.deepEqual(
    results.map((r) => r.ticks),
    times[i],
  );
  assert.equal(E.crews[results.findIndex((s) => s.pass)] || 'none', winners[i]);
}
const m = B.maps.groves,
  s = E.begin(m.manifest, 'team', 2, 'frozen');
E.issue(s, m.world);
assert.equal(s.calls, 4);
const first = s.mail[0],
  request = s.pending.find((x) => x.request.id === first.id);
assert.notEqual(s.pending[0].request.id, first.id);
assert.equal(E.receive(s, { ...first, result: { ...first.result, at: 'wrong gate' } }), 'invalid');
assert.equal(E.receive(s, first), 'applied');
assert.equal(E.receive(s, first), 'duplicate');
assert.equal(E.receive(s, { ...first, id: 'old/4' }), 'unknown');
const snapshot = E.checkpoint(s);
assert.throws(() => E.restore(snapshot, 'wrong'));
const child = spawnSync(
  process.execPath,
  [
    '-e',
    'const E=require(process.argv[1]);const s=E.restore(require("node:fs").readFileSync(0,"utf8"),"frozen");const m=require(process.argv[2]).maps.groves;console.log(JSON.stringify(E.finish(s,m.world)))',
    require.resolve('../examples/orchard-relay.cjs'),
    require.resolve('../src/relay/trails.json'),
  ],
  { input: snapshot, encoding: 'utf8' },
);
assert.equal(child.status, 0, child.stderr);
const done = JSON.parse(child.stdout);
assert.equal(done.calls, 12);
assert.equal(done.log.filter((x) => x.request.id === request.request.id).length, 1);
assert.deepEqual(done, E.finish(s, m.world));
assert.equal(E.server(m.world, { jsonrpc: '2.0', method: 'bad', id: 'r0' }).error.code, -32601);
console.log(
  'PASS Five contracts, fifteen architecture runs, independently expected seals and timing, reversed batches, stale and duplicate replies, exact request matching and cross-process checkpoint recovery.',
);
