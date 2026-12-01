(function () {
  const assert = require('node:assert/strict'),
    E = require('../dist/picnic-engine');
  const ranked = (q, access = []) =>
    E.rank(q, [1, 1, 1], access).map((r) => [r.id, r.score.toFixed(3)]);
  assert.deepEqual(ranked(0), [
    ['A', '2.559'],
    ['C', '1.875'],
    ['D', '1.548'],
    ['B', '1.000'],
  ]);
  assert.deepEqual(ranked(1), [
    ['B', '2.000'],
    ['A', '1.614'],
    ['D', '1.229'],
    ['C', '1.000'],
  ]);
  assert.deepEqual(ranked(1, ['A', 'C']).slice(0, 2), [
    ['C', '2.000'],
    ['B', '1.898'],
  ]);
  assert.deepEqual(
    E.rank(0, [1, 0, 0]).map((r) => r.id),
    ['B', 'A', 'D', 'C'],
  );
  assert.ok(
    E.rank(
      0,
      [1, 0, 0],
      E.memories.map((m) => m.id),
    ).every((r) => r.score === 0),
  );
  const pins = E.evidence.map((e) => e.id);
  for (let i = 0; i < 32; i++) {
    const drawn = pins.filter((n, j) => i & (1 << j));
    assert.equal(E.reflection(drawn, 'help'), drawn.join(',') === 'E07,E19,E22');
    assert.equal(E.reflection(drawn, 'shop'), false);
  }
  assert.deepEqual(
    E.evidence.filter((e) => e.importance).map((e) => e.importance),
    [8, 7],
  );
  const run = E.plan(['pack', 'walk', 'set']);
  assert.equal(run.ok, true);
  assert.deepEqual(
    run.slots.map((x) => [x.start, x.end]),
    [
      [20, 30],
      [30, 40],
      [40, 60],
    ],
  );
  function plans(prefix) {
    const a = E.plan(prefix);
    assert.equal(a.ok, prefix.join('/') === 'pack/walk/set');
    if (prefix.length < 4) for (const k of Object.keys(E.tasks)) plans([...prefix, k]);
  }
  plans([]);
  assert.equal(E.clock(60), '17:00');
  const names = E.cats;
  for (let n = 0; n < 32; n++) {
    const topics = Array.from({ length: 5 }, (_, i) => ((n >> i) & 1 ? 'picnic' : 'berries'));
    const edges = [
      ['Michi', ['Koko', 'Nori']],
      ['Koko', ['Sora', 'Nori']],
      ['Nori', ['Pippa']],
      ['Sora', ['Taro']],
      ['Pippa', ['Chai']],
    ];
    for (let k = 0; k <= 5; k++) {
      const w = E.replay(topics.slice(0, k), 'gates'),
        heard = new Set(['Michi']);
      for (let i = 0; i < k; i++)
        if (topics[i] === 'picnic' && heard.has(edges[i][0]))
          edges[i][1].forEach((c) => heard.add(c));
      assert.deepEqual(
        w.heard,
        names.filter((c) => heard.has(c)),
      );
      assert.deepEqual(
        w.arrived,
        ['Michi', 'Koko', 'Sora'].filter((c) => heard.has(c)),
      );
      for (const c of names) {
        const path = E.chain(w, c);
        if (!heard.has(c) || c === 'Michi') assert.deepEqual(path, []);
        else {
          assert.equal(path[0].from, 'Michi');
          assert.equal(path.at(-1).to, c);
          for (let i = 1; i < path.length; i++) {
            assert.equal(path[i].from, path[i - 1].to);
            assert.ok(path[i].id > path[i - 1].id);
          }
        }
      }
    }
  }
  const base = E.replay(['picnic', 'picnic', 'picnic', 'picnic', 'berries'], 'gates');
  assert.deepEqual(
    base.logs.Nori.filter((e) => e.type === 'invitation').map((e) => e.id),
    ['D1', 'D2'],
  );
  assert.deepEqual(
    base.logs.Chai.map((e) => e.type),
    ['chat'],
  );
  assert.deepEqual(base.logs.Yuzu, []);
  assert.deepEqual(
    E.chain(base, 'Taro').map((e) => e.id),
    ['D1', 'D2', 'D4'],
  );
  assert.ok(
    base.logs.Nori.some((e) => e.type === 'plan') &&
      base.logs.Nori.some((e) => e.type === 'conflict') &&
      !base.logs.Nori.some((e) => e.type === 'arrival'),
  );
  console.log(
    'PASS 3 ranked baskets, 32 reflection evidence sets, all 781 schedules up to four cards, and 192 prefix checks across 32 conversation routes with independent reach, gate and provenance checks.',
  );
})();
