(() => {
  const E = OnsenEngine,
    R = OnsenRooms,
    B = OnsenBook,
    ids = Object.keys(B),
    icons = ['🗝️', '🧵', '♨️', '🏮', '🔔', '🎏'],
    app = document.querySelector('#onsen'),
    ns = 'miko-onsen-v1/';
  let id = '',
    room,
    flag = '',
    game,
    commands = [],
    stage,
    timer = null,
    amount = 0,
    port = 0,
    database = 0;
  const get = (k, otherwise) => {
    try {
      return JSON.parse(localStorage.getItem(ns + k)) ?? otherwise;
    } catch {
      return otherwise;
    }
  };
  const set = (k, v) => {
    try {
      localStorage.setItem(ns + k, JSON.stringify(v));
    } catch {}
  };
  const earned = (k) => get('stamp/' + k, false) === true;
  const button = R.button;
  const opts = (arr, idx) =>
    arr
      .map(
        (v, i) =>
          '<option value="' + i + '" ' + (idx === i ? 'selected' : '') + '>' + v + '</option>',
      )
      .join('');
  function gate() {
    const next = ids.find((k) => !earned(k)) || 'koi';
    return (
      '<section class="hero"><div class="hero-box"><h1>Patchwork Onsen</h1><p>Eight towels hang by the spring. Ten guests are on their way. Take a locker key and help Michi and Koko untangle the mountain’s bookings.</p><a class="btn" href="#' +
      next +
      '">' +
      (next === 'lockers' ? 'Enter the quilt lockers' : 'Follow the quilt trail') +
      ' →</a></div></section><h2 style="margin-top:22px">Bathhouse trail</h2><p>' +
      ids.filter(earned).length +
      ' of 6 keepsakes collected</p><div class="cards">' +
      ids
        .map(
          (k, i) =>
            '<a class="ticket" href="#' +
            k +
            '"><span class="rank">' +
            B[k].rank +
            ' · Floor ' +
            (i + 1) +
            '</span><h3>' +
            icons[i] +
            ' ' +
            B[k].name +
            '</h3><p>' +
            B[k].topic +
            '</p><b>' +
            (earned(k) ? '✓ ' + B[k].reward : 'Enter floor →') +
            '</b></a>',
        )
        .join('') +
      '</div>'
    );
  }
  function nav() {
    return (
      '<nav class="rooms" aria-label="Bathhouse floors">' +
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
            (id === k ? 'aria-current="page"' : '') +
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
  function gift() {
    const i = ids.indexOf(id);
    return (
      '<div class="gift">✧ Keepsake earned · ' +
      B[id].reward +
      ' &nbsp; <a href="' +
      (i === 5 ? 'onsen.html' : '#' + ids[i + 1]) +
      '">' +
      (i === 5 ? 'Return to the gate' : 'Climb to ' + B[ids[i + 1]].name) +
      ' →</a></div>'
    );
  }
  function stamp() {
    if (!earned(id)) {
      set('stamp/' + id, true);
      app.querySelector('.rooms').outerHTML = nav();
    }
  }
  function paintRoom() {
    const p = document.activeElement?.dataset.play;
    document.querySelector('#play').innerHTML =
      R.render(id, room) +
      '<p class="status" role="status">' +
      (room.note || 'Michi hands you the first wooden token.') +
      '</p>' +
      (room.done ? gift() + '<p>' + button('again', 'Replay floor') + '</p>' : '');
    if (p)
      app.querySelector('[data-play="' + p + '"]:not(:disabled)')?.focus({ preventScroll: true });
  }
  function shell() {
    const b = B[id];
    return (
      nav() +
      '<div class="room-head"><div><p class="overline">Floor ' +
      (ids.indexOf(id) + 1) +
      ' · ' +
      b.rank +
      '</p><h1>' +
      b.name +
      '</h1><p>' +
      b.story +
      '</p></div><img src="assets/patchwork-koi.webp" alt="A quilted mountain koi with a spool of thread"></div><section class="board" id="play"></section><section class="field">' +
      MikoFlow.html(b) +
      '</section><div class="side"><a href="' +
      b.source[1] +
      '">' +
      b.source[0] +
      '</a> · <a href="field-note-35.html">Read the bathhouse letter</a></div>'
    );
  }
  function stopWalking() {
    clearTimeout(timer);
    timer = null;
  }
  function send(cmd) {
    if (game.won || commands.length >= 8192) return;
    E.apply(game, cmd);
    commands.push(cmd);
    set('spool/' + flag, commands);
    if (game.won) stamp();
    paintKoi();
  }
  function walk(x, y) {
    stopWalking();
    if (game.won) return;
    const steps = E.path(game.x, game.y, x, y);
    if (!steps) return;
    let i = 0;
    function next() {
      if (i === steps.length) {
        timer = null;
        return;
      }
      send(steps[i++]);
      timer = setTimeout(next, matchMedia('(prefers-reduced-motion: reduce)').matches ? 12 : 76);
    }
    next();
  }
  const select = (key, label, values, index) =>
    '<label>' +
    label +
    '<select data-choice="' +
    key +
    '">' +
    opts(values, index) +
    '</select></label>';
  function bossBody() {
    const [bath, guest, pattern] = E.parse(flag);
    return (
      '<h2>Mountain spring duel</h2><div class="settings">' +
      select(
        'bath',
        'Bath',
        E.data.map((v) => v.name),
        bath,
      ) +
      select('guest', 'Volunteers', ['Fox · east', 'Tanuki · west'], guest) +
      select('pattern', 'Thread', E.patterns, pattern) +
      button('design', 'Open this design') +
      '</div><div class="meterline" id="meter"></div><div class="bath-stage" id="stage"></div><div class="stationbar" aria-label="Walk to a station">' +
      Object.entries({ W: 'West bench', E: 'East bench', L: 'Centre loom', V: 'North inspector' })
        .map(([k, v]) => button('go' + k, v))
        .join('') +
      button('plan', 'Switch map view') +
      '</div><div class="pad" aria-label="Walking controls">' +
      Object.entries({ up: '↑', left: '←', down: '↓', right: '→' })
        .map(
          ([k, v]) =>
            '<button aria-label="Step ' + k + '" data-play="' + k + '">' + v + '</button>',
        )
        .join('') +
      button('wait', 'Wait one beat') +
      '</div><p>Tap a tile or a station, or walk with WASD and arrow keys. A step or work action advances the clock.</p><div id="station"></div><p class="status" id="voice" role="status"></p><div id="finish"></div>'
    );
  }
  function instructions() {
    const sc = E.data[game.bath],
      needed = sc.snap.join.morning + sc.snap.join.evening - sc.capacity;
    if (game.won) return 'Quilt complete. The koi has returned to the spring.';
    if (game.wards === 3 && !game.candidate)
      return 'Start both shuttles, then pull the centre loom when both bookings are ready.';
    if (game.wards === 3)
      return 'Take the joined schedule across the north bridge for a clean capacity test.';
    if (game.wards === 2)
      return (
        'Visit the ' +
        (game.guest === 'fox' ? 'east' : 'west') +
        ' bench. The ' +
        game.guest +
        ' party will move up to ' +
        needed +
        ' guests tomorrow.'
      );
    if (!game.hearts)
      return 'Take plum tea at either bench to return to the duel with three hearts.';
    return (
      'Sign at the centre loom, test the repair up north, then parry the koi’s echo. Weaving ribbon · ' +
      E.threadOrder(game).join(' → ') +
      '.'
    );
  }
  function station() {
    const at = E.here(game),
      sc = E.data[game.bath];
    if (game.won) return '';
    let out = '<p><b>' + instructions() + '</b></p>';
    if (at === 'W' || at === 'E') {
      out += '<h3>' + (at === 'W' ? 'Michi’s west bench' : 'Koko’s east bench') + '</h3>';
      if (!game.jobs[at])
        out +=
          '<p>Choose a port and a separate database for this worker. Each lease lasts the whole shift.</p><div class="settings">' +
          select('port', 'Port', [3000, 3001], port) +
          select('db', 'Database', ['plum', 'mint'], database) +
          button('start', 'Launch booking shuttle') +
          '</div>';
      else
        out +=
          '<p>Reserved port ' +
          game.jobs[at].port +
          ' · database ' +
          game.jobs[at].db +
          ' · worktree ' +
          R.short(game.jobs[at].sha) +
          '</p>';
      if (!game.hearts) out += button('tea', 'Sip plum tea');
      if (game.wards === 2)
        out +=
          '<div class="commands">' +
          button('less', '− One') +
          '<strong class="shift">' +
          amount +
          ' tomorrow</strong>' +
          button('more', '+ One') +
          button('defer', 'Move volunteers') +
          '</div>';
    }
    if (at === 'L') {
      out += '<h3>Centre loom</h3><div class="commands">';
      if (!game.candidate) out += button('join', 'Pull merge shuttle');
      if (game.wards === 1)
        out +=
          button('review', 'Review repaired revision') +
          ['morning', 'evening', 'seal'].map((v) => button('stitch:' + v, 'Stitch ' + v)).join('');
      out += '</div>';
      if (game.wards === 1 && game.test && game.review && !game.parried && game.hearts) {
        out +=
          '<section class="echo"><img src="assets/patchwork-koi.webp" alt=""><div><h3>Echo-scale volley!</h3><p>The koi flings three run receipts. Catch the clean one for ' +
          R.short(sc.snap[game.candidate].sha) +
          '. Each wrong catch costs a heart.</p><div class="actions">' +
          E.scaleCards(game)
            .map((v, i) =>
              button(
                'parry:' + i,
                'Catch ' + v.sha.slice(0, 8) + ' · ' + (v.clean ? 'clean' : 'edited'),
              ),
            )
            .join('') +
          '</div></div></section>';
      }
    }
    if (at === 'V')
      out +=
        '<h3>Moon inspector</h3><p>Capacity ' +
        sc.capacity +
        ' towels. Run the clean verifier on the current candidate.</p>' +
        button('test', 'Run clean capacity check', !game.candidate);
    if (game.candidate) {
      const v = sc.snap[game.candidate];
      out +=
        R.ledger(v) +
        '<p>Candidate ' +
        R.short(v.sha) +
        ' · Review ' +
        (game.review ? R.short(game.review) : '○') +
        ' · Passing run ' +
        (game.test ? R.short(game.test) : '○') +
        '</p>';
    }
    return out;
  }
  function quilt(cv) {
    const g = cv.getContext('2d'),
      palettes = [
        ['#543744', '#c85c64', '#f4bd85'],
        ['#33395d', '#697da6', '#edaf8f'],
        ['#38594c', '#8cab76', '#dfb976'],
      ],
      [dark, mid, light] = palettes[game.pattern];
    cv.width = 640;
    cv.height = 440;
    g.fillStyle = dark;
    g.fillRect(0, 0, 640, 440);
    g.fillStyle = '#f9eace';
    g.fillRect(18, 18, 604, 404);
    const koi = [
      '...........11.......',
      '......11111221......',
      '...111222222211...11',
      '..122232222112211121',
      '.1222222111222222211',
      '.1223112222211112221',
      '..122222111222211121',
      '...111222222211...11',
      '......11112211......',
      '..........111.......',
    ];
    const snap = E.data[game.bath].snap[game.candidate],
      tone = (x, y) => parseInt(snap.tree[(x + y * 3) % 40], 16) % 3;
    const scale = 25,
      ox = 70,
      oy = 64;
    for (let y = 0; y < koi.length; y++)
      for (let i = 0; i < koi[y].length; i++) {
        const ch = koi[y][i],
          x = game.guest === 'fox' ? i : 19 - i,
          px = ox + x * scale,
          py = oy + y * scale;
        g.fillStyle =
          ch === '.'
            ? ['#f4e5c9', '#ecdac0', '#f8edd6'][tone(x, y)]
            : ch === '1'
              ? dark
              : ch === '3'
                ? '#fff2d5'
                : [mid, light, mid][tone(x, y)];
        g.fillRect(px, py, scale, scale);
        g.strokeStyle = ch === '.' ? '#dfcfae' : '#fff4d6';
        g.lineWidth = 1;
        g.setLineDash([3, 3]);
        g.strokeRect(px + 2, py + 2, scale - 4, scale - 4);
        g.setLineDash([]);
      }
    g.fillStyle = dark;
    g.textAlign = 'center';
    g.font = 'bold 28px Georgia';
    g.fillText(E.patterns[game.pattern] + ' Koi · ' + E.data[game.bath].name, 320, 355);
    g.font = '17px monospace';
    g.fillText(
      game.flag + '   ' + snap.sha.slice(0, 8) + '   ' + snap.tomorrow + ' tomorrow',
      320,
      388,
    );
  }
  function paintKoi() {
    const focus = document.activeElement?.dataset.play;
    stage.update(game);
    const job = (k) => {
      const w = game.jobs[k];
      return !w ? 'idle' : game.tick >= w.end ? 'ready' : w.end - game.tick + ' beats';
    };
    document.querySelector('#meter').textContent =
      '♥ ' +
      game.hearts +
      '/3  ·  Koi scales ' +
      game.wards +
      '/3  ·  Beat ' +
      game.tick +
      '  ·  Michi ' +
      job('W') +
      '  ·  Koko ' +
      job('E');
    document.querySelector('#station').innerHTML = station();
    document.querySelector('#voice').textContent = game.note;
    const finish = document.querySelector('#finish');
    if (game.won && !finish.firstChild) {
      finish.innerHTML =
        gift() +
        '<canvas class="quilt" aria-label="Stitched koi quilt with your bath, thread pattern and accepted commit"></canvas><div class="actions">' +
        button('png', 'Download quilt PNG') +
        button('json', 'Download replay JSON') +
        '<a class="btn" href="#quilt/' +
        flag +
        '">Share this bath design</a>' +
        button('reset', 'Replay this duel') +
        '</div>';
      quilt(finish.querySelector('canvas'));
    }
    if (focus && document.activeElement === document.body)
      app
        .querySelector('[data-play="' + focus + '"]:not(:disabled)')
        ?.focus({ preventScroll: true });
  }
  function download(url, name) {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }
  function route() {
    stage?.dispose();
    stage = null;
    stopWalking();
    const hash = location.hash.slice(1),
      shared = hash.startsWith('quilt/') && E.parse(hash.slice(6)) ? hash.slice(6) : null;
    id = shared ? 'koi' : ids.includes(hash) ? hash : '';
    if (!id) {
      app.innerHTML = gate();
      return;
    }
    app.innerHTML = shell();
    if (id !== 'koi') {
      room = R.fresh();
      paintRoom();
      return;
    }
    flag = shared || (E.parse(get('active', '')) ? get('active', '') : 'o1-000');
    set('active', flag);
    commands = get('spool/' + flag, []);
    try {
      game = E.replay(flag, commands);
    } catch {
      commands = [];
      game = E.initial(flag);
    }
    port = 0;
    database = 0;
    amount = 0;
    document.querySelector('#play').innerHTML = bossBody();
    stage = OnsenStage.mount(document.querySelector('#stage'), walk);
    paintKoi();
  }
  app.addEventListener('change', (e) => {
    if (e.target.dataset.choice === 'port') port = Number(e.target.value);
    if (e.target.dataset.choice === 'db') database = Number(e.target.value);
  });
  app.addEventListener('click', (e) => {
    const key = e.target.closest('[data-play]')?.dataset.play;
    if (!key) return;
    if (id !== 'koi') {
      if (key === 'again') room = R.fresh();
      else R.play(id, room, key);
      if (room.done) stamp();
      paintRoom();
      return;
    }
    if (key.startsWith('go')) {
      walk(...E.stations[key.slice(2)]);
      return;
    }
    stopWalking();
    if (key === 'design') {
      const a = ['bath', 'guest', 'pattern'].map(
        (k) => +app.querySelector('[data-choice="' + k + '"]').value,
      );
      location.hash = 'quilt/' + E.flagFor(...a);
      return;
    }
    if (key === 'reset') {
      set('spool/' + flag, []);
      route();
      return;
    }
    if (key === 'plan') {
      stage.toggle();
      return;
    }
    if (key === 'png') {
      download(app.querySelector('.quilt').toDataURL('image/png'), flag + '-koi.png');
      return;
    }
    if (key === 'json') {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(E.receipt(game, commands), null, 2)], {
          type: 'application/json',
        }),
      );
      download(url, flag + '-replay.json');
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      return;
    }
    if (key === 'more' || key === 'less') {
      amount = Math.max(0, Math.min(9, amount + (key === 'more' ? 1 : -1)));
      paintKoi();
      return;
    }
    send(
      key === 'start'
        ? 'start:' + port + ':' + database
        : key === 'defer'
          ? 'defer:' + amount
          : key,
    );
  });
  document.addEventListener('keydown', (e) => {
    if (
      id !== 'koi' ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      /SELECT|INPUT|TEXTAREA/.test(e.target.tagName)
    )
      return;
    const dir = {
      ArrowUp: 'up',
      w: 'up',
      ArrowDown: 'down',
      s: 'down',
      ArrowLeft: 'left',
      a: 'left',
      ArrowRight: 'right',
      d: 'right',
    }[e.key];
    if (dir) {
      e.preventDefault();
      stopWalking();
      send(dir);
    }
  });
  addEventListener('hashchange', route);
  route();
})();
