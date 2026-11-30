/* Authored town fixtures use integer fares and percentage scores for reproducible receipts. */
const TramEngine = (() => {
  const fares = { router: 1, local: 10, scorer: 2, express: 50 };
  function ticket(id, request, route, reliability, local, express, accepted, why) {
    return { id, request, route, reliability, local, express, accepted, why };
  }
  const practice = [
    ticket(
      'P1',
      'A bun costs 3 bells. What do two buns cost?',
      20,
      95,
      '6 bells',
      '6 bells',
      ['6 bells'],
      'Two times three is six.',
    ),
    ticket(
      'P2',
      'Three wagons hold 7 crates each. After removing 4 broken crates, how many remain?',
      75,
      30,
      '21 crates',
      '17 crates',
      ['17 crates'],
      'Three times seven minus four is seventeen.',
    ),
    ticket(
      'P3',
      'On the sign “Oak, Ash, Elm”, return only the middle tree.',
      70,
      92,
      'Ash',
      'Elm',
      ['Ash'],
      'Ash is the second tree. The express made a mistake on this run.',
    ),
    ticket(
      'P4',
      'Ten blue flags and two green flags hang up. Four blue flags fall. How many blue flags remain?',
      10,
      96,
      '8 blue',
      '6 blue',
      ['6 blue'],
      'Only the ten blue flags matter. Ten minus four is six.',
    ),
  ];
  const calibration = [
    { id: 'C1', request: 'Coordinate two repeating train schedules.', route: 90 },
    { id: 'C2', request: 'Explain a fare with two exception clauses.', route: 70 },
    { id: 'C3', request: 'Read the single fare printed on a sign.', route: 40 },
    { id: 'C4', request: 'Make an announcement sound friendlier.', route: 10 },
  ];
  const held = [
    ticket(
      'H1',
      'One tram starts at 09:00 every 12 minutes. Another starts at 09:06 every 18 minutes. When do they first depart together?',
      95,
      20,
      '09:36',
      '09:24',
      ['09:24'],
      '09:24 is 24 minutes after 09:00 and 18 minutes after 09:06.',
    ),
    ticket(
      'H2',
      'Return only the sum of 14 and 9.',
      80,
      95,
      '23',
      '23',
      ['23'],
      'Both recorded answers equal twenty-three.',
    ),
    ticket(
      'H3',
      'Politely tell a passenger that trams stop at dusk.',
      65,
      90,
      'Please note that the trams stop at dusk.',
      'A gentle reminder: trams stop at dusk.',
      ['Please note that the trams stop at dusk.', 'A gentle reminder: trams stop at dusk.'],
      'Both fixture replies preserve the closing time and meet the courtesy rubric.',
    ),
    ticket(
      'H4',
      'Each of 3 tram cars has 8 seats. Five seats are occupied and two others are out of service. How many are open?',
      5,
      92,
      '19',
      '17',
      ['17'],
      'Twenty-four seats minus five occupied and two out of service leaves seventeen.',
    ),
  ];
  const route = (row, threshold) => (row.route >= threshold ? 'express' : 'local');
  function receipt(row, engine, actions) {
    const answer = row[engine];
    return {
      id: row.id,
      engine,
      answer,
      correct: row.accepted.includes(answer),
      actions,
      cost: actions.reduce((n, a) => n + fares[a], 0),
      why: row.why,
    };
  }
  function direct(row, engine) {
    return receipt(row, engine, ['router', engine]);
  }
  function relay(row, escalate) {
    return receipt(
      row,
      escalate ? 'express' : 'local',
      escalate ? ['local', 'scorer', 'express'] : ['local', 'scorer'],
    );
  }
  function summarize(receipts) {
    const n = receipts.length,
      weak = receipts.filter((r) => r.engine === 'local'),
      misses = weak.filter((r) => !r.correct).length;
    return {
      n,
      correct: receipts.filter((r) => r.correct).length,
      express: n - weak.length,
      weak: weak.length,
      weakErrors: misses,
      risk: weak.length ? misses / weak.length : null,
      coverage: n ? weak.length / n : null,
      cost: receipts.reduce((total, r) => total + r.cost, 0),
    };
  }
  function coverage(k) {
    const rows = [...held].sort((a, b) => a.route - b.route).slice(0, k);
    const errors = rows.filter((r) => !r.accepted.includes(r.local)).length;
    return {
      ids: rows.map((r) => r.id),
      k: rows.length,
      errors,
      coverage: rows.length / held.length,
      risk: rows.length ? errors / rows.length : null,
    };
  }
  function run(threshold) {
    const routed = held.map((row) => direct(row, route(row, threshold))),
      cascaded = held.map((row) => relay(row, row.reliability < 80));
    return {
      fixture: 'catmint-tram-v1',
      threshold,
      gate: 80,
      fares: { ...fares },
      calibration: calibration.map((r) => ({ ...r, engine: route(r, threshold) })),
      routed: { receipts: routed, ...summarize(routed) },
      cascaded: { receipts: cascaded, ...summarize(cascaded) },
      heldOut: held.map((r) => ({ ...r })),
      curve: Array.from({ length: held.length + 1 }, (_, k) => coverage(k)),
    };
  }
  return { practice, calibration, held, fares, route, direct, relay, summarize, coverage, run };
})();
if (typeof module === 'object' && module.exports) module.exports = TramEngine;
