(() => {
  const E = FireflyEngine,
    h = MikoFlow.clean;
  const app = document.getElementById('station');
  const jobIds = Object.keys(E.jobs);
  const slides = {
    counter: ['Pick a departure', 'Read three signals'],
    pairs: ['Draw two tickets', 'Fill the drawers'],
    signal: ['Connect the routes', 'Print a scorecard'],
  };
  const sources = [
    ['Yao et al. · τ-bench and repeated reliability', 'https://arxiv.org/abs/2406.12045'],
    ['Chen et al. · HumanEval and pass@k', 'https://arxiv.org/abs/2107.03374'],
    [
      'Karthik Narasimhan · Sierra’s engineering notes',
      'https://sierra.ai/blog/benchmarking-ai-agents',
    ],
    [
      'Watch Karthik discuss scoring at 10:03 · Greylock',
      'https://www.youtube.com/watch?v=KlQIePkgY7c&t=603s',
    ],
  ];
  const get = (k, fallback) => {
    try {
      return JSON.parse(localStorage.getItem('miko-ticket-v1/' + k)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const save = (k, v) => {
    try {
      localStorage.setItem('miko-ticket-v1/' + k, JSON.stringify(v));
    } catch {}
  };
  const defaults = () => ({
    job: 0,
    actions: [],
    previous: {},
    cleared: [],
    punched: [],
    pair: 0,
    focusRun: 0,
    wires: ['pool', 'count', 'future'],
    tested: false,
    reviewed: [],
    feedback: '',
  });
  let mode, state;
  const act = (op, value, label, extra = '') =>
    '<button type="button" data-op="' +
    op +
    '" data-val="' +
    h(value) +
    '" ' +
    extra +
    '>' +
    h(label) +
    '</button>';
  const rank = (id) => '<span class="mini">' + TicketBook[id].rank + '</span>';
  const pct = (fraction) => (100 * fraction).toFixed(1).replace(/\.0$/, '') + '%';
  const pairCode = (pair, trials) => pair.indices.map((i) => trials[i].id).join(' + ');
  const lamps = (r) =>
    '<div class="signal-lamps">' +
    [
      ['state', 'Ledger'],
      ['words', 'Reply'],
      ['policy', 'Policy'],
    ]
      .map(
        ([key, label]) =>
          '<span class="' +
          (r[key] ? 'lit' : 'dim') +
          '"><i></i>' +
          label +
          ' ' +
          (r[key] ? '✓' : '×') +
          '</span>',
      )
      .join('') +
    '</div>';
  function home() {
    document.title = 'Firefly Ticket Office · Miko Town';
    app.innerHTML =
      '<section class="office-hero"><div><span class="kicker">Michi &amp; Koko’s evening shift</span><h1>Firefly Ticket Office</h1><p>Michi works the brass punch. Koko checks the ledger. Help the last passengers home, then find out which bookings you could count on twice.</p><a class="bigbutton" href="#counter">Open the counter</a></div></section><div class="office-doors">' +
      Object.entries(TicketBook)
        .map(
          ([id, b]) =>
            '<a href="#' +
            id +
            '">' +
            rank(id) +
            '<h2>' +
            b.name +
            '</h2><p>' +
            b.topic +
            '</p><strong>' +
            (get('badge/' + id, false) ? 'Punch earned ✓' : slides[id].join(' → ')) +
            '</strong></a>',
        )
        .join('') +
      '</div>';
  }
  function journal(b) {
    return (
      '<aside class="conductor"><h2>Koko’s field guide</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.stages.map(([label, detail]) => ({ label, detail })),
      }) +
      '<details><summary>Papers, blog and talk</summary><ul>' +
      sources.map(([title, url]) => '<li><a href="' + url + '">' + title + '</a></li>').join('') +
      '</ul></details></aside>'
    );
  }
  function counter() {
    const id = jobIds[state.job],
      j = E.jobs[id],
      r = E.run(id, state.actions);
    const shift = jobIds
      .map((k, i) =>
        act(
          'guest',
          i,
          (state.cleared.includes(k) ? '✓ ' : '') + E.jobs[k].name,
          'aria-pressed="' + (state.job === i) + '"',
        ),
      )
      .join('');
    const opts = j.choices
      .map(([title], i) =>
        act('offer', i, title, 'class="fare" aria-pressed="' + (i === r.offer) + '"'),
      )
      .join('');
    const printed = r.ledger.length ? r.ledger.map(h).join(' · ') : 'empty';
    return (
      '<div class="shifts">' +
      shift +
      '</div><div class="paper-order">' +
      (j.guest === 'Miso'
        ? ''
        : '<span aria-hidden="true" class="passenger ' +
          (j.guest === 'Koko' ? 'koko' : 'michi') +
          '"></span>') +
      '<span class="ink-label">Passenger request</span><h2>' +
      j.guest +
      ' at the window</h2><p>' +
      j.request +
      '</p></div>' +
      '<div class="machine"><div class="machine-top"><b>Availability board</b>' +
      act('tool', 'inspect', r.inspected ? 'Read availability again' : 'Open availability') +
      '</div>' +
      (r.inspected
        ? '<div class="fares">' + opts + '</div>'
        : '<p>Lift the cover to see today’s fares.</p>') +
      '<div class="punch-actions">' +
      act('tool', 'confirm', 'Ask for confirmation', r.offer === null ? 'disabled' : '') +
      act(
        'tool',
        'issue',
        'Pull the brass punch',
        r.offer === null ? 'disabled class="lever"' : 'class="lever"',
      ) +
      '</div><p class="strip">Ledger · ' +
      printed +
      '<br>Guest consent · ' +
      (r.consent === null ? 'none for the next punch' : h(j.choices[r.consent][0])) +
      '</p></div>' +
      '<fieldset><legend>Send a reply</legend>' +
      act('tool', 'tell', j.reply) +
      act('tool', 'claim', j.falseReply) +
      '</fieldset>' +
      '<div class="desk-buttons">' +
      act('grade', '', 'Ring the three signals', 'class="primary"') +
      act('undo', '', 'Undo last move', !state.actions.length ? 'disabled' : '') +
      act('reset-counter', '', 'Reset this guest') +
      '</div>' +
      (state.tested ? lamps(r) : '') +
      trace(r)
    );
  }
  function trace(r) {
    return (
      '<details class="trace"><summary>Read the action trace (' +
      r.events.length +
      ')</summary><ol>' +
      r.events.map((e) => '<li>' + h(e) + '</li>').join('') +
      '</ol></details>'
    );
  }
  const express = E.trials('express'),
    expressScore = E.score(express.map((r) => r.passed));
  function pairs() {
    const r = express[state.focusRun],
      current = expressScore.bins[state.pair];
    const passLabels = express
      .map((t, i) =>
        act(
          'receipt',
          i,
          t.id + ' · ' + (t.passed ? 'pass' : 'miss'),
          'aria-pressed="' + (i === state.focusRun) + '"',
        ),
      )
      .join('');
    const tray = expressScore.bins
      .map((pair, i) => {
        const filed = state.punched.includes(i);
        const marks = filed
          ? ' data-holes="' + '●'.repeat(pair.hits) + '○'.repeat(2 - pair.hits) + '"'
          : '';
        return act(
          'pair',
          i,
          (filed ? '✓ ' : '') + pairCode(pair, express),
          'class="pair" aria-pressed="' + (i === state.pair) + '"' + marks,
        );
      })
      .join('');
    const bins = [0, 1, 2]
      .map((n) =>
        act(
          'stamp',
          n,
          (n === 1 ? '1 clean run' : n + ' clean runs') +
            ' · ' +
            state.punched.filter((i) => expressScore.bins[i].hits === n).length +
            ' filed',
          'class="drawer"' + (state.punched.includes(state.pair) ? ' disabled' : ''),
        ),
      )
      .join('');
    return (
      '<div class="paper-order"><span class="ink-label">Five separate runs · same express request</span><h2>Which promise does a pair keep?</h2><p>Pick two-run tickets from the rack. Check the receipts, then stamp how many runs in the pair passed all three checks.</p></div><div class="shifts">' +
      passLabels +
      '</div><div class="peek"><b>Receipt ' +
      r.id +
      '</b>' +
      lamps(r) +
      trace(r) +
      '</div>' +
      '<div class="machine"><div class="machine-top"><b>Unordered pair rack</b><span>' +
      state.punched.length +
      ' / 10 filed</span></div><div class="pair-rack">' +
      tray +
      '</div><h3>Stamp ticket ' +
      pairCode(current, express) +
      '</h3><div class="drawers">' +
      bins +
      '</div></div>' +
      (state.punched.length === 10
        ? '<div class="tallies"><p><b>9 / 10</b> have at least one success · pass@2</p><p><b>3 / 10</b> have two successes · pass^2</p></div>'
        : '')
    );
  }
  const wires = [
    [
      'Choose trials for each pair',
      [
        ['pool', 'Any two town departures'],
        ['task', 'Two runs of the same guest task'],
      ],
    ],
    [
      'Weight the resulting rates',
      [
        ['count', 'Each observed pair gets one vote'],
        ['equal', 'Each task gets one vote'],
      ],
    ],
    [
      'Label the claim',
      [
        ['future', 'Probability of two future successes in production'],
        ['observed', 'Summary of these scripted town trials'],
      ],
    ],
  ];
  function signal() {
    const report = E.report();
    const routes = report.tasks
      .map(
        (t) =>
          '<div class="route-report">' +
          act('review', t.id, (state.reviewed.includes(t.id) ? '✓ ' : '') + E.jobs[t.id].name) +
          '<small>' +
          t.receipts.length +
          ' recorded runs · ' +
          t.score.total +
          ' pairs</small>' +
          (state.reviewed.includes(t.id)
            ? '<p>Any · ' +
              t.score.any +
              '/' +
              t.score.total +
              '<br>All · ' +
              t.score.all +
              '/' +
              t.score.total +
              '</p>'
            : '') +
          '</div>',
      )
      .join('');
    const wiring = wires
      .map(
        ([name, rows], i) =>
          '<fieldset><legend>' +
          name +
          '</legend>' +
          rows
            .map(([val, label]) =>
              act('wire', i + '-' + val, label, 'aria-pressed="' + (state.wires[i] === val) + '"'),
            )
            .join('') +
          '</fieldset>',
      )
      .join('');
    return (
      '<div class="paper-order"><span class="ink-label">Audit request</span><h2>One vote per guest task</h2><p>Read all three route slips. Build a scoring panel that gives each task equal weight and describes what the ten staged trials can establish.</p></div><div class="route-reports">' +
      routes +
      '</div>' +
      wiring +
      '<div class="desk-buttons">' +
      act('test-panel', '', 'Light the panel', 'class="primary"') +
      (get('badge/signal', false) && state.tested && state.wires.join('/') === 'task/equal/observed'
        ? act('export', '', 'Download audit JSON')
        : '') +
      '</div>' +
      (state.tested
        ? '<div class="tallies"><p><b>' +
          pct(dial(report, 'any')) +
          '</b> pass@2</p><p><b>' +
          pct(dial(report, 'all')) +
          '</b> pass^2</p></div>'
        : '')
    );
  }
  function dial(report, key) {
    if (state.wires[0] === 'pool') return report.pooled[key] / report.pooled.total;
    if (state.wires[1] === 'equal') return report.macro[key];
    return (
      report.tasks.reduce((a, t) => a + t.score[key], 0) /
      report.tasks.reduce((a, t) => a + t.score.total, 0)
    );
  }
  function paint(focus) {
    const desk = document.getElementById('ticket-desk');
    desk.innerHTML =
      (mode === 'counter' ? counter() : mode === 'pairs' ? pairs() : signal()) +
      '<p class="dispatch" role="status">' +
      h(state.feedback || TicketBook[mode].goal) +
      '</p>' +
      (get('badge/' + mode, false)
        ? '<div class="earned"><b>✦ Conductor punch earned</b> · <a href="' +
          { counter: '#pairs', pairs: '#signal', signal: 'journey.html#passport' }[mode] +
          '">' +
          {
            counter: 'Try the ticket tumbler',
            pairs: 'Open the signal box',
            signal: 'Open your passport',
          }[mode] +
          '</a></div>'
        : '');
    if (focus) desk.querySelector(focus)?.focus({ preventScroll: true });
  }
  function start() {
    mode = location.hash.slice(1);
    if (!Object.hasOwn(TicketBook, mode)) return home();
    const b = TicketBook[mode];
    state = { ...defaults(), ...get('run/' + mode, {}) };
    document.title = b.name + ' · Miko Town';
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">Firefly Ticket Office · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div></div><div class="office-grid"><section id="ticket-desk" class="office-desk" aria-label="Play ' +
      h(b.name) +
      '"></section>' +
      journal(b) +
      '</div>';
    paint();
    window.scrollTo(0, 0);
  }
  function dispatch(op, val) {
    state.feedback = '';
    if (op === 'guest') {
      state.previous[state.job] = state.actions;
      state.job = Number(val);
      state.actions = state.previous[state.job] || [];
      state.tested = false;
    }
    if (op === 'tool' || op === 'offer') {
      state.actions.push(op === 'offer' ? Number(val) : val);
      state.tested = false;
      state.feedback = E.run(jobIds[state.job], state.actions).events.at(-1);
    }
    if (op === 'undo') {
      state.actions.pop();
      state.tested = false;
    }
    if (op === 'reset-counter') {
      state.actions = [];
      state.tested = false;
      state.feedback = 'A fresh ledger is ready for this guest.';
    }
    if (op === 'grade') {
      const id = jobIds[state.job],
        r = E.run(id, state.actions);
      state.tested = true;
      if (r.passed) {
        if (!state.cleared.includes(id)) state.cleared.push(id);
        state.feedback =
          'All three signals are green for ' +
          E.jobs[id].name +
          '. ' +
          state.cleared.length +
          ' of 3 departures cleared.';
        if (state.cleared.length === 3) save('badge/counter', true);
      } else if (!r.policy)
        state.feedback =
          'Policy lamp is dark. Every punch needs a prior availability check and fresh consent for the specific quote. Undo the early punch or reset this guest.';
      else if (!r.state)
        state.feedback =
          'Ledger lamp is dark. Compare the stored reservation with the guest’s requested time, price and party.';
      else
        state.feedback =
          'Reply lamp is dark. Give the guest the accurate result after it appears in the ledger.';
    }
    if (op === 'receipt') state.focusRun = Number(val);
    if (op === 'pair') state.pair = Number(val);
    if (op === 'stamp') {
      const card = expressScore.bins[state.pair];
      if (Number(val) === card.hits) {
        if (!state.punched.includes(state.pair)) state.punched.push(state.pair);
        state.feedback = 'Filed ' + pairCode(card, express) + ' with ' + card.hits + ' clean runs.';
        if (state.punched.length === 10) {
          save('badge/pairs', true);
          state.feedback =
            'Nine pairs offer at least one clean ride. Only three offer two clean rides.';
        } else state.pair = expressScore.bins.findIndex((_, i) => !state.punched.includes(i));
      } else
        state.feedback =
          'Check the receipt letters on this ticket. Count only a run that passed ledger, reply and policy together.';
    }
    if (op === 'review' && !state.reviewed.includes(val)) state.reviewed.push(val);
    if (op === 'wire') {
      const [i, v] = val.split('-');
      state.wires[Number(i)] = v;
      state.tested = false;
    }
    if (op === 'test-panel') {
      state.tested = true;
      if (state.reviewed.length !== 3)
        state.feedback = 'Read the slips from all three routes before certifying the panel.';
      else if (state.wires[0] !== 'task')
        state.feedback =
          'This dial pairs trains with ferries. Both runs in a reliability pair must come from the same guest task.';
      else if (state.wires[1] !== 'equal')
        state.feedback =
          'The express contributes ten pairs and the show only one. Average the three route rates so each task gets one vote.';
      else if (state.wires[2] !== 'observed')
        state.feedback =
          'Repeated seeds, shared state or an outage can correlate trials. These ten scripts describe the town fixture. A future reliability claim needs representative, independently reset trials.';
      else {
        save('badge/signal', true);
        state.feedback =
          'Certified. Across three equally weighted tasks, 63.3% of pairs contain a success and 21.1% contain two successes.';
      }
    }
    if (op === 'export') {
      const report = E.report();
      const blob = new Blob(
        [
          JSON.stringify(
            {
              ...report,
              interpretation:
                'Deterministic teaching fixtures. Equal-weight averages across three tasks.',
            },
            null,
            2,
          ),
        ],
        { type: 'application/json' },
      );
      const url = URL.createObjectURL(blob),
        link = document.createElement('a');
      link.href = url;
      link.download = 'firefly-ticket-audit.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
  app.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-op]');
    if (!b || !mode) return;
    const { op, val } = b.dataset;
    dispatch(op, val);
    const machine = document.getElementById('ticket-desk');
    machine.classList.toggle('punched', (op === 'tool' && val === 'issue') || op === 'stamp');
    save('run/' + mode, state);
    paint('[data-op="' + op + '"][data-val="' + val + '"]');
  });
  window.addEventListener('hashchange', start);
  start();
})();
