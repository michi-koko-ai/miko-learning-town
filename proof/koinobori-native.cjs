const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const loom = require('../dist/koinobori-loom');
const fixture = require('../src/koinobori/rules.json');
const script = path.join(root, 'dist/examples/koinobori_tailor.py');
const python = process.env.KOI_PYTHON || 'python3';
assert.deepEqual(
  fs.readFileSync(script),
  fs.readFileSync(path.join(root, 'examples/koinobori_tailor.py')),
);
const run = (flag) =>
  JSON.parse(execFileSync(python, [script, flag], { encoding: 'utf8', maxBuffer: 2e6 }));
assert.deepEqual(run('--rules'), fixture);
const oracle = run('--oracle');
let checked = 0;
for (const [name, rows] of Object.entries(oracle.native)) {
  for (const [key, reference] of Object.entries(rows)) {
    const actual = loom.measure(fixture, name, key);
    assert.deepEqual(
      actual.tokens.map((t) => t.id),
      reference.ids,
      key,
    );
    assert.deepEqual(
      actual.tokens.map((t) => t.hex),
      reference.bytes,
      key,
    );
    assert.equal(Buffer.from(reference.bytes.join(''), 'hex').toString('utf8'), actual.text);
    checked++;
  }
}
const seams = [];
for (let i = 0; i < 3; i++) seams.push(loom.train(fixture.corpus, seams).choices[0].key.split('/'));
assert.deepEqual(
  seams.map(([a, b]) => loom.readable(a + b)),
  oracle.toy.learned,
);
const toy = loom.train(fixture.corpus, seams);
assert.deepEqual(
  loom.mergeByRank(loom.asHex('koikoko'), toy.ranks).map((t) => t.id),
  oracle.toy.heldOut,
);
for (const [name, values] of Object.entries({
  cl100k_base: [89, 76, 7],
  o200k_base: [74, 67, 6],
})) {
  const load = (kind) => loom.dispatch(fixture, name, { note: false, call: true, kind });
  assert.equal(load('full').input, values[0]);
  assert.equal(load('compact').input, values[1]);
  assert.equal(loom.measure(fixture, name, 'answer').tokens.length, values[2]);
  assert.equal(load('wrong').reason, 'pair');
  assert.equal(load('count').reason, 'evidence');
  assert.equal(load('none').reason, 'absent');
  assert.equal(
    loom.dispatch(fixture, name, { note: false, call: false, kind: 'compact' }).reason,
    'pair',
  );
}
const catGold = oracle.native.o200k_base['sign:0'].ids;
assert.deepEqual(catGold, [48091]);
assert.equal(Buffer.from(fixture.receiving[48091], 'hex').toString(), 'Levels');
assert.ok(oracle.native.o200k_base['sign:3'].ids.includes(128194));
assert.equal(fixture.receiving[128194], null);
for (const key of ['sign:0', 'sign:3']) {
  const indigo = oracle.native.cl100k_base[key];
  assert.deepEqual(
    indigo.ids.map((id) => fixture.receiving[id]),
    indigo.bytes,
  );
}
console.log(
  'PASS The borrowed loom decoded gold ID 48091 as Levels and rejected ID 128194. Both repaired ID strips reconstructed the original signs in the receiving vocabulary.',
);
console.log(
  'PASS Browser BPE matches native tiktoken byte for byte and ID for ID for all ' +
    checked +
    ' native-line/encoding combinations. Both native rulebooks regenerated exactly.',
);
console.log(
  'PASS tiktoken’s teaching trainer and the browser learned the same three merges and encoded the held-out word with IDs 257 and 258. Both bridge boats preserved source and call integrity.',
);
