(function () {
  const assert = require('node:assert/strict'),
    E = require('../dist/prism-engine.js'),
    eq = (x, y, eps = 1e-8) => assert.ok(Math.abs(x - y) < eps, `${x} differs from ${y}`);
  const cut = E.shards.map((x) => E.kiln(x, 1.4));
  assert.deepEqual(
    cut.map((x) => x.code),
    [-7, -4, 1, 6],
  );
  eq(cut.reduce((s, x) => s + x.error * x.error, 0) / 4, 0.0114);
  assert.equal(E.roundAway(-3.5), -4);
  assert.equal(E.roundAway(3.5), 4);
  const wide = E.calibrated(1.6, E.rays[0]),
    narrow = E.calibrated(1.4, [10, 0.1]);
  eq(wide.out, 2.445714285714);
  eq(narrow.out, 2.14);
  assert.ok(wide.weightError < narrow.weightError && wide.error > narrow.error);
  eq(E.calibrated(1.4, [0, 10]).error, 2);
  eq(E.channels(false).mse, 0.0125);
  eq(E.channels(true).mse, 0.000051020408);
  assert.deepEqual(E.channels(false).restored[0], [0, 0]);
  assert.deepEqual(E.mixed([1]), { main: 0, high: -9.75, sum: -9.75, target: -9.75 });
  eq(E.mixed([]).sum, -9);
  for (let a = -7; a <= 7; a++)
    for (let b = -7; b <= 7; b++) assert.deepEqual(E.unpackPair(E.packPair(a, b)), [a, b]);
  assert.equal(E.packPair(-4, 6), 0xc6);
  assert.equal(E.packPair(1, -7), 0x19);
  for (const group of [16, 32, 64])
    for (const pad of [false, true]) {
      const p = E.parcel(group, pad);
      assert.equal(p.total, p.bytes.length);
      assert.equal(p.payload, pad ? (Math.ceil(1000 / group) * group) / 2 : 500);
      assert.equal(p.labels, Math.ceil(1000 / group) * 2);
    }
  for (const [a, b, w, k, total] of [
    [6, 4, 1, 0, 1204],
    [24, 16, 1, 1, 1844],
    [10, 20, 0, 1, 2960],
  ])
    assert.equal(E.cache([a, b], w, k).total, total);
  for (const mode of ['wide', 'close']) {
    const rows = E.orders.map((_, i) => E.bell(i, mode));
    assert.deepEqual(
      rows.map((r) => r.success),
      mode === 'wide' ? [true, false, true] : [true, true, false],
    );
    assert.ok(rows.every((r) => r.schema));
    for (let i = 0; i < 3; i++) assert.ok(E.bell(i, 'full').success);
  }
  for (const bad of ['oops', 'null', '[]', '{"bell":4}', '{"bell":3,"other":1}']) {
    const e = E.operateBell(bad);
    assert.equal(e.schema, false);
    assert.equal(e.observed, null);
    assert.deepEqual(e.before, e.after);
  }
  const stuck = E.operateBell('{"bell":8}', 8);
  assert.equal(stuck.schema, true);
  assert.equal(stuck.observed, null);
  assert.deepEqual(stuck.before, stuck.after);
  assert.deepEqual(
    [0, 0.15, 0.5].map((t) => E.harborShift(t).effects),
    [2, 3, 2],
  );
  const shift = E.harborShift(0.15, 2);
  assert.deepEqual([shift.used, shift.chosen, shift.retries, shift.effects], [1, 4, 1, 4]);
  assert.equal(shift.calls[1].mode, 'full');
  assert.equal(shift.calls[2].retry.observed, 8);
  assert.equal(E.harborShift(0.15, 3).retries, 0);
  const colors = E.initial.map((i) => E.pigments[i]);
  for (const bits of [2, 4, 8]) {
    const p = E.encode(colors, bits);
    assert.equal(p.length, { 2: 23, 4: 41, 8: 77 }[bits]);
    const u = E.decode(p);
    assert.deepEqual(E.encode(u.colors, u.bits), p);
    for (let i = 0; i < 24; i++)
      for (let c = 0; c < 3; c++)
        assert.ok(Math.abs(colors[i][c] - u.colors[i][c]) <= Math.ceil(255 / (2 ** bits - 1) / 2));
    assert.throws(() => E.decode(p.slice(0, -1)));
    assert.throws(() => E.decode(Uint8Array.from([...p, 0])));
  }
  assert.deepEqual(
    Array.from(
      E.encode(
        Array.from({ length: 24 }, () => [0, 85, 170]),
        2,
      ).slice(5, 8),
    ),
    [0x18, 0x61, 0x86],
  );
  for (const [i, c] of E.commissions.entries()) {
    const design = colors.map((c) => c.slice());
    c.marks.forEach(([idx, p]) => (design[idx] = E.pigments[p]));
    assert.ok(E.inspectGlass(E.encode(design, [2, 4, 8][i]), i).pass);
    if (i) assert.ok(!E.inspectGlass(E.encode(design, [2, 2, 4][i]), i).pass);
  }
  console.log(
    'PASS numeric kiln, calibration shift, channel scales, mixed paths, all 225 signed pairs, parcel overhead, KV shelves and both bell policies.',
  );
  console.log(
    'PASS bit-level lantern fixture, all three sizes, invalid length handling, idempotent decode/repack and three commission tolerances.',
  );
})();
