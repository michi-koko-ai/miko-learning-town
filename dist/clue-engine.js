/* Cat-town graph memory fixtures. Node order is fixed so score vectors replay identically. */
const ClueEngine = (() => {
  const nodes = ['Koko', 'Bell Station', 'Moon Bell', 'Faded poster'],
    seed = [0.75, 0, 0, 0.25];
  const folios = [
    {
      id: 'P1',
      nodes: [0, 2],
      spans: ['On 12 May,', 'Koko hid the moon key beneath the Moon Bell.'],
    },
    {
      id: 'P2',
      nodes: [0, 1],
      spans: ['Last winter', 'Koko stored rehearsal notes at Bell Station.'],
    },
    { id: 'P3', nodes: [3], spans: ['The faded poster asks', 'who moved the moon key.'] },
    { id: 'P4', nodes: [2], spans: ['Moon Bell stands', 'beside the bakery arch.'] },
  ];
  const links = [
    { source: 'P1', text: 'Moon Bell', context: 'beneath the Moon Bell', target: 'B' },
    { source: 'P2', text: 'Bell Station', context: 'rehearsal notes at Bell Station', target: 'S' },
    {
      source: 'P4',
      text: 'Moon Bell',
      context: 'Moon Bell stands beside the bakery arch',
      target: 'B',
    },
    { source: 'Query', text: 'Koko', context: 'Where did Koko hide the moon key?', target: 'K' },
    {
      source: 'Query',
      text: 'moon key',
      context: 'Where did Koko hide the moon key?',
      target: 'Q',
    },
  ];
  const entityNames = {
    B: 'Moon Bell',
    S: 'Bell Station',
    K: 'Koko',
    Q: 'Moon key',
    X: 'New unnamed bell',
  };
  function bindings(slots) {
    const index = {},
      query = [];
    links.forEach((m, i) => {
      const target = slots[i];
      if (!Object.hasOwn(entityNames, target)) return;
      if (m.source === 'Query') {
        if (!query.includes(target)) query.push(target);
      } else {
        index[target] ??= [];
        if (!index[target].includes(m.source)) index[target].push(m.source);
      }
    });
    return { index, query, complete: links.every((m, i) => slots[i] === m.target) };
  }
  function graph(edit = 'baseline') {
    const out = [[1, 2], [2], [0], []];
    if (edit === 'unlinkStation') out[0] = [2];
    if (edit === 'unlinkBell') out[0] = [1];
    return out;
  }
  function step(p, { restart = 0.25, v = seed, edit = 'baseline', dangling = 'return' } = {}) {
    const next = v.map((x) => x * restart),
      out = graph(edit);
    p.forEach((mass, i) => {
      const follow = mass * (1 - restart);
      if (out[i].length) for (const dest of out[i]) next[dest] += follow / out[i].length;
      else if (dangling === 'return') v.forEach((w, j) => (next[j] += w * follow));
    });
    return next;
  }
  function walk(options = {}, limit = 420) {
    let p = [...(options.v || seed)],
      delta = Infinity,
      rounds = 0;
    for (; rounds < limit && delta > 1e-12; rounds++) {
      const next = step(p, options);
      delta = next.reduce((a, b, i) => a + Math.abs(b - p[i]), 0);
      p = next;
    }
    return { p, rounds, delta };
  }
  function ranked(p, pages = folios) {
    return pages
      .map((f) => ({ id: f.id, score: [...new Set(f.nodes)].reduce((sum, n) => sum + p[n], 0) }))
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  }
  const cases = {
    key: {
      question: 'Where did Koko hide the moon key on 12 May?',
      answer: 'Moon Bell',
      page: 'P1',
      span: 1,
      v: seed,
    },
    notes: {
      question: 'Where did Koko store the winter rehearsal notes?',
      answer: 'Bell Station',
      page: 'P2',
      span: 1,
      v: [0.25, 0.75, 0, 0],
    },
  };
  function claim(which, answer, page, span) {
    const q = cases[which];
    return {
      answer: answer === q.answer,
      evidence: page === q.page && span === q.span,
      pass: answer === q.answer && page === q.page && span === q.span,
    };
  }
  function mend(change) {
    const pages = change === 'removePage' ? folios.filter((f) => f.id !== 'P2') : folios;
    const before = ranked(walk().p),
      after = ranked(walk({ edit: change }).p, pages);
    const score = (rs, id) => rs.find((r) => r.id === id)?.score || 0;
    return {
      change,
      before,
      after,
      checks: [
        change === 'unlinkStation',
        pages.some((f) => f.id === 'P2'),
        score(after, 'P1') > score(before, 'P1'),
      ],
      kept: pages.map((p) => p.id),
    };
  }
  // Build the belief from only episodes recorded by the requested knowledge date.
  const episodes = [
    {
      id: 'E1',
      valid: '2026-05-01',
      recorded: '2026-05-02',
      place: 'Moon Bell',
      text: 'Koko keeps the archive key at Moon Bell.',
    },
    {
      id: 'E2',
      valid: '2026-06-10',
      recorded: '2026-06-12',
      place: 'Lantern Gate',
      text: 'Koko moved the archive key to Lantern Gate on 10 June.',
    },
  ];
  function ledger(world, known) {
    const visible = episodes
      .filter((e) => e.recorded <= known)
      .sort((a, b) => a.valid.localeCompare(b.valid));
    const rows = visible.map((e, i) => ({ ...e, until: visible[i + 1]?.valid || null }));
    return {
      rows,
      selected: rows.find((e) => e.valid <= world && (!e.until || world < e.until)) || null,
    };
  }
  const dates = ['2026-05-01', '2026-05-20', '2026-06-10', '2026-06-11', '2026-06-13'];
  const orders = [
    { world: 3, known: 3, label: 'What did the desk believe on 11 June about that day?' },
    { world: 3, known: 4, label: 'With reports through 13 June, where was the key on 11 June?' },
    { world: 1, known: 4, label: 'Using the June archive, recover the location on 20 May.' },
  ];
  const reports = [
    {
      id: 'Bell tower',
      detail: 'Rain soaked the bell register. Two bell names were confused.',
      points: ['Rain damage', 'Name confusion'],
    },
    {
      id: 'Canal archive',
      detail: 'Rain blurred the canal log. A courier filed one note late.',
      points: ['Rain damage', 'Late filing'],
    },
    {
      id: 'Orchard stacks',
      detail: 'The harvest boxes used the same place name for two shelves.',
      points: ['Name confusion'],
    },
  ];
  function reduceReports(indices) {
    const points = {};
    for (const i of new Set(indices)) {
      for (const p of new Set(reports[i].points)) (points[p] ??= []).push(reports[i].id);
    }
    return Object.entries(points)
      .map(([theme, origins]) => ({ theme, origins }))
      .sort((a, b) => b.origins.length - a.origins.length || a.theme.localeCompare(b.theme));
  }
  const sites = ['West stacks', 'North belfry', 'East archive', 'South poster'];
  const map = [
    '#########',
    '#...#...#',
    '#.......#',
    '#.#.#.#.#',
    '#.......#',
    '#.#.#.#.#',
    '#.......#',
    '#...#...#',
    '#########',
  ];
  const rooms = [
      [1, 4],
      [4, 2],
      [7, 4],
      [4, 6],
    ],
    home = [4, 4];
  const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function tile(p, dir) {
    const d = directions[dir];
    if (!d) return null;
    const q = [p[0] + d[0], p[1] + d[1]];
    return map[q[1]]?.[q[0]] === '.' ? q : null;
  }
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  function pathTo(from, to) {
    const queue = [[from, []]],
      seen = new Set([from.join(',')]);
    for (let i = 0; i < queue.length; i++) {
      const [p, steps] = queue[i];
      if (same(p, to)) return steps;
      for (const dir of Object.keys(directions)) {
        const q = tile(p, dir);
        if (q && !seen.has(q.join(','))) {
          seen.add(q.join(','));
          queue.push([q, [...steps, dir]]);
        }
      }
    }
    return null;
  }
  const treasures = ['Moon key', 'Pip’s ribbon', 'Tram medallion'],
    places = ['Moon Bell', 'Bell Station', 'Lantern Gate'];
  const defaultMap = [0, 0, 0, 1];
  function valid(c) {
    return (
      Array.isArray(c) &&
      c.length === 4 &&
      c.every((n, i) => Number.isInteger(n) && n >= 0 && n < [3, 4, 3, 3][i])
    );
  }
  function ticket(c) {
    if (!valid(c)) throw Error('Invalid catacomb map');
    return 'm1-' + c.join('');
  }
  function decode(t) {
    if (!/^m1-[0-9]{4}$/.test(t)) return null;
    const c = Array.from(t.slice(3), Number);
    return valid(c) ? c : null;
  }
  function expedition(c) {
    if (!valid(c)) throw Error('Invalid catacomb map');
    const [treasure, rotate, place, pressure] = c;
    const object = treasures[treasure],
      where = places[place],
      old = places[(place + 1) % 3],
      restart = [0.15, 0.25, 0.5][pressure];
    const pages = [
      {
        id: 'V1',
        nodes: [0, 2],
        sentence: 'On 21 June, Michi sealed the ' + object + ' at ' + where + '.',
      },
      {
        id: 'V2',
        nodes: [0, 1],
        sentence: 'On 10 June, the ' + object + ' rested at ' + old + '.',
      },
      { id: 'V3', nodes: [3], sentence: 'A paper moth asks where the ' + object + ' went.' },
      { id: 'V4', nodes: [2], sentence: where + ' is open to investigators until sunset.' },
    ];
    const ranks = ranked(walk({ restart }).p, pages);
    return {
      object,
      where,
      old,
      restart,
      pages: pages.map((p, i) => ({ ...p, room: (i + rotate) % 4 })),
      ranks,
    };
  }
  function startTrip() {
    return {
      position: [...home],
      read: [],
      pinned: null,
      answer: null,
      delivered: false,
      steps: 0,
    };
  }
  function moveTrip(s, config, action) {
    if (s.delivered) return { state: s, ok: false, note: 'This case is filed.' };
    const world = expedition(config),
      current = world.pages.find((f) => same(rooms[f.room], s.position));
    const next = { ...s, position: [...s.position], read: [...s.read] };
    if (Object.hasOwn(directions, action)) {
      const q = tile(s.position, action);
      if (!q) return { state: s, ok: false, note: 'Stone wall. Try a lit passage.' };
      next.position = q;
      next.steps++;
      return { state: next, ok: true, note: '' };
    }
    if (action === 'read') {
      if (!current) return { state: s, ok: false, note: 'Stand beside a shelf to open its folio.' };
      if (!next.read.includes(current.id)) next.read.push(current.id);
      return { state: next, ok: true, note: current.id + ' · ' + current.sentence };
    }
    if (action === 'pin') {
      if (!current || !s.read.includes(current.id))
        return { state: s, ok: false, note: 'Read the folio at this shelf first.' };
      next.pinned = current.id;
      return { state: next, ok: true, note: 'Pinned ' + current.id + ' to your casebook.' };
    }
    if (action.startsWith('answer/')) {
      const a = action.slice(7);
      if (!places.includes(a)) return { state: s, ok: false, note: 'Unknown location.' };
      next.answer = a;
      return { state: next, ok: true, note: 'Marked ' + a + ' on your return slip.' };
    }
    if (action === 'file') {
      if (!same(s.position, home))
        return { state: s, ok: false, note: 'Bring the casebook to Koko at the central desk.' };
      const location = s.answer === world.where,
        citation = s.pinned === 'V1';
      if (!location || !citation)
        return {
          state: s,
          ok: false,
          note: !location
            ? 'The named location does not match the 21 June deposit.'
            : 'You found the location. Bring the dated deposit sentence to support it.',
        };
      next.delivered = true;
      return {
        state: next,
        ok: true,
        note: 'Case filed! Koko matched your answer to the 21 June deposit.',
      };
    }
    return { state: s, ok: false, note: 'Unknown action.' };
  }
  function replay(config, actions) {
    if (!valid(config) || !Array.isArray(actions)) throw Error('Invalid expedition');
    let state = startTrip();
    for (const action of actions) {
      if (typeof action !== 'string') throw Error('Invalid action');
      const x = moveTrip(state, config, action);
      if (!x.ok) throw Error('Invalid recorded action: ' + action);
      state = x.state;
    }
    const world = expedition(config);
    return {
      schema: 'miko-clue-map/v1',
      config: [...config],
      actions: [...actions],
      ranks: world.ranks.map((r) => ({ ...r, score: +r.score.toFixed(9) })),
      state,
    };
  }
  return {
    nodes,
    seed,
    folios,
    links,
    entityNames,
    bindings,
    graph,
    step,
    walk,
    ranked,
    cases,
    claim,
    mend,
    episodes,
    dates,
    orders,
    ledger,
    reports,
    reduceReports,
    sites,
    map,
    rooms,
    home,
    directions,
    tile,
    same,
    pathTo,
    treasures,
    places,
    defaultMap,
    ticket,
    decode,
    expedition,
    startTrip,
    moveTrip,
    replay,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ClueEngine;
