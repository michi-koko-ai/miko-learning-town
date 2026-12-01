const TerraceAtlas = (() => {
  const V = typeof module === 'undefined' ? VectorSearch : require('./vector-search.js');
  const designs = ['Wisteria stairs', 'Mirror brook', 'Moonrise switchback'];
  const inks = ['Amethyst', 'Honey', 'Jade'];
  const basePads = {
    Gate: [4, 6],
    L: [1, 5],
    R: [7, 5],
    E: [4, 4],
    A: [2, 3],
    C: [1, 1],
    B: [6, 3],
    N: [7, 1],
    Tea: [4, 2],
    Bell: [4, 0],
  };
  const directions = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
  const signs = {
    Gate: 'Garden gate',
    L: 'Left paper screen',
    R: 'Right paper screen',
    E: 'Entry lantern',
    A: 'Amber lantern',
    C: 'Coral lantern',
    B: 'Blue bridge',
    N: 'Nearest firefly',
    Tea: 'Tea balcony',
    Bell: 'Revision bell',
  };
  const mk = (p) => p.join(',');
  const equal = (a, b) => a[0] === b[0] && a[1] === b[1];
  const parse = (f) => typeof f === 'string' && /^v1-[012][01][012]$/.test(f);
  function layout(n) {
    const warp = ([x, y]) => [n === 1 ? 8 - x : x, n === 2 ? 6 - y : y];
    const pads = Object.fromEntries(Object.entries(basePads).map(([k, p]) => [k, warp(p)])),
      walk = new Set();
    const lines = [
      [
        [4, 6],
        [4, 0],
      ],
      [
        [1, 5],
        [7, 5],
      ],
      [
        [2, 4],
        [6, 4],
      ],
      [
        [2, 3],
        [2, 4],
      ],
      [
        [6, 3],
        [6, 4],
      ],
      [
        [1, 3],
        [2, 3],
      ],
      [
        [6, 3],
        [7, 3],
      ],
      [
        [1, 1],
        [1, 3],
      ],
      [
        [7, 1],
        [7, 3],
      ],
      [
        [1, 1],
        [7, 1],
      ],
    ];
    for (const [start, end] of lines) {
      const [a, b] = start,
        [x, y] = end,
        dx = Math.sign(x - a),
        dy = Math.sign(y - b);
      for (let i = 0; i <= Math.max(Math.abs(x - a), Math.abs(y - b)); i++)
        walk.add(mk(warp([a + i * dx, b + i * dy])));
    }
    return { pads, walk, warp };
  }
  function path(n, from, to) {
    const tile = layout(n);
    if (!tile.walk.has(mk(to))) return [];
    const frontier = [{ at: from, steps: [] }],
      seen = new Set([mk(from)]);
    for (let i = 0; i < frontier.length; i++) {
      const { at, steps } = frontier[i];
      if (equal(at, to)) return steps;
      for (const [dir, [dx, dy]] of Object.entries(directions)) {
        const p = [at[0] + dx, at[1] + dy],
          key = mk(p);
        if (tile.walk.has(key) && !seen.has(key)) {
          seen.add(key);
          frontier.push({ at: p, steps: [...steps, dir] });
        }
      }
    }
    return [];
  }
  function initial(flag = 'v1-000') {
    if (!parse(flag)) throw Error('Unknown terrace');
    const [terrain, night, ink] = flag.slice(3).split('').map(Number);
    return {
      flag,
      terrain,
      night,
      ink,
      pos: layout(terrain).pads.Gate,
      route: [],
      footprints: [],
      phase: 'screens',
      probes: 1,
      opened: [],
      ef: 1,
      expansions: [],
      candidateSeal: [],
      queryScope: 'all',
      slips: [],
      hearts: 3,
      wards: [],
      experiments: [],
      events: [],
      won: false,
      note: 'The moth seals the sky. Walk to the nearest coarse screen for q = −0.10.',
    };
  }
  const trace = (g) => V.layer([0, 0], g.ef);
  const scores = (g) =>
    [
      { N: 85, C: 98, A: 51 },
      { N: 98, C: 81, A: 53 },
      { N: 80, C: 73, A: 94 },
    ][g.ink];
  const oracle = V.exact([0, 0], V.points);
  const red = oracle.filter((x) => V.colors[x] === 'red');
  const hit = { id: 'm17', tenant: 'Willow', model: 'fern', revision: 7 };
  const current = (g) => ({
    m17: {
      tenant: 'Willow',
      model: 'fern',
      revision: 8,
      deleted: g.night === 1,
      text: 'Tea closes at six.',
    },
  });
  const checked = (g, revision = 7) => V.fetchMemory({ ...hit, revision }, current(g), 'Willow');
  const at = (g) => Object.entries(layout(g.terrain).pads).find(([, p]) => equal(p, g.pos))?.[0];
  function destination(g) {
    if (g.phase === 'screens') return V.ivf(g.probes).lists[g.opened.length] || 'Tea';
    if (g.phase === 'bridges') return trace(g).expanded[g.expansions.length] || 'Tea';
    if (g.phase === 'rank' || g.phase === 'filter') return 'Tea';
    return 'Bell';
  }
  function miss(g, msg) {
    g.hearts--;
    g.note = msg + (g.hearts === 0 ? ' Ask Koko for a lantern refill.' : '');
  }
  function walk(g, d) {
    const [dx, dy] = directions[d],
      p = [g.pos[0] + dx, g.pos[1] + dy];
    if (!layout(g.terrain).walk.has(mk(p))) {
      g.note = 'The brook is deep here. Follow a stone path or a wooden bridge.';
      return;
    }
    g.pos = p;
    g.footprints.push([...p]);
    g.note = at(g) ? 'Michi reaches ' + signs[at(g)] + '.' : 'Michi follows the lantern path.';
  }
  function use(g) {
    const place = at(g),
      wanted = destination(g);
    if (place !== wanted) {
      miss(g, 'Inspect ' + signs[wanted] + '. The current search receipt explains why it is next.');
      return;
    }
    if (g.phase === 'screens') {
      const search = V.ivf(g.probes);
      if (place !== 'Tea') {
        g.opened.push(place);
        g.note =
          place +
          ' revealed ' +
          (place === 'L' ? 'P at 0.49' : 'X at 0.0121') +
          '. Carry the results to the balcony after opening the chosen lists.';
        return;
      }
      g.experiments.push({
        kind: 'IVFFlat',
        probes: g.probes,
        lists: [...g.opened],
        winner: search.candidates[0],
        visited: search.visited,
      });
      if (g.probes === 1) {
        g.probes = 2;
        g.opened = [];
        g.note = 'P wins the one-list search. Rewind and open both screens, near centroid first.';
      } else {
        g.phase = 'bridges';
        g.wards.push('Coarse moon');
        g.note =
          'X wins across the cell boundary! The first moon seal opens. Start the one-bowl graph run at E.';
      }
      return;
    }
    if (g.phase === 'bridges') {
      const t = trace(g);
      if (place !== 'Tea') {
        g.expansions.push(place);
        const v = t.steps[g.expansions.length - 1];
        g.note =
          'Expanded ' +
          place +
          '. Retained ' +
          v.best.join(', ') +
          '. Frontier ' +
          (v.frontier.join(', ') || 'empty') +
          '.';
        return;
      }
      g.experiments.push({
        kind: 'layer',
        ef: g.ef,
        expanded: [...g.expansions],
        candidates: [...t.candidates],
        uniqueDistances: t.distanceEvaluations,
      });
      g.candidateSeal = [...t.candidates];
      g.phase = 'rank';
      g.note = 'The candidate gate closes. Score only the IDs that reached this tray.';
      return;
    }
    if (g.phase === 'archive') {
      const r = checked(g);
      g.events.push({ kind: 'fetch', id: hit.id, indexRevision: hit.revision, state: r.state });
      g.phase = 'revision';
      g.note =
        r.state === 'stale'
          ? 'm17@7 points at a current m17@8. The indexed words are stale.'
          : 'The canonical lookup returns unavailable. A tombstone closed the record.';
      return;
    }
    g.note = 'Choose the operation beside Koko’s receipt.';
  }
  function apply(g, k) {
    if (typeof k !== 'string' || g.won) return;
    if (g.hearts === 0) {
      if (k === 'refill') {
        g.hearts = 3;
        g.note = 'Koko lights three fresh wicks. Your map still holds every observation.';
      }
      return;
    }
    if (k.startsWith('go:')) {
      const name = k.slice(3),
        pads = layout(g.terrain).pads,
        p = Object.hasOwn(pads, name) ? pads[name] : null;
      if (p) {
        g.route = path(g.terrain, g.pos, p);
        g.note = g.route.length
          ? 'A lantern trail leads to ' + signs[name] + '.'
          : 'Michi is already here.';
      }
      return;
    }
    if (k === 'step') {
      if (g.route.length) walk(g, g.route.shift());
      return;
    }
    if (Object.hasOwn(directions, k)) {
      g.route = [];
      walk(g, k);
      return;
    }
    if (k === 'use') {
      if (!g.route.length) use(g);
      return;
    }
    if (g.route.length) return;
    if (g.phase === 'rank' && k.startsWith('rank:')) {
      if (at(g) !== 'Tea') {
        miss(g, 'Bring the sealed tray to the tea balcony.');
        return;
      }
      const chosen = k.slice(5);
      if (!g.candidateSeal.includes(chosen)) {
        miss(
          g,
          'The gate kept ' +
            g.candidateSeal.join(', ') +
            '. A high score cannot admit an absent ID.',
        );
        return;
      }
      const order = V.rerank(g.candidateSeal, scores(g));
      if (chosen !== order[0]) {
        miss(g, 'Compare the scores on the admitted cards. The largest score wins at this stage.');
        return;
      }
      g.experiments.push({
        kind: 'rerank',
        ef: g.ef,
        candidates: [...g.candidateSeal],
        ranked: order,
        candidateRecall: V.recall(g.candidateSeal, oracle.slice(0, 1)),
        finalRecall: V.recall(order.slice(0, 1), oracle.slice(0, 1)),
      });
      if (g.ef === 1) {
        g.ef = 3;
        g.expansions = [];
        g.phase = 'bridges';
        g.note =
          'C was the only admitted card. Rewind the graph with three bowls. The B bridge can now stay in the frontier.';
      } else {
        g.wards.push('Frontier moon');
        g.phase = 'filter';
        g.note = 'The second moon seal opens. A guest asks specifically for red lanterns.';
      }
      return;
    }
    if (g.phase === 'filter' && k.startsWith('red:')) {
      if (at(g) !== 'Tea') {
        miss(g, 'Turn the filter lens at the tea balcony.');
        return;
      }
      const expected = g.slips.length ? red[0] : 'empty';
      if (k.slice(4) !== expected) {
        miss(
          g,
          g.slips.length
            ? 'Build the oracle inside the red set.'
            : 'Global top-one is blue N. Remove it and inspect the remaining tray.',
        );
        return;
      }
      g.slips.push(expected);
      g.note =
        'The global post-filter tray is empty. Set the scope before the exact scan and choose the nearest red record.';
      if (g.slips.length === 2) {
        g.queryScope = 'red';
        g.events.push({ kind: 'filter', post: [], scoped: red[0] });
        g.phase = 'archive';
        g.note =
          'Red C wins inside the permitted color slice. A separate index hit names m17@7. Walk to the revision bell.';
      }
      return;
    }
    if (g.phase === 'revision' && k.startsWith('record:')) {
      if (at(g) !== 'Bell') {
        miss(g, 'Check the canonical record at the revision bell.');
        return;
      }
      const state = checked(g),
        correct = state.state === 'stale' ? 'overlay' : 'suppress';
      if (k.slice(7) !== correct) {
        miss(g, 'Read the actual canonical receipt before releasing an answer.');
        return;
      }
      const outcome = correct === 'overlay' ? checked(g, 8) : state;
      g.events.push({ kind: 'answer', ...outcome });
      g.wards.push('Revision moon');
      g.won = true;
      g.phase = 'reward';
      g.note =
        outcome.state === 'fresh'
          ? 'The atlas moth unfolds its wings. Koko reads the checked revision: tea closes at six.'
          : 'The atlas moth unfolds its wings. The tombstone stays closed and no obsolete text reaches the guest.';
    }
  }
  function replay(flag, commands) {
    if (
      !Array.isArray(commands) ||
      commands.length > 12000 ||
      commands.some((k) => typeof k !== 'string' || k.length > 30)
    )
      throw Error('Invalid atlas replay');
    const g = initial(flag);
    for (const k of commands) apply(g, k);
    return g;
  }
  function receipt(g, commands) {
    return {
      version: 1,
      design: g.flag,
      commands: [...commands],
      wards: g.wards,
      experiments: g.experiments,
      events: g.events,
      footsteps: g.footprints.length,
      won: g.won,
    };
  }
  return {
    designs,
    inks,
    parse,
    layout,
    path,
    initial,
    trace,
    scores,
    at,
    signs,
    destination,
    apply,
    replay,
    receipt,
  };
})();
if (typeof module !== 'undefined') module.exports = TerraceAtlas;
