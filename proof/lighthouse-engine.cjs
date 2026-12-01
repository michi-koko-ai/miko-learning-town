(function () {
  const e = require('../dist/lighthouse-engine'),
    assert = require('node:assert/strict'),
    { cases, grade } = require('../examples/lighthouse-reader.cjs');
  for (const seed of [0, 1, 128, e.startingSeed, 4294967295]) {
    const center = e.voyage(seed),
      start = e.voyage(seed, 9, 1),
      end = e.voyage(seed, 9, 7),
      short = e.voyage(seed, 5),
      long = e.voyage(seed, 17),
      hard = e.voyage(seed, 9, 4, 2);
    for (const v of [start, end]) {
      assert.deepEqual(v.want, center.want);
      assert.deepEqual(
        v.deck.toSorted((a, b) => a.id.localeCompare(b.id)),
        center.deck.toSorted((a, b) => a.id.localeCompare(b.id)),
      );
    }
    assert.deepEqual(long.deck.slice(6, -6), short.deck);
    assert.deepEqual(long.deck.slice(4, -4), center.deck);
    assert.equal(center.deck.filter((s, i) => s.id !== hard.deck[i].id).length, 0);
    assert.equal(center.deck.filter((s, i) => s.subject !== hard.deck[i].subject).length, 2);
    assert.equal(center.deck.length, new Set(center.deck.map((c) => c.id)).size);
    const r = e.relay(seed);
    for (const t of ['locker', 'flags', 'lamp'])
      assert.ok(e.score(r.goals[t], e.resolve(r.deck, r.subject, t)).joint);
    const flag = r.goals.flags;
    assert.ok(
      e.score(flag, { answer: [...flag.answer].reverse(), evidence: [...flag.evidence].reverse() })
        .joint,
    );
    assert.ok(
      !e.score(flag, { answer: flag.answer, evidence: [flag.evidence[0], flag.evidence[0]] }).joint,
    );
    for (const [mode, depth, retained, hops, cause] of [
      ['raw', 3, 3, 3, 'delivered'],
      ['labels', 3, 2, 1, 'missing evidence'],
      ['bottle', 3, 3, 3, 'delivered'],
      ['bottle', 1, 3, 1, 'reader stopped'],
    ]) {
      const s = e.signal(seed, mode, depth, r.goals.lamp.evidence);
      assert.equal(s.retained.length, retained);
      assert.equal(s.got.evidence.length, hops);
      assert.equal(s.cause, cause);
    }
  }
  const fixtures = [
    [{ position: 1 }, 30],
    [{ position: 4 }, 0],
    [{ position: 7 }, 30],
    [{ oracle: true }, 30],
    [{ reader: 'closed' }, 0],
    [{ length: 5, reader: 'quick' }, 30],
    [{ length: 9, reader: 'quick' }, 30],
    [{ length: 17, reader: 'quick' }, 0],
    [{ hard: 2, reader: 'quick' }, 0],
    [{ hard: 2, reader: 'dated' }, 30],
  ];
  for (const [c, n] of fixtures) {
    const f = e.fleet(c);
    assert.equal(f.joint, n);
    assert.equal(f.total, 30);
    assert.equal(new Set(f.rows.map((r) => r.seed)).size, 30);
    if (c.reader === 'closed')
      assert.ok(f.rows.every((r) => !r.deck.length && !r.thinking.visible.length));
  }
  const items = cases(4187),
    perfect = items.map((r) => ({ id: r.id, ...r.want }));
  assert.equal(items.length, 150);
  assert.equal(new Set(items.map((r) => r.id)).size, 150);
  assert.deepEqual(Object.keys(items[0].input).sort(), ['id', 'question', 'slips', 'subject']);
  assert.equal(grade(items, perfect).middle.joint, 30);
  assert.throws(() => grade(items, [perfect[0], perfect[0]]));
  assert.throws(() => grade(items, [{ id: 'unknown' }]));
  const faults = perfect.slice(1);
  faults[0] = { id: faults[0].id, answer: 0 };
  const totals = Object.values(grade(items, faults));
  assert.equal(
    totals.reduce((n, r) => n + r.missing, 0),
    1,
  );
  assert.equal(
    totals.reduce((n, r) => n + r.invalid, 0),
    1,
  );
  assert.equal(
    totals.reduce((n, r) => n + r.joint, 0),
    148,
  );
  assert.ok(
    !e.score({ answer: ['red'], evidence: ['A'] }, { answer: ['red'], evidence: ['B'] }).joint,
  );
  console.log(
    'PASS paired position swaps, nested fixed-field lengths, fixed-size decoys, 30-item cohorts, closed/oracle inputs, multi-value sets, independent answers/citations, compaction vs reader failure and external-reader denominators.',
  );
})();
