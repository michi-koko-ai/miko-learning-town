(() => {
  const E = BazaarEngine,
    R = BazaarRooms,
    B = BazaarBook,
    ids = Object.keys(B),
    icons = ['🏮', '📜', '🎭', '🛶', '📦', '🚃'],
    base = 'miko-bazaar-v1/',
    app = document.querySelector('#bazaar'),
    esc = MikoFlow.clean,
    btn = R.btn;
  let id = '',
    c = [...E.defaultFlag],
    commands = [],
    game,
    state = {},
    switches = [0, 0, 0],
    stage = null,
    timer = null,
    busy = false,
    auto = false,
    message = '';
  function get(key, fb) {
    try {
      return JSON.parse(localStorage.getItem(base + key)) ?? fb;
    } catch {
      return fb;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(base + key, JSON.stringify(value));
    } catch {}
  }
  const stamped = (k) => get('stamp/' + k, false) === true;
  function stop() {
    auto = false;
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }
  function head() {
    const b = B[id];
    return (
      '<nav class="rooms" aria-label="Market stops">' +
      ids
        .map(
          (k, i) =>
            '<a href="#' +
            k +
            '" aria-label="Stop ' +
            (i + 1) +
            ' · ' +
            B[k].name +
            '" ' +
            (id === k ? 'aria-current="page"' : '') +
            '>' +
            icons[i] +
            ' ' +
            (i + 1) +
            (stamped(k) ? ' ✓' : '') +
            '</a>',
        )
        .join('') +
      '</nav><div class="room-head"><div><span class="overline">Stop ' +
      (ids.indexOf(id) + 1) +
      ' · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.story +
      '</p></div><img src="assets/tanuki-merchant.webp" alt="Tanuki merchant with a wooden index wheel"></div>'
    );
  }
  function flow() {
    const b = B[id];
    return (
      '<div class="field">' +
      MikoFlow.html(b) +
      '</div><div class="side"><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a> · <a href="field-note-34.html">Read the market letter</a></div>'
    );
  }
  function home() {
    const next = ids.find((k) => !stamped(k)) || 'rail';
    return (
      '<section class="hero"><div class="hero-box"><h1>Tanuki Tool Bazaar</h1><p>Open the right shutters with Michi and Koko. The leaf-wheel merchant has a switch railway upstairs and a maple whistle for the crew who can run it.</p><a class="btn" href="#' +
      next +
      '">' +
      (next === 'signs' ? 'Enter Shutter Street' : 'Return to the market') +
      ' →</a></div></section><h2 style="margin:22px 0 0">Market street</h2><p>' +
      ids.filter(stamped).length +
      ' of 6 keepsakes collected</p><div class="cards">' +
      ids
        .map(
          (k, i) =>
            '<a class="ticket" href="#' +
            k +
            '"><i>' +
            icons[i] +
            '</i><small>Stop ' +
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
  function flagPanel() {
    const opts = [
      E.tenants,
      ['Parcel redirect', 'Lantern count', 'Tea menu'],
      ['Maple route', 'Plum route', 'Cedar route'],
    ];
    return (
      '<details><summary>Make a market flag</summary><div class="flags">' +
      opts
        .map(
          (arr, i) =>
            '<label>' +
            ['Market', 'Last order', 'Track plan'][i] +
            '<select data-dial="' +
            i +
            '">' +
            arr
              .map(
                (v, j) =>
                  '<option value="' +
                  j +
                  '" ' +
                  (c[i] === j ? 'selected' : '') +
                  '>' +
                  v +
                  '</option>',
              )
              .join('') +
            '</select></label>',
        )
        .join('') +
      '</div>' +
      btn('make', 'Open this market flag') +
      '</details><p><a href="bazaar.html#express/' +
      E.flag(c) +
      '">Guest ticket · ' +
      E.flag(c) +
      '</a></p>'
    );
  }
  function paint() {
    stage?.close();
    stage = null;
    if (!id) {
      app.innerHTML = home();
      return;
    }
    if (id === 'rail') {
      rail();
      return;
    }
    const next = ids[ids.indexOf(id) + 1];
    app.innerHTML =
      head() +
      '<div class="room-grid"><section class="board"><div class="booth-crew"><i></i><i></i><span>Michi &amp; Koko · ' +
      B[id].topic +
      '</span></div>' +
      R.view(id, state) +
      '<div class="receipt" role="status">' +
      esc(message || 'Keepsake · ' + B[id].reward) +
      '</div>' +
      (stamped(id)
        ? '<a class="btn" href="#' + next + '">Walk to ' + B[next].name + ' →</a>'
        : '') +
      '</section><aside>' +
      flow() +
      '</aside></div>';
  }
  function rail() {
    app.innerHTML =
      head() +
      '<div class="rail-layout"><section class="board rail-panel"><div id="status" class="status"></div><h2 id="manifest"></h2><div id="track" class="rail-stage" role="region" tabindex="0" aria-label="Three-junction switch railway"></div><div class="levers" id="levers"></div><div id="dispatch" class="rail-controls"></div><div class="receipt" role="status" id="notice"></div><div id="prize"></div><p class="small">Click a switch or press 1, 2, 3 to change its branch. Space moves the cart one junction. Auto drives it through the settings you leave in place.</p></section><aside class="rail-side"><section class="side"><h2>Dispatch tape</h2><div id="tape"></div>' +
      flagPanel() +
      '<details><summary>Reset this flag</summary>' +
      btn('again', 'Start the three manifests again') +
      '</details></section>' +
      flow() +
      '</aside></div>';
    stage = BazaarRail.mount(document.querySelector('#track'), turn);
    stage.set(game.run?.choices.length || 0);
    sync();
  }
  function sync() {
    const s = game,
      r = s.run,
      m = E.manifest(c, s.leg),
      n = r?.choices.length || 0;
    document.querySelector('#status').innerHTML = [
      'Manifest ' + (s.leg + 1) + ' / 3',
      m.tenant + ' market',
      s.hearts + ' / 3 hearts',
      (r?.spent || 0) + ' / ' + m.cap + ' toy tokens',
    ]
      .map((v) => '<span>' + esc(v) + '</span>')
      .join('');
    document.querySelector('#manifest').textContent = m.question;
    const el = document.querySelector('#levers');
    el.innerHTML = m.options
      .map(
        (o, i) =>
          '<button type="button" class="lever" data-a="turn" data-v="' +
          i +
          '" aria-pressed="' +
          Boolean(switches[i]) +
          '" ' +
          (i < n || r?.output ? 'disabled' : '') +
          '><b>' +
          String(i + 1) +
          (switches[i] ? 'B' : 'A') +
          ' · ' +
          esc(o[switches[i]]) +
          '</b><small>Other · ' +
          esc(o[1 - switches[i]]) +
          '</small></button>',
      )
      .join('');
    const ctl = document.querySelector('#dispatch');
    let controls = '';
    if (!s.won) {
      if (!s.hearts) controls = btn('cmd', 'Share a rice cake and repair', 'rest', 'primary');
      else if (s.cleared) controls = btn('cmd', 'Next manifest', 'next', 'primary');
      else if (r?.output) controls = btn('cmd', 'Return cart to the platform', 'retry');
      else if (!r) controls = btn('cmd', 'Launch cart', 'launch', 'primary');
      else
        controls =
          btn('advance', 'Travel one junction', '', 'primary') +
          btn('auto', auto ? 'Pause automatic cart' : 'Drive automatically');
    }
    ctl.innerHTML = controls + (stage?.can3D ? btn('plan', 'Toggle track plan') : '');
    if (busy) {
      const a = ctl.querySelector('[data-a="advance"],[data-a="cmd"]');
      if (a) a.disabled = true;
    }
    document.querySelector('#notice').textContent =
      message ||
      'Set the three turnout signs. The cart reads each switch as it reaches the junction.';
    document.querySelector('#tape').innerHTML =
      (r?.events.length ? R.tape(r.events) : '<p>No dispatch events yet.</p>') +
      (s.seals.length
        ? '<p><b>Delivered</b> · ' + s.seals.map((k) => esc(k.output.result)).join(' · ') + '</p>'
        : '');
    document.querySelector('#prize').innerHTML = s.won
      ? '<div class="gift"><strong>Maple Switch Whistle earned</strong><p>Three manifests cleared. The ledger includes the real local results and the tools the carts opened.</p>' +
        '<p class="note-strip">' +
        BazaarWhistle.tune(s.seals)
          .map((n) => BazaarWhistle.notes[n])
          .join(' · ') +
        '</p>' +
        btn('sound', 'Play your route melody') +
        ' ' +
        btn('wav', 'Save whistle WAV') +
        ' ' +
        btn('json', 'Save dispatch ledger') +
        ' ' +
        btn('postcard', 'Save whistle postcard') +
        '</div>'
      : '';
    stage?.update(m, switches, n);
  }
  function record(cmd) {
    const receipt = E.progress(c, game, cmd);
    commands.push(cmd);
    save('commands/' + E.flag(c), commands);
    return receipt;
  }
  function turn(i) {
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i > 2 ||
      game.run?.output ||
      i < (game.run?.choices.length || 0)
    )
      return;
    switches[i] = 1 - switches[i];
    save('switches/' + E.flag(c), switches);
    message =
      'Switch ' +
      (i + 1) +
      ' now leads to ' +
      E.manifest(c, game.leg).options[i][switches[i]] +
      '.';
    sync();
    document.querySelector('[data-a="turn"][data-v="' + i + '"]')?.focus({ preventScroll: true });
  }
  function schedule() {
    if (auto && !document.hidden && !busy && game.run && !game.run.output) {
      timer = setTimeout(() => {
        timer = null;
        advance();
      }, 1350);
    }
  }
  function advance() {
    if (busy || !game.run || game.run.output || !game.hearts) return;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    const i = game.run.choices.length,
      lane = switches[i];
    busy = true;
    const result = record(lane);
    message = game.run.events.at(-1);
    if (result) {
      stop();
      message =
        result.output.reason +
        (result.output.result ? ' · ' + result.output.result : '. Adjust the turnouts and retry.');
    }
    if (game.won) save('stamp/rail', true);
    sync();
    stage.drive(i, lane, () => {
      busy = false;
      if (game.won) {
        const a = app.querySelector('.rooms [aria-current="page"]');
        if (!a.textContent.includes('✓')) a.append(' ✓');
      }
      sync();
      schedule();
    });
  }
  function doCmd(cmd) {
    if (busy) return;
    stop();
    record(cmd);
    switches = [0, 0, 0]; // The lever settings chosen before launch belong to the outgoing cart.
    if (cmd === 'launch') switches = get('switches/' + E.flag(c), [0, 0, 0]);
    else save('switches/' + E.flag(c), switches);
    message = {
      launch: 'The first turnout is ahead. Set a branch and travel.',
      rest: 'The cart is repaired. Cleared manifests stay delivered.',
      retry: 'Platform reached. Set new switches for this order.',
      next: 'A new manifest hangs beside the platform.',
    }[cmd];
    stage.set(0);
    sync();
  }
  function route() {
    clearSound();
    stop();
    busy = false;
    const [k, t] = location.hash.slice(1).split('/');
    id = k === 'express' ? 'rail' : ids.includes(k) ? k : '';
    c = k === 'express' ? E.readFlag(t) : [...E.defaultFlag];
    message = !c ? 'Unknown market flag. The standard flag is open.' : '';
    c = c || [...E.defaultFlag];
    state = get('room/' + id, {});
    if (id === 'rail') {
      commands = get('commands/' + E.flag(c), []);
      try {
        game = E.replay(c, commands).state;
      } catch {
        commands = [];
        game = E.session(c);
      }
      switches = get('switches/' + E.flag(c), [0, 0, 0]);
      if (
        !Array.isArray(switches) ||
        switches.length !== 3 ||
        switches.some((n) => n !== 0 && n !== 1)
      )
        switches = [0, 0, 0];
    }
    paint();
    scrollTo(0, 0);
  }
  function play(a, v) {
    const r = R.act(id, state, a, v);
    if (r.reset) state = {};
    message = r.text;
    if (r.win) {
      save('stamp/' + id, true);
      message += ' Earned ' + B[id].reward + '.';
    }
    save('room/' + id, state);
    paint();
    [...app.querySelectorAll('[data-a]')]
      .find((b) => b.dataset.a === a && b.dataset.v === v)
      ?.focus({ preventScroll: true });
  }
  let player = null,
    soundURL = null;
  function clearSound() {
    if (player) {
      player.pause();
      player = null;
    }
    if (soundURL) {
      URL.revokeObjectURL(soundURL);
      soundURL = null;
    }
  }
  function melody(saveFile) {
    const data = BazaarWhistle.wav(BazaarWhistle.tune(game.seals)),
      blob = new Blob([data], { type: 'audio/wav' });
    if (saveFile) {
      download(blob, E.flag(c) + '.wav');
      return;
    }
    clearSound();
    soundURL = URL.createObjectURL(blob);
    const a = (player = new Audio(soundURL));
    a.onended = () => {
      if (player === a) {
        clearSound();
        message = 'The maple whistle played all nine turnout notes.';
        sync();
      }
    };
    a.play()
      .then(() => {
        if (player === a) {
          message = 'Playing the nine notes from your sealed turnouts.';
          sync();
        }
      })
      .catch(() => {
        if (player === a) {
          clearSound();
          message = 'Use Save whistle WAV to hear this melody in an audio player.';
          sync();
        }
      });
  }
  function download(blob, name) {
    const a = document.createElement('a'),
      u = URL.createObjectURL(blob);
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1800);
  }
  async function card() {
    const cv = document.createElement('canvas');
    cv.width = 960;
    cv.height = 660;
    const g = cv.getContext('2d'),
      img = new Image();
    img.src = 'assets/tanuki-tool-bazaar.webp';
    await img.decode();
    g.drawImage(img, 0, 0, 960, 640);
    g.fillStyle = '#21463ef0';
    g.fillRect(0, 382, 960, 278);
    g.fillStyle = '#ffedbf';
    g.font = 'bold 39px Georgia';
    g.fillText('Tanuki Bazaar · Maple Switch Whistle', 32, 441);
    g.font = '23px sans-serif';
    game.seals.forEach((r, i) =>
      g.fillText(r.leg + ' · ' + r.output.result + ' · ' + r.spent + ' tokens', 35, 489 + i * 37),
    );
    g.fillText('Market flag ' + E.flag(c), 35, 622);
    cv.toBlob((b) => {
      if (b) download(b, E.flag(c) + '.png');
    }, 'image/png');
  }
  app.addEventListener('submit', (e) => {
    if (e.target.id !== 'stall-search') return;
    e.preventDefault();
    play('query', document.querySelector('#query').value);
  });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a,
      v = b.dataset.v;
    if (id !== 'rail') {
      play(a, v);
      return;
    }
    if (a === 'turn') turn(+v);
    else if (a === 'cmd') doCmd(v);
    else if (a === 'advance') {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      advance();
    } else if (a === 'auto') {
      if (auto) stop();
      else {
        auto = true;
        schedule();
      }
      sync();
    } else if (a === 'plan') stage.toggle();
    else if (a === 'make') {
      const cfg = [...app.querySelectorAll('[data-dial]')].map((el) => +el.value);
      location.hash = 'express/' + E.flag(cfg);
    } else if (a === 'again') {
      clearSound();
      stop();
      busy = false;
      commands = [];
      switches = [0, 0, 0];
      save('commands/' + E.flag(c), commands);
      save('switches/' + E.flag(c), switches);
      game = E.session(c);
      message = 'The carts are back on the starting platform.';
      paint();
    } else if (game.won && a === 'json')
      download(
        new Blob([JSON.stringify(E.replay(c, commands), null, 2) + '\n'], {
          type: 'application/json',
        }),
        E.flag(c) + '.json',
      );
    else if (game.won && (a === 'sound' || a === 'wav')) melody(a === 'wav');
    else if (game.won && a === 'postcard')
      card().catch(() => {
        message = 'The postcard artwork could not load. Try again.';
        sync();
      });
  });
  document.addEventListener('keydown', (e) => {
    if (
      id !== 'rail' ||
      e.repeat ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest('select,input,summary,textarea')
    )
      return;
    if (['1', '2', '3'].includes(e.key)) {
      e.preventDefault();
      turn(+e.key - 1);
    } else if (e.code === 'Space' && !e.target.closest('button,a')) {
      e.preventDefault();
      advance();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && auto) {
      stop();
      sync();
    }
  });
  window.addEventListener('hashchange', route);
  route();
})();
