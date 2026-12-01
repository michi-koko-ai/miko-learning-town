/* Turn each sealed manifest's switch settings into a three-note whistle phrase. */
const BazaarWhistle = (() => {
  const notes = ['C5', 'D5', 'E5', 'G5', 'A5', 'B5'],
    hz = [523.251, 587.33, 659.255, 783.991, 880, 987.767];
  function tune(seals) {
    if (
      !Array.isArray(seals) ||
      seals.length !== 3 ||
      seals.some(
        (r) => !r.output.ok || r.choices.length !== 3 || r.choices.some((v) => v !== 0 && v !== 1),
      )
    )
      throw Error('Three completed manifests are required');
    return seals.flatMap((r) => r.choices.map((v, i) => 2 * i + v));
  }
  function wav(indices) {
    const rate = 16000,
      beat = 0.29,
      frames = Math.round(beat * rate),
      n = indices.length * frames,
      buf = new ArrayBuffer(44 + 2 * n),
      v = new DataView(buf);
    function word(off, text) {
      for (let i = 0; i < text.length; i++) v.setUint8(off + i, text.charCodeAt(i));
    }
    word(0, 'RIFF');
    v.setUint32(4, 36 + 2 * n, true);
    word(8, 'WAVE');
    word(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, rate, true);
    v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    word(36, 'data');
    v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const t = (i % frames) / rate,
        index = indices[Math.floor(i / frames)],
        envelope = Math.max(0, Math.min(1, t / 0.018, (beat - 0.025 - t) / 0.075));
      const phase = 2 * Math.PI * hz[index] * t + 0.036 * Math.sin(2 * Math.PI * 5 * t);
      const sample = envelope * 0.43 * (Math.sin(phase) + 0.17 * Math.sin(phase * 2));
      v.setInt16(44 + 2 * i, Math.round(32767 * sample), true);
    }
    return new Uint8Array(buf);
  }
  return { notes, tune, wav };
})();
if (typeof module !== 'undefined') module.exports = BazaarWhistle;
