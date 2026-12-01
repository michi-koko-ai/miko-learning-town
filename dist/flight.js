(function () {
  const E = FlightEngine,
    B = FlightBook,
    L = FlightLessons,
    H = MikoFlow.clean,
    root = document.querySelector('#flight'),
    keys = Object.keys(B),
    signs = ['Dock', 'Radio', 'Regatta', 'Lantern', 'Loom', 'Hangar'],
    icons = ['✧', '⌁', '⚑', '☼', '≋', '⚙'];
  const { btn, group, pressed } = L;
  let id = '',
    s = {},
    note = '',
    race = null,
    visiting = false,
    stage = null,
    timer = 0,
    pendingMove = 0,
    deadline = 0;
  const freshRace = () => ({
    gusts: [0, 1, 0, -1, 0, 0],
    policy: E.defaultPolicy.slice(),
    moves: [],
    phase: 'edit',
  });
  function get(k) {
    try {
      return JSON.parse(localStorage.getItem('miko-flight-v1/' + k));
    } catch {
      return null;
    }
  }
  function put(k, v) {
    try {
      localStorage.setItem('miko-flight-v1/' + k, JSON.stringify(v));
    } catch {}
  }
  const raceKey = () => (visiting ? 'visitor/' + location.hash.slice(6) : 'race');
  function save() {
    if (B[id]) put('desk/' + id, s);
    if (id === 'airshow') put(raceKey(), race);
  }
  function nav() {
    return `<nav class="flight-nav" aria-label="Flight school rooms"><a href="flight.html">School yard</a>${keys.map((k, i) => `<a href="#${k}" ${id === k ? 'aria-current="page"' : ''}>${signs[i]}</a>`).join('')}<a href="#airshow" ${id === 'airshow' ? 'aria-current="page"' : ''}>Airshow</a></nav>`;
  }
  function home() {
    const k = keys.find((k) => get('stamp/' + k) !== true) || 'roost';
    return `<section class="night-poster"><img src="assets/firefly-flight-school.webp" alt="Michi and Koko coach a golden firefly through wicker hoops beneath moonlit willows."><div><span class="school-star" aria-hidden="true">✧</span><h1>Firefly<br> Flight School</h1><p>Pip can fly straight across a calm pond. When the wind picks up, will the little firefly know how to get home?</p><a class="fly-go" href="#${k}">${B[k].verb}</a><a href="#airshow">Make a race for a friend</a></div></section><section class="stations"><h2>Tonight’s flight lessons</h2><div>${keys.map((k, i) => `<a href="#${k}"><i aria-hidden="true">${icons[i]}</i><span><small>${B[k].rank}</small><strong>${B[k].name}</strong><em>${get('stamp/' + k) === true ? '✓ Wing badge' : B[k].verb}</em></span></a>`).join('')}</div></section>`;
  }
  function room() {
    const b = B[id],
      i = keys.indexOf(id),
      flow = MikoFlow.html({
        example: b.example,
        stages: b.stages.map(([label, detail]) => ({ label, detail })),
      });
    return `${nav()}<div class="school-heading"><small>${b.rank} · Firefly Flight School</small><h1>${b.name}</h1><p>${b.story}</p></div><div class="flight-grid"><section class="field"><div class="lab">${L.views[id](s)}</div><p role="status" class="flight-note">${H(note)}</p>${s.done ? `<div class="wing-badge"><b>✦ ${signs[i]} wing badge</b><a class="fly-go" href="#${keys[i + 1] || 'airshow'}">${keys[i + 1] ? B[keys[i + 1]].verb : 'Open the airshow'}</a></div>` : ''}</section><aside class="flight-guide"><img src="assets/firefly-flight-school.webp" alt=""><div><h2>Pilot’s notebook</h2>${flow}<a href="${b.source[1]}">${b.source[0]}</a></div></aside></div>${btn('restart', 'Replay this lesson')}`;
  }
  function current() {
    return E.simulate(race.gusts, race.policy, race.moves, race.moves.length);
  }
  function raceResult() {
    return E.ledger(race.gusts, race.policy, race.moves);
  }
  function airshow() {
    const editing = race.phase === 'edit',
      f = current(),
      code = E.raceCode(race.gusts, race.policy),
      done = f.finished;
    return `${nav()}<div class="school-heading"><small>Firefly Flight School · Six-gate airshow</small><h1>${visiting ? 'A visiting wind race' : 'The willow airshow'}</h1><p>${editing ? 'Set six gusts and teach the blue ghost how to steer. Your invitation carries this exact course and its three-lane pilot.' : 'Gold is you. Blue is the invited ghost pilot. Steer before each gust arrives and land in the center at gate six.'}</p></div><div class="flight-grid"><section class="field">${L.cockpit()}${L.instruments(f, 6)}${editing ? btn('launch', 'Launch my race') : done ? `<p class="finish-banner">${f.success ? '✦ Center landing!' : f.crash ? 'Hedge catch. Koko brings a rescue net.' : 'Landed off center.'} The ghost ${raceResult().ghost.success ? 'landed in the center.' : raceResult().ghost.crash ? 'hit the hedge.' : 'drifted off center.'}</p>${group([btn('again', 'Race again'), btn('postcard', 'Download flight postcard'), btn('log', 'Download replay ledger')])}` : `${L.controls()}${group([btn('clock', timer ? 'Pause timed flight' : 'Fly on a two-second beat')])}${timer ? `<div class="beat-clock" style="--time:${Math.max(0, deadline - performance.now())}ms"><i></i></div><p>Next steering cue <b>${E.names[pendingMove + 1]}</b>. Missing a cue means straight.</p>` : '<p class="hint">Left, Up and Right arrow keys also steer. A paused clock gives you one move per press.</p>'}`}<p class="flight-note" role="status">${H(note)}</p></section><aside class="race-desk"><h2>${editing ? 'Weather loom' : 'Flight recorder'}</h2>${editing ? `<p>Tap a gate to cycle its wind. A right gust adds one lane after the pilot has acted.</p><div class="wind-gates">${race.gusts.map((g, i) => btn('wind', `<small>Gate ${i + 1}</small><b>${['←', '·', '→'][g + 1]}</b>`, i, `aria-label="Change wind at gate ${i + 1}"`)).join('')}</div><h3>Blue ghost policy</h3><div class="wind-policy">${race.policy.map((a, i) => btn('ghost', `<small>${L.lane(i - 1)} lane</small><b>${E.names[a + 1]}</b>`, i, `aria-label="Change ghost move for ${L.lane(i - 1)} lane"`)).join('')}</div>` : `<div class="ff-roll">${f.rows.map((r) => `<span>Gate ${r.t + 1} · ${L.lane(r.x)} · steered ${E.label(r.action)} · gust ${E.label(r.gust)} · ${L.lane(r.next)}</span>`).join('') || '<p>Your first move opens the log.</p>'}</div>${!visiting ? btn('edit', 'Return to weather loom') : ''}`}<label>Race invitation<input id="flight-link" readonly value="${H(location.origin + location.pathname + '#race/' + code)}"></label>${visiting ? '<a href="#airshow">Open my own weather loom</a>' : ''}</aside></div>`;
  }
  function render() {
    const old = root.querySelector('.flight-window');
    root.innerHTML = B[id]
      ? room()
      : id === 'airshow'
        ? airshow()
        : (note ? '<p class="flight-note" role="status">' + H(note) + '</p>' : '') + home();
    const windowEl = root.querySelector('.flight-window');
    if (!windowEl) {
      stage?.dispose();
      stage = null;
    } else {
      if (old && stage) windowEl.replaceWith(old);
      else stage = FlightStage.mount(windowEl);
      const b =
        id === 'airshow'
          ? {
              f: current(),
              ghost: E.simulate(race.gusts, race.policy, null, current().rows.length),
              n: 6,
              key: 'race' + E.raceCode(race.gusts, race.policy),
            }
          : L.board(id, s);
      stage.show(b.f, b.ghost, b.n, b.key);
    }
    if (B[id] && s.done)
      root.querySelectorAll('.lab button').forEach((el) => {
        if (
          !(
            id === 'radio' && ['compare', 'pilotTape', 'beat', 'otherTape'].includes(el.dataset.a)
          ) &&
          !(id === 'hangar' && el.dataset.a === 'reroute')
        )
          el.disabled = true;
      });
  }
  function stop() {
    if (timer) clearTimeout(timer);
    timer = 0;
    deadline = 0;
    pendingMove = 0;
  }
  function fly(move) {
    if (current().finished) return;
    race.moves.push(move);
    const f = current(),
      r = f.rows.at(-1);
    note = `Gate ${r.t + 1}: you steered ${E.names[move + 1]}, then the gust moved ${E.names[r.gust + 1].toLowerCase()}.`;
    if (f.finished) stop();
    save();
  }
  function arm() {
    deadline = performance.now() + 2000;
    timer = setTimeout(() => {
      const a = pendingMove;
      timer = 0;
      pendingMove = 0;
      if (id !== 'airshow' || document.hidden) return;
      fly(a);
      if (!current().finished) arm();
      render();
    }, 2000);
  }
  function load() {
    stop();
    const k = location.hash.slice(1);
    note = '';
    visiting = false;
    let payload = null;
    if (k.startsWith('race/'))
      try {
        payload = E.readCode(k.slice(5));
        visiting = true;
      } catch {
        note = 'That wind ticket is incomplete. You can make a new one in the airshow.';
      }
    id = visiting ? 'airshow' : Object.hasOwn(B, k) || k === 'airshow' ? k : '';
    if (B[id]) s = { ...structuredClone(L.initial[id]), ...get('desk/' + id) };
    if (id === 'airshow') {
      race = { ...freshRace(), ...get(raceKey()) };
      if (visiting) {
        race.gusts = payload.gusts;
        race.policy = payload.policy;
        race.phase = 'flight';
      }
      if (race.phase === 'flight' && race.moves.length && !current().finished)
        note = 'Resumed at your last completed gate. The clock is paused.';
    }
    render();
    scrollTo(0, 0);
  }
  function download(data, name, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type }),
      u = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
  }
  function postcard(log) {
    const c = document.createElement('canvas');
    c.width = 1000;
    c.height = 650;
    const d = c.getContext('2d'),
      bg = d.createLinearGradient(0, 0, 0, 650);
    bg.addColorStop(0, '#292442');
    bg.addColorStop(1, '#423b58');
    d.fillStyle = bg;
    d.fillRect(0, 0, 1000, 650);
    d.strokeStyle = '#d7b277';
    d.lineWidth = 3;
    d.strokeRect(18, 18, 964, 614);
    d.fillStyle = '#ffe7b2';
    d.font = 'bold 46px Georgia';
    d.fillText('Firefly Flight School', 50, 88);
    d.font = '23px Georgia';
    d.fillText('A six-gate race above the willow pond', 52, 128);
    const xx = (t) => 94 + t * 134,
      yy = (x) => 340 + x * 71;
    for (let x = -2; x <= 2; x++) {
      d.strokeStyle = '#615a75';
      d.beginPath();
      d.moveTo(72, yy(x));
      d.lineTo(935, yy(x));
      d.stroke();
    }
    for (let t = 0; t <= 6; t++) {
      d.strokeStyle = '#ad8d65';
      d.beginPath();
      d.ellipse(xx(t), 340, 18, 105, 0, 0, Math.PI * 2);
      d.stroke();
    }
    for (const [flight, color, offset] of [
      [log.ghost, '#89cbd6', 5],
      [log.player, '#ffe291', -5],
    ]) {
      const pts = [
        [xx(0), yy(0) + offset],
        ...flight.rows.map((r) => [xx(r.t + 1), yy(Math.max(-2, Math.min(2, r.next))) + offset]),
      ];
      d.strokeStyle = color;
      d.lineWidth = 4;
      d.beginPath();
      pts.forEach(([x, y], i) => (i ? d.lineTo(x, y) : d.moveTo(x, y)));
      d.stroke();
      d.fillStyle = color;
      for (const [x, y] of pts) {
        d.beginPath();
        d.arc(x, y, 6, 0, Math.PI * 2);
        d.fill();
      }
    }
    d.font = '22px Georgia';
    d.fillStyle = '#ffdf92';
    d.fillText('Gold · player   ' + log.moves.map(E.label).join('   '), 52, 535);
    d.fillStyle = '#a7d6de';
    d.fillText(
      'Blue · ghost   ' + log.ghost.rows.map((r) => E.label(r.action)).join('   '),
      52,
      570,
    );
    d.fillStyle = '#d6c7da';
    d.font = '17px Georgia';
    d.fillText(
      'Course ' +
        log.course +
        '     •     ' +
        (log.player.success
          ? 'Center landing'
          : log.player.crash
            ? 'Hedge catch'
            : 'Off-center landing'),
      52,
      602,
    );
    return c;
  }
  function raceAction(a, v) {
    const n = Number(v);
    if (a === 'wind') race.gusts[n] = race.gusts[n] === 1 ? -1 : race.gusts[n] + 1;
    if (a === 'ghost') race.policy[n] = race.policy[n] === 1 ? -1 : race.policy[n] + 1;
    if (a === 'launch' || a === 'again' || a === 'edit') {
      stop();
      race.phase = a === 'edit' ? 'edit' : 'flight';
      race.moves = [];
      note = a === 'edit' ? 'Weather loom reopened.' : 'The first gust is hidden until your move.';
    }
    if (a === 'clock') {
      if (timer) {
        stop();
        note = 'Clock paused.';
      } else {
        arm();
        note = 'The next gate opens in two seconds.';
      }
    }
    if (a === 'steer') {
      if (timer) {
        pendingMove = n;
        note = 'Steering cue queued.';
      } else fly(n);
    }
    if (a === 'log') {
      download(JSON.stringify(raceResult(), null, 2), 'miko-firefly-race.json', 'application/json');
      return false;
    }
    if (a === 'postcard') {
      postcard(raceResult()).toBlob((blob) => download(blob, 'miko-firefly-postcard.png'));
      return false;
    }
    save();
    return true;
  }
  function act(a, v) {
    if (id === 'airshow') {
      if (!raceAction(a, v)) return;
    } else if (B[id]) {
      if (a === 'restart') {
        s = structuredClone(L.initial[id]);
        note = 'New lesson take. Your wing badges stay in your passport.';
      } else {
        const result = L.apply(id, s, a, v);
        note = result.message;
        if (result.won) {
          s.done = true;
          put('stamp/' + id, true);
        }
      }
      save();
    }
    render();
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const { a, v } = b.dataset;
    act(a, v);
    Array.from(root.querySelectorAll('[data-a]'))
      .find((el) => el.dataset.a === a && el.dataset.v === v && !el.disabled)
      ?.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    const key = { ArrowLeft: -1, ArrowUp: 0, ArrowRight: 1 }[e.key];
    if (
      key === undefined ||
      e.repeat ||
      e.target.closest('input,select,textarea,town-flow') ||
      !root.querySelector('[data-a="steer"]:not([disabled])')
    )
      return;
    e.preventDefault();
    act('steer', String(key));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer) {
      stop();
      note = 'Timed flight paused while the tab is away.';
      render();
    }
  });
  window.addEventListener('hashchange', load);
  window.addEventListener('pagehide', stop);
  load();
})();
