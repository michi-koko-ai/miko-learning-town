const DomeRooms = (() => {
  const B = DomeBelief,
    prior = [3, 5],
    gain = B.optimalObservation(prior, B.clear, [1, 1]);
  const cards = [
    { moon: 12, star: 2, sound: 'high' },
    { moon: 3, star: 8, sound: 'low' },
  ];
  const trains = [
    [12, 2],
    [3, 8],
  ];
  const levers = [
      B.payoffs,
      [
        [10, -40],
        [-8, 10],
      ],
    ],
    fees = [
      [1, 1],
      [4, 1],
      [18, 5],
    ];
  const btn = (k, label, off = false) =>
    '<button data-act="' + k + '" ' + (off ? 'disabled' : '') + '>' + label + '</button>';
  const row = (...a) => '<div class="controls">' + a.join('') + '</div>';
  const panel = (label, txt) =>
    '<div class="plate"><small>' + label + '</small><strong>' + txt + '</strong></div>';
  const dec = (f) => (f[0] / f[1]).toFixed(2);
  const beads = (m, s) =>
    '<div class="beads" aria-label="' +
    m +
    ' Moon beads and ' +
    s +
    ' Star beads">' +
    '<i class="gold">☾</i>'.repeat(m) +
    '<i class="blue">✦</i>'.repeat(s) +
    '</div>';
  function fresh() {
    return {
      stage: 0,
      done: false,
      note: '',
      open: [],
      selected: [],
      trays: [],
      peek: [false, false],
      branches: [null, null],
      fee: 0,
      deliveries: [],
      belief: { moon: [3, 5], samples: [] },
      fogged: false,
    };
  }
  function show(id, r) {
    if (id === 'shadows') {
      const c = cards[Math.min(r.stage, 1)];
      return (
        '<h2>Lift the training shutters</h2><p>The new bell rang <b>' +
        c.sound +
        '</b>. Open both labeled archive shutters. Hang a possibility charm on every gear that could have made that sound.</p><div class="plates">' +
        ['Moon', 'Star']
          .map((s, i) =>
            panel(
              s + ' gear',
              r.open.includes(i) ? [c.moon, c.star][i] + ' matching shifts' : 'Shutter closed',
            ),
          )
          .join('') +
        '</div>' +
        row(
          ...['Moon', 'Star'].map((v, i) =>
            btn('open' + i, 'Lift ' + v + ' shutter', r.open.includes(i)),
          ),
        ) +
        row(
          ...['Moon', 'Star'].map((v, i) =>
            btn('pick' + i, (r.selected.includes(i) ? '✦ ' : '○ ') + v + ' is possible'),
          ),
          btn('accept', 'Hang the charms'),
        ) +
        '<p class="minor">Clear archive · 15 Moon faults and 10 Star faults across 25 labeled shifts.</p>'
      );
    }
    if (id === 'orrery') {
      const n = Math.min(r.stage, 1),
        c = cards[n],
        pair = trains[n],
        total = r.trays.reduce((v, i) => v + pair[i], 0);
      return (
        '<h2>Fill the belief ring</h2><p>Filter the archive to <b>' +
        c.sound +
        '</b>. Fit the matching Moon and Star bead trains into the ring, then choose its Moon fraction.</p>' +
        beads(r.trays.includes(0) ? c.moon : 0, r.trays.includes(1) ? c.star : 0) +
        row(
          btn('load0', 'Load ' + c.moon + ' Moon beads', r.trays.includes(0)),
          btn('load1', 'Load ' + c.star + ' Star beads', r.trays.includes(1)),
        ) +
        '<div class="reading">Moon beads ' +
        (r.trays.includes(0) ? c.moon : 0) +
        ' · All matching beads ' +
        total +
        '</div>' +
        row(...['3/5', '6/7', '3/11', '1'].map((v) => btn('fraction:' + v, v)))
      );
    }
    if (id === 'gears') {
      const idx = Math.min(r.stage, 1),
        p = levers[idx];
      return (
        '<h2>Balance the lever trays</h2><p>Three of five hidden faults are Moon. Pull a lever’s weighing chain to inspect both possible payoffs, then choose a lever.</p><div class="plates">' +
        ['Moon', 'Star']
          .map((a, i) =>
            panel(
              a + ' lever',
              r.peek[i]
                ? '(3 × ' + p[i][0] + ' + 2 × ' + p[i][1] + ') / 5 = ' + dec(B.value(prior, a, p))
                : 'Moon fault ' + p[i][0] + ' · Star fault ' + p[i][1],
            ),
          )
          .join('') +
        '</div>' +
        row(btn('weigh0', 'Weigh Moon'), btn('weigh1', 'Weigh Star')) +
        row(btn('Moon', 'Pull Moon lever'), btn('Star', 'Pull Star lever'))
      );
    }
    if (id === 'bell') {
      const net = r.branches.every(Boolean)
        ? B.plan(prior, B.clear, { high: r.branches[0], low: r.branches[1] }, fees[r.fee])
        : null;
      return (
        '<h2>Hang a two-branch plan</h2><p>Tap the two branch hangers to choose their gears. Price a contingent plan before hearing a sound.</p>' +
        row(
          ...['high', 'low'].map((v, i) =>
            btn('branch' + i, v + ' → ' + (r.branches[i] || 'empty')),
          ),
        ) +
        '<div class="plates">' +
        panel('Immediate Moon', '2.80') +
        panel('Bell fee', dec(fees[r.fee])) +
        panel('Gross listening payoff', net ? dec(net.gross) : '—') +
        panel('Listening after fee', net ? dec(net.net) : '—') +
        '</div>' +
        row(
          btn('buy', 'Buy the reading'),
          btn('skip', 'Act immediately'),
          btn('tie', 'Both plans tie'),
        ) +
        '<p class="minor">Use the best branch for each sound. Koko will bring three different fee tokens.</p>'
      );
    }
    const seen = r.belief.samples.length;
    if (r.stage < 3) {
      const records = [
        'Delivery a · obs-17 · high',
        'Delivery b · obs-17 · high',
        'Delivery c · obs-18 · high',
      ];
      return (
        '<h2>Inspect the glass negatives</h2><div class="plates">' +
        panel('Incoming receipt', records[r.stage]) +
        panel('Moon ring', B.show(r.belief.moon)) +
        '</div><p>In this booth, a fresh exposure is independent given the fixed gear. Some deliveries repeat the same exposure.</p>' +
        row(
          btn('new', 'Develop as a new exposure'),
          btn('duplicate', 'File as a repeated exposure'),
        ) +
        '<p class="minor">' +
        seen +
        ' unique exposures developed</p>'
      );
    }
    const old = B.plan(prior, B.fog, { high: 'Moon', low: 'Star' }, [1, 1]);
    return (
      '<h2>Switch calibration lenses</h2><p>A new shift begins at 3/5. The held-out fog lens is 55% correct. Keep yesterday’s branches fixed and develop their expected payoff.</p>' +
      row(btn('fog', 'Fit the fog calibration')) +
      '<div class="plates">' +
      panel('Old clear policy', r.fogged ? dec(old.net) + ' in fog' : '5.40 in clear sky') +
      panel('Immediate action', '2.80') +
      '</div><p>How much expected payoff does using the stale policy lose against acting now?</p>' +
      row(...['0.90', '1.90', '3.60'].map((v) => btn('regret:' + v, v)))
    );
  }
  function act(id, r, k) {
    if (r.done) return;
    if (id === 'shadows') {
      if (/^open[01]$/.test(k)) {
        const v = +k.slice(-1);
        if (!r.open.includes(v)) r.open.push(v);
        return;
      }
      if (/^pick[01]$/.test(k)) {
        const v = +k.slice(-1);
        r.selected = r.selected.includes(v)
          ? r.selected.filter((i) => i !== v)
          : [...r.selected, v];
        return;
      }
      if (k === 'accept') {
        if (r.open.length !== 2 || r.selected.length !== 2) {
          r.note =
            'Open both shutters. A gear remains possible whenever it has a positive matching count.';
          return;
        }
        r.stage++;
        r.done = r.stage === 2;
        r.open = [];
        r.selected = [];
        r.note = r.done
          ? 'Both sounds can occur under either gear. The sound narrows the odds.'
          : 'Now test a low sound against the same archive.';
      }
    } else if (id === 'orrery') {
      if (/^load[01]$/.test(k)) {
        const v = +k.slice(-1);
        if (!r.trays.includes(v)) r.trays.push(v);
        return;
      }
      if (k.startsWith('fraction:')) {
        const data = B.evidence(prior, B.clear, cards[r.stage].sound);
        if (r.trays.length !== 2 || k.slice(9) !== B.show(data.moon)) {
          r.note = 'Use both matching trains. Divide the Moon count by their combined count.';
          return;
        }
        r.stage++;
        r.done = r.stage === 2;
        r.trays = [];
        r.note = r.done
          ? 'The orrery balances for both observations.'
          : 'High gives 6/7 Moon. Build the low ring next.';
      }
    } else if (id === 'gears') {
      if (/^weigh[01]$/.test(k)) {
        r.peek[+k.slice(-1)] = true;
        return;
      }
      if (['Moon', 'Star'].includes(k)) {
        if (!r.peek.every(Boolean) || !B.best(prior, levers[r.stage]).actions.includes(k)) {
          r.note = 'Inspect both weighted trays and pull the lever with higher expected payoff.';
          return;
        }
        r.stage++;
        r.done = r.stage === 2;
        r.peek = [false, false];
        r.note = r.done
          ? 'The expensive Moon mistake makes Star preferable at the same prior.'
          : 'Koko now adds a fragile Moon gear. A wrong Moon pull costs 40.';
      }
    } else if (id === 'bell') {
      if (/^branch[01]$/.test(k)) {
        const i = +k.slice(-1);
        r.branches[i] = r.branches[i] === 'Moon' ? 'Star' : 'Moon';
        return;
      }
      if (['buy', 'skip', 'tie'].includes(k)) {
        if (r.branches[0] !== 'Moon' || r.branches[1] !== 'Star') {
          r.note =
            'Use the orrery: high favors Moon, low favors Star. Tap a hanger again to rotate it.';
          return;
        }
        const diff = B.compare(gain.voi, fees[r.fee]),
          best = diff > 0 ? 'buy' : diff < 0 ? 'skip' : 'tie';
        if (k !== best) {
          r.note = 'Compare the two after-fee values. Mark equality when both pay the same.';
          return;
        }
        if (r.fee === 2) {
          r.done = true;
          r.note = 'At a fee of 3.60 the two strategies both net 2.80.';
        } else {
          r.fee++;
          r.note = 'A new fee token rolls into the tray.';
        }
      }
    } else if (r.stage < 3) {
      const sample = {
          sample: r.stage === 2 ? 'obs-18' : 'obs-17',
          calibration: 'clear',
          sound: 'high',
        },
        dup = r.belief.samples.some((s) => s.sample === sample.sample);
      if (!['new', 'duplicate'].includes(k)) return;
      if ((k === 'duplicate') !== dup) {
        r.note = dup
          ? 'Same physical exposure. Counting it again would make the ring falsely read 24/25.'
          : 'This is the first delivery of this independently generated exposure.';
        return;
      }
      r.belief = B.read(r.belief, sample, { clear: B.clear });
      r.stage++;
      r.note = 'Developed ring · ' + B.show(r.belief.moon) + '.';
    } else {
      if (k === 'fog') {
        r.fogged = true;
        r.note = 'The old policy now nets 0.90. The immediate policy earns 2.80.';
      }
      if (k.startsWith('regret:')) {
        if (!r.fogged || k !== 'regret:1.90') {
          r.note = 'Fit the new lens, then subtract the old policy’s fog payoff from 2.80.';
          return;
        }
        r.done = true;
        r.note = 'Recalibration changes which action is worth taking.';
      }
    }
  }
  return { btn, row, panel, dec, beads, fresh, show, act };
})();
