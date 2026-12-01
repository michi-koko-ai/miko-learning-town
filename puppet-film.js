const PuppetFilm = async function (show) {
  await PuppetStage.ready();
  const W = 320,
    H = 180,
    count = 24,
    parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
    enc = new TextEncoder();
  function words(...ns) {
    const a = new Uint8Array(ns.length * 4),
      v = new DataView(a.buffer);
    ns.forEach((n, i) => v.setUint32(i * 4, n));
    return a;
  }
  function join(...items) {
    const out = new Uint8Array(items.reduce((n, a) => n + a.length, 0));
    let at = 0;
    for (const x of items) {
      out.set(x, at);
      at += x.length;
    }
    return out;
  }
  const table = Uint32Array.from({ length: 256 }, (_, n) => {
    let v = n;
    for (let i = 0; i < 8; i++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
    return v >>> 0;
  });
  function chunk(type, data) {
    const body = join(enc.encode(type), data);
    let crc = 0xffffffff;
    for (const byte of body) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
    parts.push(words(data.length), body, words((crc ^ 0xffffffff) >>> 0));
  }
  chunk('IHDR', join(words(W, H), Uint8Array.of(8, 6, 0, 0, 0)));
  chunk('acTL', words(count, 0));
  const tiny = document.createElement('canvas');
  tiny.width = W;
  tiny.height = H;
  const g = tiny.getContext('2d', { willReadFrequently: true });
  let sequence = 0;
  for (let frame = 0; frame < count; frame++) {
    g.save();
    g.scale(0.5, 0.5);
    PuppetStage.performance(g, show, frame * 100);
    g.restore();
    const rgba = g.getImageData(0, 0, W, H).data,
      raw = new Uint8Array(H * (4 * W + 1));
    for (let y = 0; y < H; y++)
      raw.set(rgba.subarray(y * W * 4, (y + 1) * W * 4), y * (W * 4 + 1) + 1);
    const data = new Uint8Array(
      await new Response(
        new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate')),
      ).arrayBuffer(),
    );
    chunk('fcTL', join(words(sequence++, W, H, 0, 0), Uint8Array.of(0, 1, 0, 10, 0, 0)));
    if (frame === 0) chunk('IDAT', data);
    else chunk('fdAT', join(words(sequence++), data));
  }
  chunk('IEND', new Uint8Array());
  return new Blob(parts, { type: 'image/apng' });
};
