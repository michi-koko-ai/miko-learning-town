(() => {
  const E = ClueEngine,
    G = ClueGames,
    B = ClueBook,
    ids = Object.keys(B),
    esc = G.esc,
    root = document.getElementById('catacomb');
  const base = 'miko-clue-v1/',
    memory = new Map(),
    btn = G.btn,
    row = G.row;
  let route = '',
    state,
    config,
    trip,
    previous,
    invite = '',
    actions = [],
    message = '',
    effect = '',
    trekTimer = 0;
  function read(k, d) {
    try {
      const s = localStorage.getItem(base + k);
      return s === null ? (memory.get(k) ?? d) : JSON.parse(s);
    } catch {
      return memory.get(k) ?? d;
    }
  }
  function write(k, v) {
    memory.set(k, v);
    try {
      localStorage.setItem(base + k, JSON.stringify(v));
    } catch {}
  }
  const loot = (k) => read('loot/' + k, false) === true;
  const earned = () => ids.filter(loot).length,
    allowed = (k) => ids.slice(0, ids.indexOf(k)).every(loot);
  const gameKey = () => (invite ? 'visitor/' + invite : 'studio');
  function book(b) {
    return MikoFlow.html({
      example: b.example,
      stages: b.stages.map(([label, detail]) => ({ label, detail })),
    });
  }
  function ring(pitch) {
    if (!read('sound', false)) return;
    try {
      const A = window.AudioContext || window.webkitAudioContext;
      ring.ctx ||= new A();
      const c = ring.ctx;
      c.resume().catch(() => {});
      const o = c.createOscillator(),
        g = c.createGain(),
        now = c.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(pitch, now);
      o.frequency.exponentialRampToValueAtTime(pitch * 1.5, now + 0.11);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + 0.24);
    } catch {}
  }
  function satchel() {
    return (
      '<div class="satchel"><h3>Relic satchel</h3>' +
      ids
        .filter(loot)
        .map(
          (k) =>
            '<span><img src="assets/foe-' +
            G.foes[k][0] +
            '.webp" alt="">' +
            esc(G.foes[k][2]) +
            '</span>',
        )
        .join('') +
      (earned() ? '' : '<p>Win your first battle to collect the bronze bell.</p>') +
      '</div>'
    );
  }
  function home() {
    const next = ids.find((k) => !loot(k)),
      n = earned();
    return (
      '<section class="crypt-cover"><img src="assets/catacomb-lost-clues.webp" alt="Michi and Koko trace glowing threads between books beneath a golden lantern."><div><p>Moon key expedition</p><h1>Catacomb of Lost Clues</h1><p>Six little monsters guard the archive. Cast a clue spell, earn a relic and descend with Michi and Koko.</p><a class="clue-primary" href="#' +
      (next || 'vault') +
      '">' +
      (next
        ? n
          ? 'Continue to floor ' + (ids.indexOf(next) + 1)
          : 'Enter the first floor'
        : 'Open the golden atlas') +
      '</a><a href="walk.html">Return to town streets</a> · <a href="koi.html">Explore the Kintsugi Koi Dungeon</a></div></section>' +
      '<section class="floors"><div class="floor-heading"><h2>The lantern stair</h2><p>' +
      n +
      ' of 6 relics</p></div><div class="floor-grid">' +
      ids
        .map((k, i) => {
          const f = G.foes[k];
          return (
            '<a class="floor-tile" href="#' +
            k +
            '"><img src="assets/foe-' +
            f[0] +
            '.webp" alt=""><span><small>Floor ' +
            (i + 1) +
            ' · ' +
            B[k].rank +
            '</small><strong>' +
            f[1] +
            '</strong><span>' +
            esc(Words[k]) +
            '</span><small>' +
            (loot(k) ? '✓ ' + f[2] : allowed(k) ? 'Open battle' : 'Practice available') +
            '</small></span></a>'
          );
        })
        .join('') +
      '</div></section>'
    );
  }
  const Words = {
    links: 'Entity linking',
    moths: 'Personalized PageRank',
    well: 'Evidence spans',
    mend: 'Graph repair',
    time: 'Bitemporal memory',
    chorus: 'Community summaries',
  };
  function battle() {
    const b = B[route],
      f = G.foes[route],
      i = ids.indexOf(route),
      p = G.progress(route, state),
      n = G.max[route],
      story = allowed(route);
    if (state.won && story && !loot(route)) write('loot/' + route, true);
    const next = ids[i + 1] || 'vault';
    const example =
      '<aside class="clue-notes" id="worked-example"><h2>Koko’s spellbook</h2>' +
      book(b) +
      '<a href="' +
      b.source[1] +
      '" target="_blank" rel="noopener">' +
      esc(b.source[0]) +
      '</a>' +
      satchel() +
      '</aside>';
    return (
      '<nav class="crypt-nav"><a href="catacomb.html">Lantern stair</a><a href="#vault">Golden atlas</a><a href="#worked-example" data-example>Worked example</a>' +
      btn(
        'sound',
        '',
        read('sound', false) ? 'Chimes on' : 'Chimes off',
        'aria-pressed="' + read('sound', false) + '"',
      ) +
      '</nav><div class="floor-heading"><div><p>Floor ' +
      (i + 1) +
      ' of 6 · ' +
      b.rank +
      (story ? '' : ' · Free practice') +
      '</p><h1>' +
      esc(f[1]) +
      '</h1></div><span>' +
      earned() +
      ' / 6 relics</span></div>' +
      '<div class="floor-layout"><section class="battle-lab"><div class="arena ' +
      (effect || '') +
      '" aria-label="Michi and Koko face ' +
      esc(f[1]) +
      '"><div class="party-status"><b>Michi & Koko</b><span aria-label="' +
      state.hearts +
      ' of 3 hearts">' +
      '♥'.repeat(state.hearts) +
      '♡'.repeat(3 - state.hearts) +
      '</span></div><div class="foe-status"><b>' +
      esc(f[1]) +
      '</b><span>Ward ' +
      (n - p) +
      ' / ' +
      n +
      '</span><meter max="' +
      n +
      '" value="' +
      (n - p) +
      '"></meter></div><div class="party-pet michi"></div><div class="party-pet koko"></div><img class="enemy" src="assets/foe-' +
      f[0] +
      '.webp" alt="' +
      esc(f[1]) +
      '"><i class="spell" aria-hidden="true">✧</i></div>' +
      '<div class="battle-body">' +
      (state.won
        ? '<div class="chest"><span aria-hidden="true">✧</span><div><small>' +
          (story ? 'Relic collected' : 'Practice victory') +
          '</small><h2>' +
          esc(story ? f[2] : 'Ward cleared') +
          '</h2><p>' +
          esc(
            story
              ? 'The monster steps aside. Koko keeps the relic in your satchel.'
              : 'Visit the earlier floors to bring this relic into the expedition.',
          ) +
          '</p></div></div>' +
          '<div class="choices"><a class="clue-primary" href="#' +
          (story ? next : ids.find((k) => !loot(k))) +
          '">' +
          (story
            ? next === 'vault'
              ? 'Open the golden atlas'
              : 'Descend to floor ' + (i + 2)
            : 'Return to the expedition') +
          '</a>' +
          btn('replay', '', 'Practice again') +
          '</div>'
        : '<h2>' + esc(b.name) + '</h2><p>' + esc(f[3]) + '</p>' + G.view(route, state)) +
      (!state.won && state.hearts > 0
        ? '<div class="charms">' +
          btn(
            'ward',
            '',
            state.shield
              ? 'Michi’s ward is ready'
              : state.wardUsed
                ? 'Ward spent'
                : 'Raise Michi’s ward',
            state.wardUsed ? 'disabled' : '',
          ) +
          (loot('links')
            ? btn(
                'heal',
                '',
                'Ring bronze bell · heal 1',
                state.bellUsed || state.hearts === 3 ? 'disabled' : '',
              )
            : '') +
          '</div>'
        : '') +
      '<p class="feedback" role="status">' +
      esc(message || state.feedback || '') +
      '</p></div></section>' +
      example +
      '</div>'
    );
  }
  function vault() {
    if (!invite && earned() < 6)
      return (
        '<section class="vault-lock"><img src="assets/foe-dragon.webp" alt="Golden Chorus Dragon"><h1>The golden atlas</h1><p>Collect all six relics to draw a treasure map for another explorer. Your satchel holds ' +
        earned() +
        ' of 6.</p><a class="clue-primary" href="#' +
        ids.find((k) => !loot(k)) +
        '">Continue the expedition</a></section>'
      );
    const w = E.expedition(config),
      p = trip.position,
      here = w.pages.find((f) => E.same(E.rooms[f.room], p)),
      link = new URL('catacomb.html', location.href);
    link.hash = 'hunt/' + E.ticket(config);
    function dial(i, label, vs) {
      return (
        '<label>' +
        label +
        '<select data-mapdial="' +
        i +
        '">' +
        vs
          .map(
            (v, j) =>
              '<option value="' +
              j +
              '" ' +
              (config[i] === j ? 'selected' : '') +
              '>' +
              v +
              '</option>',
          )
          .join('') +
        '</select></label>'
      );
    }
    return (
      '<nav class="crypt-nav"><a href="catacomb.html">Lantern stair</a><a href="walk.html">Town streets</a></nav><div class="floor-heading"><div><p>' +
      (invite ? 'Visiting expedition' : 'Six-relic treasure room') +
      '</p><h1>The golden atlas</h1></div></div><div class="floor-layout"><section class="battle-lab"><div id="vault-scene" tabindex="0" aria-label="Walk the maze with the arrow keys or WASD. R reads, P pins, F files the case."></div><div class="battle-body"><h2>Find the ' +
      esc(w.object) +
      '</h2><p>Recover the deposit dated 21 June. Walk to a shelf, read and pin its folio, then bring your finding to Koko at the central desk.</p>' +
      '<p class="readout" id="position">Tile (' +
      p.join(', ') +
      ') · ' +
      esc(here ? E.sites[here.room] : E.same(p, E.home) ? 'Central desk' : 'Passage') +
      ' · ' +
      trip.steps +
      ' steps</p>' +
      row(
        ...Object.keys(E.directions).map((d) =>
          btn(
            'move',
            d,
            { up: '↑ Up', left: '← Left', right: '→ Right', down: '↓ Down' }[d],
            trip.delivered ? 'disabled' : '',
          ),
        ),
      ) +
      row(
        btn('move', 'read', 'Read folio', !here || trip.delivered ? 'disabled' : ''),
        btn(
          'move',
          'pin',
          'Pin this folio',
          !here || !trip.read.includes(here.id) || trip.delivered ? 'disabled' : '',
        ),
      ) +
      (here && trip.read.includes(here.id)
        ? '<div class="folio"><small>' + here.id + '</small><p>' + esc(here.sentence) + '</p></div>'
        : '') +
      row(
        ...E.places.map((a) =>
          btn(
            'move',
            'answer/' + a,
            a,
            'aria-pressed="' + (trip.answer === a) + '" ' + (trip.delivered ? 'disabled' : ''),
          ),
        ),
        btn('move', 'file', 'File at central desk', trip.delivered ? 'disabled' : ''),
      ) +
      '<p class="readout">Source · ' +
      esc(trip.pinned || 'unbound') +
      ' · Answer · ' +
      esc(trip.answer || 'unmarked') +
      '</p><p role="status" class="feedback">' +
      esc(message || (trip.delivered ? 'Case filed with Koko.' : '')) +
      '</p>' +
      row(
        btn('ledger', '', 'Download expedition'),
        btn('mapprint', '', 'Download trail map'),
        btn('fresh', '', 'Replay this map'),
      ) +
      '</div></section>' +
      '<aside class="clue-notes"><h2>Archive compass</h2><p>The index ranks folios. Each shelf below shows its physical address. Tap a shelf to walk a legal path to it.</p>' +
      w.ranks
        .map((r) => {
          const f = w.pages.find((x) => x.id === r.id);
          return btn(
            'walkto',
            f.room,
            f.id + ' · ' + E.sites[f.room] + ' · ' + r.score.toFixed(3),
            trip.delivered ? 'disabled' : '',
          );
        })
        .join(' ') +
      btn('walkto', 'home', 'Walk to central desk', trip.delivered ? 'disabled' : '') +
      (!invite
        ? '<h3>Make a visiting map</h3><p>Choose a map, then apply it to start a new case.</p><div class="vault-dials">' +
          dial(0, 'Treasure', E.treasures) +
          dial(1, 'Shelf rotation', ['Original', 'Quarter turn', 'Half turn', 'Three quarters']) +
          dial(2, 'Deposit location', E.places) +
          dial(3, 'Restart weight', ['15%', '25%', '50%']) +
          '</div>' +
          btn('redraw', '', 'Apply visiting map')
        : '') +
      '<label class="invite">Share this expedition<input id="clue-invite" readonly value="' +
      esc(link.href) +
      '"></label></aside></div>'
    );
  }
  function refresh() {
    const old = document.activeElement,
      focus = old?.dataset?.a ? [old.dataset.a, old.dataset.v] : null;
    ClueMap.detach();
    root.innerHTML = route === 'vault' ? vault() : B[route] ? battle() : home();
    const map = document.getElementById('vault-scene');
    if (map) {
      ClueMap.paint(map, trip.position, previous);
      previous = null;
    }
    if (old?.id === 'vault-scene') map?.focus({ preventScroll: true });
    else if (focus) {
      const n = [...root.querySelectorAll('[data-a]')].find(
        (e) => e.dataset.a === focus[0] && e.dataset.v === focus[1],
      );
      if (n && !n.disabled) n.focus({ preventScroll: true });
    }
    effect = '';
  }
  function saveTrip() {
    write(gameKey(), { config, actions });
  }
  function resetMap(c) {
    config = [...c];
    actions = [];
    trip = E.startTrip();
    previous = null;
    saveTrip();
  }
  function open() {
    clearTimeout(trekTimer);
    let key = location.hash.slice(1);
    invite = '';
    message = '';
    effect = '';
    previous = null;
    if (key.startsWith('hunt/')) {
      const c = E.decode(key.slice(5));
      if (c) invite = E.ticket(c);
      else message = 'That map ticket could not be read.';
      key = 'vault';
    }
    route = key === 'vault' || Object.hasOwn(B, key) ? key : '';
    if (B[route]) state = Object.assign(G.init(route), read('floor/' + route, {}));
    if (route === 'vault') {
      const saved = read(gameKey(), null);
      try {
        config = invite ? E.decode(invite) : saved?.config || [...E.defaultMap];
        actions = saved?.actions || [];
        trip = E.replay(config, actions).state;
      } catch {
        resetMap(invite ? E.decode(invite) : E.defaultMap);
      }
    }
    refresh();
    window.scrollTo(0, 0);
  }
  function applyMove(a) {
    const result = E.moveTrip(trip, config, a);
    if (result.ok) {
      previous = trip.position;
      trip = result.state;
      actions.push(a);
      saveTrip();
    }
    message = result.note;
    refresh();
    return result.ok;
  }
  function toShelf(v) {
    const q = v === 'home' ? E.home : E.rooms[Number(v)],
      path = E.pathTo(trip.position, q);
    if (!path?.length) {
      message = 'You are already here.';
      refresh();
      return;
    }
    function hop() {
      if (route !== 'vault' || !path.length || trip.delivered) return;
      applyMove(path.shift());
      if (path.length)
        trekTimer = setTimeout(
          hop,
          matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 145,
        );
    }
    hop();
  }
  function download(blob, name) {
    const u = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
  function control(a, v) {
    clearTimeout(trekTimer);
    if (route === 'vault') {
      if (a === 'move') return applyMove(v);
      if (a === 'walkto') return toShelf(v);
      if (a === 'fresh') {
        resetMap(config);
        message = 'A fresh casebook is ready.';
      }
      if (a === 'redraw' && !invite) {
        const c = [...root.querySelectorAll('[data-mapdial]')].map((e) => Number(e.value));
        resetMap(c);
        message = 'New shelves and deposit slip prepared.';
      }
      const data = E.replay(config, actions);
      if (a === 'ledger')
        download(
          new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }),
          'miko-clue-expedition.json',
        );
      if (a === 'mapprint')
        ClueMap.postcard(data).toBlob((b) => b && download(b, 'miko-clue-map.png'), 'image/png');
      refresh();
      return;
    }
    if (!B[route]) return;
    if (a === 'sound') {
      write('sound', !read('sound', false));
      ring(540);
      refresh();
      return;
    }
    if (a === 'ward' && !state.wardUsed && !state.won && state.hearts) {
      state.shield = true;
      state.wardUsed = true;
      message = 'Michi guards the next missed spell.';
      write('floor/' + route, state);
      ring(420);
      refresh();
      return;
    }
    if (
      a === 'heal' &&
      loot('links') &&
      !state.bellUsed &&
      !state.won &&
      state.hearts > 0 &&
      state.hearts < 3
    ) {
      state.hearts++;
      state.bellUsed = true;
      message = 'The bronze bell restored one heart.';
      write('floor/' + route, state);
      ring(660);
      refresh();
      return;
    }
    if (a === 'replay') {
      state = G.init(route);
      message = 'A new practice battle begins.';
    } else {
      const r = G.play(route, state, a, v);
      state = r.state;
      message = r.note || state.feedback || '';
      effect = r.miss ? 'ward-hit' : r.hit ? 'spell-hit' : '';
      if (r.miss && state.shield) {
        state.hearts++;
        state.shield = false;
        message += ' Michi’s ward caught the hit.';
        state.feedback = message;
      }
      if (r.hit || r.miss) ring(state.won ? 800 : r.hit ? 565 : 250);
    }
    write('floor/' + route, state);
    if (state.won) write('stamp/' + route, true);
    refresh();
  }
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-example]')) {
      e.preventDefault();
      document.getElementById('worked-example')?.scrollIntoView({ block: 'start' });
      return;
    }
    const b = e.target.closest('button[data-a]');
    if (b && !b.disabled) control(b.dataset.a, b.dataset.v);
  });
  root.addEventListener('change', (e) => {
    const d = e.target.dataset.clock;
    if (d) {
      control('clock', d + '/' + e.target.value);
      root.querySelector('[data-clock="' + d + '"]')?.focus({ preventScroll: true });
    }
  });
  root.addEventListener('keydown', (e) => {
    if (e.target.id !== 'vault-scene' || trip.delivered) return;
    const keys = {
        arrowup: 'up',
        arrowdown: 'down',
        arrowright: 'right',
        arrowleft: 'left',
        w: 'up',
        a: 'left',
        s: 'down',
        d: 'right',
        r: 'read',
        p: 'pin',
        f: 'file',
      },
      a = keys[e.key.toLowerCase()];
    if (a) {
      e.preventDefault();
      control('move', a);
    }
  });
  window.addEventListener('hashchange', open);
  open();
})();
