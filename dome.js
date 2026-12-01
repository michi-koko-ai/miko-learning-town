(() => {
  const E = DomeDuel,
    B = DomeBelief,
    R = DomeRooms,
    book = DomeBook,
    ids = Object.keys(book),
    icons = ['🏮', '🪐', '⚙️', '🔔', '🔮', '🦉'],
    app = document.querySelector('#dome'),
    ns = 'miko-dome-v1/',
    q = (k) => document.getElementById(k),
    btn = R.btn,
    row = R.row,
    dec = R.dec;
  let id = '',
    room,
    roomLog = [],
    flag,
    g,
    cmds = [],
    stage,
    timer = null,
    auto = true,
    key = '',
    audio = null,
    audioUrl = '';
  const get = (k, v) => {
    try {
      return JSON.parse(localStorage.getItem(ns + k)) ?? v;
    } catch {
      return v;
    }
  };
  const set = (k, v) => {
    try {
      localStorage.setItem(ns + k, JSON.stringify(v));
    } catch {}
  };
  const earned = (k) => get('stamp/' + k, false) === true;
  function home() {
    const next = ids.find((k) => !earned(k)) || 'comet';
    return (
      '<section class="hero"><div class="hero-box"><h1>Starbell Telescope Dome</h1><p>The telescope has stopped between two constellations. Michi can hear a bell behind the gears. Help Koko decide what the sound tells them before the nebula owl closes the dome.</p><a class="btn" href="#' +
      next +
      '">' +
      (next === 'shadows' ? 'Lift the first shutter' : 'Resume your night shift') +
      ' →</a></div></section><h2 style="margin-top:24px">The observatory trail</h2><p>' +
      ids.filter(earned).length +
      ' of 6 keepsakes collected</p><div class="cards">' +
      ids
        .map(
          (k, i) =>
            '<a class="ticket" href="#' +
            k +
            '"><span class="rank">' +
            book[k].rank +
            ' · Floor ' +
            (i + 1) +
            '</span><h3>' +
            icons[i] +
            ' ' +
            book[k].name +
            '</h3><p>' +
            book[k].topic +
            '</p><b>' +
            (earned(k) ? '✓ ' + book[k].reward : 'Climb to this room →') +
            '</b></a>',
        )
        .join('') +
      '</div>'
    );
  }
  function nav() {
    return (
      '<nav class="rooms" aria-label="Observatory floors">' +
      ids
        .map(
          (k, i) =>
            '<a href="#' +
            k +
            '" aria-label="Floor ' +
            (i + 1) +
            ' · ' +
            book[k].name +
            '" ' +
            (k === id ? 'aria-current="page"' : '') +
            '>' +
            icons[i] +
            ' ' +
            (i + 1) +
            (earned(k) ? ' ✓' : '') +
            '</a>',
        )
        .join('') +
      '</nav>'
    );
  }
  function bench() {
    return (
      '<details class="side" id="bench"><summary>Try Koko’s two-tool agent</summary><p>Choose a calibration and a bell fee. The local planner buys a reading only if it improves expected payoff after the fee. Inspect the call IDs and the exposure used by its belief store.</p><div class="settings">' +
      select('benchSky', 'Calibration', ['clear', 'fog'], 0) +
      select('benchFee', 'Fee', ['1', '3.60', '4'], 0) +
      select('benchSound', 'Recorded bell', ['high', 'low'], 0) +
      '<label><span><input type="checkbox" id="benchRepeat" checked> Redeliver the same result</span></label>' +
      btn('runBench', 'Run the local agent') +
      '</div><ol id="benchTrace" aria-live="polite"></ol><a href="https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/starbell-agent.cjs">Run this adapter locally</a></details>'
    );
  }
  function runBench() {
    const v = DomeHarness.run(
      ['clear', 'fog'][+q('benchSky').value],
      ['1', '3.60', '4'][+q('benchFee').value],
      ['high', 'low'][+q('benchSound').value],
      q('benchRepeat').checked,
    );
    q('benchTrace').innerHTML = v.events
      .map((e) => {
        let body = '';
        if (e.kind === 'decision')
          body = v.decision + ' · listen ' + dec(e.listenNet) + ' / immediate ' + dec(e.immediate);
        else if (e.kind === 'call')
          body = e.id + ' · ' + e.tool + '(' + Object.values(e.input).join(', ') + ')';
        else if (e.kind === 'result')
          body =
            e.id +
            ' · ' +
            Object.entries(e.result)
              .map(([k, x]) => k + '=' + x)
              .join(' · ');
        else
          body =
            e.id +
            ' / delivery ' +
            e.delivery +
            ' · ' +
            e.sample +
            ' · ' +
            (e.accepted ? 'incorporated' : 'already seen') +
            ' · Moon ' +
            B.show(e.moon);
        return '<li><b>' + e.actor + '</b> · ' + body + '</li>';
      })
      .join('');
  }
  function shell() {
    const b = book[id];
    return (
      nav() +
      '<div class="floorhead"><div><p class="rank">Floor ' +
      (ids.indexOf(id) + 1) +
      ' · ' +
      b.rank +
      '</p><h1>' +
      b.name +
      '</h1><p>' +
      b.story +
      '</p></div><img src="assets/nebula-owl.webp" alt="Nebula owl holding a brass observation lens"></div><section id="play" class="board"></section><section class="field">' +
      MikoFlow.html(b) +
      '</section>' +
      (id === 'bell' ? bench() : '') +
      '<div class="side"><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a> · <a href="field-note-37.html">Read the observatory letter</a></div>'
    );
  }
  function stamp() {
    if (!earned(id)) {
      set('stamp/' + id, true);
      app.querySelector('.rooms').outerHTML = nav();
    }
  }
  function gift() {
    const next = ids[ids.indexOf(id) + 1];
    return (
      '<div class="gift">✦ Keepsake earned · ' +
      book[id].reward +
      ' &nbsp; <a href="' +
      (next ? '#' + next : 'dome.html') +
      '">' +
      (next ? 'Visit ' + book[next].name : 'Return to the dome gate') +
      ' →</a></div>'
    );
  }
  function restore(k) {
    if (k && /^[\w:/.-]+$/.test(k) && document.activeElement === document.body)
      app.querySelector('[data-act="' + k + '"]:not(:disabled)')?.focus({ preventScroll: true });
  }
  function paintRoom() {
    const f = document.activeElement?.dataset.act;
    q('play').innerHTML =
      R.show(id, room) +
      (id === 'shadows' ? row(btn('tone', 'Hear this bell')) : '') +
      '<p class="status" role="status">' +
      (room.note || 'Michi sets the brass tools beside you.') +
      '</p>' +
      (room.done ? gift() + row(btn('resetRoom', 'Replay this room')) : '');
    restore(f);
  }
  const select = (k, label, items, n) =>
    '<label>' +
    label +
    '<select id="' +
    k +
    '">' +
    items
      .map(
        (v, i) =>
          '<option value="' + i + '" ' + (n === i ? 'selected' : '') + '>' + v + '</option>',
      )
      .join('') +
    '</select></label>';
  function layout() {
    const [l, t, i] = E.parse(flag);
    return (
      '<h2>Optical mirror duel</h2><div class="settings">' +
      select('designLayout', 'Mirror table', ['Willow', 'Cedar', 'Maple'], l) +
      select('designTape', 'Recorded night', ['A', 'B'], t) +
      select('designInk', 'Chart ink', E.inks, i) +
      btn('design', 'Unfold sky chart') +
      '</div><div class="hud"><span id="hearts"></span><span id="wards"></span><span id="plate"></span></div><div class="optics" id="optics"></div><div id="job"></div><p class="status" id="voice" role="status"></p><div id="prize"></div><details><summary>Read the observing log</summary><ol id="ledger"></ol></details>'
    );
  }
  function tab(k, label, chosen) {
    return '<button data-act="' + k + '" aria-pressed="' + chosen + '">' + label + '</button>';
  }
  function controls() {
    if (!g.hearts)
      return (
        '<h3>Moonmilk break</h3><p>Your exposures and mirror paths are still on the table.</p>' +
        btn('milk', 'Refill three hearts')
      );
    if (g.won) return '';
    if (g.phase === 'beam')
      return (
        '<h3>Starlight in transit</h3><p>The committed ' +
        g.beam.branch +
        ' path is carrying this pulse to ' +
        g.beam.action +
        '.</p>' +
        row(
          btn('auto', auto ? 'Pause beam' : 'Play beam'),
          btn('step', 'Advance one tile'),
          btn('map', 'Switch table view'),
        )
      );
    if (g.phase === 'focus')
      return (
        '<div class="receipt"><img src="assets/nebula-owl.webp" alt=""><div><h3>Sealed plan · first exposure</h3><p>' +
        g.first.delivery +
        ' · ' +
        g.first.sample +
        ' · ' +
        g.first.calibration +
        ' lens · <b>' +
        g.first.sound +
        '</b>. Set the ring to the posterior probability of a Moon fault.</p>' +
        row(
          btn('tone', 'Hear the bell'),
          btn('auto', auto ? 'Use manual beam steps' : 'Use auto beam'),
          ...['3/5', '6/7', '3/11', '24/25'].map((v) => btn('focus:' + v, v)),
        ) +
        '</div></div>'
      );
    if (g.phase === 'echo') {
      const left = g.carousel.filter((o) => !g.sorted.includes(o.delivery)),
        item = left[g.selected];
      return (
        '<h3>The owl’s exposure carousel</h3><p>The first exposure was ' +
        g.first.sample +
        ' · ' +
        g.first.sound +
        '. Turn the carousel or tap a lens. Route this delivery using its underlying sample identity.</p><div class="receipt"><img src="assets/nebula-owl.webp" alt=""><div><b>Lens ' +
        (g.selected + 1) +
        ' · ' +
        item.delivery +
        '</b><p>Exposure ' +
        (item.sample || 'none') +
        ' · ' +
        item.calibration +
        ' · ' +
        item.sound +
        '</p><b>Moon ring ' +
        B.show(g.belief.moon) +
        '</b></div></div>' +
        row(
          btn('left', '↶ Turn carousel'),
          btn('right', 'Turn carousel ↷'),
          btn('map', 'Switch table view'),
        ) +
        row(
          btn('file:fresh', 'Develop independent exposure'),
          btn('file:repeat', 'Archive repeated exposure'),
          btn('file:error', 'File tool error'),
        )
      );
    }
    if (g.phase === 'reprice')
      return (
        '<h3>The fog shutter falls</h3><p>The owl reveals the held-out calibration. The bell now gives the correct sound on 55 of 100 shifts. Re-score your locked high → Moon, low → Star policy across both possible faults.</p><div class="plates">' +
        R.panel('A match / a miss', '+10 / −8') +
        R.panel('Listening fee', '1 token') +
        R.panel('Immediate Moon', '2.80 expected') +
        '</div><p>What does the same listening policy earn in fog after the fee?</p>' +
        row(btn('price:27/5', '5.40'), btn('price:9/10', '0.90'), btn('price:14/5', '2.80'))
      );
    const isClear = g.phase === 'clear',
      c = E.candidate(g, isClear ? B.clear : B.fog),
      branches = g.mode === 'listen' ? ['high', 'low'] : ['bypass'];
    return (
      '<h3>' +
      (isClear ? 'Ward 1 · Seal a clear-sky plan' : 'Ward 3 · Open the fog bypass') +
      '</h3><p>' +
      (isClear
        ? 'Both bell readings are possible. Wire a physical route for each one, then lock your policy before seeing the sample.'
        : 'This is a fresh 3/5 Moon shift. Route a new plan using the 55% lens or bypass the listening fee.') +
      '</p><div class="tabs">' +
      tab('listen', 'Listen · fee 1', g.mode === 'listen') +
      tab('bypass', 'Bypass · free', g.mode === 'bypass') +
      '</div><div class="tabs">' +
      branches.map((k) => tab('view:' + k, k + ' plate', g.branch === k)).join('') +
      '</div>' +
      row(
        ...['Selector', 'Upper elbow', 'Lower elbow'].map((v, i) =>
          btn('turn:' + i, '↻ ' + (i + 1) + ' ' + v),
        ),
        btn('trace', 'Test this beam'),
        btn('map', 'Switch table view'),
      ) +
      '<div class="plates">' +
      branches.map((k) => R.panel(k + ' route', E.trace(g, k).action || 'Leaves table')).join('') +
      R.panel('Candidate after fee', c ? dec(c.net) : 'Incomplete') +
      R.panel('Immediate Moon', '2.80') +
      '</div>' +
      row(btn('lock', 'Seal this policy')) +
      '<p class="minor">Tap a numbered mirror or press 1, 2 or 3 to rotate it. Mirrors reflect at right angles. The two fixed entry elbows guide the light to the centre selector.</p>'
    );
  }
  function skyChart(cv) {
    cv.width = 820;
    cv.height = 470;
    const c = cv.getContext('2d'),
      accent = ['#ed9db7', '#e6b766', '#b49be2'][g.ink];
    c.fillStyle = '#302e49';
    c.fillRect(0, 0, 820, 470);
    c.strokeStyle = accent;
    c.lineWidth = 4;
    c.strokeRect(15, 15, 790, 440);
    for (let i = 0; i < 100; i++) {
      c.fillStyle = i % 7 === 0 ? '#d5bd88' : '#65617b';
      c.beginPath();
      c.arc(29 + ((i * 157) % 760), 30 + ((i * 93) % 406), i % 7 === 0 ? 1.8 : 0.8, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#ffebbc';
    c.font = 'bold 35px Georgia';
    c.fillText('Starbell Telescope Dome', 40, 62);
    c.fillStyle = accent;
    c.font = '18px Georgia';
    c.fillText(E.inks[g.ink] + ' sky chart · ' + g.flag, 42, 91);
    for (const [i, k] of ['high', 'low', 'bypass'].entries()) {
      const start = 39 + i * 249,
        top = 120,
        path = k === 'bypass' ? g.fogPlan.traces[k] : g.clearPlan.traces[k];
      c.fillStyle = '#484664';
      c.fillRect(start, top, 231, 187);
      c.lineWidth = 2;
      c.strokeStyle = '#a394ae';
      c.strokeRect(start, top, 231, 187);
      c.font = 'bold 19px Georgia';
      c.fillStyle = '#ffe4a5';
      c.fillText(k.toUpperCase() + ' PLATE', start + 12, top + 27);
      c.strokeStyle = i === 1 ? '#dc9aba' : '#f2cd78';
      c.lineWidth = 4;
      c.beginPath();
      for (const [j, [x, y]] of path.entries())
        c[j ? 'lineTo' : 'moveTo'](start + 19 + x * 23, top + 45 + y * 17);
      c.stroke();
      for (const [x, y] of path) {
        c.fillStyle = '#fff1bd';
        c.beginPath();
        c.arc(start + 19 + x * 23, top + 45 + y * 17, 2.5, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#fff0c9';
      c.font = '17px Georgia';
      c.fillText(
        '→ ' + (k === 'bypass' ? g.fogPlan.action : g.clearPlan.branches[k]),
        start + 12,
        top + 172,
      );
    }
    c.fillStyle = '#ffe7b8';
    c.font = '21px Georgia';
    c.fillText(
      'Clear plan ' +
        dec(g.clearPlan.net) +
        '    ·    Fog bypass ' +
        dec(g.fogPlan.net) +
        '    ·    First bell ' +
        g.first.sound,
      42,
      354,
    );
    c.font = '17px Georgia';
    c.fillText(
      'Training ring ' +
        B.show(g.belief.moon) +
        ' Moon after ' +
        g.belief.samples.length +
        ' independent exposures',
      42,
      391,
    );
    c.fillText('Twin Beam   ✦   Echo Lens   ✦   Fog Bypass', 42, 424);
  }
  function paint() {
    stage.update(g);
    q('hearts').textContent = '♥ ' + g.hearts + ' / 3';
    q('wards').textContent = 'Owl shields cleared ' + g.wards.length + ' / 3';
    q('plate').textContent = g.phase === 'echo' ? 'Exposure carousel' : g.branch + ' plate';
    const next = JSON.stringify([
      g.phase,
      g.hearts,
      g.mode,
      g.branch,
      g.mirrors,
      g.selected,
      g.sorted,
      g.belief,
      g.trial,
      !!g.beam,
      auto,
      g.events.length,
    ]);
    if (key !== next) {
      key = next;
      const f = document.activeElement?.dataset.act;
      q('job').innerHTML = controls();
      q('ledger').innerHTML = g.events
        .map(
          (v) =>
            '<li>' +
            v.action +
            (v.gear ? ' · ' + v.gear + ' · realized ' + v.realized : '') +
            (v.bin ? ' · ' + v.bin + ' · Moon ' + B.show(v.moon) : '') +
            (v.sky ? ' · ' + v.sky + ' · expected ' + dec(v.net) : '') +
            '</li>',
        )
        .join('');
      restore(f);
    }
    if (q('voice').textContent !== g.note) q('voice').textContent = g.note;
    if (g.won && !q('prize').firstChild) {
      q('prize').innerHTML =
        gift() +
        '<canvas class="chart" aria-label="Your star chart with both clear routes, the fog bypass and posterior ring"></canvas>' +
        row(
          btn('png', 'Save sky chart PNG'),
          btn('song', 'Play star chime'),
          btn('wav', 'Save chime WAV'),
          btn('json', 'Save replay JSON'),
          '<a class="btn" href="#chart/' + flag + '">Share this chart</a>',
          btn('again', 'Replay this duel'),
        );
      skyChart(q('prize').querySelector('canvas'));
    }
  }
  function stop() {
    clearTimeout(timer);
    timer = null;
  }
  function clock() {
    stop();
    if (g?.beam && auto)
      timer = setTimeout(
        () => send('step'),
        matchMedia('(prefers-reduced-motion:reduce)').matches ? 45 : 160,
      );
  }
  function send(k) {
    if (g.won || cmds.length >= 12000) return;
    E.apply(g, k);
    cmds.push(k);
    set('log/' + flag, cmds);
    if (g.won) stamp();
    paint();
    clock();
  }
  function stopAudio() {
    audio?.pause();
    audio = null;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = '';
  }
  const soundBlob = (notes) => new Blob([BazaarWhistle.wav(notes)], { type: 'audio/wav' });
  function sound(notes) {
    stopAudio();
    audioUrl = URL.createObjectURL(soundBlob(notes));
    audio = new Audio(audioUrl);
    audio.addEventListener('ended', stopAudio, { once: true });
    audio.play().catch(() => {});
  }
  function download(url, name) {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }
  function blobFile(blob, ext) {
    const u = URL.createObjectURL(blob);
    download(u, flag + ext);
    setTimeout(() => URL.revokeObjectURL(u), 1500);
  }
  function route() {
    stop();
    stopAudio();
    stage?.dispose();
    stage = null;
    g = null;
    key = '';
    const h = location.hash.slice(1),
      shared = h.startsWith('chart/') && E.parse(h.slice(6)) ? h.slice(6) : '';
    id = shared ? 'comet' : ids.includes(h) ? h : '';
    if (!id) {
      app.innerHTML = home();
      return;
    }
    app.innerHTML = shell();
    if (id !== 'comet') {
      room = R.fresh();
      roomLog = get('room/' + id, []);
      if (!Array.isArray(roomLog) || roomLog.length > 5000) roomLog = [];
      for (const k of roomLog) if (typeof k === 'string') R.act(id, room, k);
      paintRoom();
      return;
    }
    flag = shared || (E.parse(get('active', '')) ? get('active', '') : 'b1-000');
    set('active', flag);
    cmds = get('log/' + flag, []);
    try {
      g = E.replay(flag, cmds);
    } catch {
      cmds = [];
      g = E.initial(flag);
    }
    auto = get('auto', true);
    q('play').innerHTML = layout();
    stage = DomeStage.mount(q('optics'), send);
    paint();
    clock();
  }
  app.addEventListener('click', (ev) => {
    const k = ev.target.closest('[data-act]')?.dataset.act;
    if (!k) return;
    if (k === 'runBench') {
      runBench();
      return;
    }
    if (k === 'tone') {
      const v = id === 'comet' ? g.first.sound : room.stage === 0 ? 'high' : 'low';
      sound([v === 'high' ? 5 : 0]);
      return;
    }
    if (id !== 'comet') {
      if (k === 'resetRoom') {
        room = R.fresh();
        roomLog = [];
      } else if (!room.done && roomLog.length < 5000) {
        R.act(id, room, k);
        roomLog.push(k);
      }
      set('room/' + id, roomLog);
      if (room.done) stamp();
      paintRoom();
      return;
    }
    if (k === 'design') {
      location.hash =
        'chart/' +
        E.flagFor(+q('designLayout').value, +q('designTape').value, +q('designInk').value);
      return;
    }
    if (k === 'again') {
      set('log/' + flag, []);
      route();
      return;
    }
    if (k === 'map') {
      stage.toggle();
      return;
    }
    if (k === 'auto') {
      auto = !auto;
      set('auto', auto);
      paint();
      clock();
      return;
    }
    if (k === 'png') {
      download(app.querySelector('.chart').toDataURL('image/png'), flag + '-sky-chart.png');
      return;
    }
    if (k === 'song') {
      sound(E.melody(g));
      return;
    }
    if (k === 'wav') {
      blobFile(soundBlob(E.melody(g)), '-star-chime.wav');
      return;
    }
    if (k === 'json') {
      blobFile(
        new Blob([JSON.stringify(E.receipt(g, cmds), null, 2)], { type: 'application/json' }),
        '-sky-replay.json',
      );
      return;
    }
    send(k);
  });
  document.addEventListener('keydown', (ev) => {
    if (
      id !== 'comet' ||
      !g.hearts ||
      ev.metaKey ||
      ev.ctrlKey ||
      ev.altKey ||
      /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)
    )
      return;
    if (['clear', 'fog'].includes(g.phase) && /^[123]$/.test(ev.key)) {
      ev.preventDefault();
      send('turn:' + (+ev.key - 1));
    }
    if (g.phase === 'echo' && ['ArrowLeft', 'ArrowRight'].includes(ev.key)) {
      ev.preventDefault();
      send(ev.key === 'ArrowLeft' ? 'left' : 'right');
    }
  });
  addEventListener('hashchange', route);
  route();
})();
