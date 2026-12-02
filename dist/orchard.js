(() => {
  const E = OrchardEngine,
    B = OrchardBook,
    app = document.getElementById('app'),
    esc = MikoFlow.clean,
    prefix = 'miko-orchard-v1/',
    mem = new Map(),
    keys = Object.keys(B);
  let s = null,
    frame = 0,
    goal = null,
    last = 0,
    stage = null,
    lead = null,
    haste = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function get(k) {
    try {
      const v = localStorage.getItem(prefix + k);
      if (v !== null) return JSON.parse(v);
    } catch {}
    return mem.get(k);
  }
  function set(k, v) {
    mem.set(k, v);
    try {
      localStorage.setItem(prefix + k, JSON.stringify(v));
    } catch {}
  }
  const persist = () => set('run/' + s.id, s),
    msg = (t) => (document.getElementById('announcer').textContent = t);
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    goal = null;
    last = 0;
    lead?.classList.remove('walking');
  }
  const btn = (a, v, label, on = false) =>
    '<button data-act="' +
    a +
    '" data-v="' +
    v +
    '" aria-pressed="' +
    on +
    '">' +
    esc(label) +
    '</button>';
  function home() {
    const next = keys.find((k) => !get('badge/' + k)) || keys[0];
    app.innerHTML =
      '<section class="orchard-home"><div><span class="mini">Michi &amp; Koko’s field crew</span><h1>Swarm Orchard</h1><p>Take the speaking bell, send scouts across the creek, and trace a rumor to its roots.</p><a class="bigbutton" href="#' +
      next +
      '">Walk into the orchard</a> <a class="theater-link" href="trio.html#stage">Visit the lantern theater</a></div></section><div class="routes">' +
      '<a href="#carts"><span class="mini">Festival yard</span><strong>' +
      (get('badge/carts') ? '★ ' : '') + 'The Twin-Bell Cart Pull</strong><small>Rewind one agent and measure its contribution</small></a>' +
      keys
        .map(
          (k) =>
            '<a href="#' +
            k +
            '"><span class="mini">' +
            B[k].rank +
            '</span><strong>' +
            (get('badge/' + k) ? '★ ' : '') +
            B[k].name +
            '</strong><small>' +
            B[k].topic +
            '</small></a>',
        )
        .join('') +
      '</div>';
  }
  const sprite = (id, name) =>
    '<div id="' +
    id +
    '" class="orchard-cat ' +
    name.toLowerCase() +
    '" aria-hidden="true"><i></i><span>' +
    name +
    '</span></div>';
  function landscape() {
    return (
      '<div id="meadow" role="group" tabindex="0" aria-label="Walkable orchard. Arrow keys or W A S D move the lead cat. Enter uses the nearest station.">' +
      E.trails[s.id]
        .map((k) => {
          const o = E.stations[k];
          return (
            '<button class="station" data-walk="' +
            k +
            '" style="left:' +
            o.x +
            '%;top:' +
            o.y +
            '%"><b>' +
            o.symbol +
            '</b><span>' +
            o.name +
            '</span></button>'
          );
        })
        .join('') +
      sprite('orch-lead', s.owner) +
      '<div id="scouts"></div></div><p class="map-controls">Tap the grass or a station to walk. With the map focused, use arrow keys or WASD and press Enter at a station.</p>'
    );
  }
  function visual() {
    lead.style.left = s.x + '%';
    lead.style.top = s.y + '%';
    lead.classList.toggle('koko', s.owner === 'Koko');
    lead.classList.toggle('michi', s.owner === 'Michi');
    lead.querySelector('span').textContent = s.owner + ' ♫';
    const at = E.near(s);
    stage
      .querySelectorAll('[data-walk]')
      .forEach((b) => b.classList.toggle('near', b.dataset.walk === at));
  }
  function scouts() {
    const box = document.getElementById('scouts');
    if (s.id !== 'crew' || !['scout', 'report'].includes(s.stage)) {
      box.innerHTML = '';
      return;
    }
    for (const [cat, dest] of Object.entries(s.jobs)) {
      let avatar = document.getElementById('scout-' + cat);
      if (!avatar) {
        box.insertAdjacentHTML('beforeend', sprite('scout-' + cat, cat));
        avatar = document.getElementById('scout-' + cat);
      }
      const target = E.stations[dest],
        start = E.stations.desk,
        completion = dest === 'glass' ? 2 : 3,
        ratio = Math.min(1, s.tick / completion);
      avatar.style.left = start.x + (target.x - start.x) * ratio + (cat === 'Pip' ? 3 : -3) + '%';
      avatar.style.top = start.y + (target.y - start.y) * ratio + 8 + '%';
      avatar.classList.toggle('travel', ratio < 1);
    }
  }
  function actions() {
    const loc = E.near(s);
    if (s.won) return '<a class="bigbutton" href="#grove">Back to orchard outings</a>';
    if (!loc) return '<span>Choose a station on the map.</span>';
    const ask =
      s.id === 'handoff' && loc === 'glass'
        ? 'Read soil probe'
        : s.id === 'board' && loc === 'desk'
          ? 'Read the three notices'
          : s.id === 'board' && loc !== 'gate'
            ? 'Collect observation'
            : 'Read the guest request';
    if (s.stage === 'start')
      return loc === 'gate' ? btn('inspect', '', ask) : 'Pick up the guest’s request at the gate.';
    if (s.id === 'handoff') {
      if (loc === 'gate' && s.stage === 'pack')
        return [
          ['tree', 'Tree ID · P-7'],
          ['symptom', 'Curling leaves'],
          ['errand', 'Yesterday’s apple errand'],
        ]
          .map(([k, t]) => btn('pack', k, t, s.packed.includes(k)))
          .join('');
      if (loc === 'grove' && s.stage === 'pack')
        return (
          btn('handoff', 'Koko', 'Give Koko the speaking bell') +
          btn('handoff', 'Michi', 'Ask Koko for a result')
        );
      if (loc === 'glass' && s.stage === 'observe') return btn('inspect', '', ask);
      if (loc === 'gate' && s.stage === 'reply')
        return (
          btn('deliver', 'water', 'Report dry soil · offer water') +
          btn('deliver', 'skip', 'Report no water needed')
        );
    }
    if (s.id === 'crew') {
      if (loc === 'desk' && s.stage === 'assign')
        return (
          ['Koko', 'Pip']
            .map(
              (cat) =>
                '<div class="job"><b>' +
                cat +
                '</b> ' +
                ['glass', 'bridge']
                  .map((k) => btn('job', cat + '/' + k, E.stations[k].name, s.jobs[cat] === k))
                  .join('') +
                '</div>',
            )
            .join('') + btn('dispatch', '', 'Dispatch both scouts')
        );
      if (loc === 'desk' && s.stage === 'scout')
        return btn('tick', '', 'Ring one tick') + btn('join', '', 'Join both receipts');
      if (loc === 'gate' && s.stage === 'report')
        return (
          btn('deliver', 'open', 'Open the picnic') +
          btn('deliver', 'hold', 'Keep the picnic closed')
        );
    }
    if (s.id === 'board' && s.stage === 'collect') {
      if (loc === 'desk')
        return (
          btn('inspect', '', 'Read the three notices') +
          '<p>Pin the current source receipts for the cart.</p>' +
          s.slips.map((k) => btn('pin', k, E.slips[k].place, s.pinned.includes(k))).join('') +
          btn('submit', 'blocked', 'Report lane blocked') +
          btn('submit', 'clear', 'Report lane clear')
        );
      if (['grove', 'bridge'].includes(loc)) return btn('inspect', '', ask);
    }
    return 'Walk to the station named in your field assignment.';
  }
  function paint() {
    const loc = E.near(s),
      panel = document.getElementById('controls');
    document.getElementById('ownership').textContent =
      s.owner + ' holds the speaking bell' + (s.id === 'crew' ? ' · Tick ' + s.tick : '');
    panel.innerHTML =
      '<span class="mini">' +
      (s.won
        ? 'Orchard souvenir earned'
        : loc
          ? 'At the ' + E.stations[loc].name.toLowerCase()
          : 'On the orchard path') +
      '</span><h2>' +
      (s.won ? 'Outing complete' : loc ? E.stations[loc].name : 'Across the clearing') +
      '</h2><div class="action-row">' +
      actions() +
      '</div><p id="message">' +
      esc(s.msg) +
      '</p>';
    document.getElementById('receipts').innerHTML = s.slips.length
      ? '<h3>Evidence basket</h3><ul>' +
        s.slips
          .map((k) => {
            const d = E.slips[k] || { origin: 'P-7', text: 'Today · dry soil' };
            return (
              '<li><b>' +
              d.origin +
              '</b> · ' +
              esc(d.text) +
              (s.pinned.includes(k) ? ' · pinned' : '') +
              '</li>'
            );
          })
          .join('') +
        '</ul>'
      : '';
    visual();
    scouts();
  }
  function walk(x, y) {
    if (!s || s.won) return;
    stop();
    goal = { x: Math.max(5, Math.min(95, x)), y: Math.max(14, Math.min(91, y)) };
    lead.classList.toggle('face-left', goal.x < s.x);
    lead.classList.add('walking');
    function finish() {
      s.x = goal.x;
      s.y = goal.y;
      stop();
      persist();
      paint();
      const loc = E.near(s);
      if (loc) msg('Arrived at ' + E.stations[loc].name + '.');
    }
    if (haste) {
      finish();
      return;
    }
    function stride(now) {
      const dx = goal.x - s.x,
        dy = goal.y - s.y,
        dist = Math.hypot(dx, dy),
        amount = Math.min(60, now - (last || now)) * 0.09;
      last = now;
      if (dist <= amount || dist < 0.3) {
        finish();
        return;
      }
      s.x += (dx * amount) / dist;
      s.y += (dy * amount) / dist;
      visual();
      frame = requestAnimationFrame(stride);
    }
    frame = requestAnimationFrame(stride);
  }
  let closeFestival;
  function load() {
    stop();
    closeFestival?.();
    closeFestival = undefined;
    if (location.hash === '#carts') {
      s = null;
      document.title = 'The Twin-Bell Cart Pull · Swarm Orchard';
      app.innerHTML = '<p role="status">Opening the festival yard…</p>';
      import('./cart-festival.mjs').then(({openFestival}) => {
        if (location.hash !== '#carts') return;
        closeFestival?.();
        closeFestival = openFestival(app);
      }).catch(() => {
        if (location.hash !== '#carts') return;
        app.innerHTML = '<p>The festival yard could not open. <button type="button" id="retry-carts">Reopen the festival</button></p>';
        document.getElementById('retry-carts').addEventListener('click', () => location.reload(), { once: true });
      });
      return;
    }
    const k = location.hash.slice(1);
    if (!keys.includes(k)) {
      s = null;
      home();
      document.title = 'Swarm Orchard · Miko Town';
      return;
    }
    const saved = get('run/' + k);
    s =
      saved?.id === k && Array.isArray(saved.slips) && Array.isArray(saved.pinned)
        ? saved
        : E.start(k);
    const b = B[k],
      model = {
        example: b.example,
        stages: b.stages.map(([label, detail]) => ({ label, detail })),
      };
    document.title = b.name + ' · Swarm Orchard';
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">Swarm Orchard · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      esc(b.guest) +
      '</p></div><a class="head-link" href="#grove">Outings</a></div><div class="orchard-grid"><section class="playfield"><div class="map-status" id="ownership"></div>' +
      landscape() +
      '<div id="controls"></div><div id="receipts"></div><button class="reset" data-reset>Replay outing</button></section><aside class="notebook"><span class="mini">Orchard field journal</span><h2>A worked example</h2>' +
      MikoFlow.html(model) +
      '<ul>' +
      b.refs
        .map(
          ([t, u]) => '<li><a href="' + u + '" target="_blank" rel="noopener">' + t + '</a></li>',
        )
        .join('') +
      '</ul></aside></div>';
    stage = document.getElementById('meadow');
    lead = document.getElementById('orch-lead');
    paint();
    window.scrollTo(0, 0);
  }
  app.addEventListener('click', (e) => {
    if (!s) return;
    const button = e.target.closest('[data-act],[data-walk],[data-reset]');
    if (button?.hasAttribute('data-reset')) {
      stop();
      s = E.start(s.id);
      persist();
      paint();
      return;
    }
    if (button?.dataset.act) {
      stop();
      E.act(s, button.dataset.act, button.dataset.v);
      if (s.won) set('badge/' + s.id, true);
      persist();
      paint();
      msg(s.msg);
      const opts = [...app.querySelectorAll('[data-act]')];
      (
        opts.find(
          (el) => el.dataset.act === button.dataset.act && el.dataset.v === button.dataset.v,
        ) ||
        opts[0] ||
        stage
      )?.focus({ preventScroll: true });
      return;
    }
    if (button?.dataset.walk) {
      const spot = E.stations[button.dataset.walk];
      walk(spot.x, spot.y);
      stage.focus({ preventScroll: true });
      return;
    }
    if (stage.contains(e.target)) {
      const b = stage.getBoundingClientRect();
      walk(((e.clientX - b.left) * 100) / b.width, ((e.clientY - b.top) * 100) / b.height);
      stage.focus({ preventScroll: true });
    }
  });
  app.addEventListener('keydown', (e) => {
    if (!s || e.target !== stage) return;
    const moves = {
      ArrowLeft: [-6, 0],
      a: [-6, 0],
      ArrowRight: [6, 0],
      d: [6, 0],
      ArrowUp: [0, -6],
      w: [0, -6],
      ArrowDown: [0, 6],
      s: [0, 6],
    };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      walk(s.x + m[0], s.y + m[1]);
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const opts = [...app.querySelectorAll('#controls [data-act]')];
      if (opts.length === 1) opts[0].click();
      else opts[0]?.focus();
    }
  });
  window.addEventListener('hashchange', load);
  load();
})();
