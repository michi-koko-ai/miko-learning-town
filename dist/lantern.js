(() => {
  const E = LanternEngine,
    L = LanternLessons,
    B = LanternBook,
    ids = Object.keys(B),
    app = document.querySelector('#lucky'),
    icons = ['🎟️', '✉️', '🔔', '🎭', '🌙', '🦊'],
    base = 'miko-lantern-v1/',
    f = E.fraction;
  let id = '',
    c = E.defaultFlag,
    game,
    commands = [],
    state = {},
    message = '',
    stage,
    reaction = '';
  const get = (k, fb) => {
    try {
      return JSON.parse(localStorage.getItem(base + k)) ?? fb;
    } catch {
      return fb;
    }
  };
  const put = (k, v) => {
    try {
      localStorage.setItem(base + k, JSON.stringify(v));
    } catch {}
  };
  const stamped = (k) => get('stamp/' + k, false) === true,
    clean = MikoFlow.clean,
    btn = L.btn;
  let audio;
  function ring(kind) {
    if (!get('bells', false)) return;
    const frequencies = { hit: [523, 784], win: [523, 659, 784, 1046], miss: [294, 247] }[kind];
    if (!frequencies) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio ??= new Audio();
    audio
      .resume()
      .then(() => {
        if (!get('bells', false)) return;
        frequencies.forEach((hz, i) => {
          const tone = audio.createOscillator(),
            gain = audio.createGain(),
            t = audio.currentTime + 0.1 * i;
          tone.type = 'sine';
          tone.frequency.value = hz;
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.exponentialRampToValueAtTime(0.084, t + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.31);
          tone.connect(gain);
          gain.connect(audio.destination);
          tone.start(t);
          tone.stop(t + 0.33);
          tone.onended = () => {
            tone.disconnect();
            gain.disconnect();
          };
        });
      })
      .catch(() => {});
  }
  function nav() {
    return (
      '<nav class="rooms" aria-label="Arcade floors">' +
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
            icons[i] +
            ' ' +
            (i + 1) +
            (stamped(k) ? ' ✓' : '') +
            '</a>',
        )
        .join('') +
      '<button type="button" data-a="bells" aria-pressed="' +
      get('bells', false) +
      '">Shrine bells ' +
      (get('bells', false) ? 'on' : 'off') +
      '</button></nav>'
    );
  }
  function home() {
    const next = ids.find((k) => !stamped(k)) || 'duel';
    return (
      '<section class="hero"><div class="hero-box"><h1>Lucky Lantern Arcade</h1><p>Five festival spirits stand between Michi and the lantern fox. Collect their keepsakes, climb the tower, and win back the Foxfire Bell.</p><a class="btn" href="#' +
      next +
      '">' +
      (next === 'draw' ? 'Open the festival gate' : 'Return to the tower') +
      ' →</a></div></section><h2 style="margin:22px 0 0">The lantern tower</h2><p>' +
      ids.filter(stamped).length +
      ' of 6 keepsakes collected</p><div class="cards">' +
      ids
        .map(
          (k, i) =>
            '<a class="ticket" href="#' +
            k +
            '"><i>' +
            icons[i] +
            '</i><small>Floor ' +
            (i + 1) +
            ' · ' +
            B[k].rank +
            '</small><b>' +
            B[k].name +
            '</b>' +
            B[k].topic +
            (stamped(k) ? ' · ✓' : '') +
            '</a>',
        )
        .join('') +
      '</div>'
    );
  }
  function head() {
    const b = B[id];
    return (
      nav() +
      '<div class="room-head"><div><span class="overline">Floor ' +
      (ids.indexOf(id) + 1) +
      ' · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.story +
      '</p></div><img alt="A mint and gold paper-lantern fox" src="assets/lucky-lantern-fox.webp"></div>'
    );
  }
  function flow() {
    const b = B[id];
    return (
      '<div class="field">' +
      MikoFlow.html(b) +
      '</div><div class="side field-note"><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a> · <a href="field-note-33.html">Read the festival letter</a></div>'
    );
  }
  function report() {
    const m = game.map;
    return (
      L.table(
        ['#', 'Guest', 'Used', 'p', 'Reward', 'Target', 'P(target)'],
        m.rows.map((r) => [
          r.id,
          r.x,
          E.acts[r.a],
          f(r.p),
          r.r,
          E.acts[r.target],
          f(r.mu[r.target]),
        ]),
      ) +
      '<p>Rows 1–6 · ' +
      m.local.n +
      ' logged tickets. The direct model uses independently set predictions. Every context in the six-row slice has positive target probability.</p>' +
      L.table(
        ['#', 'Weight', 'Weighted reward', 'Direct', 'Correction'],
        m.local.terms.map((t) => [t.id, f(t.w), f(t.ips), f(t.direct), f(t.correction)]),
      ) +
      '<p>For the full target, inspect matching probabilities across all eight rows. A single zero under the target leaves its overall value unidentified. Ordinary IPS divides the sum of weighted rewards by the row count.</p>'
    );
  }
  function flagPanel() {
    const choices = [
      ['Festival logger', 'Mixed logger', 'Rare Scout logger'],
      ['Festival target', 'Always Scout', 'Crossed target'],
      ['Bell aisle', 'Fan aisle', 'Moon aisle'],
    ];
    return (
      '<details><summary>Make a festival flag</summary><div class="dials">' +
      choices
        .map(
          (opts, i) =>
            '<label>' +
            ['Logger', 'Target', 'Maze'][i] +
            '<select data-dial="' +
            i +
            '">' +
            opts
              .map(
                (v, n) =>
                  '<option value="' +
                  n +
                  '" ' +
                  (c[i] === n ? 'selected' : '') +
                  '>' +
                  v +
                  '</option>',
              )
              .join('') +
            '</select></label>',
        )
        .join('') +
      '</div>' +
      btn('make', 'Open this flag') +
      '</details><p><a href="lantern.html#festival/' +
      E.flag(c) +
      '">Guest ticket · ' +
      E.flag(c) +
      '</a></p>'
    );
  }
  function duel() {
    app.innerHTML =
      head() +
      '<div class="duel-layout"><section class="board arena-panel"><p class="fox-stats" id="combat"></p><div id="arena" class="fox-board" tabindex="0" role="region" aria-label="Lantern fox push-block arena. Use arrow keys to walk and E to ring."></div><div class="shrine-legend">' +
      game.map.order
        .map((k) => '<span>' + E.sigils[k] + ' crate · <b>' + f(game.map.values[k]) + '</b></span>')
        .join('') +
      '</div><div class="map-tools">' +
      btn('plan', 'Toggle tile plan') +
      '<small id="position"></small></div><div class="play-controls"><div class="dpad">' +
      [
        ['up', '↑'],
        ['left', '←'],
        ['down', '↓'],
        ['right', '→'],
      ]
        .map(
          ([k, l]) =>
            '<button type="button" data-a="move" data-v="' +
            k +
            '" aria-label="Walk ' +
            k +
            '">' +
            l +
            '</button>',
        )
        .join('') +
      '</div><div class="actions">' +
      btn('move', 'Strike the gong', 'strike', 'primary') +
      btn('move', 'Undo step', 'undo') +
      btn('move', 'Rewind to last seal', 'rewind') +
      '</div></div><p class="legend">Move with arrows or WASD. Push a crate from behind. Press E beside a crate on a shrine to strike. Tap a free floor tile to walk there.</p><div class="receipt" id="result" aria-live="polite"></div><div id="prize"></div></section><aside class="duel-side"><section class="side" style="margin-top:0"><h2>Three claim shrines</h2><p><b>IPS</b> takes the ordinary estimate for the first six tickets. <b>DR</b> takes their doubly robust estimate. <b>Full IPS</b> asks about all eight tickets. “?” means the target lacks support.</p><details><summary>Open the fox’s ticket ledger</summary>' +
      report() +
      '</details>' +
      flagPanel() +
      '<details><summary>Reset this duel</summary><p>Start this flag from the beginning. Your earned floor keepsakes stay in the satchel.</p>' +
      btn('reset', 'Start a fresh duel') +
      '</details></section>' +
      flow() +
      '</aside></div>';
    stage = LanternStage.mount(document.querySelector('#arena'), game.map, travel);
    if (!stage.can3D) document.querySelector('[data-a="plan"]').hidden = true;
    updateDuel('');
  }
  function updateDuel(kind) {
    const s = game.state;
    stage.update(s, kind);
    document.querySelector('#combat').textContent =
      'Fox wards ' +
      (3 - s.hits) +
      ' / 3 · Michi’s hearts ' +
      s.hearts +
      ' / 3 · ' +
      s.pushes +
      ' pushes';
    const [x, y] = E.xy(s.player);
    document.querySelector('#position').textContent =
      'Michi · column ' + (x + 1) + ', row ' + (y + 1);
    document.querySelector('#result').textContent =
      message ||
      'The three shrine gates are along the far wall. Open the ticket ledger to identify each claim.';
    const prize = document.querySelector('#prize');
    prize.innerHTML = s.won
      ? '<div class="gift"><strong>Foxfire Bell earned</strong><p>The fox bows. Three claims are sealed and your moves are recorded.</p>' +
        btn('scroll', 'Save replay scroll') +
        ' ' +
        btn('card', 'Save shrine postcard') +
        '</div>'
      : s.hearts === 0
        ? '<div class="gift">Koko has a mooncake for Michi. ' +
          btn('move', 'Rest and recover', 'rest') +
          '</div>'
        : '';
  }
  function action(key) {
    const kind = E.play(game, key);
    const hints = {
      wall: 'A railing stops Michi.',
      blocked: 'The crate needs a free tile on the other side. Sealed crates stay on their shrine.',
      empty: 'Stand next to a crate already on a shrine.',
      miss: 'The fox taps a heart. Check the claim, its denominator and its scope.',
      tired: 'Take Koko’s mooncake to restore three hearts.',
      rest: 'Three hearts restored. The shrine positions are saved.',
      win: 'The third ward opens. The fox gives Michi the Foxfire Bell.',
      hit: 'Correct evidence. One fox ward opens and this shrine stays lit.',
      walk: 'Michi takes a step.',
      push: 'Crate moved one tile.',
      undo: 'Last step undone.',
      rewind: 'Returned to the last sealed shrine position.',
      'no-undo': 'No earlier step at this checkpoint.',
      finished: 'All three shrine wards are open.',
      awake: 'Michi is ready to play.',
    };
    message = hints[kind];
    ring(kind);
    if (['push', 'walk', 'miss', 'rest', 'hit', 'win', 'undo', 'rewind'].includes(kind)) {
      commands.push(key);
      put('log/' + E.flag(c), commands);
    }
    if (kind === 'win') put('stamp/duel', true);
    updateDuel(kind);
    if (kind === 'win') {
      const a = app.querySelector('.rooms [aria-current="page"]');
      if (a && !a.textContent.includes('✓')) a.append(' ✓');
    }
  }
  function travel(p) {
    if (game.state.won || !game.state.hearts) return;
    const near = Object.keys(E.dirs).find((d) => E.step(game.map, game.state.player, d) === p);
    if (game.state.crates.some((b) => b.pos === p) && near) {
      action(near);
      return;
    }
    const path = E.walkPath(game.map, game.state, p);
    if (!path) {
      message = 'Walk to a free tile or stand directly behind a crate to push.';
      updateDuel('');
      return;
    }
    for (const d of path) action(d);
  }
  function paint() {
    stage?.close();
    stage = null;
    if (!id) {
      app.innerHTML = home();
      return;
    }
    if (id === 'duel') {
      duel();
      return;
    }
    const next = ids[ids.indexOf(id) + 1];
    app.innerHTML =
      head() +
      '<div class="room-grid"><section class="board draw-arena ' +
      reaction +
      '">' +
      L.view(id, state) +
      '<div class="receipt" role="status">' +
      clean(message || 'Keepsake · ' + B[id].reward) +
      '</div>' +
      (stamped(id)
        ? '<a class="btn" href="#' + next + '">Climb to ' + B[next].name + ' →</a>'
        : '') +
      '</section><aside>' +
      flow() +
      '</aside></div>';
  }
  function route() {
    const [k, t] = location.hash.slice(1).split('/');
    id = k === 'festival' ? 'duel' : ids.includes(k) ? k : '';
    reaction = '';
    c = k === 'festival' ? E.decodeFlag(t) : E.defaultFlag;
    message = !c ? 'The flag was unreadable. Playing the festival flag.' : '';
    c = c || E.defaultFlag;
    state = get('room/' + id, {});
    if (id === 'duel') {
      game = E.session(c);
      commands = get('log/' + E.flag(c), []);
      try {
        E.replay(c, commands);
        for (const cmd of commands) E.play(game, cmd);
      } catch {
        game = E.session(c);
        commands = [];
      }
    }
    paint();
    scrollTo(0, 0);
  }
  function save(blob, name) {
    const link = document.createElement('a'),
      u = URL.createObjectURL(blob);
    link.href = u;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(u), 1800);
  }
  async function card() {
    const cv = document.createElement('canvas');
    cv.width = 960;
    cv.height = 660;
    const ctx = cv.getContext('2d'),
      img = new Image();
    img.src = 'assets/lucky-lantern-arcade.webp';
    await img.decode();
    ctx.drawImage(img, 0, 0, 960, 640);
    ctx.fillStyle = '#302536f0';
    ctx.fillRect(0, 380, 960, 280);
    ctx.fillStyle = '#fff0c7';
    ctx.font = 'bold 44px Georgia';
    ctx.fillText('Lucky Lantern · Foxfire Bell', 32, 447);
    ctx.font = '25px sans-serif';
    game.claims.forEach((r, i) =>
      ctx.fillText(
        r.shrine + ' shrine   ·   ' + r.tile + ' crate   ·   ' + r.value,
        38,
        490 + i * 36,
      ),
    );
    ctx.fillText('Festival flag ' + E.flag(c) + '  ·  ' + game.state.pushes + ' pushes', 38, 620);
    cv.toBlob((b) => {
      if (b) save(b, E.flag(c) + '.png');
    }, 'image/png');
  }
  app.addEventListener('click', (evt) => {
    const b = evt.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a,
      v = b.dataset.v;
    if (a === 'bells') {
      const enabled = !get('bells', false);
      put('bells', enabled);
      b.setAttribute('aria-pressed', String(enabled));
      b.textContent = 'Shrine bells ' + (enabled ? 'on' : 'off');
      if (enabled) ring('hit');
      return;
    }
    if (id === 'duel') {
      if (a === 'move') {
        action(v);
        return;
      }
      if (a === 'plan') {
        stage.toggle();
        return;
      }
      if (a === 'make') {
        const cfg = [...app.querySelectorAll('[data-dial]')].map((el) => +el.value);
        location.hash = 'festival/' + E.flag(cfg);
        return;
      }
      if (a === 'reset') {
        game = E.session(c);
        commands = [];
        put('log/' + E.flag(c), []);
        message = 'A fresh duel begins.';
        paint();
        return;
      }
      if (a === 'scroll' && game.state.won)
        save(
          new Blob([JSON.stringify(E.replay(c, commands), null, 2) + '\n'], {
            type: 'application/json',
          }),
          E.flag(c) + '.json',
        );
      if (a === 'card' && game.state.won)
        card().catch(() => {
          message = 'The festival image could not load. Try again.';
          updateDuel('');
        });
      return;
    }
    if (!id) return;
    if (a === 'snack') {
      state.hearts = 3;
      reaction = '';
      message = 'Michi is ready. The seals you lit are still glowing.';
      put('room/' + id, state);
      paint();
      return;
    }
    if (state.hearts === 0) return;
    const prior = state.cleared || 0,
      r = L.act(id, state, a, v);
    if (r.reset) state = {};
    message = r.msg;
    reaction = (state.cleared || 0) > prior ? 'successful' : '';
    if (
      !r.ok &&
      !r.reset &&
      [
        'cover',
        'sort',
        'weigh',
        'balance',
        'rare',
        'forge',
        'support',
        'scope',
        'utility',
      ].includes(a)
    ) {
      state.hearts = Math.max(0, (state.hearts ?? 3) - 1);
      reaction = 'bumped';
    }
    if (r.win) {
      put('stamp/' + id, true);
      message += ' Earned ' + B[id].reward + '.';
    }
    ring(r.win ? 'win' : reaction === 'successful' ? 'hit' : reaction === 'bumped' ? 'miss' : '');
    put('room/' + id, state);
    paint();
    [...app.querySelectorAll('[data-a]')]
      .find((x) => x.dataset.a === a && x.dataset.v === v)
      ?.focus({ preventScroll: true });
  });
  const controls = {
    ArrowUp: 'up',
    ArrowRight: 'right',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    w: 'up',
    d: 'right',
    s: 'down',
    a: 'left',
    e: 'strike',
    z: 'undo',
  };
  document.addEventListener('keydown', (e) => {
    if (
      id !== 'duel' ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      !Object.hasOwn(controls, e.key) ||
      e.target.closest('select,input,textarea,summary')
    )
      return;
    if (e.repeat && controls[e.key] === 'strike') return;
    e.preventDefault();
    action(controls[e.key]);
  });
  window.addEventListener('hashchange', route);
  route();
})();
