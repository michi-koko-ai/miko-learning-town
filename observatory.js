(() => {
  const E = Observatory,
    h = MikoFlow.clean,
    app = document.getElementById('dome');
  const ids = Object.keys(TraceBook),
    baseline = E.observe(),
    sky = E.batch();
  const get = (k, fallback) => {
    try {
      return JSON.parse(localStorage.getItem('miko-trace-v1/' + k)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const save = (k, v) => {
    try {
      localStorage.setItem('miko-trace-v1/' + k, JSON.stringify(v));
    } catch {}
  };
  const btn = (op, val, text, attrs = '') =>
    '<button type="button" data-op="' +
    op +
    '" data-val="' +
    h(val) +
    '" ' +
    attrs +
    '>' +
    h(text) +
    '</button>';
  const pressed = (on) => 'aria-pressed="' + Boolean(on) + '"';
  const toggle = (xs, id) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]);
  const defaults = {
    stars: () => ({ level: 0, picks: [], evidence: '', won: false }),
    clock: () => ({ level: 0, cursor: 0, tune: '', branch: '', won: false }),
    shutter: () => ({
      phase: 0,
      head: [],
      slots: 2,
      deadline: 140,
      captured: false,
      picks: [],
      won: false,
    }),
  };
  let mode = '',
    state,
    message = '';
  function home() {
    document.title = 'Firefly Trace Observatory · Miko Town';
    app.innerHTML =
      '<section class="dome-hero"><div><span class="kicker">Michi &amp; Koko’s night shift</span><h1>Firefly Trace Observatory</h1><p>A guest asks where to see fireflies. Follow the sparks through two tool calls, one retry and the reply that finally reaches the pond.</p><a class="bigbutton" href="#stars">Open the telescope</a></div></section><div class="dome-doors">' +
      ids
        .map(
          (id) =>
            '<a href="#' +
            id +
            '"><span class="mini">' +
            TraceBook[id].rank +
            '</span><h2>' +
            TraceBook[id].name +
            '</h2><p>' +
            TraceBook[id].topic +
            '</p>' +
            (get('badge/' + id, false) ? '<b>Star chart earned ✓</b>' : '') +
            '</a>',
        )
        .join('') +
      '</div>';
  }
  function notes(b) {
    return (
      '<aside class="night-notes"><h2>Koko’s sky journal</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.steps.map(([label, detail]) => ({ label, detail })),
      }) +
      '<details><summary>How this maps to agent tools</summary><p>The OpenAI Agents SDK can group two agent runs in one workflow trace. Its generation, tool and handoff spans let you inspect individual operations. These town instruments use OpenTelemetry-style identifiers on a fictional trace.</p></details>' +
      '<details><summary>Papers, specifications and talk</summary><ul>' +
      TraceSources.map(([t, u]) => '<li><a href="' + u + '">' + t + '</a></li>').join('') +
      '</ul></details></aside>'
    );
  }
  function note(label, title, body) {
    return (
      '<div class="paper-note"><span class="ink-label">' +
      label +
      '</span><h2>' +
      title +
      '</h2><p>' +
      body +
      '</p></div>'
    );
  }
  const atlas = [
    {
      title: 'Gather Michi’s fireflies',
      prompt:
        'Keep the stars belonging to request …4701. One visitor reused a span ID and links to our request.',
      nodes: [
        ['plan', baseline.spans[1]],
        ['fail', baseline.spans[3]],
        ['neighbor', sky[2].spans[1]],
        ['weather', baseline.spans[6]],
      ],
      hub: 'Trace …4701',
      wanted: ['plan', 'fail', 'weather'],
    },
    {
      title: 'Attach the second attempt',
      prompt:
        'Use the retry’s recorded parentSpanId to attach its single solid parent edge. Its link points back to the delay.',
      nodes: [
        ['backoff', baseline.spans[4]],
        ['root', baseline.spans[0]],
        ['first', baseline.spans[3]],
      ],
      hub: 'Retry …a5',
      wanted: ['root'],
    },
    {
      title: 'Open the wait-all gate',
      prompt:
        'Connect the two linked workers on wait.all and pin the recorded rule that made both results necessary.',
      nodes: [
        ['first', baseline.spans[3]],
        ['catalog', baseline.spans[5]],
        ['plan', baseline.spans[1]],
        ['weather', baseline.spans[6]],
      ],
      hub: 'Wait …a7',
      wanted: ['catalog', 'weather'],
    },
  ];
  const starSlots = [
    [22, 22],
    [78, 22],
    [22, 78],
    [78, 78],
  ];
  function atlasGame() {
    const plate = atlas[state.level],
      options = plate.nodes;
    const points = options.map((_, i) =>
      options.length === 3 && i === 2 ? [50, 78] : starSlots[i],
    );
    const edges = options
      .map(([id], i) =>
        state.picks.includes(id)
          ? '<line x1="50" y1="48" x2="' +
            points[i][0] +
            '" y2="' +
            points[i][1] +
            '" ' +
            (state.level === 2 ? 'stroke-dasharray="3 3"' : '') +
            '/>'
          : '',
      )
      .join('');
    return (
      note('Glass plate ' + (state.level + 1) + ' of 3', plate.title, plate.prompt) +
      '<div class="glass-sky"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      edges +
      '</svg><span class="star-hub">' +
      plate.hub +
      '</span>' +
      options
        .map(
          ([id, s], i) =>
            '<button type="button" data-op="star" data-val="' +
            id +
            '" class="fire-star" style="left:' +
            points[i][0] +
            '%;top:' +
            points[i][1] +
            '%" ' +
            pressed(state.picks.includes(id)) +
            '><strong>✦ ' +
            h(s.name) +
            '</strong><small>Trace …' +
            s.traceId.slice(-4) +
            ' · span …' +
            s.spanId.slice(-2) +
            '</small></button>',
        )
        .join('') +
      '</div>' +
      '<details class="manifest"><summary>Inspect full identifiers and recorded edges</summary><ul>' +
      [
        ...options.map((x) => x[1]),
        ...(state.level === 1 ? [baseline.spans[5]] : state.level === 2 ? [baseline.spans[7]] : []),
      ]
        .map(
          (s) =>
            '<li><b>' +
            s.name +
            '</b><br>Trace <code>' +
            s.traceId +
            '</code><br>Span <code>' +
            s.spanId +
            '</code> · Parent <code>' +
            (s.parentSpanId || 'none') +
            '</code>' +
            (s.links.length
              ? '<br>Links ' +
                s.links
                  .map(
                    (l) => '<code>…' + l.traceId.slice(-4) + '/…' + l.spanId.slice(-2) + '</code>',
                  )
                  .join(', ')
              : '') +
            (s.name === 'wait.all' ? '<br>town.wait.mode = all · town.blocking = true' : '') +
            '</li>',
        )
        .join('') +
      '</ul></details>' +
      (state.level === 2
        ? '<fieldset><legend>Evidence for blocking</legend>' +
          btn('evidence', 'parent', 'They share a parent', pressed(state.evidence === 'parent')) +
          btn(
            'evidence',
            'wait',
            'wait.mode=all and blocking=true',
            pressed(state.evidence === 'wait'),
          ) +
          '</fieldset>'
        : '') +
      btn('develop', '', 'Develop this plate', 'class="gold"')
    );
  }
  function clockRun() {
    if (state.level === 1)
      return E.observe(state.tune === 'weather' ? 40 : 60, state.tune === 'catalog' ? 30 : 50);
    return E.observe(state.level === 2 ? 95 : 60);
  }
  function waterfall(run) {
    const limit = 160;
    return (
      '<div class="sky-clock"><div class="clock-head"><b>Span waterfall</b><span>0 ───── 160 ms</span></div>' +
      run.spans
        .map((s) => {
          const x = (s.start / limit) * 100,
            w = ((s.end - s.start) / limit) * 100;
          return (
            '<div class="clock-row"><span>' +
            h(s.name) +
            (s.status === 'Error' ? ' ✕' : '') +
            '</span><div class="time-lane"><i class="bar ' +
            (s.status === 'Error'
              ? 'failed'
              : s.name === 'wait.all'
                ? 'waiting'
                : s.parentSpanId
                  ? 'worker'
                  : 'root') +
            '" style="left:' +
            x +
            '%;width:' +
            w +
            '%"></i><b class="needle" style="left:' +
            (state.cursor / limit) * 100 +
            '%"></b></div><small>' +
            s.start +
            '–' +
            s.end +
            '</small></div>'
          );
        })
        .join('') +
      '<p class="clock-key">✕ Failed attempt · Striped wait bar spans both readers. Times in milliseconds.</p></div>'
    );
  }
  function clockGame() {
    const run = clockRun(),
      level = state.level;
    const head = [
      [
        'Find the join',
        'Set the eyepiece to the first millisecond when synthesis can start. Both catalog and weather results must be ready.',
      ],
      [
        'Tune one branch',
        'Spend one 20 ms tune-up. Choose a worker branch that brings delivery down to 104 ms. Watch the join move.',
      ],
      [
        'Catch the storm',
        'Weather now lasts 95 ms. Mark the end of the response and name the branch that holds the gate open.',
      ],
    ][level];
    return (
      note('Exposure ' + (level + 1) + ' of 3', head[0], head[1]) +
      waterfall(run) +
      '<div class="scrubber"><label for="time-cursor">Eyepiece · <b id="time-label">' +
      state.cursor +
      ' ms</b></label><input type="range" id="time-cursor" min="0" max="160" value="' +
      state.cursor +
      '"><span id="live-spans"></span></div>' +
      (level === 1
        ? '<fieldset><legend>Fit one tune-up</legend>' +
          btn('tune', 'weather', 'Weather −20 ms', pressed(state.tune === 'weather')) +
          btn(
            'tune',
            'catalog',
            'Second catalog attempt −20 ms',
            pressed(state.tune === 'catalog'),
          ) +
          '</fieldset>'
        : '') +
      (level === 2
        ? '<fieldset><legend>Last worker to finish</legend>' +
          btn('branch', 'catalog', 'Catalog retry chain', pressed(state.branch === 'catalog')) +
          btn('branch', 'weather', 'Weather reader', pressed(state.branch === 'weather')) +
          '</fieldset>'
        : '') +
      '<div class="clock-readings"><span>Root elapsed <b>' +
      run.elapsed +
      ' ms</b></span><span>Sum of non-root bars <b>' +
      run.sum +
      ' ms</b></span></div>' +
      btn('expose-clock', '', 'Mark this exposure', 'class="gold"')
    );
  }
  function scrub() {
    const run = clockRun(),
      t = state.cursor,
      active = run.spans.filter((s) => s.parentSpanId && s.start <= t && t < s.end);
    document.getElementById('time-label').textContent = t + ' ms';
    document.getElementById('live-spans').textContent = active.length
      ? 'Active · ' + active.map((s) => s.name).join(', ')
      : t >= run.elapsed
        ? 'The response has ended.'
        : 'No worker is active.';
    document.querySelectorAll('.needle').forEach((n) => (n.style.left = (100 * t) / 160 + '%'));
  }
  function headPhase() {
    return (
      note(
        'At the telescope entrance',
        'Decide before outcomes arrive',
        'Five traces begin together. Put the two selected by the town’s head rule into jars. Take the last ID byte modulo five and keep remainders zero and two.',
      ) +
      '<div class="envelopes">' +
      sky
        .map((t) =>
          btn(
            'pick-head',
            t.id,
            t.id + ' · byte ' + t.traceId.slice(-2),
            pressed(state.head.includes(t.id)),
          ),
        )
        .join('') +
      '</div>' +
      jarRow(state.head) +
      btn('seal-head', '', 'Seal the head decision', 'class="gold"')
    );
  }
  function jarRow(picks) {
    return (
      '<div class="jar-row" aria-label="Two export jars">' +
      [0, 1]
        .map(
          (i) =>
            '<div class="fire-jar ' +
            (picks[i] ? 'full' : '') +
            '"><i></i><b>' +
            h(picks[i] || 'Empty') +
            '</b></div>',
        )
        .join('') +
      '</div>'
    );
  }
  function tailPhase() {
    const exp = state.captured ? E.expose(state.slots, state.deadline) : null;
    return (
      note(
        'At the collector',
        'Keep the retry and the slowest remaining request',
        'Use two export jars. Give priority to complete traces with an error in any span. Fill remaining space by root duration. The five traces reach the buffer together in T0–T4 order.',
      ) +
      '<p class="head-result">Head jars · ' +
      state.head.join(' + ') +
      ' · chosen before outcomes</p><fieldset><legend>Temporary trace slots</legend>' +
      [2, 5].map((n) => btn('slots', n, n + ' slots', pressed(state.slots === n))).join('') +
      '</fieldset>' +
      '<fieldset><legend>Decision deadline</legend>' +
      [140, 240].map((n) => btn('deadline', n, n + ' ms', pressed(state.deadline === n))).join('') +
      '</fieldset>' +
      btn('capture', '', 'Run the collector', 'class="gold"') +
      (exp
        ? '<div class="arrival-cards">' +
          exp.rows
            .map(
              (r) =>
                '<button type="button" data-op="pick-tail" data-val="' +
                r.id +
                '" ' +
                pressed(state.picks.includes(r.id)) +
                ' ' +
                (r.complete ? '' : 'disabled') +
                '><b>' +
                r.id +
                '</b><span>' +
                (r.stored
                  ? (r.complete ? 'Complete' : 'Partial') +
                    ' · ' +
                    r.seen +
                    '/' +
                    r.expected +
                    ' spans'
                  : 'Overflow · dropped') +
                '</span>' +
                (r.stored
                  ? '<small>Root ' +
                    (r.rootMs === null ? 'pending' : r.rootStatus + ' · ' + r.rootMs + ' ms') +
                    '<br>Child error observed · ' +
                    (r.anyError ? 'yes' : 'no') +
                    '</small>'
                  : '') +
                '</button>',
            )
            .join('') +
          '</div><p class="collector-note">A full buffer drops new arrivals. The fixture’s span inventory lets this classroom collector count missing spans at the deadline.</p>' +
          jarRow(state.picks) +
          btn('audit', '', 'Certify these two jars', 'class="gold"')
        : '')
    );
  }
  function finished() {
    const labels = {
      stars:
        'The chart preserves the failed attempt, its successful retry, their parent and the two links on the join.',
      clock:
        'The baseline took 124 ms. Moving weather to 95 ms raised the response time to 139 ms. The root and the overlapping work have different durations.',
      shutter:
        'T1 kept its error even though its root succeeded. T3 filled the other jar with a 220 ms root. Both traces are complete at this fixture’s 240 ms deadline.',
    };
    return (
      note('Star chart earned', TraceBook[mode].name, labels[mode]) +
      (mode === 'clock' ? waterfall(E.observe(95)) : '') +
      (mode === 'shutter'
        ? jarRow(state.picks) + btn('download', '', 'Download OTLP trace JSON', 'class="gold"')
        : '') +
      '<div class="end-links">' +
      btn('reset', '', 'Replay instrument') +
      '<a href="' +
      { stars: '#clock', clock: '#shutter', shutter: 'journey.html#course-observer' }[mode] +
      '">' +
      {
        stars: 'Try the waterfall clock',
        clock: 'Open the sampling shutter',
        shutter: 'See the observability course',
      }[mode] +
      ' →</a></div>'
    );
  }
  function paint(focus) {
    const desk = document.getElementById('night-desk');
    const body = state.won
      ? finished()
      : mode === 'stars'
        ? atlasGame()
        : mode === 'clock'
          ? clockGame()
          : state.phase === 0
            ? headPhase()
            : tailPhase();
    desk.innerHTML =
      body +
      '<p class="keeper" role="status">' +
      h(message || (state.won ? 'Chart saved on this device.' : TraceBook[mode].goal)) +
      '</p>';
    if (mode === 'clock' && !state.won) scrub();
    if (focus) desk.querySelector(focus)?.focus({ preventScroll: true });
  }
  function start() {
    mode = location.hash.slice(1);
    if (!ids.includes(mode)) return home();
    state = get('draft/' + mode, defaults[mode]());
    message = '';
    const b = TraceBook[mode];
    document.title = b.name + ' · Miko Town';
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">Firefly Trace Observatory · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div><a href="observatory.html">Dome</a></div><div class="night-grid"><section id="night-desk" class="night-desk" aria-label="' +
      b.name +
      '"></section>' +
      notes(b) +
      '</div>';
    paint();
    window.scrollTo(0, 0);
  }
  function win() {
    state.won = true;
    save('badge/' + mode, true);
    message = 'A new star chart is recorded in your passport.';
  }
  function plateAction(op, val) {
    if (op === 'star') {
      state.picks =
        state.level === 1 ? (state.picks.includes(val) ? [] : [val]) : toggle(state.picks, val);
      return;
    }
    if (op === 'evidence') {
      state.evidence = val;
      return;
    }
    if (op !== 'develop') return;
    if (!E.sameSet(state.picks, atlas[state.level].wanted)) {
      message = [
        'Check the trace ID on each star. A shared span suffix or link can lead to a different request.',
        'Read the retry’s parentSpanId. Its link to backoff is a separate relationship.',
        'Match both span references on wait.all. The failed attempt did not supply the final catalog result.',
      ][state.level];
      return;
    }
    if (state.level === 2 && state.evidence !== 'wait') {
      message =
        'Read the two wait attributes. Shared parentage alone cannot establish a blocking dependency.';
      return;
    }
    if (state.level === 2) win();
    else {
      state.level++;
      state.picks = [];
      message = 'Plate developed. The next instrument is ready.';
    }
  }
  function clockAction(op, val) {
    if (op === 'tune') {
      state.tune = val;
      message = 'One tuning wheel moved. The waterfall has been recomputed.';
      return;
    }
    if (op === 'branch') {
      state.branch = val;
      return;
    }
    if (op !== 'expose-clock') return;
    const r = clockRun();
    if (state.level === 0 && state.cursor !== r.join) {
      message =
        'The gate opens when both branches finish. Compare the ends of the retry and weather bars.';
      return;
    }
    if (state.level === 1 && r.elapsed > 104) {
      message =
        'The catalog chain still holds the gate. Shortening the weather reader left the finish at 124 ms.';
      return;
    }
    if (state.level === 2 && (state.cursor !== r.elapsed || state.branch !== r.blocking)) {
      message = 'Follow the later branch into the join, then add synthesis and delivery.';
      return;
    }
    if (state.level === 2) win();
    else {
      state.level++;
      state.cursor = 0;
      message = 'Exposure recorded. A new timing condition is on the drum.';
    }
  }
  function shutterAction(op, val) {
    if (op === 'pick-head') state.head = toggle(state.head, val).slice(-2);
    if (op === 'seal-head') {
      if (!E.sameSet(state.head, E.head())) {
        message = 'Check the final byte on each envelope. Keep remainder zero or two.';
        return;
      }
      state.phase = 1;
      message = 'The head sampler kept T0 and T2. Now try choosing after spans arrive.';
    }
    if (op === 'slots' || op === 'deadline') {
      state[op] = Number(val);
      state.captured = false;
      state.picks = [];
      message = 'Collector changed. Run a fresh five-trace window.';
    }
    if (op === 'capture') {
      state.captured = true;
      state.picks = [];
      message = 'The collector reached the deadline. Inspect complete and missing records.';
    }
    if (op === 'pick-tail') state.picks = toggle(state.picks, val).slice(-2);
    if (op === 'audit') {
      const exp = E.expose(state.slots, state.deadline);
      if (!exp.rows.every((r) => r.stored)) {
        message =
          'Overflow dropped later traces. The two export jars can share a larger temporary buffer.';
        return;
      }
      if (!exp.rows.every((r) => r.complete)) {
        message =
          'The root ended before all spans arrived. T1’s failed attempt reaches this collector at 230 ms.';
        return;
      }
      if (!E.sameSet(state.picks, exp.picked)) {
        message = 'First keep the trace with any Error span, then the longest remaining root.';
        return;
      }
      win();
    }
    if (op === 'download' && state.won) {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(E.otlp(state.picks), null, 2)], { type: 'application/json' }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'firefly-traces.otlp.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      message = 'Exported both selected traces with identifiers, links, timestamps and status.';
    }
  }
  app.addEventListener('input', (e) => {
    if (e.target.id === 'time-cursor') {
      state.cursor = Number(e.target.value);
      save('draft/clock', state);
      scrub();
    }
  });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-op]');
    if (!b) return;
    const { op, val } = b.dataset;
    message = '';
    if (op === 'reset') {
      state = defaults[mode]();
      message = 'A fresh night shift is ready.';
    } else if (mode === 'stars') plateAction(op, val);
    else if (mode === 'clock') clockAction(op, val);
    else shutterAction(op, val);
    save('draft/' + mode, state);
    paint('[data-op="' + op + '"][data-val="' + val + '"]');
  });
  window.addEventListener('hashchange', start);
  start();
})();
