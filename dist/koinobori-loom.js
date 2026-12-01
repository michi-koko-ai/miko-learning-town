/* Each cloth fragment is stored as hexadecimal UTF-8 bytes, including incomplete characters. */
const CarpLoom = (() => {
  const encoder = new TextEncoder();
  const asHex = (text) => Array.from(encoder.encode(text), (b) => b.toString(16).padStart(2, '0'));
  const bytes = (hex) => Uint8Array.from(hex.match(/../g) || [], (v) => parseInt(v, 16));
  function readable(hex) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes(hex));
    } catch {
      return '0x' + hex.toUpperCase();
    }
  }
  function mergeByRank(parts, ranks) {
    const tiles = [...parts];
    while (tiles.length > 1) {
      let lowest = Infinity,
        seam = -1;
      for (let i = 0; i < tiles.length - 1; i++) {
        const rank = ranks[tiles[i] + tiles[i + 1]];
        if (rank !== undefined && rank < lowest) {
          lowest = rank;
          seam = i;
        }
      }
      if (seam < 0) break;
      tiles.splice(seam, 2, tiles[seam] + tiles[seam + 1]);
    }
    return tiles.map((hex) => ({ hex, id: ranks[hex] }));
  }
  function train(corpus, learned) {
    let rows = corpus.map(asHex);
    const ranks = Object.fromEntries(
      Array.from({ length: 256 }, (_, i) => [i.toString(16).padStart(2, '0'), i]),
    );
    for (const [index, [a, b]] of learned.entries()) {
      ranks[a + b] = 256 + index;
      rows = rows.map((row) => {
        const next = [];
        for (let i = 0; i < row.length; i++) {
          if (row[i] === a && row[i + 1] === b) {
            next.push(a + b);
            i++;
          } else next.push(row[i]);
        }
        return next;
      });
    }
    const counts = new Map();
    for (const row of rows)
      for (let i = 1; i < row.length; i++) {
        const key = row[i - 1] + '/' + row[i];
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    const choices = Array.from(counts, ([key, count]) => ({ key, count })).sort(
      (x, y) => y.count - x.count,
    );
    return { rows, ranks, choices };
  }
  function measure(fixture, name, key) {
    const model = fixture.encodings[name];
    const words = model.lines[key].map((i) => model.pieces[i]);
    const tokens = words.flatMap((word) => {
      const parts = asHex(word),
        hex = parts.join('');
      if (Object.hasOwn(model.ranks, hex)) return [{ hex, id: model.ranks[hex] }];
      return mergeByRank(parts, model.ranks);
    });
    return { text: words.join(''), tokens };
  }
  function dispatch(fixture, name, config) {
    const { note, call, kind } = config,
      data = fixture.cargo,
      result = data.results[kind];
    const rows = [
      data.system,
      data.goal,
      ...(note ? [data.note] : []),
      ...(call ? [data.call] : []),
      ...(result ? [result] : []),
    ];
    const measured = measure(
      fixture,
      name,
      'cargo:' + Number(note) + ':' + Number(call) + ':' + kind,
    );
    if (measured.text !== JSON.stringify(rows))
      throw new Error('The measured line does not match the packed envelope');
    const input = measured.tokens.length,
      reserve = 8,
      limit = 84;
    let reason = 'ready';
    if (!result) reason = 'absent';
    else if (!call || result.id !== data.call.id) reason = 'pair';
    else if (!result.content.includes('猫-7')) reason = 'evidence';
    else if (input + reserve > limit) reason = 'budget';
    return { rows, input, reserve, limit, reason, remaining: limit - reserve - input };
  }
  return { asHex, readable, bytes, mergeByRank, train, measure, dispatch };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = CarpLoom;
