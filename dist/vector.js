(() => {
  const E = TerraceAtlas,
    V = VectorSearch,
    R = VectorRooms,
    book = VectorBook,
    ids = Object.keys(book),
    icons = ['📐', '🎐', '🌉', '🍵', '🔔', '🦋'],
    q = (s) => document.getElementById(s),
    app = q('terraces'),
    ns = 'miko-vector-v1/',
    btn = R.btn,
    row = R.row;
  let id = '',
    flag,
    g,
    room,
    log = [],
    stage,
    timer,
    auto = true,
    compass = false,
    audio,
    url;
  function read(k, v) {
    try {
      return JSON.parse(localStorage.getItem(ns + k)) ?? v;
    } catch {
      return v;
    }
  }
  function write(k, v) {
    try {
      localStorage.setItem(ns + k, JSON.stringify(v));
    } catch {}
  }
  const earned = (k) => read('stamp/' + k, false) === true;
  const nav = () =>
    '<nav class="rooms" aria-label="Terrace floors">' +
    ids
      .map(
        (k, i) =>
          '<a href="#' +
          k +
          '" ' +
          (k === id ? 'aria-current="page"' : '') +
          ' aria-label="' +
          book[k].name +
          '">' +
          icons[i] +
          ' ' +
          (i + 1) +
          (earned(k) ? ' ✓' : '') +
          '</a>',
      )
      .join('') +
    '</nav>';
  function home() {
    const next = ids.find((k) => !earned(k)) || 'atlas';
    return (
      '<section class="hero"><div class="hero-box"><h1>Firefly Vector Terraces</h1><p>The atlas moth has lost a memory somewhere in the wisteria gardens. Light the paper screens with Michi, cross the firefly bridges with Koko, and bring the right memory home.</p><a class="btn" href="#' +
      next +
      '">' +
      (next === 'metric' ? 'Pick up the moon ruler' : 'Resume your expedition') +
      ' →</a></div></section><h2>Your garden trail</h2><p>' +
      ids.filter(earned).length +
      ' of 6 keepsakes collected</p><div class="floors">' +
      ids
        .map(
          (k, i) =>
            '<a class="floorlink" href="#' +
            k +
            '"><span class="rank">' +
            book[k].rank +
            ' · Terrace ' +
            (i + 1) +
            '</span><h3>' +
            icons[i] +
            ' ' +
            book[k].name +
            '</h3><p>' +
            book[k].topic +
            '</p><b>' +
            (earned(k) ? '✓ ' + book[k].reward : 'Enter terrace →') +
            '</b></a>',
        )
        .join('') +
      '</div>'
    );
  }
  function shell() {
    const b = book[id];
    return (
      nav() +
      '<div class="banner"><div><p class="rank">Terrace ' +
      (ids.indexOf(id) + 1) +
      ' · ' +
      b.rank +
      '</p><h1>' +
      b.name +
      '</h1><p>' +
      b.story +
      '</p></div><img src="assets/atlas-moth.webp" alt="Emerald atlas moth carrying a lantern and star atlas"></div><section id="play" class="board"></section><section class="field">' +
      MikoFlow.html(b) +
      '<h3>Inside an agent’s memory</h3><p>' +
      b.harness +
      '</p></section>' +
      (id === 'clock' ? bench() : '') +
      '<p><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a> · <a href="field-note-39.html">Read the garden letter</a></p>'
    );
  }
  function stamp() {
    if (!earned(id)) {
      write('stamp/' + id, true);
      app.querySelector('.rooms').outerHTML = nav();
    }
  }
  function reward() {
    const n = ids[ids.indexOf(id) + 1];
    return (
      '<div class="reward"><b>✧ ' +
      book[id].reward +
      ' earned</b> · <a class="gift-next" href="' +
      (n ? '#' + n : 'vector.html') +
      '">' +
      (n ? 'Visit ' + book[n].name : 'Return to the terrace gate') +
      ' →</a></div>'
    );
  }
  const choose = (k, title, items, index) =>
    '<label>' +
    title +
    '<select id="' +
    k +
    '">' +
    items
      .map(
        (s, i) =>
          '<option value="' + i + '" ' + (i === index ? 'selected' : '') + '>' + s + '</option>',
      )
      .join('') +
    '</select></label>';
  function bench() {
    return (
      '<details class="journal"><summary>Run Koko’s memory agent</summary><p>A guest asks when the tea balcony closes. Run two local tools to search the permitted garden and check its source. Watch when the agent can answer.</p><div class="settings">' +
      choose('benchWidth', 'Search width', ['1', '3'], 0) +
      choose('benchWrite', 'Canonical event', ['revised', 'deleted'], 0) +
      btn('bench', 'Ask the memory agent') +
      '</div><ol id="benchTrace" aria-live="polite"></ol><a href="https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/firefly-memory.cjs">Run the adapter in Node.js</a></details>'
    );
  }
  function benchRun() {
    const r = TerraceAgent.answer({
      width: [1, 3][+q('benchWidth').value],
      update: ['revised', 'deleted'][+q('benchWrite').value],
    });
    q('benchTrace').innerHTML =
      r.calls
        .map(
          (x) =>
            '<li>' +
            x.id +
            ' · ' +
            x.tool +
            ' · ' +
            (x.candidates ? x.candidates.join(', ') : x.memory + ' · ' + x.state) +
            '</li>',
        )
        .join('') +
      '<li><b>' +
      (r.answer || 'Abstain · ' + r.reason) +
      '</b></li>';
  }
  function paintRoom() {
    q('play').innerHTML =
      R.show(id, room) +
      '<p class="status" role="status">' +
      (room.note || 'Koko opens a fresh page in the field journal.') +
      '</p>' +
      (room.done ? reward() + row(btn('again', 'Replay this terrace')) : '');
  }
  function castle() {
    return (
      '<div class="hud"><span id="wards"></span><span id="hearts"></span><span id="pos"></span></div><div class="desktop-board"><div id="map" class="viewport"></div><aside class="control-panel"><h3>Walk the terraces</h3><div class="dpad">' +
      btn('up', '↑') +
      btn('left', '←') +
      btn('down', '↓') +
      btn('right', '→') +
      '</div><div class="padbuttons">' +
      Object.keys(E.signs)
        .map((k) => btn('go:' + k, k))
        .join('') +
      '</div><p class="minor">Tap a sign to take the path. Arrow keys and WASD walk one stone.</p></aside></div><div class="actions">' +
      btn('auto', 'Pause walking') +
      btn('step', 'Walk one stone') +
      btn('map', 'Switch map view') +
      btn('compass', 'Ask Koko for a hint') +
      '</div><p class="status" role="status" id="voice"></p><div id="job"></div><div id="prize"></div><details class="journal"><summary>Open the search receipts</summary><ol id="audit"></ol></details><details class="journal"><summary>Design an expedition to share</summary><div class="settings">' +
      choose('terrain', 'Garden', E.designs, g.terrain) +
      choose('night', 'Archive event', ['Tea hours revised', 'Memory deleted'], g.night) +
      choose('ink', 'Scoring lens', E.inks, g.ink) +
      btn('design', 'Open this atlas') +
      '</div><p>Share the resulting address. Each explorer carries their own notebook.</p></details>'
    );
  }
  function controls() {
    if (!g.hearts)
      return '<h2>Relight the lantern</h2>' + row(btn('refill', 'Ask Koko for three wicks'));
    if (g.won) return '<h2>All three moon seals are open</h2>';
    const where = E.at(g),
      dest = E.destination(g),
      walk = compass
        ? '<p class="phase-note">Koko points to <b>' + E.signs[dest] + '</b>.</p>'
        : '',
      use = row(
        btn(
          'use',
          where === dest ? 'Inspect ' + E.signs[dest] : 'Inspect this spot',
          g.route.length > 0,
        ),
      );
    if (g.phase === 'screens') {
      return (
        '<h2>Moon of the paper screens</h2><p>Query −0.10 is closer to centroid L. This trial allows ' +
        g.probes +
        ' list' +
        (g.probes > 1 ? 's' : '') +
        '. Open the selected screens in order, then seal the tray at Tea.</p>' +
        R.cards([
          ['List budget', g.opened.length + ' / ' + g.probes],
          [
            'Visible records',
            g.opened.map((k) => (k === 'L' ? 'P · 0.49' : 'X · 0.0121')).join(' · ') || 'none',
          ],
        ]) +
        walk +
        use
      );
    }
    if (g.phase === 'bridges') {
      const t = E.trace(g),
        e = t.steps[g.expansions.length - 1];
      return (
        '<h2>Moon of the farther bridge</h2><p>The frontier chooses the next expansion. Michi walks there on the garden paths. Walking past a lamp leaves the search unchanged until you inspect it.</p>' +
        R.cards([
          ['Bowl width', g.ef],
          ['Frontier', e ? e.frontier.join(' · ') || 'empty' : 'E'],
          ['Best so far', e ? e.best.join(' · ') : 'E'],
          ['Graph links', 'C—A—E—B—N'],
        ]) +
        R.ribbon(g.expansions) +
        walk +
        use
      );
    }
    if (g.phase === 'rank')
      return (
        '<h2>Stamp the candidate tray</h2><p>The gate admitted ' +
        g.candidateSeal.join(', ') +
        '. The tea lens scores N ' +
        E.scores(g).N +
        ', C ' +
        E.scores(g).C +
        ' and A ' +
        E.scores(g).A +
        '. Choose the highest-scoring card that actually arrived.</p>' +
        row(...['N', 'C', 'A'].map((k) => btn('rank:' + k, 'Stamp ' + k)))
      );
    if (g.phase === 'filter')
      return (
        '<h2>Turn the red guest lens</h2><p>' +
        (!g.slips.length
          ? 'Global top-one is blue N. Apply the red filter after retrieval. What survives?'
          : 'Search inside the red set E, A, C. Which ID has the smallest squared distance?') +
        '</p>' +
        row(btn('red:empty', 'Empty tray'), btn('red:C', 'Red C'), btn('red:N', 'Blue N'))
      );
    if (g.phase === 'archive')
      return (
        '<h2>Moon of the revision bell</h2><p>A separate tea-hours result names m17 revision 7. Walk to the bell to check the permitted source.</p>' +
        use
      );
    return (
      '<h2>Close the archive receipt</h2><p>' +
      (g.night
        ? 'The canonical lookup reports unavailable. A tombstone closed m17.'
        : 'The indexed revision is 7. The permitted recent-write overlay carries revision 8 and today’s closing time.') +
      '</p>' +
      row(
        btn('record:old', 'Repeat the old text'),
        btn('record:overlay', 'Fetch and validate revision 8'),
        btn('record:suppress', 'Suppress the result'),
      )
    );
  }
  function atlas(c) {
    c.width = 880;
    c.height = 490;
    const x = c.getContext('2d'),
      pal = [
        ['#39405a', '#b6a2c9'],
        ['#51424b', '#e1bf76'],
        ['#334e50', '#8ecab1'],
      ][g.ink],
      map = E.layout(g.terrain);
    x.fillStyle = pal[0];
    x.fillRect(0, 0, 880, 490);
    x.strokeStyle = pal[1];
    x.lineWidth = 2;
    x.strokeRect(14, 14, 852, 462);
    x.fillStyle = '#ffedbe';
    x.font = 'bold 35px Georgia';
    x.fillText('Wisteria Firefly Atlas', 34, 63);
    x.font = '17px Georgia';
    x.fillText(E.designs[g.terrain] + '  ·  ' + E.inks[g.ink] + ' lens  ·  ' + g.flag, 35, 94);
    const mapPoint = ([a, b]) => [49 + a * 40, 139 + b * 43];
    for (const key of map.walk) {
      const [a, b] = key.split(',').map(Number),
        [cx, cy] = mapPoint([a, b]);
      x.fillStyle = '#727b81';
      x.fillRect(cx - 11, cy - 11, 22, 22);
    }
    x.strokeStyle = pal[1];
    x.lineWidth = 2;
    x.beginPath();
    [map.pads.Gate, ...g.footprints].forEach((p, i) => {
      const [a, b] = mapPoint(p);
      if (i) x.lineTo(a, b);
      else x.moveTo(a, b);
    });
    x.stroke();
    x.font = 'bold 13px Georgia';
    for (const [k, p] of Object.entries(map.pads)) {
      const [cx, cy] = mapPoint(p);
      x.fillStyle = '#ffedbe';
      x.beginPath();
      x.arc(cx, cy, 11, 0, 2 * Math.PI);
      x.fill();
      x.fillStyle = '#383c49';
      x.fillText(k, cx - 5, cy + 4);
    }
    const ranks = g.experiments.filter((v) => v.kind === 'rerank');
    x.fillStyle = '#fff0c4';
    x.font = 'bold 22px Georgia';
    x.fillText('The moth’s field receipts', 435, 149);
    x.font = '17px Georgia';
    const lines = [
      'One screen   P    ·    Two screens   X',
      'One bowl   E → A → C',
      'Three bowls   E → A → C → B → N',
      'Wide candidates   ' + ranks[1].candidates.join(', '),
      'Top tea score   ' + ranks[1].ranked[0] + '    ·    Red oracle   C',
      g.night
        ? 'Tombstone confirmed · answer withheld'
        : 'Revision 8 confirmed · tea closes at six',
    ];
    lines.forEach((s, i) => x.fillText(s, 435, 190 + i * 34));
    x.fillText('✧ ' + g.wards.join('    ✧ '), 35, 447);
  }
  function paint() {
    stage.update(g, compass);
    q('play').querySelector('[data-act="compass"]').textContent = compass
      ? 'Fold Koko’s compass'
      : 'Ask Koko for a hint';
    q('wards').textContent = 'Moon seals ' + g.wards.length + ' / 3';
    q('hearts').textContent = '♥ ' + g.hearts + ' / 3';
    q('pos').textContent = E.at(g) ? E.signs[E.at(g)] : 'Stone ' + g.pos.join(', ');
    q('voice').textContent = g.note;
    q('job').innerHTML = controls();
    q('play').querySelector('[data-act="auto"]').textContent = auto
      ? 'Pause walking'
      : 'Resume walking';
    q('play').querySelector('[data-act="step"]').disabled = !g.route.length || auto;
    q('audit').innerHTML =
      g.experiments
        .map(
          (e) =>
            '<li>' +
            (e.kind === 'IVFFlat'
              ? e.probes + ' probe(s) · ' + e.lists.join(' → ') + ' · winner ' + e.winner
              : e.kind === 'layer'
                ? 'ef ' +
                  e.ef +
                  ' · ' +
                  e.expanded.join(' → ') +
                  ' · ' +
                  e.uniqueDistances +
                  ' unique distances'
                : 'Rerank ' +
                  e.ranked.join(' → ') +
                  ' · candidate recall ' +
                  e.candidateRecall +
                  ' · final recall ' +
                  e.finalRecall) +
            '</li>',
        )
        .join('') +
      g.events.map((e) => '<li>' + e.kind + ' · ' + (e.state || e.scoped) + '</li>').join('');
    if (g.won && !q('prize').firstChild) {
      q('prize').innerHTML =
        reward() +
        '<canvas class="atlas-art" aria-label="Your walked map and six search receipts"></canvas>' +
        row(
          btn('png', 'Save field atlas PNG'),
          btn('chime', 'Play the firefly tune'),
          btn('json', 'Save replay JSON'),
          '<a class="btn" href="#map/' + flag + '">Share this expedition</a>',
          btn('again', 'Replay this expedition'),
        );
      atlas(q('prize').querySelector('canvas'));
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (g?.route.length && g.hearts && auto && !g.won)
      timer = setTimeout(
        () => send('step'),
        matchMedia('(prefers-reduced-motion:reduce)').matches ? 45 : 140,
      );
  }
  function send(k) {
    if (g.won || log.length >= 12000) return;
    E.apply(g, k);
    log.push(k);
    write('log/' + flag, log);
    if (g.won) stamp();
    paint();
    schedule();
  }
  function stopSound() {
    audio?.pause();
    if (url) URL.revokeObjectURL(url);
    url = '';
    audio = null;
  }
  function song() {
    stopSound();
    const notes = g.experiments
      .filter((e) => e.kind === 'layer')
      .flatMap((e) => e.expanded.map((k) => ({ E: 0, A: 2, C: 3, B: 4, N: 5 })[k]));
    url = URL.createObjectURL(new Blob([BazaarWhistle.wav(notes)], { type: 'audio/wav' }));
    audio = new Audio(url);
    audio.addEventListener('ended', stopSound, { once: true });
    audio.play().catch(() => {});
  }
  function route() {
    clearTimeout(timer);
    stopSound();
    stage?.dispose();
    stage = null;
    g = null;
    const h = location.hash.slice(1),
      shared = h.startsWith('map/') && E.parse(h.slice(4)) ? h.slice(4) : '';
    id = shared ? 'atlas' : ids.includes(h) ? h : '';
    if (!id) {
      app.innerHTML = home();
      return;
    }
    app.innerHTML = shell();
    if (id !== 'atlas') {
      room = R.fresh();
      log = read('room/' + id, []);
      if (!Array.isArray(log) || log.length > 5000) log = [];
      for (const k of log) R.act(id, room, k);
      paintRoom();
      return;
    }
    flag = shared || (E.parse(read('active', '')) ? read('active', '') : 'v1-000');
    write('active', flag);
    log = read('log/' + flag, []);
    try {
      g = E.replay(flag, log);
    } catch {
      g = E.initial(flag);
      log = [];
    }
    auto = read('auto', true);
    compass = read('compass', false);
    q('play').innerHTML = castle();
    stage = TerraceStage.mount(q('map'), flag, send);
    paint();
    schedule();
  }
  function download(target, name) {
    const a = document.createElement('a');
    a.href = target;
    a.download = name;
    a.click();
  }
  app.addEventListener('click', (ev) => {
    const k = ev.target.closest('[data-act]')?.dataset.act;
    if (!k) return;
    if (k === 'bench') {
      benchRun();
      return;
    }
    if (k === 'again') {
      write(id === 'atlas' ? 'log/' + flag : 'room/' + id, []);
      route();
      return;
    }
    if (id !== 'atlas') {
      if (!room.done && log.length < 5000) {
        R.act(id, room, k);
        log.push(k);
        write('room/' + id, log);
        if (room.done) stamp();
        paintRoom();
      }
    } else if (k === 'design')
      location.hash = 'map/v1-' + q('terrain').value + q('night').value + q('ink').value;
    else if (k === 'auto') {
      auto = !auto;
      write('auto', auto);
      paint();
      schedule();
    } else if (k === 'compass') {
      compass = !compass;
      write('compass', compass);
      paint();
    } else if (k === 'map') stage.toggle();
    else if (k === 'chime') song();
    else if (k === 'png')
      download(q('prize').querySelector('canvas').toDataURL('image/png'), flag + '-atlas.png');
    else if (k === 'json') {
      const u = URL.createObjectURL(
        new Blob([JSON.stringify(E.receipt(g, log), null, 2)], { type: 'application/json' }),
      );
      download(u, flag + '-replay.json');
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    } else send(k);
    if (document.activeElement === document.body && /^[\w:/-]+$/.test(k))
      app.querySelector('[data-act="' + k + '"]:not(:disabled)')?.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    const keys = {
      ArrowUp: 'up',
      w: 'up',
      ArrowRight: 'right',
      d: 'right',
      ArrowDown: 'down',
      s: 'down',
      ArrowLeft: 'left',
      a: 'left',
    };
    if (
      g &&
      !g.won &&
      Object.hasOwn(keys, e.key) &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
    ) {
      e.preventDefault();
      send(keys[e.key]);
    }
  });
  addEventListener('hashchange', route);
  route();
})();
