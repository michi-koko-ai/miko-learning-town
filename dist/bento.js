(() => {
  const E = BentoRush,
    R = BentoRooms,
    book = BentoBook,
    ids = Object.keys(book),
    icons = ['🏮', '🧮', '🚃', '🪙', '🍵', '🍱'],
    app = document.querySelector('#bento'),
    ns = 'miko-bento-v1/',
    q = (s) => document.getElementById(s),
    btn = R.btn,
    row = R.row;
  let id = '',
    flag,
    g,
    room,
    log = [],
    stage;
  function get(k, def) {
    try {
      return JSON.parse(localStorage.getItem(ns + k)) ?? def;
    } catch {
      return def;
    }
  }
  function put(k, v) {
    try {
      localStorage.setItem(ns + k, JSON.stringify(v));
    } catch {}
  }
  const earned = (k) => get('stamp/' + k, false) === true;
  const nav = () =>
    '<nav class="rooms" aria-label="Kitchen rooms">' +
    ids
      .map(
        (k, i) =>
          '<a href="#' +
          k +
          '" ' +
          (id === k ? 'aria-current="page"' : '') +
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
    const next = ids.find((k) => !earned(k)) || 'rush';
    return (
      '<section class="hero"><div class="hero-box"><h1>Sakura Bento Conveyor</h1><p>The last train leaves at dusk. Help Michi and Koko serve the station’s lunch rush before the red panda chef rings the closing bell.</p><a class="btn" href="#' +
      next +
      '">' +
      (next === 'gate' ? 'Tie on your apron' : 'Resume your kitchen shift') +
      ' →</a></div></section><h2>The kitchen trail</h2><p>' +
      ids.filter(earned).length +
      ' of 6 keepsakes collected</p><div class="cards">' +
      ids
        .map(
          (k, i) =>
            '<a class="ticket" href="#' +
            k +
            '"><span class="rank">' +
            book[k].rank +
            ' · Room ' +
            (i + 1) +
            '</span><h3>' +
            icons[i] +
            ' ' +
            book[k].name +
            '</h3><p>' +
            book[k].topic +
            '</p><b>' +
            (earned(k) ? '✓ ' + book[k].reward : 'Enter room →') +
            '</b></a>',
        )
        .join('') +
      '</div>'
    );
  }
  const harnessExamples = {
    gate: 'A chat gateway has two generation workers. At second 1 a new request token is available, but both workers are still streaming. Keep the next call queued until one worker finishes.',
    ledger:
      'Suppose a research agent shares an endpoint with a writing agent. The application reserves one call, two input units and three output units for a short draft. When the adapter reports one output unit, the application returns two to its local estimate.',
    rail: 'A long summarization and a one-token classification are both waiting. If the summarization has already started on the only worker, moving the classifier to the front of the waiting queue cannot interrupt it.',
    rounds:
      'Give two tenants two estimated work units per visit. One tenant has an eight-unit prompt followed by a one-unit prompt. Its small prompt still waits behind its own large head even while the other tenant makes progress.',
    tea: 'An agent receives HTTP 429 at 10.0 seconds. Its adapter reads a three-second Retry-After, adds its fixed 0.2-second jitter for this replay, and records one scheduled retry under the failed attempt ID. A second delivery finds that existing record.',
    rush: 'A multi-agent service can keep a tenant queue, reserve budget when admitting each model call, and record actual usage under a unique attempt ID. The chef’s duplicate busy slip demonstrates why one owner should schedule retries for each failed attempt.',
  };
  function shell() {
    const b = book[id];
    return (
      nav() +
      '<div class="floorhead"><div><p class="rank">Room ' +
      (ids.indexOf(id) + 1) +
      ' · ' +
      b.rank +
      '</p><h1>' +
      b.name +
      '</h1><p>' +
      b.story +
      '</p></div><img src="assets/bento-chef.webp" alt="Red panda chef in a cherry-blossom apron"></div><section class="board" id="play"></section><section class="field">' +
      MikoFlow.html(b) +
      '<h3>Inside an agent harness</h3><p>' +
      harnessExamples[id] +
      '</p>' +
      (id === 'ledger'
        ? '<details class="cookbook"><summary>Run Koko’s local model adapter</summary><p>Send Miso and Tea concurrently. Redeliver Tea’s attempt ID, then try to admit Note before and after settlement. Choose Tea’s actual output.</p><div class="settings"><label>Tea output<select id="usage"><option>1</option><option>2</option><option>3</option></select></label>' +
          btn('adapter', 'Dispatch the local calls') +
          '</div><ol id="benchLog" aria-live="polite"></ol><a href="https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/bento-agent.cjs">Run this example in Node.js</a></details>'
        : '') +
      '</section><p><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a> · <a href="field-note-38.html">Read the kitchen letter</a></p>'
    );
  }
  function stamp() {
    if (!earned(id)) {
      put('stamp/' + id, true);
      app.querySelector('.rooms').outerHTML = nav();
    }
  }
  function gift() {
    const k = ids[ids.indexOf(id) + 1];
    return (
      '<div class="gift"><b>✿ ' +
      book[id].reward +
      ' earned</b> · <a href="' +
      (k ? '#' + k : 'bento.html') +
      '">' +
      (k ? 'Visit ' + book[k].name : 'Back to the kitchen door') +
      ' →</a></div>'
    );
  }
  function renderRoom() {
    q('play').innerHTML =
      R.show(id, room) +
      '<p class="status" role="status">' +
      (room.note || 'Koko sets the first ticket on the counter.') +
      '</p>' +
      (room.done ? gift() + row(btn('again', 'Replay this room')) : '');
  }
  const select = (key, title, items, n) =>
    '<label>' +
    title +
    '<select id="' +
    key +
    '">' +
    items
      .map(
        (s, i) =>
          '<option value="' + i + '" ' + (i === n ? 'selected' : '') + '>' + s + '</option>',
      )
      .join('') +
    '</select></label>';
  function layout() {
    return (
      '<div class="hud"><span id="clock"></span><span id="wards"></span><span id="hearts"></span></div><div id="belt" class="stage"></div><p class="status" role="status" id="voice"></p><div id="job"></div><div id="prize"></div><details class="cookbook"><summary>Design a shift to share</summary><div class="settings">' +
      select('menu', 'Menu', E.menus, g.menu) +
      select(
        'shift',
        'Busy receipt',
        ['Roll counter · two-tick delay', 'Picnic counter · three-tick delay'],
        g.shift,
      ) +
      select('ink', 'Recipe card', E.toppings, g.ink) +
      btn('design', 'Open this kitchen') +
      '</div><p>Copy the address after opening a design. Each player starts with their own notebook.</p></details><details class="cookbook"><summary>Kitchen receipts</summary><ol id="audit"></ol></details>'
    );
  }
  function tapeName(p) {
    return p === 'fifo' ? 'First come, first served' : 'Deficit round robin';
  }
  function controls() {
    if (g.lost) return '<h2>The last train departed</h2>' + row(btn('again', 'Rewind this shift'));
    if (!g.hearts) return row(btn('tea', 'Sip Koko’s barley tea · restore hearts'));
    if (g.phase === 'compare') {
      const records = E.list(g).slice(0, g.step);
      return (
        '<h2>' +
        tapeName(g.policy) +
        '</h2><p>One pan. A1 needs eight ticks, every other guest needs one. Both lines use the same six arrival tickets. Pull the lever to serve one lunch.</p><p class="minor">Train deadlines · A1 20 · A2 10 · B1 5 · B2 6 · B3 7 · B4 8</p>' +
        (g.policy === 'drr' ? '<b>First shift · FIFO</b>' + R.tape(g.tapes.fifo) : '') +
        '<b>This shift · ' +
        g.step +
        ' / 6 served</b>' +
        R.tape(records) +
        (g.step < 6
          ? row(btn('serve', 'Pull the service lever'))
          : g.policy === 'fifo'
            ? row(btn('switch', 'Rewind with deficit round robin'))
            : '<p>Which previously on-time guest now misses a train?</p>' +
              row(...['A1', 'A2', 'B1'].map((x) => btn('guest:' + x, 'Guest ' + x))))
      );
    }
    const balances = R.plates(
      R.plate('Request / input / output', g.tokens.join(' / ')),
      R.plate(
        'Heat lamps',
        g.running.map((a) => a.id + ' until ' + a.end).join(' · ') || 'both free',
      ),
      R.plate('At the tongs', g.jobs[g.selected].id),
      R.plate('Work coins', 'A ' + g.credit.A + ' · B ' + g.credit.B),
    );
    if (g.phase === 'reward') return '<h2>Lunch service complete</h2>' + balances;
    if (g.pending.length) {
      const p = g.pending[0];
      return (
        '<h2>Settle ' +
        p.attemptId +
        '</h2>' +
        balances +
        '<p>' +
        (p.busy ? 'Temporary busy response.' : 'The guest received a bento.') +
        ' Reserved output <b>' +
        p.reserved +
        '</b>. Measured output <b>' +
        p.actual +
        '</b>. How many beads go back?</p>' +
        row(...[0, 1, 2, 3].map((x) => btn('refund:' + x, 'Return ' + x)))
      );
    }
    if (g.retry && !g.retry.filed) {
      const r = g.retry;
      return (
        '<h2>The chef’s receipt seal</h2>' +
        balances +
        (r.due === null
          ? '<p>' +
            r.receipt +
            ' asked for ' +
            (2 + g.shift) +
            ' ticks. Backoff is 1, jitter is 1, one retry remains. Latest start is ' +
            r.latest +
            '. Wind the delay.</p>' +
            row(...[1, 2, 3, 4].map((n) => btn('delay:' + n, 'Wait ' + n)))
          : '<p>A duplicate of ' +
            r.receipt +
            ' arrived. Retry already scheduled for ' +
            r.due +
            '.</p>' +
            row(btn('repeat', 'Schedule another attempt'), btn('file', 'File the duplicate')))
      );
    }
    const j = g.focus ? E.job(g, g.focus) : null;
    return (
      '<h2>Turn the bento conveyor</h2>' +
      balances +
      '<p>' +
      (j
        ? 'The next eligible ticket is <b>' +
          j.id +
          ' · ' +
          j.name +
          '</b>. Its reservation is [1, ' +
          j.input +
          ', ' +
          j.output +
          ']. Tap its box or rotate it into the tongs.'
        : 'The ready line is empty. Advance the clock to the next completion or retry.') +
      '</p>' +
      row(
        btn('left', '← Rotate'),
        btn('right', 'Rotate →'),
        btn('lift', 'Lift at the tongs', !j),
        btn('tick', 'Advance 1 tick'),
      ) +
      '<p class="minor">A and B each earn two work coins per visit. A held lift spends zero. Use the arrow keys to turn the belt.</p>'
    );
  }
  function drawCard(c) {
    c.width = 820;
    c.height = 432;
    const x = c.getContext('2d');
    x.fillStyle = ['#fff0d4', '#f9e1e9', '#f5e9c8'][g.ink];
    x.fillRect(0, 0, 820, 432);
    x.fillStyle = '#764457';
    x.fillRect(0, 0, 820, 15);
    x.font = 'bold 35px Georgia';
    x.fillText(E.menus[g.menu], 32, 65);
    x.font = '19px Georgia';
    x.fillText('Michi & Koko · ' + E.toppings[g.ink] + ' recipe card', 33, 99);
    g.jobs.forEach((j, i) => {
      const p = g.receipts.find((v) => v.id === j.id && !v.busy),
        y = 120 + i * 57;
      x.fillStyle = ['#dfb6a0', '#cbd5ac', '#e1bcbd', '#d4bdd3'][i];
      x.fillRect(32, y, 755, 48);
      x.fillStyle = '#503a43';
      x.font = 'bold 20px Georgia';
      x.fillText(j.id + '   ' + j.name, 48, y + 31);
      x.font = '17px Georgia';
      x.fillText(
        'Served ' +
          p.end +
          '  /  Train ' +
          j.deadline +
          '  ·  ' +
          (p.met ? 'On time' : 'Next train'),
        405,
        y + 30,
      );
    });
    x.font = '18px Georgia';
    x.fillStyle = '#503a43';
    x.fillText('✿ ' + g.wards.join('   ✿   ') + '   ·   ' + g.flag, 35, 394);
  }
  function update() {
    stage.update(g);
    q('clock').textContent = 'Kitchen tick ' + g.time;
    q('wards').textContent = 'Chef shields ' + g.wards.length + ' / 3';
    q('hearts').textContent = '♥ ' + g.hearts + ' / 3';
    q('voice').textContent = g.note;
    q('job').innerHTML = controls();
    q('audit').innerHTML = g.receipts
      .map(
        (x) =>
          '<li>' +
          x.attemptId +
          ' · ' +
          x.start +
          '–' +
          x.end +
          ' · ' +
          (x.busy ? 'busy' : 'served') +
          ' · output refund ' +
          x.refund +
          '</li>',
      )
      .join('');
    if (g.won && !q('prize').firstChild) {
      q('prize').innerHTML =
        gift() +
        '<canvas class="recipe" aria-label="Your bento recipe card and all four train receipts"></canvas>' +
        row(
          btn('png', 'Save recipe PNG'),
          btn('json', 'Save replay JSON'),
          '<a class="btn" href="#recipe/' + flag + '">Share this shift</a>',
          btn('again', 'Replay the shift'),
        );
      drawCard(q('prize').querySelector('canvas'));
    }
  }
  function send(k) {
    if (log.length >= 10000 || g.won) return;
    E.apply(g, k);
    log.push(k);
    put('log/' + flag, log);
    if (g.won) stamp();
    update();
  }
  function route() {
    stage?.dispose();
    stage = null;
    g = null;
    const h = location.hash.slice(1),
      shared = h.startsWith('recipe/') && E.parses(h.slice(7)) ? h.slice(7) : '';
    id = shared ? 'rush' : ids.includes(h) ? h : '';
    if (!id) {
      app.innerHTML = home();
      return;
    }
    app.innerHTML = shell();
    if (id !== 'rush') {
      room = R.fresh();
      log = get('room/' + id, []);
      if (!Array.isArray(log) || log.length > 5000) log = [];
      for (const v of log) if (typeof v === 'string') R.act(id, room, v);
      renderRoom();
      return;
    }
    flag = shared || (E.parses(get('active', '')) ? get('active', '') : 's1-000');
    put('active', flag);
    log = get('log/' + flag, []);
    try {
      g = E.replay(flag, log);
    } catch {
      log = [];
      g = E.initial(flag);
    }
    q('play').innerHTML = layout();
    stage = BentoStage.mount(q('belt'), send);
    update();
  }
  function download(url, name) {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
  }
  app.addEventListener('click', (e) => {
    const k = e.target.closest('[data-act]')?.dataset.act;
    if (!k) return;
    if (k === 'adapter') {
      const out = q('benchLog');
      BentoAdapter.demo(Number(q('usage').value)).then((r) => {
        out.replaceChildren(
          ...[...r.events, r.calls + ' model calls · final balances ' + r.balances.join('/')].map(
            (t) => {
              const li = document.createElement('li');
              li.textContent = t;
              return li;
            },
          ),
        );
      });
      return;
    }
    if (k === 'again') {
      put(id === 'rush' ? 'log/' + flag : 'room/' + id, []);
      route();
      return;
    }
    if (id !== 'rush') {
      if (!room.done && log.length < 5000) {
        R.act(id, room, k);
        log.push(k);
        put('room/' + id, log);
        if (room.done) stamp();
        renderRoom();
      }
    } else if (k === 'design') {
      location.hash = 'recipe/s1-' + q('menu').value + q('shift').value + q('ink').value;
    } else if (k === 'png') {
      download(app.querySelector('.recipe').toDataURL('image/png'), flag + '-bento.png');
    } else if (k === 'json') {
      const u = URL.createObjectURL(
        new Blob([JSON.stringify(E.receipt(g, log), null, 2)], { type: 'application/json' }),
      );
      download(u, flag + '-bento.json');
      setTimeout(() => URL.revokeObjectURL(u), 1500);
    } else send(k);
    if (document.activeElement === document.body && /^[\w:-]+$/.test(k))
      app.querySelector('[data-act="' + k + '"]:not(:disabled)')?.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    if (
      g?.phase === 'cook' &&
      !e.altKey &&
      !e.metaKey &&
      !e.ctrlKey &&
      !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) &&
      ['ArrowLeft', 'ArrowRight'].includes(e.key)
    ) {
      e.preventDefault();
      send(e.key === 'ArrowRight' ? 'right' : 'left');
    }
  });
  addEventListener('hashchange', route);
  route();
})();
