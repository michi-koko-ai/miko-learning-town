const ArchiveEngine = (() => {
  const none = 'Insufficient evidence';
  // Tags and values are authored fixture annotations; all identities and records are fictional.
  const ledger = [
    ['M01', 'Apr 02', 'Michi', 'collar', 'amber', 'Miso’s new collar is amber.'],
    [
      'M02',
      'Apr 02',
      'Michi',
      'collar',
      'amber',
      'Assistant echo of M01: I’ll remember amber.',
      'M01',
    ],
    [
      'M03',
      'Apr 06',
      'Michi',
      'chimes',
      '2 chimes at 20:00',
      'Ring the festival bell twice at 20:00 for seven nights.',
    ],
    ['M04', 'Apr 10', 'Michi', 'ribbon', 4.2, 'Miso’s banner ribbon measures 4.2 metres.'],
    [
      'M05',
      'Apr 18',
      'Michi',
      'ribbon',
      4.5,
      'We extended the same banner ribbon. It now measures 4.5 metres.',
    ],
    [
      'M06',
      'Apr 20',
      'Michi',
      'visit',
      'Willow',
      'Yesterday we visited Willow Orchard.',
      '',
      '2026-04-19',
    ],
    [
      'M07',
      'Apr 25',
      'Michi',
      'visit',
      'Lantern',
      'Yesterday we visited Lantern Orchard.',
      '',
      '2026-04-24',
    ],
    [
      'M08',
      'May 01',
      'Michi',
      'stock',
      3,
      'I put the first 3 salmon packets into the empty picnic bin.',
    ],
    [
      'M09',
      'May 04',
      'Michi',
      'stock',
      2,
      'I added 2 more packets. None of the packets have been used.',
    ],
    ['K01', 'Apr 05', 'Koko', 'collar', 'green', 'Nori’s collar is green.'],
    ['K02', 'Apr 12', 'Koko', 'collar', 'violet', 'Nori now wears a violet collar.'],
    ['M10', 'May 08', 'Michi', 'collar', 'blue', 'Miso’s new collar is blue from today.'],
  ].map(([id, stamp, owner, tag, value, text, echo, event]) => ({
    id,
    stamp,
    owner,
    tag,
    value,
    text,
    echo,
    event,
    date: '2026-' + (stamp.startsWith('Apr') ? '04' : '05') + '-' + stamp.slice(-2),
  }));
  const cases = [
    [
      'bell',
      'Extraction',
      'Which bell pattern and time did Michi record?',
      'chimes',
      ['M03'],
      '2 chimes at 20:00',
    ],
    [
      'pantry',
      'Multi-session sum',
      'How many salmon packets are in Miso’s picnic bin?',
      'stock',
      ['M08', 'M09'],
      '5 packets',
    ],
    [
      'visits',
      'Temporal order',
      'Among the recorded trips, which orchard was visited immediately before Lantern Orchard?',
      'visit',
      ['M06', 'M07'],
      'Willow',
    ],
    [
      'banner',
      'Knowledge update',
      'What were the original and updated lengths of Miso’s ribbon, in that order?',
      'ribbon',
      ['M04', 'M05'],
      '4.2 → 4.5 m',
    ],
    ['locker', 'Abstention', 'What is the number of Miso’s festival locker?', 'locker', [], none],
    [
      'collar',
      'Guest boundary',
      'What color was Miso’s collar as of May 6?',
      'collar',
      ['M01'],
      'amber',
    ],
  ].map(([id, slice, question, tag, gold, answer]) => ({
    id,
    slice,
    question,
    tag,
    gold,
    answer,
    owner: 'Michi',
    cutoff: '2026-05-06',
  }));
  const records = (ids) => ids.map((id) => ledger.find((row) => row.id === id));
  const originRows = (rows) => rows.filter((row) => !row.echo);
  const curated = (q) => records(q.gold);
  function retrieve(q, policy) {
    let list = ledger.filter((row) => row.tag === q.tag);
    if (policy.scope === 'guest') list = list.filter((row) => row.owner === q.owner);
    if (policy.cutoff === 'asof') list = list.filter((row) => row.date <= q.cutoff);
    list = originRows(list).sort(
      (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
    );
    return policy.depth === 'one' ? list.slice(0, 1) : list;
  }
  function read(q, rows, reader) {
    if (reader === 'careful') rows = rows.filter((row) => row.owner === q.owner);
    if (!rows.length) return reader === 'guess' ? '7' : none;
    const chronological = rows
      .slice()
      .sort(
        (a, b) => (a.event || a.date).localeCompare(b.event || b.date) || a.id.localeCompare(b.id),
      );
    const first = chronological[0],
      last = chronological.at(-1);
    if (reader === 'skim') {
      if (q.tag === 'stock') return last.value + ' packets';
      if (q.tag === 'visit') return last.value;
      if (q.tag === 'ribbon') return last.value + ' m';
    }
    if (q.tag === 'stock')
      return chronological.length >= 2
        ? chronological.reduce((sum, row) => sum + row.value, 0) + ' packets'
        : none;
    if (q.tag === 'visit') {
      const i = chronological.findIndex((row) => row.value === 'Lantern');
      return i > 0 ? chronological[i - 1].value : none;
    }
    if (q.tag === 'ribbon')
      return chronological.length >= 2 ? first.value + ' → ' + last.value + ' m' : none;
    return String(last.value);
  }
  function result(q, rows, reader) {
    const answer = read(q, rows, reader),
      ids = rows.map((r) => r.id);
    return {
      ids,
      answer,
      right: answer === q.answer,
      covered: q.gold.length ? q.gold.every((id) => ids.includes(id)) : null,
      foreign: rows.filter((r) => r.owner !== q.owner).map((r) => r.id),
      future: rows.filter((r) => r.date > q.cutoff).map((r) => r.id),
    };
  }
  const good = { scope: 'guest', cutoff: 'asof', depth: 'all', reader: 'careful' };
  const initial = { scope: 'all', cutoff: 'all', depth: 'one', reader: 'skim' };
  function run(policy) {
    const scores = cases.map((q) => ({
      id: q.id,
      normal: result(q, retrieve(q, policy), policy.reader),
      oracle: result(q, curated(q), policy.reader),
    }));
    return {
      policy: { ...policy },
      scores,
      right: scores.filter((r) => r.normal.right).length,
      covered: scores.filter((r) => r.normal.covered === true).length,
      answerable: cases.filter((q) => q.gold.length).length,
      oracle: scores.filter((r) => r.oracle.right).length,
      foreign: scores.filter((r) => r.normal.foreign.length).length,
      future: scores.filter((r) => r.normal.future.length).length,
      abstained: scores.find((r) => r.id === 'locker').normal.answer === none,
    };
  }
  const lensCases = [
    { id: 'pantry', depth: 'one', reader: 'careful', reason: 'search' },
    { id: 'visits', depth: 'all', reader: 'skim', reason: 'reader' },
    { id: 'banner', depth: 'one', reader: 'skim', reason: 'both' },
  ];
  function lens(scenario, evidence, reader) {
    const q = cases.find((q) => q.id === scenario.id),
      rows = evidence === 'curated' ? curated(q) : retrieve(q, { ...good, depth: scenario.depth });
    return result(q, rows, reader === 'careful' ? 'careful' : scenario.reader);
  }
  return { ledger, cases, none, good, initial, records, retrieve, result, run, lensCases, lens };
})();
if (typeof module === 'object' && module.exports) module.exports = ArchiveEngine;
