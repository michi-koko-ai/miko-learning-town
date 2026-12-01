const PrismEngine = (function () {
  const shards = [-1.6, -0.74, 0.16, 1.22],
    roundAway = (x) => Math.sign(x) * Math.floor(Math.abs(x) + 0.5 + 1e-12);
  function kiln(x, a, Q = 7) {
    if (!Number.isFinite(x) || !(a > 0) || !Number.isInteger(Q) || Q < 1)
      throw Error('Invalid pane scale');
    const step = a / Q,
      clipped = Math.max(-a, Math.min(a, x)),
      code = roundAway(clipped / step) || 0,
      value = code * step;
    return { input: x, step, clipped, code, value, error: value - x };
  }
  const weights = [0.2, 1.6],
    rays = [
      [10, 0.1],
      [0, 10],
    ],
    dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0),
    sse = (a, b) => a.reduce((t, x, i) => t + (x - b[i]) ** 2, 0);
  function calibrated(a, ray) {
    const w = weights.map((x) => kiln(x, a).value),
      expected = dot(weights, ray),
      out = dot(w, ray);
    return { w, expected, out, weightError: sse(weights, w), error: Math.abs(out - expected) };
  }
  function channels(perRow) {
    const rows = [
        [0.1, 0.2],
        [4, 7],
      ],
      scales = perRow ? [0.2, 7] : [7, 7],
      pieces = rows.map((row, i) => row.map((x) => kiln(x, scales[i]))),
      restored = pieces.map((row) => row.map((p) => p.value));
    return { pieces, restored, mse: sse(rows.flat(), restored.flat()) / 4, scales: perRow ? 2 : 1 };
  }
  const features = [0.5, 6.5, -0.25],
    outlierW = [2, -1.5, 4];
  function mixed(side) {
    let main = 0,
      high = 0;
    features.forEach((x, i) => {
      if (side.includes(i)) high += x * outlierW[i];
      else main += kiln(x, 6, 24).value * outlierW[i];
    });
    return { main, high, sum: main + high, target: dot(features, outlierW) };
  }
  const nibble = (n) => n & 15;
  function packPair(a, b) {
    if (![a, b].every((n) => Number.isInteger(n) && n >= -7 && n <= 7))
      throw Error('Code outside toy range');
    return nibble(a) * 16 + nibble(b);
  }
  function unpackPair(byte) {
    const signed = (n) => (n >= 8 ? n - 16 : n);
    return [signed(byte >> 4), signed(byte & 15)];
  }
  const parcelValues = Array.from(
    { length: 1000 },
    (_, i) => ((i % 15) - 7) * (Math.floor(i / 32) % 2 ? 0.5 : 0.25),
  );
  function parcel(group, padded) {
    if (![16, 32, 64].includes(group)) throw Error('Unknown group');
    const groups = Math.ceil(parcelValues.length / group),
      slots = padded ? groups * group : parcelValues.length,
      payload = slots / 2,
      bytes = new Uint8Array(payload + groups * 2),
      view = new DataView(bytes.buffer);
    for (let j = 0; j < groups; j++) {
      const start = j * group,
        values = parcelValues.slice(start, start + group),
        scale = Math.max(...values.map(Math.abs)) > 1.75 ? 0.5 : 0.25;
      view.setUint16(payload + j * 2, scale === 0.5 ? 0x3800 : 0x3400, true);
      for (let i = 0; i < values.length; i += 2) {
        const q = (x) => kiln(x, scale * 7).code;
        bytes[(start + i) / 2] = packPair(q(values[i]), q(values[i + 1] || 0));
      }
    }
    return { group, padded, groups, payload, labels: groups * 2, total: bytes.length, bytes };
  }
  function cache(slots, compactWeights, compactCache) {
    const n = slots.reduce((a, b) => a + b, 0),
      scalars = n * 2 * 2 * 4 * 2,
      weight = compactWeights ? 564 : 2000,
      codes = compactCache ? scalars / 2 : scalars * 2,
      scales = compactCache ? n * 2 * 2 * 2 * 2 : 0;
    return { n, weight, scalars, codes, scales, total: weight + codes + scales };
  }
  const guests = [
    { name: 'The lighthouse note', goal: [6, 4], cap: 1300, cache: 'full', weights: 'any' },
    { name: 'Two long harbor logs', goal: [24, 16], cap: 2100, cache: 'any', weights: 'any' },
    { name: 'The archivists’ duet', goal: [10, 20], cap: 3000, cache: 'any', weights: 'full' },
  ];
  const orders = [
    { name: 'Porch delivery', x: [2, 1], other: 1.72, target: 8 },
    { name: 'West-facing window', x: [10, 0.1], other: 2.3, target: 3 },
    { name: 'Moonlit window', x: [0, 10], other: 15, target: 8 },
  ];
  const harbor = [
    { name: 'Boatman’s lantern', x: [2, 1], other: 2.5, target: 3 },
    { name: 'Iris landing', x: [8, 0.2], other: 2.06, target: 3 },
    { name: 'Fog pier', x: [0, 8], other: 10, target: 8, jam: 8 },
    { name: 'Watchtower', x: [5, 0.5], other: 1.5, target: 8 },
  ];
  function operateBell(args, jam = null) {
    const before = { 3: 0, 8: 0 },
      after = { ...before };
    let parsed = null,
      validJSON = false;
    try {
      parsed = JSON.parse(args);
      validJSON = true;
    } catch {}
    const schema =
      !!parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      Object.keys(parsed).length === 1 &&
      [3, 8].includes(parsed.bell);
    if (schema && parsed.bell !== jam) after[parsed.bell]++;
    const observed = [3, 8].find((b) => after[b] > before[b]) ?? null;
    return { validJSON, schema, before, after, observed };
  }
  function score(o, mode) {
    if (!o || !['wide', 'close', 'full'].includes(mode)) throw Error('Unknown dispatch');
    return dot(
      o.x,
      mode === 'full' ? weights : weights.map((x) => kiln(x, mode === 'wide' ? 1.6 : 1.4).value),
    );
  }
  function dispatch(o, i, mode, jam) {
    const bright = score(o, mode),
      chosen = bright >= o.other ? 8 : 3,
      args = JSON.stringify({ bell: chosen }),
      effect = operateBell(args, jam);
    return {
      order: i,
      mode,
      bright,
      other: o.other,
      expected: o.target,
      args,
      chosen,
      ...effect,
      success: effect.schema && effect.observed === o.target,
    };
  }
  function bell(i, mode) {
    return dispatch(orders[i], i, mode, null);
  }
  function harborShift(threshold, service = null) {
    if (
      ![0, 0.15, 0.5].includes(threshold) ||
      !(service === null || (Number.isInteger(service) && service >= 0 && service < harbor.length))
    )
      throw Error('Invalid harbor rule');
    let used = 0;
    const calls = harbor.map((o, i) => {
      const gap = Math.abs(score(o, 'wide') - o.other),
        fallback = threshold > 0 && gap <= threshold && used === 0;
      if (fallback) used++;
      const first = dispatch(o, i, fallback ? 'full' : 'wide', o.jam);
      // Verify an absent effect before servicing a clapper and retrying its original argument.
      const retry =
        i === service && first.schema && first.observed === null
          ? operateBell(first.args, null)
          : null;
      return {
        ...first,
        gap,
        retry,
        delivered: retry ? retry.observed === o.target : first.success,
      };
    });
    return {
      threshold,
      service,
      used,
      calls,
      chosen: calls.filter((r) => r.chosen === r.expected).length,
      effects: calls.filter((r) => r.delivered).length,
      retries: calls.filter((r) => r.retry).length,
    };
  }
  const pigments = [
      [206, 68, 93],
      [246, 146, 52],
      [244, 207, 92],
      [90, 174, 123],
      [56, 166, 187],
      [152, 116, 193],
    ],
    swatches = ['Ruby', 'Amber', 'Gold', 'Jade', 'Lagoon', 'Violet'];
  const initial = Array.from(
    { length: 24 },
    (_, i) => [0, 1, 2, 3, 4, 5, 3, 4, 5, 0, 1, 2][(i + Math.floor(i / 12) * 3) % 12],
  );
  // RGB channels use unsigned uniform codes. The payload starts at the most significant bit.
  function encode(colors, bits) {
    if (
      ![2, 4, 8].includes(bits) ||
      colors.length !== 24 ||
      !colors.every(
        (c) =>
          Array.isArray(c) &&
          c.length === 3 &&
          c.every((v) => Number.isInteger(v) && v >= 0 && v <= 255),
      )
    )
      throw Error('Invalid glass design');
    const q = 2 ** bits - 1,
      out = new Uint8Array(5 + (72 * bits) / 8);
    out.set([80, 71, 1, bits, 24]);
    let n = 0;
    for (const v of colors.flat()) {
      const code = Math.round((v * q) / 255);
      out[5 + Math.floor(n / 8)] |= code << (8 - bits - (n % 8));
      n += bits;
    }
    return out;
  }
  function decode(data) {
    const bits = data[3];
    if (
      data[0] !== 80 ||
      data[1] !== 71 ||
      data[2] !== 1 ||
      ![2, 4, 8].includes(bits) ||
      data[4] !== 24 ||
      data.length !== 5 + (72 * bits) / 8
    )
      throw Error('This file needs a complete version-one lantern with 24 panes.');
    const max = 2 ** bits - 1,
      channels = Array.from({ length: 72 }, (_, i) => {
        const n = i * bits,
          code = (data[5 + Math.floor(n / 8)] >> (8 - bits - (n % 8))) & max;
        return Math.round((code * 255) / max);
      });
    return {
      bits,
      colors: Array.from({ length: 24 }, (_, i) => channels.slice(i * 3, i * 3 + 3)),
      payload: data.length - 5,
    };
  }
  const commissions = [
    {
      name: 'The fishing skiff',
      limit: 23,
      tolerance: 42,
      marks: [
        [0, 4],
        [8, 2],
        [19, 0],
      ],
    },
    {
      name: 'The iris signal',
      limit: 41,
      tolerance: 8,
      marks: [
        [2, 5],
        [15, 0],
        [21, 3],
      ],
    },
    {
      name: 'The conservatory lens',
      limit: 77,
      tolerance: 0,
      marks: [
        [5, 1],
        [17, 4],
        [22, 5],
      ],
    },
  ];
  function inspectGlass(bytes, order) {
    const c = commissions[order],
      fired = decode(bytes);
    const errors = c.marks.map(([i, p]) =>
      Math.max(...fired.colors[i].map((v, j) => Math.abs(v - pigments[p][j]))),
    );
    return { errors, pass: bytes.length <= c.limit && errors.every((e) => e <= c.tolerance) };
  }
  return {
    commissions,
    inspectGlass,
    shards,
    rays,
    roundAway,
    kiln,
    calibrated,
    channels,
    features,
    mixed,
    packPair,
    unpackPair,
    parcelValues,
    parcel,
    cache,
    guests,
    orders,
    bell,
    operateBell,
    harbor,
    harborShift,
    pigments,
    swatches,
    initial,
    encode,
    decode,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = PrismEngine;
