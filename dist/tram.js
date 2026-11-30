(() => {
  const E = TramEngine,
    B = TramBook,
    h = MikoFlow.clean,
    shell = document.getElementById('rail');
  const catalog = TownTrail.collect(
    JSON.parse(document.getElementById('trail-quests').textContent),
  );
  const stationIds = Object.keys(B.stations),
    ids = Object.keys(B.games);
  const get = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem('miko-tram-v1/' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const set = (key, value) => {
    try {
      localStorage.setItem('miko-tram-v1/' + key, JSON.stringify(value));
    } catch {}
  };
  const btn = (op, value, label, attrs = '') =>
    '<button type="button" data-op="' +
    op +
    '" data-val="' +
    h(value) +
    '" ' +
    attrs +
    '>' +
    h(label) +
    '</button>';
  const pct = (n) => (n === null ? 'undefined' : (n * 100).toFixed(1).replace(/\.0$/, '') + '%');
  const score = (n) => (n / 100).toFixed(2);
  const initial = (mode) =>
    mode === 'depot'
      ? {
          threshold: 90,
          firstThreshold: null,
          locked: null,
          inspected: [],
          admitted: [],
          reveals: 0,
          filed: false,
        }
      : { step: 0, choice: '', localReady: false, receipts: [], shown: false, won: false };
  let mode = '',
    state,
    message = '',
    activeStation = '',
    angle = null,
    frame = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function journeyURL(url, station) {
    const [file, fragment] = url.split('#');
    return file + '?tram=' + station + (fragment ? '#' + fragment : '');
  }
  function placeCar(deg) {
    angle = deg;
    const el = document.getElementById('cat-car');
    if (!el) return;
    const a = (deg * Math.PI) / 180;
    el.style.left = 50 + 38.3 * Math.cos(a) + '%';
    el.style.top = 50.7 + 28.2 * Math.sin(a) + '%';
  }
  function stationDirectory(id) {
    const station = B.stations[id];
    const matches = catalog.filter((g) => station.pages.includes(g.url.split('.')[0]));
    const groups = [...new Set(matches.map((g) => g.area))];
    const featured = {
      library: 'The Hidden Stacks',
      works: 'Cat Circuit Workshop',
      fair: 'Firefly Ticket Office',
      plaza: 'Plaza playrooms',
    }[id];
    return (
      '<div class="arrival"><span class="ink-label">At the platform</span><h2>' +
      station.name +
      '</h2><p>' +
      station.area +
      ' · ' +
      matches.length +
      ' games</p></div><div class="directory">' +
      groups
        .map((area) => {
          const doors = matches.filter((g) => g.area === area);
          return (
            '<details' +
            (area === featured ? ' open' : '') +
            '><summary>' +
            h(area) +
            ' <small>' +
            doors.length +
            '</small></summary><ul>' +
            doors
              .map(
                (g) =>
                  '<li><a class="game-door" href="' +
                  journeyURL(g.url, id) +
                  '"><span>' +
                  h(g.title) +
                  '</span><small>' +
                  TownTrail.ranks[g.level] +
                  (g.done() ? ' · ✓' : '') +
                  '</small></a></li>',
              )
              .join('') +
            '</ul></details>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function stopLinks(id) {
    const i = stationIds.indexOf(id),
      previous = stationIds[(i + 3) % 4],
      next = stationIds[(i + 1) % 4];
    return (
      '<a href="#ride/' +
      previous +
      '">← ' +
      B.stations[previous].sign +
      '</a><a href="#ride/' +
      next +
      '">' +
      B.stations[next].sign +
      ' →</a>'
    );
  }
  function arrived(id) {
    activeStation = id;
    set('docked', id);
    const visits = new Set(get('visits', []));
    visits.add(id);
    set('visits', [...visits]);
    document.getElementById('arrivals').innerHTML = stationDirectory(id);
    document.getElementById('rail-controls').innerHTML = stopLinks(id);
    document.getElementById('tram-status').textContent =
      'Arrived at ' + B.stations[id].name + '. ' + visits.size + ' of 4 stops visited.';
    document
      .querySelectorAll('.tram-pin')
      .forEach((a) => a.setAttribute('aria-current', a.dataset.stop === id ? 'location' : 'false'));
  }
  function ride(id) {
    const target = B.stations[id].angle;
    cancelAnimationFrame(frame);
    const start = angle ?? target,
      delta = ((((target - start + 540) % 360) + 360) % 360) - 180;
    if (reduced.matches || Math.abs(delta) < 0.1) {
      placeCar(target);
      arrived(id);
      return;
    }
    document.getElementById('tram-status').textContent = 'Riding to ' + B.stations[id].name + '…';
    document.getElementById('arrivals').innerHTML =
      '<div class="arrival"><h2>Next stop</h2><p>' + B.stations[id].name + '</p></div>';
    const startTime = performance.now(),
      duration = 400 + Math.abs(delta) * 5;
    function tick(t) {
      const progress = Math.min(1, (t - startTime) / duration),
        ease = progress * progress * (3 - 2 * progress);
      placeCar(start + delta * ease);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else {
        placeCar(target);
        arrived(id);
      }
    }
    frame = requestAnimationFrame(tick);
  }
  function map(id) {
    if (mode !== 'map') {
      const prev = get('docked', 'plaza');
      activeStation = stationIds.includes(prev) ? prev : 'plaza';
      angle = B.stations[activeStation].angle;
      shell.innerHTML =
        '<div class="heading"><div><span class="kicker">Michi &amp; Koko’s valley railway</span><h1>Catmint Tram</h1><p>Tap a station to ride there and find its games.</p></div></div><div class="rail-layout map-layout"><div class="map-controls"><div class="town-map" aria-label="Four-stop railway map"><img src="assets/town-tram.webp" alt="A loop of track connects four stations around a pond and a little footbridge.">' +
        stationIds
          .map((k) => {
            const s = B.stations[k];
            return (
              '<a class="tram-pin pin-' +
              k +
              '" data-stop="' +
              k +
              '" href="#ride/' +
              k +
              '" style="left:' +
              s.x +
              '%;top:' +
              s.y +
              '%" aria-label="Ride to ' +
              s.name +
              '">' +
              s.sign +
              '</a>'
            );
          })
          .join('') +
        '<div id="cat-car" aria-hidden="true"><i></i><b></b></div></div><p class="tram-status" id="tram-status" role="status"></p><nav id="rail-controls" class="rail-controls" aria-label="Adjacent stations"></nav></div><section id="arrivals" class="arrival-board" aria-label="Station game directory"></section><div class="shift-cards">' +
        ids
          .map(
            (k) =>
              '<a href="#' +
              k +
              '"><small>' +
              B.games[k].rank +
              '</small><strong>' +
              B.games[k].name +
              '</strong><span>' +
              B.games[k].topic +
              '</span></a>',
          )
          .join('') +
        '</div></div>';
      placeCar(angle);
    }
    mode = 'map';
    document.title = 'Catmint Tram · Miko Town';
    ride(id);
  }
  function notes(b) {
    return (
      '<aside class="tram-notes"><h2>Conductor’s handbook</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.steps.map(([label, detail]) => ({ label, detail })),
      }) +
      '<details><summary>Papers &amp; engineering notes</summary><ul>' +
      B.refs.map(([n, u]) => '<li><a href="' + u + '">' + n + '</a></li>').join('') +
      '</ul></details></aside>'
    );
  }
  const actionNames = {
    router: 'Query router',
    local: 'Local engine',
    scorer: 'Answer scorer',
    express: 'Express engine',
  };
  function tally(summary) {
    return (
      '<div class="readouts"><p><b>' +
      summary.cost +
      '</b> bells paid</p><p><b>' +
      summary.correct +
      ' / ' +
      summary.n +
      '</b> correct</p><p><b>' +
      summary.express +
      ' / ' +
      summary.n +
      '</b> express calls</p></div>'
    );
  }
  function itemized(r) {
    return (
      '<div class="routed-slip"><b>' +
      h(r.answer) +
      ' · ' +
      (r.correct ? 'correct' : 'miss') +
      '</b><p>' +
      h(r.why) +
      '</p><small>' +
      r.actions.map((k) => actionNames[k] + ' ' + E.fares[k]).join(' + ') +
      ' = ' +
      r.cost +
      ' bells</small></div>'
    );
  }
  function onTracks(chosen) {
    return (
      '<div class="track-switch" aria-label="Engine choice"><span class="rail-cat ' +
      (mode === 'relay' ? 'koko' : 'michi') +
      '" aria-hidden="true"></span><div class="line local ' +
      (chosen === 'local' ? 'selected' : '') +
      '"><i></i><b>Local</b></div><div class="line express ' +
      (chosen === 'express' ? 'selected' : '') +
      '"><i></i><b>Express</b></div></div>'
    );
  }
  function practice() {
    const cascade = mode === 'relay',
      done = state.step >= E.practice.length,
      summary = E.summarize(state.receipts);
    if (done)
      return (
        '<div class="paper-job"><span class="ink-label">End of shift</span><h2>' +
        (state.won ? 'Conductor stamp earned' : 'Check the shift ledger') +
        '</h2><p>' +
        (cascade
          ? 'Serve all four guests correctly for at most 148 bells. The same car can be right on one order and wrong on the next.'
          : 'The switch follows its threshold even when the chosen answer misses. Compare the four receipts.') +
        '</p></div>' +
        tally(summary) +
        '<ol class="shift-ledger">' +
        state.receipts
          .map((r, i) => '<li><strong>Ticket ' + (i + 1) + '</strong>' + itemized(r) + '</li>')
          .join('') +
        '</ol>' +
        btn('reset', '', 'Replay shift') +
        (state.won
          ? '<a class="next-shift" href="#' +
            (cascade ? 'depot' : 'relay') +
            '">Take the next shift →</a>'
          : '')
      );
    const row = E.practice[state.step],
      current = state.shown ? state.receipts.at(-1) : null;
    let controls = '';
    if (current)
      controls =
        itemized(current) +
        btn(
          'next',
          '',
          state.step === 3 ? 'Close the shift' : 'Next passenger',
          'class="fare-button"',
        );
    else if (cascade && !state.localReady)
      controls = btn('local-run', '', 'Run local and score · 12 bells', 'class="fare-button"');
    else if (cascade)
      controls =
        '<div class="routed-slip"><b>Local answer · ' +
        h(row.local) +
        '</b><p>Answer reliability score · ' +
        score(row.reliability) +
        '</p><small>Local 10 + scorer 2 already paid.</small></div><div class="levers">' +
        btn('keep', '', 'Deliver local answer') +
        btn('upgrade', '', 'Call express · 50 more bells') +
        '</div>';
    else
      controls =
        '<p>Query-only score · <b>' +
        score(row.route) +
        '</b>. Send to express at 0.70 or above.</p><div class="levers">' +
        btn(
          'choose',
          'local',
          'Set switch to local',
          'aria-pressed="' + (state.choice === 'local') + '"',
        ) +
        btn(
          'choose',
          'express',
          'Set switch to express',
          'aria-pressed="' + (state.choice === 'express') + '"',
        ) +
        '</div>' +
        btn(
          'dispatch',
          '',
          'Dispatch chosen engine',
          'class="fare-button"' + (state.choice ? '' : ' disabled'),
        );
    const spent = summary.cost + (current ? 0 : cascade ? (state.localReady ? 12 : 0) : 1);
    return (
      '<div class="paper-job"><span class="ink-label">Passenger ' +
      (state.step + 1) +
      ' of 4 · ' +
      row.id +
      '</span><h2>' +
      h(row.request) +
      '</h2></div>' +
      onTracks(current?.engine || state.choice || (state.localReady ? 'local' : '')) +
      controls +
      '<p class="running-fare">Shift fare · ' +
      spent +
      ' bells</p><p class="caption">' +
      (cascade
        ? 'Local generation costs 10 bells, scoring costs 2, and express costs 50. The gate score can be wrong.'
        : 'Every prompt costs 1 bell to route. One local generation costs 10 and one express generation costs 50. All fares are fictional.') +
      '</p>'
    );
  }
  function curveBoard(n) {
    const points = Array.from({ length: n }, (_, i) => E.coverage(i + 1));
    return (
      '<figure class="risk-board"><figcaption>Errors among accepted local answers</figcaption><div class="risk-bars">' +
      [1, 2, 3, 4]
        .map((k) => {
          const point = points[k - 1];
          return (
            '<div><div class="risk-column">' +
            (point ? '<i style="height:' + 100 * point.risk + '%"></i>' : '') +
            '</div><b>' +
            (point ? pct(point.risk) : '—') +
            '</b><small>' +
            25 * k +
            '% local</small></div>'
          );
        })
        .join('') +
      '</div><p>' +
      (n
        ? 'Latest point · ' + points.at(-1).errors + ' errors / ' + n + ' local answers.'
        : 'At zero local answers the conditional error rate is undefined.') +
      '</p></figure>'
    );
  }
  function depot() {
    if (state.locked === null) {
      const selected = E.calibration.filter((r) => E.route(r, state.threshold) === 'express');
      return (
        '<div class="paper-job"><span class="ink-label">Calibration timetable</span><h2>Target two express calls in four</h2><p>Pick a threshold using practice prompts. A score equal to the threshold goes to express.</p></div><label class="threshold">Express threshold <b>' +
        score(state.threshold) +
        '</b><input id="threshold" type="range" min="0" max="100" step="5" value="' +
        state.threshold +
        '"></label><div class="cal-grid">' +
        E.calibration
          .map(
            (r) =>
              '<div><b>' +
              r.id +
              ' · ' +
              score(r.route) +
              '</b><p>' +
              h(r.request) +
              '</p><span>' +
              E.route(r, state.threshold) +
              '</span></div>',
          )
          .join('') +
        '</div><p><b>' +
        selected.length +
        ' / 4</b> express on calibration</p>' +
        btn(
          'lock',
          '',
          state.reveals ? 'Lock an exploratory replay' : 'Lock and open held-out tickets',
          'class="fare-button"',
        ) +
        (state.reveals
          ? '<p class="caption">These test tickets have already been revealed on this device.</p>'
          : '')
      );
    }
    const r = E.run(state.locked),
      inspected = state.inspected,
      n = state.admitted.length;
    return (
      '<div class="paper-job"><span class="ink-label">' +
      (state.reveals === 1 ? 'First held-out run' : 'Exploratory replay') +
      '</span><h2>Locked threshold · ' +
      score(state.locked) +
      '</h2><p>Compare query routing with a local-first cascade that accepts a local answer at 0.80 reliability or above.</p></div>' +
      '<div class="comparison">' +
      [
        ['Query route', r.routed],
        ['Answer cascade', r.cascaded],
      ]
        .map(
          ([name, m]) =>
            '<article><h3>' +
            name +
            '</h3>' +
            tally(m) +
            '<p>Local coverage · ' +
            pct(m.coverage) +
            '<br>Local error rate · ' +
            pct(m.risk) +
            '</p></article>',
        )
        .join('') +
      '</div>' +
      '<h2>Inspect a departure</h2><div class="levers">' +
      E.held
        .map((x) => btn('inspect', x.id, x.id + (inspected.includes(x.id) ? ' ✓' : '')))
        .join('') +
      '</div>' +
      (state.last ? caseView(r, state.last) : '') +
      '<h2>Build the risk–coverage curve</h2><p>Admit one local answer at a time, starting with the lowest query score. The ordering favors local. Its errors still need measuring.</p>' +
      '<div class="levers">' +
      E.held
        .map((row) =>
          btn(
            'admit',
            row.id,
            row.id + ' · ' + score(row.route),
            state.admitted.includes(row.id) ? 'disabled' : '',
          ),
        )
        .join('') +
      '</div>' +
      curveBoard(n) +
      '<div class="levers">' +
      btn('file', '', 'File the audit', 'class="fare-button"') +
      (state.filed ? btn('export', '', 'Download audit JSON') : '') +
      btn('recalibrate', '', 'Try another threshold') +
      '</div>'
    );
  }
  function caseView(report, id) {
    const row = E.held.find((x) => x.id === id),
      i = E.held.indexOf(row);
    return (
      '<div class="routed-slip"><b>' +
      id +
      ' · ' +
      h(row.request) +
      '</b><p>Query score · ' +
      score(row.route) +
      ' / local answer rating · ' +
      score(row.reliability) +
      '</p><p>Local · ' +
      h(row.local) +
      '<br>Express · ' +
      h(row.express) +
      '</p><p>Routed fare · ' +
      report.routed.receipts[i].cost +
      ' / cascade fare · ' +
      report.cascaded.receipts[i].cost +
      ' bells</p><p>' +
      h(row.why) +
      '</p></div>'
    );
  }
  function paint(focus) {
    const d = document.getElementById('driver');
    d.innerHTML =
      (mode === 'depot' ? depot() : practice()) +
      '<p class="driver-note" role="status">' +
      h(message || B.games[mode].goal) +
      '</p>' +
      (get('badge/' + mode, false)
        ? '<p class="rail-stamp">✦ Conductor stamp · <a href="#ride/plaza">Back to the tram map</a></p>'
        : '');
    if (focus) d.querySelector(focus)?.focus({ preventScroll: true });
  }
  function start() {
    const fragment = location.hash.slice(1);
    if (!ids.includes(fragment)) {
      const named = fragment.split('/')[1],
        last = get('docked', 'plaza');
      map(stationIds.includes(named) ? named : stationIds.includes(last) ? last : 'plaza');
      return;
    }
    cancelAnimationFrame(frame);
    mode = fragment;
    state = get('draft/' + mode, initial(mode));
    message = '';
    const b = B.games[mode];
    document.title = b.name + ' · Miko Town';
    shell.innerHTML =
      '<div class="heading"><div><span class="kicker">Catmint Tram · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div><a href="#ride/plaza">Tram map</a></div><div class="rail-layout"><section class="driver" id="driver" aria-label="' +
      b.name +
      '"></section>' +
      notes(b) +
      '</div>';
    paint();
    window.scrollTo(0, 0);
  }
  function doPractice(op, val) {
    const row = E.practice[state.step],
      cascade = mode === 'relay';
    if (op === 'reset') {
      state = initial(mode);
      message = 'A fresh shift is ready.';
      return;
    }
    if (!row) return;
    if (op === 'choose') state.choice = val;
    if (op === 'dispatch' && !state.shown) {
      if (E.route(row, 70) !== state.choice) {
        message = 'Check the 0.70 rule before pulling away. The switch can still be changed.';
        return;
      }
      state.receipts.push(E.direct(row, state.choice));
      state.shown = true;
      message = 'One engine ran. Its receipt is ready.';
    }
    if (op === 'local-run') {
      state.localReady = true;
      message = 'The local answer and its scorer have both run.';
    }
    if ((op === 'keep' || op === 'upgrade') && state.localReady && !state.shown) {
      state.receipts.push(E.relay(row, op === 'upgrade'));
      state.shown = true;
      message = 'The fare includes every action taken for this passenger.';
    }
    if (op === 'next' && state.shown) {
      state.step++;
      state.choice = '';
      state.shown = false;
      state.localReady = false;
      message = '';
      if (state.step === E.practice.length) {
        const r = E.summarize(state.receipts);
        state.won = !cascade || (r.correct === 4 && r.cost <= 148);
        if (state.won) set('badge/' + mode, true);
        else
          message =
            'Replay the shift and inspect the order itself. A high score can accompany an incorrect local answer, and the express can also miss.';
      }
    }
  }
  function doDepot(op, val) {
    if (op === 'lock') {
      if (E.calibration.filter((r) => E.route(r, state.threshold) === 'express').length !== 2) {
        message = 'Adjust the threshold until exactly two calibration tickets take express.';
        return;
      }
      state.locked = state.threshold;
      state.firstThreshold ??= state.threshold;
      state.reveals++;
      state.last = '';
      message = 'Operating point frozen. The held-out outcomes are now visible.';
    }
    if (op === 'inspect') {
      if (!state.inspected.includes(val)) state.inspected.push(val);
      state.last = val;
      message = 'Opened both stored outputs for ' + val + '.';
    }
    if (op === 'admit') {
      const p = E.coverage(state.admitted.length + 1);
      if (val !== p.ids.at(-1)) {
        message = 'Check the remaining query scores. Admit the smallest one next.';
        return;
      }
      state.admitted.push(val);
      message = 'Coverage ' + pct(p.coverage) + ' · conditional local error ' + pct(p.risk) + '.';
    }
    if (op === 'file') {
      if (!state.inspected.includes('H4') || state.admitted.length !== 4)
        message =
          'Inspect the low-score seat-count ticket and plot all four coverage points before filing.';
      else {
        state.filed = true;
        set('badge/depot', true);
        message =
          'Audit filed. Both policies have receipts, and every point records its own denominator.';
      }
    }
    if (op === 'recalibrate') {
      const reveals = state.reveals;
      state = {
        ...initial('depot'),
        threshold: state.locked,
        firstThreshold: state.firstThreshold,
        reveals,
      };
      message = 'The held-out set has been seen. Further runs are exploratory.';
    }
    if (op === 'export' && state.filed) {
      const a = document.createElement('a'),
        doc = {
          ...E.run(state.locked),
          reveal: state.reveals,
          firstPolicy: E.run(state.firstThreshold),
          evaluation: state.reveals === 1 ? 'first reveal' : 'exploratory replay',
        };
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }),
      );
      a.href = url;
      a.download = 'catmint-routing-audit.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      message = 'Exported the frozen policy, outputs, fares and risk–coverage points.';
    }
  }
  shell.addEventListener('click', (e) => {
    const b = e.target.closest('[data-op]');
    if (!b || mode === 'map') return;
    const { op, val } = b.dataset;
    message = '';
    if (mode === 'depot') doDepot(op, val);
    else doPractice(op, val);
    set('draft/' + mode, state);
    paint('[data-op="' + op + '"][data-val="' + val + '"]');
  });
  shell.addEventListener('input', (e) => {
    if (e.target.id !== 'threshold') return;
    state.threshold = Number(e.target.value);
    message = '';
    set('draft/depot', state);
    const parent = e.target.closest('label');
    parent.querySelector('b').textContent = score(state.threshold);
    document
      .querySelectorAll('.cal-grid span')
      .forEach((v, i) => (v.textContent = E.route(E.calibration[i], state.threshold)));
    document.querySelector('.cal-grid + p b').textContent =
      E.calibration.filter((r) => E.route(r, state.threshold) === 'express').length + ' / 4';
  });
  window.addEventListener('hashchange', start);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) start();
  });
  start();
})();
