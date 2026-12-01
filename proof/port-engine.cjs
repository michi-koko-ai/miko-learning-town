const assert = require('node:assert/strict');
const E = require('../dist/port-engine');
const verify = require('../examples/replay-cloudberry.cjs');
assert.equal(E.kv(8), 1024);
const festival = E.simulate({});
assert.deepEqual(
  festival.results.map((j) => j.tokens),
  [[2, 3.5, 4.5, 5.5, 6.5], [4, 5.5, 6.5, 7.5, 8.5], [8]],
);
assert.equal(festival.results[2].transfer, null);
assert.equal(festival.results[2].tpot, null);
assert.equal(E.qualified(festival), 3);
assert.equal(E.qualified(E.simulate({ layout: 'local' })), 2);
assert.deepEqual(E.delay(E.simulate({ pattern: 'queue' }).results[1]), {
  queue: 7,
  payload: 0.25,
  decodeWait: 0.75,
  decodeStep: 1,
  total: 9,
});
assert.equal(E.sweep({ layout: 'split' }).perGPU, 187.5);
assert.equal(E.sweep({ layout: 'local', target: 1 }).best, 250);
assert.equal(E.sweep({ layout: 'split', target: 1, ttft: 1 }).best, 0);
let runs = 0,
  flights = 0;
for (const i of [0, 1, 2])
  for (const w of [0, 1, 2])
    for (const k of [0, 1, 2])
      for (const p of [0, 1]) {
        const config = [i, w, k, p],
          commands = [];
        let state = E.startRally();
        assert.deepEqual(E.decodeFlag(E.flag(config)), config);
        for (let leg = 0; leg < 3; leg++) {
          const shift = E.rallyShift(config, leg);
          for (const run of shift.runs) {
            runs++;
            for (const track of run.tracks) {
              const spans = run.segments.filter((s) => s.resource === track);
              assert.ok(
                spans.every((s, i) => s.end > s.start && (!i || s.start >= spans[i - 1].end)),
              );
            }
            for (const j of run.results) {
              assert.equal(j.tokens.length, j.output);
              assert.ok(j.ttft >= 0 && j.itls.every((x) => x > 0));
              if (run.layout === 'split' && j.output > 1) {
                assert.equal(j.transfer.enqueue, j.tokens[0]);
                assert.ok(j.history[1].start >= j.transfer.end);
                const d = E.delay(j);
                assert.equal(d.total, d.queue + d.payload + d.decodeWait + d.decodeStep);
              }
            }
          }
          const choose = shift.scores[1] >= shift.scores[0] ? 1 : 0;
          const cmd = choose ? 0 : 2;
          commands.push(cmd);
          state = E.rallyMove(config, state, cmd).state;
          const run = shift.runs[choose],
            lanes = choose ? ['P', 'Link', 'D'] : ['G0', 'Cable idle', 'G1'];
          for (const buoy of E.buoys(run)) {
            const n = lanes.indexOf(buoy.resource);
            commands.push(n);
            state = E.rallyMove(config, state, n).state;
          }
        }
        const packet = verify(E.replay(config, commands));
        assert.deepEqual(packet.state, state);
        assert.equal(packet.events.filter((x) => x.action === 'beacon').length, 9);
        assert.equal(state.landed, true);
        assert.equal(state.hearts, 3);
        flights++;
      }
const hurt = E.replay(E.defaultFlag, [2, 2, 2]);
assert.equal(hurt.state.hearts, 0);
assert.throws(() => E.replay(E.defaultFlag, [2, 2, 2, 0]));
assert.equal(E.replay(E.defaultFlag, [2, 2, 2, 'refit']).state.repairs, 1);
assert.equal(E.decodeFlag('b1-9990'), null);
assert.throws(() => verify({ ...hurt, events: [] }));
console.log(
  'PASS ' +
    flights +
    ' weather flags, ' +
    runs +
    ' worker schedules, exact first-token clocks, FIFO delays, SLO sweeps, one-token shutdown, nine traced beacons, repairs and tamper detection.',
);
