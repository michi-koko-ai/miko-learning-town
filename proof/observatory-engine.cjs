const assert = require('node:assert/strict');
const E = require('../dist/trace-engine');
const base = E.observe();
assert.deepEqual([base.join, base.elapsed, base.sum, base.blocking], [90, 124, 264, 'catalog']);
assert.deepEqual([E.observe(60, 30).elapsed, E.observe(60, 30).blocking], [104, 'both']);
assert.deepEqual([E.observe(95).elapsed, E.observe(95).blocking], [139, 'weather']);
for (const weather of [30, 40, 60, 80, 95, 110]) {
  for (const retry of [20, 30, 50, 65]) {
    const run = E.observe(weather, retry);
    const finish = Math.max(weather, 30 + retry);
    assert.equal(run.elapsed, 44 + finish);
    assert.equal(run.sum, 74 + retry + weather + finish);
    assert.equal(new Set(run.spans.map((s) => s.spanId)).size, 10);
    assert.equal(new Set(run.spans.map((s) => s.traceId)).size, 1);
    for (const s of run.spans) {
      assert.match(s.spanId, /^[0-9a-f]{16}$/);
      assert.match(s.traceId, /^[0-9a-f]{32}$/);
      assert.ok(s.start >= 0 && s.end >= s.start && s.end <= run.elapsed);
      if (s.parentSpanId) assert.equal(s.parentSpanId, run.spans[0].spanId);
    }
    const gate = run.spans.find((s) => s.name === 'wait.all');
    assert.deepEqual(
      gate.links.map((l) => run.spans.find((s) => s.spanId === l.spanId).end).sort((a, b) => a - b),
      [10 + weather, 40 + retry].sort((a, b) => a - b),
    );
    assert.equal(gate.attributes['town.blocking'], true);
  }
}
const requests = E.batch();
const failure = base.spans.find((s) => s.status === 'Error'),
  neighbor = requests[2].spans[1];
assert.equal(neighbor.spanId, failure.spanId);
assert.notEqual(neighbor.traceId, failure.traceId);
assert.deepEqual(neighbor.links, [{ traceId: failure.traceId, spanId: failure.spanId }]);
assert.deepEqual(E.head(), ['T0', 'T2']);
for (const slots of [2, 5]) {
  for (const deadline of [140, 240]) {
    const exp = E.expose(slots, deadline);
    assert.equal(exp.rows.filter((r) => r.stored).length, slots);
    const recovered = exp.rows[1];
    assert.equal(recovered.rootMs, 124);
    assert.equal(recovered.rootStatus, 'OK');
    assert.equal(recovered.anyError, deadline === 240);
    assert.equal(recovered.seen, deadline === 240 ? 10 : 9);
    assert.equal(exp.rows[3].complete, slots === 5 && deadline === 240);
  }
}
assert.deepEqual(E.expose(5, 240).picked, ['T1', 'T3']);
const spans = E.otlp(['T1', 'T3']).resourceSpans[0].scopeSpans[0].spans;
assert.equal(spans.length, 12);
assert.equal(spans.filter((s) => s.status.code === 2).length, 1);
for (const s of spans) assert.ok(BigInt(s.endTimeUnixNano) > BigInt(s.startTimeUnixNano));
console.log(
  'PASS 24 timing combinations, trace membership and links, all four collector settings, and the two-trace OTLP export.',
);
