/* A toy logged-bandit festival and deterministic push-block duel. No model calls. */
const LanternEngine = (() => {
  const acts = ['Scout', 'Archive'],
    groups = ['Fresh', 'Archive', 'Sealed'];
  const raw = [
    [0, 0, 1],
    [0, 1, 1],
    [0, 0, 0],
    [1, 1, 1],
    [1, 0, 0],
    [1, 1, 1],
    [2, 0, 0],
    [2, 0, 1],
  ];
  const propensities = [
    [0.75, 0.25, 1],
    [0.5, 0.25, 1],
    [0.05, 0.5, 1],
  ];
  const policies = [
    [0, 1, 1],
    [0, 0, 0],
    [1, 0, 1],
  ];
  const predictions = [
      [0.6, 0.45],
      [0.35, 0.8],
      [0.4, 0.65],
    ],
    prices = [1, 3];
  const defaultFlag = [0, 0, 0],
    dirs = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
  function fraction(x) {
    if (x === null) return '?';
    for (let d = 1; d <= 3600; d++) {
      const n = Math.round(x * d);
      if (Math.abs(n / d - x) < 1e-9) return d === 1 ? String(n) : n + '/' + d;
    }
    return x.toFixed(4);
  }
  function flag(c) {
    if (
      !Array.isArray(c) ||
      c.length !== 3 ||
      !c.every((x) => Number.isInteger(x) && x >= 0 && x < 3)
    )
      throw Error('Invalid festival flag');
    return 'f1-' + c.join('');
  }
  function decodeFlag(s) {
    if (!/^f1-[0-2]{3}$/.test(s)) return null;
    return [...s.slice(3)].map(Number);
  }
  function log(c = defaultFlag) {
    flag(c);
    return raw.map(([x, a, r], i) => {
      const scout = propensities[c[0]][x],
        mu = [scout, 1 - scout],
        target = policies[c[1]][x];
      return {
        id: i + 1,
        x: groups[x],
        a,
        r,
        obs: acts.map((_, k) => (k === a ? r : null)),
        mu,
        p: mu[a],
        target,
        support: mu[target] > 0,
        direct: predictions[x][target],
        qLogged: predictions[x][a],
        posted: prices[target],
      };
    });
  }
  function evaluate(rows, lambda = 0.1) {
    if (!rows.length) throw Error('No tickets');
    const missing = rows.filter((r) => !r.support).map((r) => r.id);
    if (missing.length) return { identified: false, missing, n: rows.length };
    const terms = rows.map((r) => {
      const w = r.a === r.target ? 1 / r.p : 0,
        correction = w * (r.r - r.qLogged);
      return { id: r.id, w, ips: w * r.r, direct: r.direct, correction, dr: r.direct + correction };
    });
    const sum = (k) => terms.reduce((s, t) => s + t[k], 0),
      n = rows.length,
      weights = sum('w'),
      sq = terms.reduce((s, t) => s + t.w * t.w, 0);
    const ips = sum('ips') / n,
      posted = rows.reduce((s, r) => s + r.posted, 0) / n;
    return {
      identified: true,
      n,
      terms,
      ips,
      snips: weights ? sum('ips') / weights : null,
      dr: sum('dr') / n,
      direct: sum('direct') / n,
      ess: sq ? (weights * weights) / sq : 0,
      weights,
      posted,
      utility: ips - lambda * posted,
    };
  }
  /* The draw is revealed after the logger has fixed its action probabilities. */
  function dispatch({ wheel, draw, context, reward }) {
    if (
      ![5, 10, 15].includes(wheel) ||
      !Number.isInteger(draw) ||
      draw < 0 ||
      draw >= 20 ||
      !groups.includes(context) ||
      ![0, 1].includes(reward)
    )
      throw Error('Invalid booth manifest');
    const a = draw < wheel ? 0 : 1,
      mu = [wheel / 20, 1 - wheel / 20];
    return {
      context,
      version: 'festival-v1',
      mu,
      a,
      p: mu[a],
      observed: acts.map((_, i) => (i === a ? reward : null)),
    };
  }
  const cutoff = 10;
  const mail = [
    { id: 'A', at: 2, a: 0, p: 0.75, events: [{ at: 5, r: 1 }] },
    { id: 'B', at: 3, a: 1, p: 0.25, events: [{ at: 12, r: 0 }] },
    { id: 'C', at: 4, a: 0, p: 0.75, events: [] },
  ];
  function mailAt(row, asOf) {
    const e = row.events.filter((x) => x.at <= asOf).at(-1);
    return e ? String(e.r) : 'pending';
  }
  const names = ['IPS', 'DR', 'Full IPS'],
    sigils = ['Bell', 'Fan', 'Moon'],
    colors = ['#f0a232', '#bc779c', '#4fb8ac'];
  function room(c) {
    const rows = log(c),
      local = evaluate(rows.slice(0, 6)),
      full = evaluate(rows),
      values = [local.ips, local.dr, full.identified ? full.ips : null],
      order = [
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ][c[2]];
    // All three maps have a freely traversable service aisle behind the crates.
    const grid = [
      ...[
        '#########',
        '#.......#',
        '#.......#',
        '#.......#',
        '#.......#',
        '#.......#',
        '#.......#',
        '#########',
      ],
    ].map((s) => [...s]);
    const walls = [
      [
        [1, 2],
        [7, 2],
      ],
      [
        [1, 3],
        [7, 3],
      ],
      [
        [1, 5],
        [7, 5],
      ],
    ][c[2]];
    for (const [x, y] of walls) grid[y][x] = '#';
    const pads = [11, 13, 15];
    return {
      grid,
      pads,
      values,
      order,
      local,
      full,
      rows,
      crates: order.map((k, i) => ({ id: k, pos: 38 + i * 2, locked: false })),
      start: 58,
    };
  }
  const pos = (x, y) => 9 * y + x,
    xy = (p) => [p % 9, Math.floor(p / 9)];
  function step(map, p, dir) {
    const d = dirs[dir];
    if (!d) return -1;
    const [x, y] = xy(p),
      nx = x + d[0],
      ny = y + d[1];
    return map.grid[ny]?.[nx] === '.' ? pos(nx, ny) : -1;
  }
  function start(c) {
    const m = room(c);
    return {
      player: m.start,
      crates: m.crates,
      hearts: 3,
      hits: 0,
      steps: 0,
      pushes: 0,
      rests: 0,
      won: false,
    };
  }
  function move(map, state, key) {
    const s = { ...state, crates: state.crates.map((b) => ({ ...b })) };
    if (s.won) return { state, kind: 'finished' };
    if (key === 'rest') {
      if (s.hearts) return { state, kind: 'awake' };
      s.hearts = 3;
      s.rests++;
      return { state: s, kind: 'rest' };
    }
    if (!s.hearts) return { state, kind: 'tired' };
    if (key === 'strike') {
      const nearby = s.crates.filter(
        (b) =>
          !b.locked &&
          map.pads.includes(b.pos) &&
          Object.keys(dirs).some((d) => step(map, s.player, d) === b.pos),
      );
      const b = nearby.find(
        (b) => fraction(map.values[b.id]) === fraction(map.values[map.pads.indexOf(b.pos)]),
      );
      if (b) {
        b.locked = true;
        s.hits++;
        s.won = s.hits === 3;
        return { state: s, kind: s.won ? 'win' : 'hit', box: b.id, pad: map.pads.indexOf(b.pos) };
      }
      if (nearby.length) {
        s.hearts--;
        return { state: s, kind: 'miss', box: nearby[0].id, pad: map.pads.indexOf(nearby[0].pos) };
      }
      return { state, kind: 'empty' };
    }
    if (!Object.hasOwn(dirs, key)) throw Error('Unknown move');
    const to = step(map, s.player, key);
    if (to < 0) return { state, kind: 'wall' };
    const crate = s.crates.find((b) => b.pos === to);
    if (crate) {
      const dest = step(map, to, key);
      if (crate.locked || dest < 0 || s.crates.some((b) => b.pos === dest))
        return { state, kind: 'blocked' };
      crate.pos = dest;
      s.pushes++;
    }
    s.player = to;
    s.steps++;
    return { state: s, kind: crate ? 'push' : 'walk' };
  }
  /* Undo crosses one legal movement only, within the current strike checkpoint. */
  function session(c) {
    return { map: room(c), state: start(c), undo: [], claims: [] };
  }
  function play(game, key) {
    if (key === 'undo') {
      if (!game.undo.length || game.state.won || !game.state.hearts) return 'no-undo';
      game.state = game.undo.pop();
      return 'undo';
    }
    if (key === 'rewind') {
      if (game.state.won || !game.state.hearts || !game.undo.length) return 'no-undo';
      game.state = game.undo[0];
      game.undo = [];
      return 'rewind';
    }
    const r = move(game.map, game.state, key);
    if (r.state === game.state) return r.kind;
    if (r.kind === 'push' || r.kind === 'walk') game.undo.push(game.state);
    else if (r.kind === 'hit' || r.kind === 'win') {
      game.claims.push({
        shrine: names[r.pad],
        tile: sigils[r.box],
        value: fraction(game.map.values[r.box]),
      });
      game.undo = [];
    } else if (r.kind === 'miss' || r.kind === 'rest') {
      /* Keep movement reversible without restoring combat hearts. */
      game.undo = game.undo.map((x) => ({ ...x, hearts: r.state.hearts, rests: r.state.rests }));
    }
    game.state = r.state;
    return r.kind;
  }
  function replay(c, commands) {
    if (!Array.isArray(commands)) throw Error('Invalid replay');
    const g = session(c);
    for (const key of commands) {
      if (g.state.won) throw Error('Command after reward');
      const kind = play(g, key);
      if (['wall', 'blocked', 'tired', 'empty', 'awake', 'no-undo'].includes(kind))
        throw Error('Unrecordable command: ' + key);
    }
    return {
      schema: 'miko-lucky-lantern/v1',
      flag: flag(c),
      commands: [...commands],
      claims: g.claims,
      final: g.state,
    };
  }
  function walkPath(map, state, target) {
    if (target === state.player) return [];
    const occupied = new Set(state.crates.map((b) => b.pos)),
      seen = new Set([state.player]),
      q = [[state.player, []]];
    for (let i = 0; i < q.length; i++) {
      const [p, path] = q[i];
      for (const d of Object.keys(dirs)) {
        const n = step(map, p, d);
        if (n < 0 || seen.has(n) || occupied.has(n)) continue;
        const next = [...path, d];
        if (n === target) return next;
        seen.add(n);
        q.push([n, next]);
      }
    }
    return null;
  }
  // Run exactly one local lookup per guest and verify its dated answer independently.
  function newCohort(seed, archiveSlips) {
    if (!Number.isInteger(seed) || seed < 1 || seed > 9999 || ![0, 1, 5, 10].includes(archiveSlips))
      throw Error('Invalid exploration setup');
    const archive = { 1: 4, 2: 7, 3: 2, 4: 8, 5: 3, 6: 5, 7: 9, 8: 6 },
      today = { day: 8, count: 6 },
      log = [];
    const expected = [4, 7, 2, 8, 3, 5, 9, 6];
    let random = Math.imul(seed, 0x9e3779b1) >>> 0;
    function draw() {
      let byte;
      do {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
        byte = random >>> 24;
      } while (byte >= 240);
      return byte % 20;
    }
    const lookup = [() => today, (day) => ({ day, count: archive[day] })];
    for (let i = 0; i < expected.length; i++) {
      const day = i + 1,
        slip = draw(),
        a = slip < archiveSlips ? 1 : 0,
        pArchive = archiveSlips / 20,
        answer = lookup[a](day);
      const r = Number(answer.day === day && answer.count === expected[i]);
      log.push({
        id: day,
        context: 'Sealed',
        version: 'prospective-' + archiveSlips,
        slip: slip + 1,
        mu: [1 - pArchive, pArchive],
        a,
        p: a ? pArchive : 1 - pArchive,
        r,
        answer: { ...answer },
        target: 1,
        support: pArchive > 0,
        direct: 0.65,
        qLogged: a ? 0.65 : 0.4,
        posted: 3,
      });
    }
    return {
      seed,
      archiveSlips,
      log,
      matches: log.filter((r) => r.a === 1).length,
      estimate: evaluate(log),
    };
  }
  return {
    newCohort,
    acts,
    groups,
    raw,
    prices,
    dirs,
    names,
    sigils,
    colors,
    defaultFlag,
    flag,
    decodeFlag,
    fraction,
    log,
    evaluate,
    dispatch,
    mail,
    mailAt,
    cutoff,
    room,
    step,
    xy,
    start,
    session,
    play,
    replay,
    walkPath,
  };
})();
if (typeof module !== 'undefined') module.exports = LanternEngine;
