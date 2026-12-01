(() => {
  const E = PostDuel,
    R = PostRooms,
    B = PostBook,
    ids = Object.keys(B),
    pict = ['🌙', '🪟', '✉️', '🎀', '🚡', '🐇'],
    app = document.querySelector('#post'),
    ns = 'miko-post-v1/';
  let id = '',
    flag = '',
    g,
    cmds = [],
    r,
    roomLog = [],
    stage,
    timer = null,
    auto = true,
    guide = false,
    viewKey = '';
  const get = (k, f) => {
    try {
      return JSON.parse(localStorage.getItem(ns + k)) ?? f;
    } catch {
      return f;
    }
  };
  const set = (k, v) => {
    try {
      localStorage.setItem(ns + k, JSON.stringify(v));
    } catch {}
  };
  const earned = (k) => get('stamp/' + k, false) === true;
  const q = (id) => document.getElementById(id);
  const btn = R.btn,
    row = R.row;
  function nav() {
    return (
      '<nav class="rooms" aria-label="Postal floors">' +
      ids
        .map(
          (k, i) =>
            '<a href="#' +
            k +
            '" aria-label="Floor ' +
            (i + 1) +
            ' · ' +
            B[k].name +
            '" ' +
            (k === id ? 'aria-current="page"' : '') +
            '>' +
            pict[i] +
            ' ' +
            (i + 1) +
            (earned(k) ? ' ✓' : '') +
            '</a>',
        )
        .join('') +
      '</nav>'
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
      B[id].reward +
      ' &nbsp; <a href="' +
      (next ? '#' + next : 'post.html') +
      '">' +
      (next ? 'Visit ' + B[next].name : 'Return to the postal gate') +
      ' →</a></div>'
    );
  }
  function home() {
    const first = ids.find((k) => !earned(k)) || 'moonshot';
    return (
      '<section class="hero"><div class="hero-box"><h1>Twin Moon Post Office</h1><p>Michi and Koko work on opposite islands. Their moon rabbit delivers everything twice, including a festival invitation they already canceled. Take the night shift and untangle the mail.</p><a class="btn" href="#' +
      first +
      '">' +
      (first === 'counter' ? 'Pick up your handstamp' : 'Resume the night shift') +
      ' →</a></div></section><h2 style="margin-top:24px">The night mail route</h2><p>' +
      ids.filter(earned).length +
      ' of 6 keepsakes collected</p><div class="cards">' +
      ids
        .map(
          (k, i) =>
            '<a class="ticket" href="#' +
            k +
            '"><span class="ribbon">' +
            B[k].rank +
            ' · Floor ' +
            (i + 1) +
            '</span><h3>' +
            pict[i] +
            ' ' +
            B[k].name +
            '</h3><p>' +
            B[k].topic +
            '</p><b>' +
            (earned(k) ? '✓ ' + B[k].reward : 'Enter office →') +
            '</b></a>',
        )
        .join('') +
      '</div>'
    );
  }
  function shell() {
    const b = B[id];
    return (
      nav() +
      '<div class="floor-head"><div><p class="ribbon">Floor ' +
      (ids.indexOf(id) + 1) +
      ' · ' +
      b.rank +
      '</p><h1>' +
      b.name +
      '</h1><p>' +
      b.story +
      '</p></div><img src="assets/moon-postmaster.webp" alt="Moon rabbit postmaster with two matching envelopes"></div><section id="play" class="board"></section><section class="field">' +
      MikoFlow.html(b) +
      '</section><div class="side"><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a> · <a href="field-note-36.html">Read the postal letter</a></div>'
    );
  }
  function roomPaint() {
    const focus = document.activeElement?.dataset.act;
    q('play').innerHTML =
      R.render(id, r) +
      '<p class="status" role="status">' +
      (r.note || 'The postmaster opens the night shift.') +
      '</p>' +
      (r.done ? gift() + row(btn('resetRoom', 'Replay this floor')) : '');
    restore(focus);
  }
  function restore(k) {
    if (k && /^[\w:-]+$/.test(k) && document.activeElement === document.body)
      app.querySelector('[data-act="' + k + '"]:not(:disabled)')?.focus({ preventScroll: true });
  }
  const select = (id, label, items, index) =>
    '<label>' +
    label +
    '<select id="' +
    id +
    '">' +
    items
      .map(
        (v, i) =>
          '<option value="' + i + '" ' + (i === index ? 'selected' : '') + '>' + v + '</option>',
      )
      .join('') +
    '</select></label>';
  function layout() {
    const [w, s, i] = E.parse(flag);
    return (
      '<h2>Moonshot airmail duel</h2><div class="choices">' +
      select('weather', 'Wind', E.weather, w) +
      select('route', 'Shift', ['North route', 'South route'], s) +
      select('ink', 'Ink', E.colors, i) +
      btn('design', 'Open this shift') +
      '</div><div class="hud"><span id="hearts"></span><span id="ward"></span><span id="score"></span></div><div class="airfield" id="river"></div><div id="job"></div><div id="boardlog"></div><p class="status" id="voice" role="status"></p><div id="prize"></div>'
    );
  }
  function policy() {
    if (!g.hearts)
      return (
        '<h3>Mooncake break</h3><p>Rest at the postmaster’s counter. Your cleared wards stay stamped.</p>' +
        btn('tea', 'Sip moon tea')
      );
    if (g.bad)
      return (
        '<h3>' +
        (!g.wave ? 'The ghost invitation returned' : 'Two riders, one seat') +
        '</h3><p>' +
        (!g.wave
          ? 'Read the live dots on Star’s board. Moon.1 can return when its cancellation is forgotten. Moon.2 is a freshly issued invitation. Rewind and preserve both the cancellation and the copy’s identity.'
          : 'Both desks confirmed their own rider. Rewind their decisions and choose who holds the single right.') +
        '</p>' +
        btn('retry', 'Rewind this ward')
      );
    if (g.phase === 'seal')
      return (
        '<h3>Ward 1 · The returning letter</h3><p>Star canceled Moon.1. A rabbit still has a bag containing the original invitation. Choose what Star remembers before the bag returns.</p>' +
        row(
          btn('forget', 'Keep only the empty list'),
          btn('keep', 'Keep the Moon.1 cancellation seal'),
        )
      );
    if (g.phase === 'resolve')
      return (
        '<h3>Ward 2 · The two desk slips</h3><p>Moon holds both versions. Bell’s physical scan reads <b>' +
        g.scanned +
        ' rack</b>. Choose the location for Moon’s next signed note.</p>' +
        row(btn('North', 'Stamp North'), btn('South', 'Stamp South'))
      );
    if (g.phase === 'rights')
      return (
        '<h3>Ward 3 · One express seat</h3><p>Moon and Star have one rider each and cannot contact each other before promising a seat. The night train has capacity one.</p>' +
        row(
          btn('local', 'Each desk checks its own count'),
          btn('right', 'Give the only booking right to ' + MoonPostMemory.writers[g.site]),
        )
      );
    return '';
  }
  function controls() {
    if (g.won) return '';
    if (!g.hearts || g.bad || !E.mail(g)) return policy();
    if (g.flight?.awaitEcho)
      return (
        '<div class="mirror"><img src="assets/moon-postmaster.webp" alt=""><div><h3>Mirror-mail volley!</h3><p>Two envelopes carry the same Moon.1 invitation. The rabbit wants to deliver both. Choose the seal for its copy.</p>' +
        row(
          btn('echo:same', 'Carry the original Moon.1 dot'),
          btn('echo:new', 'Ask Moon for a fresh add-dot'),
        ) +
        '</div></div>'
      );
    const m = E.mail(g),
      p = E.predict(g),
      d = E.desks[m.to];
    return (
      '<div class="dispatch"><span class="mailtag">✉ ' +
      m.label +
      ' → ' +
      d +
      '</span><span>Wind ' +
      (p.wind > 0 ? '+' : '') +
      p.wind +
      '</span></div>' +
      (g.phase === 'book'
        ? row(
            ...['Moon', 'Star'].map((v, i) =>
              btn(
                'from:' + i,
                (g.from === i ? '✓ ' : '') + v + ' receipt',
                g.delivered.includes(i) || !!g.flight,
              ),
            ),
          )
        : '') +
      '<div class="flightbar">' +
      select('loft', 'Launch arc', ['Low', 'Middle', 'High'], g.loft) +
      '<label>Spring pull <span><input type="range" id="pull" min="0" max="11" value="' +
      g.pull +
      '"> <output id="pull-output">' +
      g.pull +
      '</output></span></label>' +
      '<button type="button" class="primary" data-act="fire" ' +
      (g.flight ? 'disabled' : '') +
      '>Sling envelope</button>' +
      btn('beat', 'Advance one beat', !g.flight) +
      btn('auto', auto ? 'Pause auto flight' : 'Play auto flight') +
      '</div><div class="buttons">' +
      btn('guide', guide ? 'Fold flight guide' : 'Unfold flight guide') +
      btn('view', 'Switch river view') +
      '</div>' +
      (guide
        ? '<p>Projected landing ' +
          p.x +
          ' · Target ' +
          d +
          ' centre ' +
          E.bins[m.to].x +
          ' ± ' +
          E.bins[m.to].r +
          '.</p>'
        : '') +
      '<p class="small">Tap the river to set the pull for this arc. Use ← → for pull, ↑ ↓ for arc, and Space to launch.</p>'
    );
  }
  function stateview() {
    if (g.wave === 0)
      return (
        R.card(
          'Moon noticeboard',
          'Live ' + R.dotlist(g.sets[0]) + ' · seen ' + (g.sets[0].seen.join(', ') || '∅'),
        ) +
        R.card(
          'Star noticeboard',
          'Live ' + R.dotlist(g.sets[1]) + ' · seen ' + (g.sets[1].seen.join(', ') || '∅'),
        )
      );
    if (g.wave === 1)
      return g.registers
        .map((reg, i) =>
          R.card(
            MoonPostMemory.writers[i] + ' parcel memory',
            reg.map((n) => n.note + ' ' + R.vec(n.vector)).join(' / '),
          ),
        )
        .join('');
    return (
      (g.slips || [])
        .map((v, i) => R.card(MoonPostMemory.writers[i] + ' receipt', v.request + ' · ' + v.status))
        .join('') + R.card('Express occupancy', (g.bell?.live.length || 0) + ' / 1')
    );
  }
  function sheet(canvas) {
    const w = 800,
      h = 440;
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d'),
      acc = ['#ba7089', '#c78c4c', '#907bad'][g.ink];
    c.fillStyle = '#f9ecd2';
    c.fillRect(0, 0, w, h);
    c.save();
    c.lineWidth = 6;
    c.strokeStyle = acc;
    c.setLineDash([14, 8]);
    c.strokeRect(12, 12, w - 24, h - 24);
    c.restore();
    c.fillStyle = '#39374f';
    c.font = 'bold 36px Georgia';
    c.fillText('Twin Moon Airmail', 43, 69);
    c.font = '18px Georgia';
    c.fillText(E.colors[g.ink] + ' night shift · ' + E.weather[g.weather] + ' · ' + g.flag, 45, 98);
    ['CRESCENT SEAL', 'SCAN RIBBON', 'EXPRESS STAR'].forEach((title, i) => {
      const x = 43 + 242 * i;
      c.fillStyle = acc;
      c.fillRect(x, 123, 225, 155);
      c.fillStyle = '#393751';
      c.fillRect(x + 6, 129, 213, 143);
      c.save();
      c.translate(x + 112, 185);
      c.fillStyle = '#ffe2a4';
      if (i === 0) {
        c.beginPath();
        c.arc(-3, 0, 36, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#393751';
        c.beginPath();
        c.arc(10, -9, 29, 0, Math.PI * 2);
        c.fill();
      }
      if (i === 1) {
        c.fillRect(-42, -24, 84, 48);
        c.strokeStyle = acc;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-42, -24);
        c.lineTo(0, 6);
        c.lineTo(42, -24);
        c.stroke();
        c.fillStyle = acc;
        c.beginPath();
        c.arc(0, 8, 7, 0, Math.PI * 2);
        c.fill();
      }
      if (i === 2) {
        c.beginPath();
        for (let j = 0; j < 10; j++) {
          const a = -Math.PI / 2 + (j * Math.PI) / 5,
            z = j % 2 ? 15 : 36;
          const fn = j ? 'lineTo' : 'moveTo';
          c[fn](Math.cos(a) * z, Math.sin(a) * z);
        }
        c.closePath();
        c.fill();
      }
      c.restore();
      c.textAlign = 'center';
      c.font = 'bold 17px Georgia';
      c.fillStyle = '#ffe8bd';
      c.fillText(title, x + 112, 250);
      c.textAlign = 'left';
      const shots = g.shots.filter((s) => s.wave === i + 1 && s.landed === s.to),
        last = shots.at(-1);
      c.strokeStyle = acc;
      c.lineWidth = 2;
      c.beginPath();
      const pts = E.trajectory(last.loft, last.pull, last.wind);
      pts.forEach((p, j) => c[j ? 'lineTo' : 'moveTo'](x + 5 + p.x * 0.49, 345 - p.y * 0.48));
      c.stroke();
      c.font = '15px monospace';
      c.fillStyle = '#483a53';
      c.fillText(shots.length + ' delivered', x + 7, 370);
    });
    c.fillStyle = '#38364a';
    c.font = '18px Georgia';
    c.fillText(
      'Parcel scan · ' +
        g.scanned +
        '     Confirmed rider · ' +
        g.bell.live[0].value +
        '     Centre hits · ' +
        g.shots.filter((s) => s.center && s.to === s.landed).length,
      45,
      407,
    );
  }
  function paint() {
    stage.update(g, guide, auto);
    q('hearts').textContent = '♥ ' + g.hearts + ' / 3';
    q('ward').textContent = 'Moon seals ' + g.awards.length + ' / 3';
    q('score').textContent = g.shots.filter((x) => x.landed === x.to).length + ' deliveries';
    const key = JSON.stringify([
      g.phase,
      g.bad,
      g.hearts,
      g.won,
      g.from,
      g.delivered,
      g.loft,
      g.pull,
      !!g.flight,
      !!g.flight?.awaitEcho,
      auto,
      guide,
      g.shots.length,
      g.sets,
      g.registers,
      g.slips,
    ]);
    if (key !== viewKey) {
      const focus = document.activeElement?.dataset.act;
      viewKey = key;
      q('job').innerHTML = controls();
      q('boardlog').innerHTML = '<div class="papers">' + stateview() + '</div>';
      if (q('loft')) {
        q('loft').disabled = !!g.flight;
        q('pull').disabled = !!g.flight;
      }
      restore(focus);
    }
    if (q('voice').textContent !== g.note) q('voice').textContent = g.note;
    if (g.won && !q('prize').firstChild) {
      q('prize').innerHTML =
        gift() +
        '<canvas class="stamp-sheet" aria-label="Airmail stamp sheet with three delivered routes, the verified scan and confirmed passenger"></canvas>' +
        row(
          btn('png', 'Download stamp sheet PNG'),
          btn('json', 'Download postal replay JSON'),
          '<a class="btn" href="#shift/' + flag + '">Share this night shift</a>',
          btn('again', 'Replay the duel'),
        );
      sheet(q('prize').querySelector('canvas'));
    }
  }
  function halt() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }
  function clock() {
    halt();
    if (g?.flight && !g.flight.awaitEcho && auto)
      timer = setTimeout(
        () => send('beat'),
        matchMedia('(prefers-reduced-motion:reduce)').matches ? 35 : 82,
      );
  }
  function send(k) {
    if (g.won || cmds.length >= 24000) return;
    E.apply(g, k);
    cmds.push(k);
    set('log/' + flag, cmds);
    if (g.won) stamp();
    paint();
    clock();
  }
  function route() {
    halt();
    stage?.dispose();
    stage = null;
    g = null;
    viewKey = '';
    const h = location.hash.slice(1),
      shared = h.startsWith('shift/') && E.parse(h.slice(6)) ? h.slice(6) : '';
    id = shared ? 'moonshot' : ids.includes(h) ? h : '';
    if (!id) {
      app.innerHTML = home();
      return;
    }
    app.innerHTML = shell();
    if (id !== 'moonshot') {
      r = R.fresh();
      roomLog = get('room/' + id, []);
      if (!Array.isArray(roomLog) || roomLog.length > 5000) roomLog = [];
      for (const k of roomLog) if (typeof k === 'string') R.act(id, r, k);
      roomPaint();
      return;
    }
    flag = shared || (E.parse(get('active', '')) ? get('active', '') : 'm1-000');
    set('active', flag);
    cmds = get('log/' + flag, []);
    try {
      g = E.replay(flag, cmds);
    } catch {
      cmds = [];
      g = E.initial(flag);
    }
    auto = get('auto', true);
    guide = get('guide', false);
    q('play').innerHTML = layout();
    stage = PostStage.mount(q('river'), (pull) => send('pull:' + pull));
    paint();
    clock();
  }
  function saveFile(url, name) {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }
  app.addEventListener('click', (evt) => {
    const k = evt.target.closest('[data-act]')?.dataset.act;
    if (!k) return;
    if (id !== 'moonshot') {
      if (k === 'resetRoom') {
        r = R.fresh();
        roomLog = [];
      } else if (!r.done && roomLog.length < 5000) {
        R.act(id, r, k);
        roomLog.push(k);
      }
      set('room/' + id, roomLog);
      if (r.done) stamp();
      roomPaint();
      return;
    }
    if (k === 'design') {
      location.hash = 'shift/' + E.flagFor(+q('weather').value, +q('route').value, +q('ink').value);
      return;
    }
    if (k === 'again') {
      set('log/' + flag, []);
      route();
      return;
    }
    if (k === 'auto') {
      auto = !auto;
      set('auto', auto);
      paint();
      clock();
      return;
    }
    if (k === 'guide') {
      guide = !guide;
      set('guide', guide);
      paint();
      return;
    }
    if (k === 'view') {
      stage.toggle();
      paint();
      return;
    }
    if (k === 'json') {
      const u = URL.createObjectURL(
        new Blob([JSON.stringify(E.receipt(g, cmds), null, 2)], { type: 'application/json' }),
      );
      saveFile(u, flag + '-postal-replay.json');
      setTimeout(() => URL.revokeObjectURL(u), 1500);
      return;
    }
    if (k === 'png') {
      saveFile(app.querySelector('.stamp-sheet').toDataURL('image/png'), flag + '-airmail.png');
      return;
    }
    send(k);
  });
  app.addEventListener('change', (evt) => {
    if (evt.target.id === 'pull' || evt.target.id === 'loft') {
      const key = evt.target.id;
      send(key + ':' + evt.target.value);
      q(key)?.focus({ preventScroll: true });
    }
  });
  app.addEventListener('input', (evt) => {
    if (evt.target.id === 'pull') q('pull-output').textContent = evt.target.value;
  });
  document.addEventListener('keydown', (evt) => {
    if (
      id !== 'moonshot' ||
      !E.mail(g) ||
      g.bad ||
      g.won ||
      g.flight ||
      evt.altKey ||
      evt.ctrlKey ||
      evt.metaKey ||
      /INPUT|SELECT|TEXTAREA/.test(evt.target.tagName)
    )
      return;
    const k = {
      ArrowLeft: 'pull:' + Math.max(0, g.pull - 1),
      ArrowRight: 'pull:' + Math.min(11, g.pull + 1),
      ArrowDown: 'loft:' + Math.max(0, g.loft - 1),
      ArrowUp: 'loft:' + Math.min(2, g.loft + 1),
      ' ': 'fire',
    }[evt.key];
    if (k && (evt.key !== ' ' || !['A', 'BUTTON'].includes(evt.target.tagName))) {
      evt.preventDefault();
      send(k);
    }
  });
  addEventListener('hashchange', route);
  route();
})();
