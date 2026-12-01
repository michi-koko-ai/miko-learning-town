const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const E = require('../examples/karuta-engine.cjs'),
  book = require('../src/karuta/models.json');
const check = E.check(book);
assert.equal(check.nativeRows, 120);
const missing = { ...book.models['mixed-1'], checks: [] };
assert.throws(
  () => E.check({ ...book, models: { ...book.models, 'mixed-1': missing } }),
  /incomplete/,
);
assert.equal(book.cases.length, 96);
assert.equal(book.cases.filter((c) => c.held).length, 12);
assert.equal(new Set(book.cases.map((c) => c.row.join('/'))).size, 96);
const auditIndex = process.argv.indexOf('--audit');
const audit = auditIndex < 0 ? null : JSON.parse(fs.readFileSync(process.argv[auditIndex + 1]));
let maxScore = 0,
  maxAttention = 0,
  seen = 0;
for (const [id, m] of Object.entries(book.models)) {
  assert.equal(m.parameters, 1829);
  assert.equal(m.trainRows, 84);
  assert.equal(m.uniqueRows, m.mode === 'matching' ? 56 : 84);
  assert.deepEqual(
    m.checkpoints.map((x) => x.step),
    [0, 20, 160],
  );
  const other = book.models[(m.mode === 'matching' ? 'mixed' : 'matching') + '-' + m.seed];
  assert.deepEqual(m.checkpoints[0], other.checkpoints[0]);
  const scores = E.score(book, id);
  assert.deepEqual(scores.held, m.held);
  assert.deepEqual(scores.conflict, m.conflict);
  for (const [i, c] of book.cases.entries()) {
    const out = E.infer(book, id, c.row),
      expected = m.checkpoints.at(-1).targetProb[i];
    assert.ok(Math.abs(out.probs[book.vocab.indexOf(c.target)] - expected) < 1e-5);
    for (const [query, weights] of out.attention.entries()) {
      assert.ok(Math.abs(weights.reduce((s, n) => s + n, 0) - 1) < 1e-10);
      assert.ok(weights.slice(query + 1).every((v) => v === 0));
      if (audit)
        for (const [k, v] of weights.entries())
          maxAttention = Math.max(maxAttention, Math.abs(v - audit[id].attention[i][query][k]));
    }
    if (audit)
      for (const [j, v] of out.logits.entries())
        maxScore = Math.max(maxScore, Math.abs(v - audit[id].logits[i][j]));
    seen++;
  }
}
assert.equal(seen, 960);
assert.deepEqual(book.models['mixed-1'].held, [8, 12]);
const dull = E.play(book, E.hands[2], ['model', 'model']);
assert.equal(dull.observed, 'shut');
assert.equal(dull.reads, 1);
assert.equal(dull.outcome, null);
assert.equal(dull.trace[1].accepted, false);
const complete = E.play(book, E.hands[2], ['model', 'model', 'wait']);
assert.equal(complete.outcome, 'waited');
assert.equal(complete.reads, 1);
assert.throws(() => E.infer(book, 'matching-0', ['stray']), /Unknown token/);
assert.throws(() => E.infer(book, 'missing', ['move']), /Unknown training run/);
const notes = [
  'PASS ten equal-seed paired training runs, 960 input/model combinations with final training checkpoint parity, normalized causal weights, all 120 published native probes, one actual repeat proposal, one tool read and evidence-backed completion.',
];
if (audit) {
  assert.ok(maxScore < 0.001 && maxAttention < 0.0001);
  notes.push(
    'PASS full PyTorch CPU audit across 960 cases, 16,320 logits and 77,760 attention entries. Maximum absolute logit error ' +
      maxScore.toExponential(3) +
      ' and attention error ' +
      maxAttention.toExponential(3) +
      '.',
  );
}
console.log(notes.join('\n'));
if (process.argv.includes('--record') && audit)
  fs.writeFileSync(path.join(__dirname, 'karuta-native-verification.txt'), notes.join('\n') + '\n');
