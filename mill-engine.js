const MillEngine = (function () {
  const names = ['Copper', 'Rose', 'Mint', 'Violet'],
    rgb = [
      [216, 126, 71],
      [218, 130, 153],
      [78, 156, 142],
      [117, 110, 169],
    ],
    outputs = [8, 2, 10, 6];
  const mass = (swap) => (swap ? [3, 1, 2, 0.5] : [3, 2, 1, 0.5]);
  function ranked(m) {
    return m
      .map((_, i) => i)
      .sort((a, b) => m[b] - m[a] || a - b)
      .slice(0, 2);
  }
  function recipe(m, pair = ranked(m)) {
    if (
      pair.length !== 2 ||
      new Set(pair).size !== 2 ||
      !pair.every((i) => Number.isInteger(i) && i >= 0 && i < 4)
    )
      throw new Error('Choose two distinct bowls');
    const sum = pair.reduce((s, i) => s + m[i], 0),
      weights = pair.map((i) => m[i] / sum);
    return {
      pair: pair.slice(),
      weights,
      value: pair.reduce((s, i, j) => s + outputs[i] * weights[j], 0),
      color: [0, 1, 2].map((c) =>
        Math.round(pair.reduce((s, i, j) => s + rgb[i][c] * weights[j], 0)),
      ),
    };
  }
  const tickets = [
    {
      label: 'Michi asks the town librarian for a map of the orchard.',
      scope: 'request',
      mark: 'One whole job → library agent',
    },
    {
      label: 'At layer 4, token 7 arrives with expert scores 3, 2, 1 and ½.',
      scope: 'token',
      mark: 'Token 7 → Copper + Rose',
    },
    {
      label: 'At layer 9, that same token now scores 1, ½, 3 and 2.',
      scope: 'token',
      mark: 'Token 7 → Mint + Violet',
    },
    {
      label: 'Koko assigns the complete illustration request to the poster agent.',
      scope: 'request',
      mark: 'One whole job → poster agent',
    },
  ];
  const stream = [0, 1, 0, 0, 1, 0, 0, 0];
  function rack(policy, n = stream.length) {
    const counts = [0, 0],
      done = [0, 0],
      paths = [];
    for (const e of stream.slice(0, n)) {
      counts[e]++;
      const skipped = policy === 'fixed' && done[e] >= 4;
      if (!skipped) done[e]++;
      paths.push({ e, skipped });
    }
    return {
      counts,
      done,
      paths,
      overflow: paths.filter((x) => x.skipped).length,
      critical: Math.max(...done),
      positions: paths.length,
    };
  }
  function balance(clip) {
    const affinity = [0.52, 0.48],
      bias = [-clip, clip],
      scores = affinity.map((a, i) => Math.round((a + bias[i]) * 100) / 100),
      winner = scores[1] > scores[0] ? 1 : 0;
    return { affinity, bias, scores, winner, original: affinity[winner] };
  }
  const pairs = [
    [0, 1],
    [0, 2],
    [2, 3],
    [1, 3],
    [2, 3],
    [1, 3],
    [0, 1],
    [0, 2],
  ];
  function schedule(rows, onA) {
    if (
      onA.length !== 2 ||
      new Set(onA).size !== 2 ||
      !onA.every((e) => Number.isInteger(e) && e >= 0 && e < 4)
    )
      throw new Error('Dock A must hold two different logical experts.');
    const loads = [0, 0, 0, 0];
    let remote = 0;
    const manifest = rows.map((row, i) => {
      const expert = row.slice(),
        owner = i < 4 ? 0 : 1;
      const crossing = expert.filter((e) => (onA.includes(e) ? 0 : 1) !== owner).length;
      expert.forEach((e) => loads[e]++);
      remote += crossing;
      return { ticket: (owner ? 'B' : 'A') + ((i % 4) + 1), expert, crossing };
    });
    const trip = Math.ceil(remote / 4);
    return {
      manifest,
      loads,
      remote,
      assignments: loads.reduce((a, b) => a + b),
      trip,
      compute: Math.max(...loads),
      clock: 2 * trip + Math.max(...loads),
    };
  }
  function ferry(crowded) {
    return schedule(
      pairs.map((row, i) => (crowded && i === 7 ? [0, 1] : row)),
      [0, 1],
    );
  }
  const orders = [
    { name: 'The ribbon order', a: [0, 2], b: [1, 3], mixed: false },
    { name: 'The night order', a: [2, 3], b: [0, 1], mixed: false },
    { name: 'The market order', a: [1, 2], b: [0, 3], mixed: true },
  ];
  function placement(order, onA) {
    const { a, b, mixed } = orders[order];
    const routes = [a, a, a, mixed ? b : a, b, b, b, mixed ? a : b];
    return schedule(routes, onA);
  }
  // Token motifs provide inputs to this small tile printer. The four experts emit RGB vectors.
  const palettes = [
    [3, 2, 1, 0.5],
    [2, 1, 3, 0.5],
    [1, 3, 0.5, 2],
    [0.5, 1, 2, 3],
  ];
  const pattern = '011110' + '122221' + '123321' + '122221' + '013310' + '001100';
  const design = (s) => typeof s === 'string' && /^[0-3]{36}$/.test(s);
  function ledger(s) {
    if (!design(s)) throw new Error('Design needs 36 motifs');
    return {
      schema: 'miko-mosaic-v1',
      design: s,
      rows: 6,
      columns: 6,
      tiles: Array.from(s, (x, i) => ({
        position: i + 1,
        motif: Number(x),
        ...recipe(palettes[Number(x)]),
      })),
    };
  }
  return {
    names,
    rgb,
    outputs,
    mass,
    ranked,
    recipe,
    tickets,
    stream,
    rack,
    balance,
    ferry,
    orders,
    placement,
    palettes,
    pattern,
    design,
    ledger,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = MillEngine;
