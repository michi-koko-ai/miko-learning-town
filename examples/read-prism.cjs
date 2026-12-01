const fs = require('node:fs');
const assert = require('node:assert/strict');
const E = require('../dist/prism-engine.js');
if (!process.argv[2])
  throw Error(
    'Supply a .glow lantern, the .bin weights parcel, or the .json bell receipts from Prism Glassworks.',
  );
const path = process.argv[2],
  bytes = fs.readFileSync(path);
if (path.endsWith('.glow')) {
  const g = E.decode(bytes);
  assert.deepEqual(Buffer.from(E.encode(g.colors, g.bits)), bytes);
  console.log(
    g.colors.length +
      ' panes, ' +
      g.bits +
      ' bits per RGB channel, ' +
      g.payload +
      ' payload bytes and a 5-byte header.',
  );
} else if (path.endsWith('.bin')) {
  assert.equal(bytes.length, 564);
  for (let i = 0; i < 1000; i++) {
    const n = (i % 2 ? bytes[i >> 1] : bytes[i >> 1] >> 4) & 15,
      code = n >= 8 ? n - 16 : n;
    const scaleBits = bytes.readUInt16LE(500 + 2 * Math.floor(i / 32));
    assert.ok([0x3400, 0x3800].includes(scaleBits));
    const scale = scaleBits === 0x3400 ? 0.25 : 0.5;
    assert.equal(code * scale, E.parcelValues[i]);
  }
  console.log('Decoded all 1,000 weights using 32 little-endian FP16 scale records.');
} else {
  const log = JSON.parse(bytes);
  assert.equal(log.schema, 'prism-bells-v1');
  assert.ok(['wide', 'close'].includes(log.mode));
  assert.ok([0, 1, 2].includes(log.rescue));
  const original = E.orders.map((_, i) => E.bell(i, log.mode)),
    replay = E.orders.map((_, i) => E.bell(i, i === log.rescue ? 'full' : log.mode));
  assert.deepEqual(log.baseline, original);
  assert.deepEqual(log.replay, replay);
  assert.ok(replay.every((r) => r.success));
  if (log.harbor?.first) {
    assert.deepEqual(log.harbor.first, E.harborShift(log.harbor.first.threshold));
    if (log.harbor.result)
      assert.deepEqual(log.harbor.result, E.harborShift(log.harbor.threshold, log.harbor.service));
    console.log('Verified the frozen harbor rule and its effect receipts.');
  }
  console.log('Verified 3 original calls and 3 repaired deliveries using one full-precision call.');
}
