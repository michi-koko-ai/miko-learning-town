(() => {
  const root = document.getElementById('kiln'),
    B = KoiBook,
    G = KoiBattle,
    floors = Object.keys(B);
  const saved = new Map(),
    prefix = 'miko-koi-v1/';
  let id = '',
    state,
    lastTurn = -1;
  const esc = (x) =>
    String(x)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(prefix + key)) ?? saved.get(key);
    } catch {
      return saved.get(key);
    }
  }
  function write(key, value) {
    saved.set(key, value);
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    } catch {}
  }
  const earned = (k) => read('stamp/' + k) === true;
  function loadFloor() {
    id = location.hash.slice(1);
    if (!Object.hasOwn(B, id)) id = '';
    lastTurn = -1;
    if (id) {
      const row = read('run/' + id),
        history = Array.isArray(row?.moves) ? row.moves : [];
      state = G.init(
        id,
        typeof row?.charm === 'boolean' ? row.charm : id !== 'ripple' && earned('ripple'),
      );
      for (const move of history.slice(0, 100))
        if (typeof move !== 'string' || !G.act(state, move)) break;
    }
    draw();
    if (id) root.querySelector('h1')?.focus({ preventScroll: true });
  }
  function saveRun() {
    write('run/' + id, { moves: state.log, charm: state.charge || state.log.includes('ward') });
  }
  function hub() {
    const next = floors.find((k) => !earned(k)) || floors[0];
    return (
      '<section class="hero"><div class="intro"><span class="kicker">Michi &amp; Koko’s moon kiln</span><h1>Kintsugi Koi Dungeon</h1><p>Four pottery spirits have cracked the festival bowl. Descend the kiln, repair their spells and bring the golden koi back to town.</p><a class="button" href="#' +
      next +
      '">' +
      (floors.some(earned) ? 'Return to the kiln' : 'Enter the shallows') +
      ' →</a></div></section><section class="path" aria-label="Dungeon floors">' +
      floors
        .map((k, i) => {
          const b = B[k];
          return (
            '<a class="floor" href="#' +
            k +
            '"><img src="assets/foe-' +
            b.sprite +
            '.webp" alt=""><small>Floor ' +
            (i + 1) +
            ' · ' +
            b.rank +
            '</small><strong>' +
            b.foe +
            '</strong><span>' +
            b.topic +
            '</span><span>' +
            (earned(k) ? '✓ ' + b.relic : 'Earn ' + b.relic) +
            '</span></a>'
          );
        })
        .join('') +
      '</section>' +
      chest()
    );
  }
  function chest() {
    if (!floors.every(earned)) return '';
    return '<section class="reward" id="prize"><h2>The festival bowl is whole</h2><p>Michi sets the golden koi beside the lantern. Koko has signed a moon-kiln postcard with all four of your relics.</p><button class="primary" data-cmd="card">Save my festival postcard</button><span id="postcard-status" role="status"></span></section>';
  }
  function draw() {
    if (!id) {
      root.innerHTML = hub();
      return;
    }
    const s = state,
      b = B[id],
      i = floors.indexOf(id),
      atEnd = s.turn === G.steps[id],
      hand = G.hand(s);
    const model = {
      example: b.example,
      stages: b.stages.map(([label, detail]) => ({ label, detail })),
    };
    const nav = '<a href="koi.html">‹ Kiln stair</a>';
    const art =
      '<div class="stage ' +
      (s.turn > lastTurn && lastTurn >= 0 ? 'hit' : '') +
      '"><span role="img" class="cats ' +
      (i % 2 ? 'koko' : 'michi') +
      '" aria-label="' +
      (i % 2 ? 'Koko' : 'Michi') +
      '"></span><i class="spell" aria-hidden="true">✦</i><img class="potter" src="assets/koi-potter.webp" alt="The koi potter"><img class="foe" src="assets/foe-' +
      b.sprite +
      '.webp" alt="' +
      b.foe +
      '"><span class="hp">♥ ' +
      s.hearts +
      ' / 3 · ' +
      (G.steps[id] - s.turn) +
      (G.steps[id] - s.turn === 1 ? ' spirit seal' : ' spirit seals') +
      '</span></div>';
    let actions;
    if (atEnd) {
      const next = floors[i + 1];
      actions =
        '<div class="reward"><h2>' +
        b.relic +
        ' earned</h2><p>' +
        esc(s.note) +
        '</p>' +
        (next
          ? '<a class="button" href="#' + next + '">Descend to ' + B[next].foe + ' →</a>'
          : '<a class="button" href="koi.html">Visit the relic shelf</a>') +
        '<button data-cmd="retry">Replay battle</button></div>' +
        chest();
    } else if (!s.hearts) {
      actions =
        '<div class="reward"><h2>Rest by Koko’s lantern</h2><p>' +
        esc(s.note) +
        '</p><button class="primary" data-cmd="retry">Restore hearts and retry this floor</button></div>';
    } else {
      actions =
        '<h2>' +
        hand.title +
        '</h2><p>' +
        esc(hand.detail) +
        '</p><div class="board">' +
        hand.options
          .map((c) => '<button data-move="' + esc(c.id) + '">' + esc(c.label) + '</button>')
          .join('') +
        '</div>' +
        (s.charge
          ? '<button class="spare" data-move="ward">Raise scale charm · block one hit</button>'
          : '') +
        (s.note ? '<p class="say" role="status">' + esc(s.note) + '</p>' : '');
    }
    root.innerHTML =
      nav +
      '<div class="topline"><div><span class="kicker">Floor ' +
      (i + 1) +
      ' · ' +
      b.rank +
      '</span><h1 tabindex="-1">' +
      b.foe +
      '</h1></div></div>' +
      art +
      '<div class="work"><section class="panel" aria-label="Battle wheel">' +
      actions +
      '<pre class="runic" aria-label="Live kiln readout">' +
      esc(G.board(s)) +
      '</pre></section><aside class="panel"><div class="kicker">' +
      b.name +
      '</div><h2>' +
      b.topic +
      '</h2><p>' +
      b.story +
      '</p><details ' +
      (s.turn === 0 ? 'open' : '') +
      '><summary>Koko’s worked example</summary><p>' +
      esc(b.example) +
      '</p><town-flow data-model="' +
      encodeURIComponent(JSON.stringify(model)) +
      '"></town-flow><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a></details></aside></div>';
    lastTurn = s.turn;
  }
  async function postcard() {
    const status = document.getElementById('postcard-status');
    try {
      const painting = new Image();
      painting.src = 'assets/kintsugi-koi-studio.webp';
      await painting.decode();
      const c = document.createElement('canvas');
      c.width = 1000;
      c.height = 700;
      const p = c.getContext('2d');
      p.drawImage(painting, 0, 0, 1000, 590);
      p.fillStyle = '#173e3a';
      p.fillRect(0, 485, 1000, 215);
      p.fillStyle = '#ffde96';
      p.font = 'bold 44px Georgia';
      p.fillText('The moon kiln belongs to the koi again.', 40, 550);
      p.fillStyle = '#fff5d8';
      p.font = '24px Georgia';
      p.fillText(
        'Crackle Slime  ·  Ribbon Nekomata  ·  Cinder Tanuki  ·  Moon-Glaze Dragon',
        40,
        604,
      );
      p.font = 'italic 26px Georgia';
      p.fillText('Four relics from Michi and Koko  ♡', 40, 656);
      const a = document.createElement('a');
      a.download = 'miko-moon-kiln-postcard.png';
      a.href = c.toDataURL('image/png');
      a.click();
      status.textContent = ' Postcard ready.';
    } catch {
      status.textContent = ' The painting is still loading. Try the postcard again.';
    }
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-move],button[data-cmd]');
    if (!b) return;
    if (b.dataset.cmd === 'card') {
      void postcard();
      return;
    }
    if (!id) return;
    if (b.dataset.cmd === 'retry') {
      state = G.init(id, id !== 'ripple' && earned('ripple'));
      lastTurn = -1;
      saveRun();
      draw();
      return;
    }
    if (G.act(state, b.dataset.move)) {
      saveRun();
      if (state.turn === G.steps[id]) write('stamp/' + id, true);
      draw();
      const next = root.querySelector('.board button, .reward .button, .reward button');
      next?.focus({ preventScroll: true });
    }
  });
  window.addEventListener('hashchange', loadFloor);
  loadFloor();
})();
