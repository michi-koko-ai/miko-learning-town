const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const E = require('../dist/jelly-engine');
const allowed = [
  '{"key":"A"}',
  '{"key":"B"}',
  '{"key":"A","glow":true}',
  '{"key":"B","glow":true}',
];
const reached = new Set();
function walk(ids, s) {
  const a = E.press(ids);
  for (const [i, p] of E.pieces.entries()) {
    const ok = allowed.some((x) => x.startsWith(s + p));
    assert.equal(a.live.includes(i), ok);
    if (ok) walk([...ids, i], s + p);
    else assert.ok(E.press([...ids, i]).bad);
  }
  assert.equal(a.live.includes('end'), allowed.includes(s));
  if (allowed.includes(s)) {
    reached.add(s);
    assert.ok(E.press([...ids, 'end']).sealed);
    assert.ok(E.press([...ids, 'end', 'end']).bad);
  }
}
walk([], '');
assert.equal(reached.size, 4);
assert.deepEqual(E.press([0, 1]).live, [3, 4]);
assert.equal(E.press([7, 8, 1, 3]).surface, E.press([0, 5]).surface);
let rings = 0;
function strips(ids, s) {
  const openings = s.match(/^\[*/)[0].length;
  const accepted = s === '['.repeat(openings) + '"cat"' + ']'.repeat(openings);
  for (const bound of [1, Infinity])
    assert.equal(
      E.scan([...ids, 'end'], bound).status === 'accepted',
      accepted && openings <= bound,
    );
  rings++;
  if (ids.length < 4) E.ringPieces.forEach((p, i) => strips([...ids, i], s + p));
}
strips([], '');
assert.equal(E.scan([3, 2, 1, 'end']).depth, 1);
assert.equal(E.scan([...Array(128).fill(3), 2, ...Array(128).fill(4), 'end']).peak, 256);
assert.equal(E.scan([5, 'end', 0]).status, 'reject');
const schema = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../dist/jelly-key-contract.json'), 'utf8'),
);
assert.deepEqual(E.schema, schema);
const d = E.ledger();
const packet = (body) => ({ kind: 'tool_call', body: JSON.stringify(body) });
assert.deepEqual(
  E.cases.map((p) => E.gates(p, d).stop),
  [0, 0, 1, 1, 2, 2],
);
for (const show of ['moon', 'sun', 'rain', null])
  for (const seats of [1, 2, 4, 5, 2.5, '2'])
    for (const vip of [true, false, 'false']) {
      const a = { show, seats, vip };
      const valid =
        ['moon', 'sun'].includes(show) && [1, 2, 4].includes(seats) && typeof vip === 'boolean';
      assert.equal(!E.checkShape(a), valid);
    }
for (const a of [
  undefined,
  null,
  {},
  [],
  1,
  true,
  { ...E.order(), x: 1 },
  { show: 'moon', seats: 1 },
])
  assert.ok(E.checkShape(a));
for (const [i, p] of [...E.cases, { kind: 'tool_call', body: '{' }].entries())
  assert.ok(['INVALID', 'CONFLICT'].includes(E.commit(d, 'test-' + i, p).status));
assert.equal(d.stock.moon, 3);
assert.equal(d.receipts.length, 0);
const pair = packet(E.order()),
  one = packet(E.order('moon', 1));
assert.equal(E.gates(pair, d).stop, 3);
d.stock.moon -= 2;
assert.equal(E.commit(d, 'pair', pair).status, 'CONFLICT');
assert.equal(E.commit(d, 'pair', one).status, 'KEY_MISMATCH');
assert.equal(E.commit(d, 'single', one, true).status, 'TRY_AGAIN');
assert.equal(d.stock.moon, 1);
assert.equal(d.receipts.length, 0);
const first = E.commit(d, 'single', one);
assert.equal(first.status, 'COMMITTED');
assert.equal(d.stock.moon, 0);
for (let i = 0; i < 3; i++) {
  const replay = E.commit(d, 'single', one);
  assert.equal(replay.status, 'REPLAY');
  assert.deepEqual(replay.receipt, first.receipt);
}
assert.equal(E.commit(d, 'single', pair).status, 'KEY_MISMATCH');
assert.equal(d.receipts.length, 1);
console.log(
  'PASS all tokenizations of four molds, ' +
    rings +
    ' bounded strips against an independent nesting oracle, depth 256, schema parity, six rejected packets and one committed receipt across retries.',
);
