const LighthouseEngine = (function () {
  const colors = ['amber', 'celadon', 'indigo', 'lilac', 'ivory', 'coral'],
    routes = ['Moonmilk', 'Starling', 'Saffron', 'Petrel', 'Lily', 'Cedar', 'Pebble', 'Thistle'],
    flags = ['circle', 'stripe', 'wave', 'sun', 'leaf', 'star'];
  function random(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function shuffle(items, rng) {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function cards(seed, count) {
    const rng = random(seed),
      ids = new Set();
    while (ids.size < count) ids.add('S' + Math.floor(1000 + rng() * 9000));
    return { ids: [...ids], rng };
  }
  const slip = (id, subject, field, value, when = 'current') => ({
    id,
    subject,
    field,
    value,
    when,
  });
  const same = (a, b) =>
    a.length === b.length && [...a].sort().every((v, i) => v === [...b].sort()[i]);
  function score(want, got) {
    const answer = same(want.answer, got.answer),
      evidence = same(want.evidence, got.evidence);
    return { answer, evidence, joint: answer && evidence };
  }
  function voyage(seed, length = 9, position = Math.floor(length / 2), hard = 0) {
    if (
      ![5, 9, 17].includes(length) ||
      !Number.isInteger(position) ||
      position < 0 ||
      position >= length ||
      ![0, 2, 4].includes(hard) ||
      hard > length - 1
    )
      throw Error('Invalid voyage');
    const { ids, rng } = cards(seed, 17),
      names = shuffle(routes, rng),
      paints = shuffle(colors, rng),
      target = slip(ids[0], names[0], 'lens', paints[0]),
      half = (length - 1) / 2,
      neutralOrder = ids.slice(9 - half, 9).concat(ids.slice(9, 9 + half)),
      others = neutralOrder.map((id, i) =>
        i < hard
          ? slip(id, names[0], 'lens', paints[1 + (i % 3)], 'former')
          : slip(
              id,
              names[1 + (ids.indexOf(id) % 7)],
              ids.indexOf(id) % 2 ? 'wind' : 'lens',
              paints[1 + (ids.indexOf(id) % 5)],
              ids.indexOf(id) % 3 ? 'current' : 'former',
            ),
      );
    others.splice(position, 0, target);
    return {
      deck: others,
      subject: names[0],
      want: { answer: [paints[0]], evidence: [target.id] },
      position,
      length,
      hard,
    };
  }
  function readLens(deck, subject, reader) {
    let seen;
    if (reader === 'closed') seen = [];
    else if (reader === 'edges') seen = deck.filter((_, i) => i < 2 || i >= deck.length - 2);
    else if (reader === 'quick' || reader === 'dated') seen = deck.slice(0, 6);
    else if (reader === 'full') seen = deck;
    else throw Error('Unknown lens reader');
    const hit = seen.find(
      (v) =>
        v.subject === subject && v.field === 'lens' && (reader === 'quick' || v.when === 'current'),
    );
    return {
      visible: seen.map((x) => x.id),
      answer: hit ? [hit.value] : [],
      evidence: hit ? [hit.id] : [],
    };
  }
  const startingSeed = 30985;
  function fleet(condition) {
    const {
      length = 9,
      position = Math.floor(length / 2),
      hard = 0,
      reader = 'edges',
      oracle = false,
    } = condition;
    const rows = Array.from({ length: 30 }, (_, i) => {
      const seed = startingSeed + i * 1837,
        v = voyage(seed, length, position, hard),
        deck =
          reader === 'closed'
            ? []
            : oracle
              ? v.deck.filter((c) => v.want.evidence.includes(c.id))
              : v.deck,
        got = readLens(deck, v.subject, reader);
      return {
        seed,
        deck,
        question: 'Which current lens belongs to ' + v.subject + '?',
        thinking: got,
        expected: v.want,
        grade: score(v.want, got),
      };
    });
    const total = rows.length;
    const sums = Object.fromEntries(
      ['answer', 'evidence', 'joint'].map((name) => [
        name,
        rows.filter((r) => r.grade[name]).length,
      ]),
    );
    return { condition: { length, position, hard, reader, oracle }, total, ...sums, rows };
  }
  function relay(seed) {
    const { ids, rng } = cards(seed, 9),
      r = shuffle(routes, rng),
      c = shuffle(colors, rng),
      f = shuffle(flags, rng),
      locker = 'Locker-' + (1 + Math.floor(rng() * 9)),
      other = 'Locker-' + (11 + Math.floor(rng() * 9)),
      key = c[0] + '-key',
      key2 = c[1] + '-key';
    const rows = [
      slip(ids[0], r[0], 'locker', locker),
      slip(ids[1], locker, 'key', key),
      slip(ids[2], key, 'lamp', c[2]),
      slip(ids[3], r[0], 'flag', f[0]),
      slip(ids[4], r[0], 'flag', f[1]),
      slip(ids[5], r[1], 'locker', other),
      slip(ids[6], other, 'key', key2),
      slip(ids[7], key2, 'lamp', c[3]),
      slip(ids[8], r[0], 'locker', other, 'former'),
    ];
    return {
      subject: r[0],
      deck: shuffle(rows, rng),
      goals: {
        locker: { answer: [locker], evidence: [ids[0]] },
        flags: { answer: [f[0], f[1]], evidence: [ids[3], ids[4]] },
        lamp: { answer: [c[2]], evidence: ids.slice(0, 3) },
      },
    };
  }
  function resolve(visible, subject, task, depth = 3) {
    const current = visible.filter((s) => s.when === 'current'),
      trail = [];
    let node = subject;
    if (task === 'flags') {
      const fs = current.filter((s) => s.subject === node && s.field === 'flag');
      return { answer: fs.map((s) => s.value), evidence: fs.map((s) => s.id) };
    }
    if (task !== 'locker' && task !== 'lamp') throw Error('Unknown signal');
    const steps = task === 'locker' ? ['locker'] : ['locker', 'key', 'lamp'];
    for (const field of steps) {
      if (trail.length >= depth) break;
      const edge = current.find((s) => s.subject === node && s.field === field);
      if (!edge) break;
      trail.push(edge.id);
      node = edge.value;
    }
    return { answer: trail.length === steps.length ? [node] : [], evidence: trail };
  }
  function compact(deck, policy, ids = []) {
    if (policy === 'raw') return [...deck];
    if (policy === 'labels') return deck.filter((s) => s.field !== 'key');
    if (policy === 'bottle') return deck.filter((s) => ids.includes(s.id));
    throw Error('Unknown context policy');
  }
  function signal(seed, policy, depth, ids = []) {
    const world = relay(seed),
      visible = compact(world.deck, policy, ids),
      want = world.goals.lamp,
      got = resolve(visible, world.subject, 'lamp', depth),
      grade = score(want, got);
    const retained = want.evidence.filter((id) => visible.some((s) => s.id === id));
    return {
      policy,
      depth,
      visible,
      got,
      retained,
      want,
      grade,
      cause: grade.joint
        ? 'delivered'
        : retained.length < 3
          ? 'missing evidence'
          : 'reader stopped',
    };
  }
  const chart = {
    lengths: [4, 8, 16, 32, 64, 128],
    scores: [93.6, 91.2, 87.2, 75.4, 49, 13.8],
    threshold: 85.6,
  };
  return {
    colors,
    flags,
    same,
    score,
    voyage,
    readLens,
    fleet,
    relay,
    resolve,
    compact,
    signal,
    chart,
    startingSeed,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = LighthouseEngine;
