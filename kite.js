(() => {
  const L = KiteLab,
    E = KiteDerby,
    P = KiteProgram,
    R = KiteRooms,
    B = KiteBook,
    ids = Object.keys(B),
    icons = ['🧵', '🎀', '🌬', '🪁', '🪶', '🦊'],
    ns = 'miko-kite-v1/',
    q = (s) => document.getElementById(s),
    app = q('derby'),
    btn = R.btn,
    row = R.row;
  let id = '',
    flag,
    g,
    room,
    log = [],
    stage,
    timer,
    gliding = false,
    help = false;
  function read(k, v) {
    try {
      return JSON.parse(localStorage.getItem(ns + k)) ?? v;
    } catch {
      return v;
    }
  }
  function put(k, v) {
    try {
      localStorage.setItem(ns + k, JSON.stringify(v));
    } catch {}
  }
  const earned = (k) => read('stamp/' + k, false) === true;
  const nav = () =>
    '<nav class="rooms" aria-label="Kite school levels">' +
    ids
      .map(
        (v, i) =>
          '<a href="#' +
          v +
          '" aria-label="' +
          B[v].name +
          '" ' +
          (id === v ? 'aria-current="page"' : '') +
          '>' +
          icons[i] +
          ' ' +
          (i + 1) +
          (earned(v) ? ' ✓' : '') +
          '</a>',
      )
      .join('') +
    '</nav>';
  function home() {
    const k = ids.find((v) => !earned(v)) || 'derby';
    return (
      '<section class="hero"><div class="hero-box"><h1>Kitsune Kite Derby</h1><p>A sea breeze has reached the cliff school. Tie a washi kite with Michi and Koko, race it through changing weather, and earn a place at the fox’s moon gates.</p><a class="btn" href="#' +
      k +
      '">' +
      (k === 'bench' ? 'Pick up your first kite' : 'Resume kite school') +
      ' →</a></div></section><h2>The cliff school</h2><p>' +
      ids.filter(earned).length +
      ' of 6 keepsakes collected</p><div class="trail">' +
      ids
        .map(
          (v, i) =>
            '<a class="school" href="#' +
            v +
            '"><span class="rank">' +
            B[v].rank +
            ' · Level ' +
            (i + 1) +
            '</span><h3>' +
            icons[i] +
            ' ' +
            B[v].name +
            '</h3><p>' +
            B[v].topic +
            '</p><b>' +
            (earned(v) ? '✓ ' + B[v].reward : 'Enter the school →') +
            '</b></a>',
        )
        .join('') +
      '</div>'
    );
  }
  function choose(key, title, items, n) {
    return (
      '<label>' +
      title +
      '<select id="' +
      key +
      '">' +
      items
        .map(
          (s, i) =>
            '<option value="' + i + '" ' + (n === i ? 'selected' : '') + '>' + s + '</option>',
        )
        .join('') +
      '</select></label>'
    );
  }
  let free,
    freeLog = [],
    freeNote = '';
  function freeBench() {
    return (
      '<details class="journal" id="freeBench"><summary>Run your own budgeted search</summary><p>You have 16 development calls and two proposal slots. The seed baseline used four calls. Choose which new kites to screen, which slices to try, and whether a full trial is worth four calls.</p><div class="settings">' +
      choose('freeKite', 'Candidate', Object.values(R.names), 1) +
      choose('freeBatch', 'Screen slice', ['A · v1 and v4', 'B · v2 and v3'], 0) +
      '</div>' +
      row(
        btn('free:screen', 'Screen · 2 calls'),
        btn('free:promote', 'Promote · 4 calls'),
        btn('free:lock', 'Lock and fly test'),
      ) +
      '<div id="freeResults"></div></details>'
    );
  }
  function renderFree() {
    q('freeResults').innerHTML =
      R.facts([
        ['Development calls', free.counts.student + ' / 16'],
        ['Proposal slots', free.counts.proposal + ' / 2'],
        ['Test calls', free.counts.test],
      ]) +
      free.activities
        .map(
          (a) =>
            '<div class="race-row"><b>' +
            a.candidate +
            ' · ' +
            a.batch +
            '</b>' +
            R.flags(a.trace.map((r) => r.score)) +
            '</div>',
        )
        .join('') +
      '<p role="status">' +
      freeNote +
      '</p>' +
      (free.final
        ? '<p><b>Champion ' +
          free.selected +
          ' · held-out ' +
          free.final.reduce((n, r) => n + r.score, 0) +
          ' / 3</b></p><p class="minor">Replaying uses the same practice reports. A new real experiment needs a fresh held-out set.</p>' +
          btn('free:reset', 'Start a fresh practice ledger')
        : '');
  }
  function restoreFree() {
    free = L.freeSearch();
    freeLog = read('free', []);
    if (!Array.isArray(freeLog) || freeLog.length > 40) freeLog = [];
    freeNote = 'The baseline receipt is ready.';
    for (const op of freeLog)
      if (Array.isArray(op) && op.length === 3) freeNote = L.trySearch(free, ...op);
    renderFree();
  }
  function actFree(kind) {
    if (kind === 'reset') {
      put('free', []);
      restoreFree();
      return;
    }
    const op = [kind, 'K' + q('freeKite').value, ['A', 'B'][+q('freeBatch').value]],
      before = free.activities.length,
      locked = free.selected;
    freeNote = L.trySearch(free, ...op);
    if (before !== free.activities.length || locked !== free.selected) {
      freeLog.push(op);
      put('free', freeLog);
    }
    renderFree();
  }
  function bench() {
    return (
      '<details class="journal"><summary>Try a kite program in an agent adapter</summary><p>Choose a program and weather. Inspect the instruction and few-shot messages that an adapter would send to a model. This preview uses the local classroom interpreter.</p><div class="settings">' +
      choose('program', 'Program', Object.values(R.names), 0) +
      choose('gust', 'Gust', ['8', '18', '25'], 1) +
      choose('rain', 'Rain', ['no', 'yes'], 0) +
      choose('storm', 'Storm', ['no', 'yes'], 1) +
      btn('call', 'Run the adapter') +
      '</div><pre class="traceprompt" id="prompt" aria-live="polite"></pre><a href="https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/kite-dspy.py">Open the runnable DSPy example</a></details>'
    );
  }
  async function runBench() {
    const res = q('prompt'),
      key = 'K' + q('program').value,
      w = {
        gust: [8, 18, 25][+q('gust').value],
        rain: q('rain').value === '1',
        storm: q('storm').value === '1',
      },
      out = await P.call(P.pack(key), w, async () => L.predict(L.artifact(key), w).action);
    res.textContent =
      out.prompt.map((v) => v.role + ' · ' + v.content).join('\n') +
      '\nLocal action · ' +
      out.action;
  }
  function shell() {
    const b = B[id];
    return (
      nav() +
      '<div class="banner"><div><p class="rank">Level ' +
      (ids.indexOf(id) + 1) +
      ' · ' +
      b.rank +
      '</p><h1>' +
      b.name +
      '</h1><p>' +
      b.story +
      '</p></div><img src="assets/kite-fox.webp" alt="Kitsune kite master carrying a reel and wind pennant"></div><section id="play" class="board"></section><section class="field">' +
      MikoFlow.html(b) +
      '<h3>Inside an agent harness</h3><p>' +
      b.harness +
      '</p></section>' +
      (id === 'workshop' ? freeBench() + bench() : '') +
      '<p><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a> · <a href="field-note-40.html">Read the cliff letter</a></p>'
    );
  }
  function stamp() {
    if (!earned(id)) {
      put('stamp/' + id, true);
      app.querySelector('.rooms').outerHTML = nav();
    }
  }
  function gift() {
    const n = ids[ids.indexOf(id) + 1];
    return (
      '<div class="gift"><b>✦ ' +
      B[id].reward +
      ' earned</b> · <a class="next" href="' +
      (n ? '#' + n : 'kite.html') +
      '">' +
      (n ? 'Visit ' + B[n].name : 'Return to the cliffs') +
      ' →</a></div>'
    );
  }
  function paintRoom() {
    q('play').innerHTML =
      R.show(id, room) +
      '<p class="status" role="status">' +
      (room.note || 'Koko unrolls the first wind report.') +
      '</p>' +
      (room.done ? gift() + row(btn('again', 'Replay this level')) : '');
  }
  function castle() {
    return (
      '<div class="hud"><span id="seals"></span><span id="hearts"></span><span id="wins"></span></div><div class="cockpit"><div id="sky" class="sky"></div><aside class="wind-card" id="weather"></aside></div><p class="status" role="status" id="voice"></p><div id="job"></div><div id="prize"></div><details class="journal"><summary>Flight and call ledger</summary><div id="cost"></div><ol id="audit"></ol></details><details class="journal"><summary>Design a derby to share</summary><div class="settings">' +
      choose('terrain', 'Winds', E.gardens, g.terrain) +
      choose(
        'branch',
        'Tuning route',
        ['Joint search', 'Trace reflection'],
        g.branch === 'joint' ? 0 : 1,
      ) +
      choose('ink', 'Washi sail', E.inks, g.ink) +
      btn('design', 'Open this derby') +
      '</div><p>Share its address. Every pilot begins with their own race card.</p></details>'
    );
  }
  const wind = (n) => (n < 0 ? '←' : n > 0 ? '→' : '·');
  function weather() {
    if (!g.flight || !['flight', 'receipt', 'miss', 'reward'].includes(g.phase))
      return (
        '<h3>Wind station</h3><div><small>Cliff course</small><strong>' +
        E.gardens[g.terrain] +
        '</strong></div><div><small>Tuning route</small><strong>' +
        (g.branch === 'joint' ? 'Joint search' : 'Trace reflection') +
        '</strong></div><p class="course-rule">Kites carry model instructions and example ribbons. Flight skill and task-model decisions have separate scorecards.</p>'
      );
    const f = g.flight,
      r = E.weather(g),
      who = g.batch.candidate;
    return (
      '<h3>' +
      R.names[who] +
      '</h3><div><small>' +
      g.batch.name +
      ' · ' +
      r.example +
      '</small><strong>' +
      R.weather(r.weather) +
      '</strong></div><div><small>Wind beats</small><div class="beatcounter">' +
      f.wind
        .map(
          (w, i) =>
            '<span class="' +
            (i < f.beat ? 'used' : i === f.beat ? 'now' : '') +
            '" aria-label="Beat ' +
            (i + 1) +
            ' wind ' +
            w +
            '">' +
            wind(w) +
            '</span>',
        )
        .join('') +
      '</div></div><div><small>Hoop height</small><strong>' +
      f.height +
      ' · ' +
      ['low', 'middle', 'high'][f.height] +
      '</strong></div><div><small>Kite position</small><strong>Lane ' +
      f.x +
      ' · height ' +
      f.y +
      '</strong></div><p class="course-rule">' +
      {
        K0: 'Seed rule · high gust reefs. Otherwise launch.',
        K1: 'Wet tail · rain holds. Otherwise use the seed rule.',
        K2: 'Two tails · storm holds. Otherwise use the seed rule.',
        K3: 'Revised spar · storm holds. Otherwise use the gust threshold.',
      }[who] +
      '</p>'
    );
  }
  function setting(name, title, values) {
    return (
      '<div class="setting-line"><strong>' +
      title +
      '</strong>' +
      values
        .map(
          ([v, s]) =>
            '<button aria-pressed="' +
            (g.flight[name] === v) +
            '" data-act="' +
            name +
            ':' +
            v +
            '">' +
            s +
            '</button>',
        )
        .join('') +
      '</div>'
    );
  }
  function controls() {
    if (!g.hearts)
      return '<h2>Mend the washi sail</h2>' + row(btn('mend', 'Ask Koko to restore three hearts'));
    if (g.phase === 'contract')
      return (
        '<h2>Seal the fox’s race card</h2><p>Lock the experiment before the first kite flies.</p>' +
        row(
          ...[
            ['metric', 'One point per action match'],
            ['budget', '16 development rollouts'],
            ['test', 'Close three championship gates'],
          ].map(([k, s]) => btn('pin:' + k, (g.pins.includes(k) ? '✓ ' : '') + s)),
          btn('seal', 'Seal and begin'),
        )
      );
    if (g.phase === 'launch') {
      const op = E.nextOp(g);
      return (
        '<h2>Choose a runway</h2><p>The trial card calls for <b>' +
        op[1] +
        ' · ' +
        op[2] +
        '</b>. Tunnel A uses v1 and v4. Tunnel B uses v2 and v3. The full development runway uses all four.</p>' +
        row(...['A', 'B', 'full'].map((v) => btn('launch:' + v, 'Fly ' + v)))
      );
    }
    if (g.phase === 'craft') {
      const who = E.nextOp(g)[1];
      return (
        '<h2>Fit ' +
        R.names[who] +
        '</h2><p>' +
        (who === 'K1'
          ? 'Fit the wet-storm demonstration D1 to the original seed spar.'
          : who === 'K2'
            ? 'Keep the seed spar. Add the wet-storm D1 and the rainy, storm-free D2.'
            : 'Read both failures. Fit a revised instruction that catches a dry storm without holding every rainy kite. This design flies with zero demonstration ribbons.') +
        '</p>' +
        (who === 'K3'
          ? row(
              ...['v2', 'v3'].map((v) =>
                btn('read:' + v, (g.reading.includes(v) ? '✓ ' : '') + 'Read ' + v),
              ),
            )
          : '') +
        row(
          ...['seed', 'rain', 'storm'].map((v) =>
            btn('line:' + v, (g.line === v ? '✓ ' : '') + v + ' spar'),
          ),
        ) +
        row(
          ...['D1', 'D2'].map((v) =>
            btn('tie:' + v, (g.ribbons.includes(v) ? '✓ ' : '') + v + ' ribbon'),
          ),
          btn('craft', 'Register this proposal'),
        )
      );
    }
    if (g.phase === 'flight') {
      const f = g.flight,
        p = E.project(f);
      return (
        '<h2>Fly the model’s decision</h2><p>Reach the hoop for the action this kite predicts. HOLD is lane −2, REEF is 0, LAUNCH is +2. Match the ribbon height on beat four. Each beat changes lane by trim plus wind and height by spool.</p>' +
        setting('trim', 'Trim', [
          [-1, '← Left'],
          [0, 'Straight'],
          [1, 'Right →'],
        ]) +
        setting('spool', 'Spool', [
          [-1, '↓ Dive'],
          [0, 'Level'],
          [1, 'Climb ↑'],
        ]) +
        row(
          btn('beat', 'Release one wind beat'),
          btn('glide', gliding ? 'Pause glide' : 'Glide on these settings'),
          btn('hint', help ? 'Hide flight readout' : 'Show flight readout'),
          btn('map', 'Switch course view'),
        ) +
        (help
          ? '<p class="receipt">Next position · lane ' +
            p[0] +
            ', height ' +
            p[1] +
            '. The current program predicts ' +
            E.weather(g).prediction +
            '.</p>'
          : '') +
        '<p class="minor">Tap a hoop to aim your next trim. A/D steer, W/S change altitude, X levels both controls. Space advances a beat when the course has focus.</p>'
      );
    }
    if (g.phase === 'miss')
      return (
        '<h2>The pennant slipped past</h2><p>Rewind this four-beat flight using the recorded decision. Your model-call count stays fixed.</p>' +
        row(btn('rewind', 'Rewind this gate'))
      );
    if (g.phase === 'receipt') {
      const r = E.weather(g);
      return (
        '<h2>Stamp the caught pennant</h2>' +
        R.facts([
          ['Prediction', r.prediction],
          ['Fired rule', r.rule],
          ['Gold action', r.gold],
        ]) +
        row(btn('stamp:match', 'Model matched'), btn('stamp:miss', 'Model missed'))
      );
    }
    if (g.phase === 'promotion')
      return (
        '<h2>The short tunnel is green</h2><p>K1 just scored 2/2 on v1 and v4. K0 got one of these reports right.</p>' +
        row(btn('crown', 'Crown K1 now'), btn('promote', 'Promote to full validation'))
      );
    if (g.phase === 'compare')
      return (
        '<h2>Break the tunnel seal</h2>' +
        Object.entries(g.lab.fullScores)
          .map(([v, x]) => '<div class="race-row"><b>' + v + '</b>' + R.flags(x) + '</div>')
          .join('') +
        row(
          btn('compare:K0', 'K0 wins'),
          btn('compare:K1', 'K1 wins'),
          btn('compare:tie', 'Full-course tie'),
        )
      );
    if (g.phase === 'select')
      return (
        '<h2>Lock one champion</h2>' +
        Object.entries(g.lab.fullScores)
          .map(
            ([v, x]) =>
              '<div class="race-row"><b>' +
              v +
              '</b>' +
              R.flags(x) +
              btn('lock:' + v, 'Lock ' + v) +
              '</div>',
          )
          .join('')
      );
    if (g.phase === 'test')
      return (
        '<h2>Open the championship once</h2><p>' +
        g.lab.selected +
        ' is locked. The three unseen reports now cost three separate test calls. Steering will use their recorded outputs.</p>' +
        row(btn('final', 'Open the three moon gates'))
      );
    return '<h2>Three moon seals earned</h2>';
  }
  function scoreArt(c) {
    c.width = 880;
    c.height = 475;
    const x = c.getContext('2d'),
      palette = [
        ['#eed5ad', '#b76d50', '#5794a2'],
        ['#e5ddc3', '#4e7188', '#d5b269'],
        ['#eee0c9', '#bd7383', '#799a80'],
      ][g.ink];
    x.fillStyle = palette[0];
    x.fillRect(0, 0, 880, 475);
    x.fillStyle = '#465559';
    x.font = 'bold 35px Georgia';
    x.fillText('Kitsune Kite Derby', 32, 58);
    x.font = '20px Georgia';
    x.fillText(E.gardens[g.terrain] + ' · ' + E.inks[g.ink] + ' · ' + g.flag, 34, 94);
    const pts = [
        [211, 107],
        [333, 227],
        [211, 363],
        [90, 227],
      ],
      ctr = [211, 214];
    pts.forEach((p, i) => {
      x.beginPath();
      x.moveTo(...p);
      x.lineTo(...pts[(i + 1) % 4]);
      x.lineTo(...ctr);
      x.closePath();
      x.fillStyle = [palette[1], '#fff0c9', palette[2], palette[1]][i];
      x.fill();
      x.strokeStyle = '#876b57';
      x.stroke();
    });
    x.beginPath();
    x.moveTo(211, 363);
    x.bezierCurveTo(150, 401, 246, 410, 174, 438);
    x.stroke();
    x.fillStyle = '#38494b';
    x.font = 'bold 27px Georgia';
    x.fillText('Champion ' + g.lab.selected, 385, 150);
    x.font = '18px Georgia';
    const lines = [
      'Route · ' + (g.branch === 'joint' ? 'Joint instruction / demos' : 'Trace-guided revision'),
      'Development · 16 rollouts + 2 proposals',
      'Full score · ' + g.lab.fullScores[g.lab.selected].join('   '),
      'Championship · ' + g.lab.final.map((r) => r.score).join('   '),
      'Pilot misses · ' + g.misses,
      'Three seals · Tunnel / Tuning / Championship',
    ];
    lines.forEach((s, i) => x.fillText(s, 385, 191 + i * 35));
  }
  function printable() {
    const colors = [
        ['#bf714e', '#568fa0'],
        ['#476b86', '#d7b66e'],
        ['#bd7482', '#789c80'],
      ][g.ink],
      r = g.lab.final.map((t) => t.example + ' ' + t.prediction + ' ✓').join('  ·  ');
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297"><title>Kitsune champion paper kite</title><rect width="210" height="297" fill="#fffaf0"/><g stroke="#604e46" stroke-width="0.6"><path d="M105 31 L187 115 L105 200 L23 115 Z" fill="#f6e6bf"/><path d="M105 31 L187 115 L105 105 Z" fill="' +
      colors[0] +
      '"/><path d="M23 115 L105 105 L105 200 Z" fill="' +
      colors[1] +
      '"/><path d="M105 31 L105 200 M23 115 L187 115" fill="none" stroke-dasharray="3 2"/></g><g fill="#394b4b" font-family="Georgia,serif" text-anchor="middle"><text x="105" y="16" font-size="7">Kitsune Kite Derby</text><text x="105" y="216" font-size="6">' +
      E.inks[g.ink] +
      ' · Champion ' +
      g.lab.selected +
      '</text><text x="105" y="229" font-size="4.5">' +
      r +
      '</text><text x="105" y="245" font-size="4">Cut the solid diamond outline. Fold along the dashed spars.</text><text x="105" y="255" font-size="4">Cut the tail pennants and attach them to a string for display.</text></g>' +
      g.lab.final
        .map(
          (t, i) =>
            '<g transform="translate(' +
            (33 + i * 54) +
            ' 264)"><path d="M0 0 H40 L20 22 Z" fill="' +
            colors[i % 2] +
            '"/><text x="20" y="9" text-anchor="middle" font-size="5" fill="#fff">' +
            t.example +
            ' · ' +
            t.prediction +
            '</text></g>',
        )
        .join('') +
      '</svg>'
    );
  }
  function paint() {
    stage.update(g);
    q('seals').textContent = 'Fox seals ' + g.wards.length + ' / 3';
    q('hearts').textContent = '♥ ' + g.hearts + ' / 3';
    q('wins').textContent = g.stamps.length + ' / 19 pennants';
    q('weather').innerHTML = weather();
    q('job').innerHTML = controls();
    q('voice').textContent = g.note;
    const c = g.lab.counts;
    q('cost').innerHTML = R.facts([
      ['Development calls', c.student],
      ['Proposals / reflections', c.proposal],
      ['Development metric runs', c.metric],
      ['Championship calls', c.test],
      ['Championship metric runs', c.testMetric],
      ['Pilot misses', g.misses],
    ]);
    q('audit').innerHTML = g.stamps
      .map(
        (t) =>
          '<li>' +
          t.candidate +
          ' · ' +
          t.course +
          ' · ' +
          t.example +
          ' · ' +
          t.prediction +
          ' / ' +
          t.gold +
          ' · ' +
          t.score +
          '</li>',
      )
      .join('');
    if (g.won && !q('prize').firstChild) {
      q('prize').innerHTML =
        gift() +
        '<canvas class="prize-sail" aria-label="Your championship kite, scores and separate call counts"></canvas>' +
        row(
          btn('png', 'Save race card PNG'),
          btn('svg', 'Print paper kite SVG'),
          btn('pack', 'Save champion prompt'),
          btn('json', 'Save replay JSON'),
          '<a class="btn" href="#race/' + flag + '">Share this derby</a>',
          btn('again', 'Replay this derby'),
        ) +
        '<p>Run your champion prompt through the <a href="https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/kite-dspy.py">DSPy Python adapter</a>.</p>';
      scoreArt(q('prize').querySelector('canvas'));
    }
  }
  function stop() {
    clearTimeout(timer);
    gliding = false;
  }
  function schedule() {
    clearTimeout(timer);
    if (gliding && g?.phase === 'flight' && g.hearts)
      timer = setTimeout(
        () => send('beat'),
        matchMedia('(prefers-reduced-motion:reduce)').matches ? 100 : 430,
      );
    else gliding = false;
  }
  function send(k) {
    if (!g || g.won || log.length >= 16000) return;
    E.apply(g, k);
    log.push(k);
    put('log/' + flag, log);
    if (g.phase !== 'flight' || !g.hearts) stop();
    if (g.won) stamp();
    paint();
    schedule();
  }
  function route() {
    stop();
    stage?.dispose();
    g = null;
    stage = null;
    const h = location.hash.slice(1),
      share = h.startsWith('race/') && E.parse(h.slice(5)) ? h.slice(5) : '';
    id = share ? 'derby' : ids.includes(h) ? h : '';
    if (!id) {
      app.innerHTML = home();
      return;
    }
    app.innerHTML = shell();
    if (id === 'workshop') restoreFree();
    if (id !== 'derby') {
      log = read('room/' + id, []);
      if (!Array.isArray(log) || log.length > 5000) log = [];
      room = R.fresh();
      for (const k of log) R.act(id, room, k);
      paintRoom();
      return;
    }
    flag = share || (E.parse(read('active', '')) ? read('active', '') : 'k1-000');
    put('active', flag);
    log = read('log/' + flag, []);
    try {
      g = E.replay(flag, log);
    } catch {
      log = [];
      g = E.initial(flag);
    }
    help = read('help', false);
    q('play').innerHTML = castle();
    stage = KiteStage.mount(q('sky'), flag, send);
    paint();
  }
  function download(url, name) {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
  }
  function save(content, name, type) {
    const u = URL.createObjectURL(new Blob([content], { type }));
    download(u, name);
    setTimeout(() => URL.revokeObjectURL(u), 1200);
  }
  app.addEventListener('click', (ev) => {
    const k = ev.target.closest('[data-act]')?.dataset.act;
    if (!k) return;
    if (k.startsWith('free:')) {
      actFree(k.slice(5));
      return;
    }
    if (k === 'call') {
      runBench();
      return;
    }
    if (k === 'again') {
      put(id === 'derby' ? 'log/' + flag : 'room/' + id, []);
      route();
      return;
    }
    if (id !== 'derby') {
      if (!room.done && log.length < 5000) {
        R.act(id, room, k);
        log.push(k);
        put('room/' + id, log);
        if (room.done) stamp();
        paintRoom();
      }
    } else if (k === 'design')
      location.hash = 'race/k1-' + q('terrain').value + q('branch').value + q('ink').value;
    else if (k === 'map') stage.toggle();
    else if (k === 'hint') {
      help = !help;
      put('help', help);
      paint();
    } else if (k === 'glide') {
      gliding = !gliding;
      paint();
      schedule();
    } else if (k === 'png')
      download(q('prize').querySelector('canvas').toDataURL('image/png'), flag + '-derby.png');
    else if (k === 'svg') save(printable(), flag + '-paper-kite.svg', 'image/svg+xml');
    else if (k === 'pack')
      save(
        JSON.stringify(P.pack(g.lab.selected), null, 2),
        flag + '-champion.json',
        'application/json',
      );
    else if (k === 'json')
      save(JSON.stringify(E.receipt(g, log), null, 2), flag + '-replay.json', 'application/json');
    else send(k);
    if (document.activeElement === document.body && /^[\w:-]+$/.test(k))
      app.querySelector('[data-act="' + k + '"]:not(:disabled)')?.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (ev) => {
    if (
      g?.phase !== 'flight' ||
      ev.ctrlKey ||
      ev.metaKey ||
      ev.altKey ||
      /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)
    )
      return;
    const keys = { a: 'trim:-1', d: 'trim:1', w: 'spool:1', s: 'spool:-1' };
    if (Object.hasOwn(keys, ev.key)) {
      ev.preventDefault();
      send(keys[ev.key]);
    } else if (ev.key === 'x') {
      ev.preventDefault();
      send('trim:0');
      send('spool:0');
    } else if (ev.code === 'Space' && ['BODY', 'CANVAS'].includes(ev.target.tagName)) {
      ev.preventDefault();
      send('beat');
    }
  });
  addEventListener('hashchange', route);
  route();
})();
