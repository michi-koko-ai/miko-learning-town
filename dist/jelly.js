(() => {
  'use strict';
  const E = JellyEngine,
    clean = MikoFlow.clean,
    main = document.querySelector('#factory');
  const stations = Object.keys(JellyBook),
    names = ['Jelly press', 'Nesting lock', 'Order desk'];
  const keyName = (what, id) => 'miko-jelly-v1/' + what + '/' + id;
  function read(what, id) {
    try {
      return JSON.parse(localStorage.getItem(keyName(what, id)));
    } catch {
      return null;
    }
  }
  function save(what, id, v) {
    try {
      localStorage.setItem(keyName(what, id), JSON.stringify(v));
    } catch {
      /* The current shift still plays in memory. */
    }
  }
  const session = {};
  let room = '',
    state,
    note = '';
  function start(id) {
    if (id === 'press') return { round: 0, ids: [], guesses: [], masks: {} };
    if (id === 'rings') return { round: 0, ids: [] };
    return {
      round: 0,
      desk: E.ledger(),
      stage: 'sort',
      lamp: 0,
      held: false,
      form: E.order(),
      op: 'moon-pair',
      log: [],
    };
  }
  function stamp() {
    save('badge', room, true);
    state.done = true;
  }
  function select(id) {
    room = id;
    note = '';
    state = session[id] || read('work', id) || start(id);
    session[id] = state;
  }
  function store() {
    session[room] = state;
    save('work', room, state);
  }
  function plate(type) {
    const icon = {
      press: '<path d="M12 11h23v5H12zm4 7h15v4H16zm-4 15h23v5H12zm9-9h6v6h-6z"/>',
      rings:
        '<g fill="none" stroke="currentColor" stroke-width="3"><circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="11"/><circle cx="24" cy="24" r="5"/></g>',
      inspect:
        '<path d="M10 14h29v3H10zm2 6h25v16H12zm4 4v9h4v-9zm8 0v9h9v-9z" fill-rule="evenodd"/>',
    };
    return '<svg class="emblem" viewBox="0 0 48 48" aria-hidden="true">' + icon[type] + '</svg>';
  }
  function btn(label, op, value = '', active, cl = '') {
    return (
      '<button type="button" class="' +
      cl +
      '" data-op="' +
      op +
      '" data-v="' +
      clean(value) +
      '"' +
      (active === undefined ? '' : ' aria-pressed="' + !!active + '"') +
      '>' +
      clean(label) +
      '</button>'
    );
  }
  function roomLink(id, label, cl = '') {
    const q = new URLSearchParams(location.search);
    return (
      '<a class="' +
      cl +
      '" href="jelly.html' +
      (q.size ? '?' + clean(q.toString()) : '') +
      '#' +
      id +
      '">' +
      label +
      '</a>'
    );
  }
  function shelf() {
    return (
      '<details class="sources"><summary>Read the papers and watch the talk</summary><ul>' +
      JellySources.map(([t, url]) => '<li><a href="' + url + '">' + clean(t) + '</a></li>').join(
        '',
      ) +
      '</ul></details>'
    );
  }
  function home() {
    let cards = stations
      .map((id, i) =>
        roomLink(
          id,
          plate(id) +
            '<div><small>' +
            JellyBook[id].rank +
            '</small><strong>' +
            JellyBook[id].name +
            '</strong><span>' +
            JellyBook[id].topic +
            '</span></div><b aria-hidden="true">↗</b>',
          'station-card',
        ),
      )
      .join('');
    main.innerHTML =
      '<section class="factory-poster"><div><p class="eyeline">Michi &amp; Koko’s confectionery</p><h1>Jelly Key <br>Factory</h1><p>Pour a ruby key for the moon show. Each piece has to fit the mold, and each guest needs a seat.</p>' +
      roomLink('press', 'Start the jelly press <span aria-hidden="true">→</span>', 'goldlink') +
      '</div><img src="assets/jelly-key-factory.webp" alt="Michi and Koko work a brass candy press beside three jewel-colored keys and a nested lock."></section><section class="floor"><h2>On the factory floor</h2><div class="station-cards">' +
      cards +
      '</div></section>' +
      shelf();
  }
  const pressOrders = [
    [
      'Pour a plain A with a split opener.',
      'First, tap every token that can start a key. Check the mask, then build using the short fragment t7. After adding A, predict the mask again.',
    ],
    [
      'Pour the same A with two pieces.',
      'Find one token for the whole opener and one that stretches across the letter and both closing marks. Then seal the mold.',
    ],
    [
      'Turn on the glow for B.',
      'Choose pieces for a B key with the optional glow field. Seal it when the object is complete.',
    ],
  ];
  const ringOrders = [
    [
      'Make a one-ring key.',
      'Fit a cat center inside one pair of brackets. Add the end seal and test both locks.',
    ],
    [
      'Open the double lock.',
      'Build two rings around the same cat. Try both locks and compare their lights.',
    ],
    [
      'Repair the jammed lock.',
      'An end seal has arrived while one ring is open. Lift it, fit the missing piece and seal the repaired key.',
    ],
  ];
  const jars = ['Return to mailbox', 'Remelt the shape', 'Hold for guest services'];
  const lights = ['Complete call', 'Schema', 'Guest & stock', 'Receipt'];
  const endLabel = '⏹ End seal';
  function card(i, t, op, selected) {
    let label = i === 'end' ? endLabel : t;
    return (
      '<button data-op="' +
      op +
      '" data-v="' +
      i +
      '"' +
      (selected === undefined ? '' : ' aria-pressed="' + selected + '"') +
      ' class="piece"><small>' +
      (i === 'end' ? 'EOS' : (room === 'press' ? 't' : 'n') + i) +
      '</small><code>' +
      clean(label) +
      '</code></button>'
    );
  }
  function tray(list, op, selected) {
    return (
      '<div class="pieces">' +
      [...list.keys(), 'end']
        .map((i) => card(i, list[i], op, selected ? selected.includes(i) : undefined))
        .join('') +
      '</div>'
    );
  }
  function orderNote(title, desc) {
    return (
      '<div class="order-slip"><small>Guest order</small><strong>' +
      clean(title) +
      '</strong><p>' +
      clean(desc) +
      '</p></div>'
    );
  }
  function chips(ids) {
    return ids.length
      ? ids
          .map(
            (id) =>
              '<span class="chip">' +
              (id === 'end' ? 'END' : (room === 'press' ? 't' : 'n') + id) +
              '</span>',
          )
          .join('')
      : '<span class="empty">The belt is empty</span>';
  }
  function cast(surface) {
    const color = surface.includes('"B') ? 'blue-key' : surface.includes('"A') ? '' : 'empty-key';
    const glow = surface.includes('true');
    return (
      '<svg class="key-cast ' +
      color +
      (glow ? ' glow-key' : '') +
      '" viewBox="0 0 110 80" role="img" aria-label="' +
      (color === 'empty-key' ? 'Empty key mold' : glow ? 'Glowing jelly key' : 'Plain jelly key') +
      '"><g transform="rotate(-18 53 41)" stroke="#e6cda1" stroke-width="2"><path d="M43 35h50v12h-8v8h-8v-8h-8v7h-8v-9H43a18 18 0 1 1 0-10z" fill="currentColor"/><circle cx="26" cy="40" r="7" fill="#163a36"/></g></svg>'
    );
  }
  function pressView() {
    const s = state,
      a = E.press(s.ids),
      ask = maskQuestion(a.surface),
      target = s.round === 2 ? E.molds[3] : E.molds[0];
    return (
      orderNote(...pressOrders[s.round]) +
      '<div class="mold"><div class="mold-head"><b>Token conveyor</b><span>Order ' +
      (s.round + 1) +
      ' / 3</span></div><div class="belt">' +
      chips(s.ids) +
      '</div>' +
      cast(a.surface) +
      '<label>In the mold</label><output class="surface">' +
      clean(a.surface || '∅') +
      '</output><label>Guest’s pattern</label><code>' +
      clean(target) +
      '</code></div>' +
      (ask
        ? '<h3>Which pieces keep the mold open?</h3><p class="hint">Mark every piece whose entire surface still allows a finished key.</p>' +
          tray(E.pieces, 'guess', s.guesses) +
          btn('Check my mask', 'mask', '', '', 'primary')
        : '<h3>Choose a token to pour</h3>' + tray(E.pieces, 'pour')) +
      '<div class="tools">' +
      btn('Lift last piece', 'undo') +
      btn('Empty this mold', 'empty') +
      '</div>'
    );
  }
  function maskQuestion(surface) {
    return (
      state.round === 0 && (surface === '' || surface === '{"key":"A') && !state.masks[surface]
    );
  }
  function lockPicture(a) {
    const count = Math.min(6, a.peak),
      rings = Array.from(
        { length: count },
        (_, i) =>
          '<circle cx="84" cy="67" r="' +
          (50 - i * 6) +
          '" fill="none" stroke="' +
          (i < a.depth ? '#f2bf76' : '#91cfa5') +
          '" stroke-width="4" ' +
          (i < a.depth ? 'stroke-dasharray="15 4"' : '') +
          '/>',
      ).join('');
    return (
      '<svg class="ring-view" viewBox="0 0 168 133" role="img" aria-label="' +
      a.peak +
      ' rings formed, ' +
      a.depth +
      ' still open"><circle cx="84" cy="67" r="61" fill="#123432" stroke="#b99a60" stroke-width="3"/>' +
      rings +
      (a.leaf
        ? '<path d="M69 64l1-14 10 7q5-2 10 0l10-7-1 16q3 17-15 18t-15-20" fill="#ffd488"/><path d="M76 68h3m10 0h3m-10 5 2 2 2-2" stroke="#4a342a" fill="none" stroke-width="2"/>'
        : '<circle cx="84" cy="67" r="7" fill="#947858"/>') +
      '</svg>'
    );
  }
  function ringsView() {
    const s = state,
      a = E.scan(s.ids),
      b = E.scan(s.ids, 1),
      raw = s.ids
        .filter((i) => i !== 'end')
        .map((i) => E.ringPieces[i])
        .join('');
    const indicator = (label, v) =>
      '<div class="light ' +
      v.status +
      '"><b>' +
      label +
      ' · ' +
      v.status +
      '</b><span>' +
      clean(v.reason) +
      '</span></div>';
    return (
      orderNote(...ringOrders[s.round]) +
      '<div class="lockboard">' +
      lockPicture(a) +
      '<div>' +
      indicator('Stack lock', a) +
      indicator('One-ring lock', b) +
      '</div></div><div class="mold"><div class="mold-head"><b>Lock strip</b><span>' +
      a.depth +
      ' open · peak ' +
      a.peak +
      '</span></div><div class="belt">' +
      chips(s.ids) +
      '</div><output class="surface">' +
      clean(raw || '∅') +
      '</output><small>' +
      clean(a.trace.slice(-4).join(' → ') || 'Fit your first piece') +
      '</small></div>' +
      tray(E.ringPieces, 'ring') +
      '<div class="tools">' +
      btn('Lift last piece', 'undo') +
      btn('Test both locks', 'test', '', '', 'primary') +
      '</div>'
    );
  }
  function packet() {
    return { kind: 'tool_call', body: JSON.stringify(state.form) };
  }
  function inspectView() {
    const s = state,
      sorting = s.stage === 'sort',
      p = sorting ? E.cases[s.round] : packet(),
      desk = s.desk;
    const lamp = (i) =>
      sorting
        ? i < s.lamp
          ? 'passed'
          : i === s.lamp
            ? s.held
              ? 'blocked'
              : 'current'
            : ''
        : s.stage === 'form' || s.stage === 'change'
          ? ''
          : i < 3
            ? 'passed'
            : s.stage === 'replay'
              ? 'passed'
              : 'current';
    const rail =
      '<ol class="lamps">' +
      lights
        .map((l, i) => '<li class="' + lamp(i) + '"><i aria-hidden="true"></i>' + l + '</li>')
        .join('') +
      '</ol>';
    let work = '';
    if (sorting)
      work = s.held
        ? '<h3>Choose a tray for this packet</h3><div class="tools">' +
          jars.map((n, i) => btn(n, 'bin', i)).join('') +
          '</div>'
        : btn('Run the next lamp', 'advance', '', '', 'primary');
    else if (['form', 'change'].includes(s.stage)) {
      const fields = [
        ['show', ['moon', 'sun']],
        ['seats', [1, 2, 4]],
        ['vip', [false, true]],
      ];
      work =
        '<div class="dials">' +
        fields
          .map(
            ([k, values]) =>
              '<fieldset><legend>' +
              k +
              '</legend>' +
              values.map((v) => btn(String(v), 'dial', k + '/' + v, s.form[k] === v)).join('') +
              '</fieldset>',
          )
          .join('') +
        '</div>' +
        btn('Check this guest order', 'preflight', '', '', 'primary');
    } else {
      const actions = {
        rival: ['Let Koko take two seats', 'rival'],
        commit: ['Turn the booking key', 'commit'],
        transient: ['Send the new booking', 'commit'],
        retry: ['Retry the same booking', 'commit'],
        replay: ['Replay the receipt', 'commit'],
      };
      work = btn(...actions[s.stage], '', undefined, 'primary');
    }
    const namesByStage = {
      form: 'Make a two-seat Moon key.',
      rival: 'Another guest is at the window.',
      commit: 'Try the checked order.',
      change: 'Cut a fresh key for one seat.',
      transient: 'Send the new one-seat key.',
      retry: 'Retry after a definite failure.',
      replay: 'Check what a replay changes.',
    };
    const detail = sorting
      ? 'Move the packet past each lamp. When a lamp stops it, choose the tray that can handle the problem.'
      : 'The guest has an ordinary pass. Watch the stock and receipt count after every turn.';
    return (
      orderNote(sorting ? E.cases[s.round].title : namesByStage[s.stage], detail) +
      '<div class="desk-stock"><span>☾ Moon <b>' +
      desk.stock.moon +
      '</b></span><span>☀ Sun <b>' +
      desk.stock.sun +
      '</b></span><span>Receipts <b>' +
      desk.receipts.length +
      '</b></span></div>' +
      rail +
      '<div class="mold"><div class="mold-head"><b>' +
      (sorting ? 'Incoming packet ' + (s.round + 1) + ' / 6' : 'Operation ' + clean(s.op)) +
      '</b><span>' +
      p.kind +
      '</span></div><code class="surface">' +
      clean(p.body) +
      '</code></div>' +
      work +
      (s.log.length
        ? '<ol class="order-log">' +
          s.log
            .slice(-6)
            .map((x) => '<li>' + clean(x) + '</li>')
            .join('') +
          '</ol>'
        : '')
    );
  }
  function certificate() {
    const next = stations[stations.indexOf(room) + 1];
    const summary = {
      press: 'You poured the same plain key in two different cuts and sealed a glowing B.',
      rings: 'You tested a one-ring lock, nested two rings, and repaired an early end seal.',
      inspect:
        'Receipt JELLY-01 reserves one Moon seat. The replay found the same receipt. Exactly one guest receipt was issued.',
    };
    return (
      '<div class="finished">' +
      plate(room) +
      '<small>Factory seal earned</small><h2>' +
      JellyBook[room].name +
      '</h2><p>' +
      summary[room] +
      '</p>' +
      (room === 'inspect'
        ? '<a class="goldlink" href="jelly-key-contract.json" download>Take the JSON Schema ↓</a>'
        : '') +
      (next
        ? roomLink(next, 'Visit ' + JellyBook[next].name + ' →', 'goldlink')
        : '<a class="goldlink" href="journey.html#course-smith">Open my course →</a>') +
      btn('Play this station again', 'again') +
      '</div>'
    );
  }
  function renderRoom() {
    const b = JellyBook[room];
    main.innerHTML =
      '<div class="work-head"><p class="eyeline">Jelly Key Factory · ' +
      b.rank +
      '</p><h1>' +
      b.name +
      '</h1></div><nav class="station-tabs" aria-label="Factory stations">' +
      stations.map((id, i) => roomLink(id, names[i], room === id ? 'here' : '')).join('') +
      '</nav><div class="shop-layout"><section class="machine"><div class="controls"></div><p class="feedback" role="status"></p></section><aside class="notepad"><h2>Michi’s pattern book</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.steps.map(([label, detail]) => ({ label, detail })),
      }) +
      '<p class="classroom">' +
      {
        press:
          'A token is one piece of text a model can choose. A mask removes choices that would make the requested shape impossible. Our invented tray can make four keys, plain or glowing A or B.',
        rings:
          'Our grammar accepts one quoted cat wrapped in any number of bracket pairs. Each provider documents the JSON Schema features its API supports.',
        inspect:
          'The tool requires exactly three fields. Pick moon or sun for show, 1, 2 or 4 for seats, and true or false for vip. The guest’s pass and remaining seats live separately in the town ledger.',
      }[room] +
      '</p><a href="field-note-21.html">Read the factory letter ↗</a></aside></div>' +
      shelf();
  }
  function paintMachine() {
    main.querySelector('.controls').innerHTML = state.done
      ? certificate()
      : { press: pressView, rings: ringsView, inspect: inspectView }[room]();
    main.querySelector('.feedback').textContent = note;
  }
  function advanceRound() {
    const old = state.round;
    if (old === 2) {
      stamp();
      note = 'Your factory seal is in the town passport.';
      return;
    }
    state.round++;
    state.ids = room === 'rings' && state.round === 2 ? [3, 2, 1, 'end'] : [];
    if (room === 'press') state.guesses = [];
    note =
      room === 'press'
        ? [
            'The split opener and the short closer made a plain A. Try a faster pour.',
            'Same key, fewer pieces. The next guest wants a glow.',
          ][old]
        : [
            'Both locks opened. Can the one-ring lock remember two openings?',
            'The stack lock opened at depth two. Look at the next lock’s early seal.',
          ][old];
  }
  function pressAction(op, v) {
    const s = state,
      a = E.press(s.ids);
    if (op === 'guess') {
      s.guesses = s.guesses.includes(v) ? s.guesses.filter((i) => i !== v) : [...s.guesses, v];
      return;
    }
    if (op === 'mask') {
      if (!a.live.every((i) => s.guesses.includes(i)) || s.guesses.length !== a.live.length) {
        note = a.surface
          ? 'Look for a piece that closes now and another that adds glow before closing.'
          : 'Compare each piece with the first letters of the guest’s pattern. Both a fragment and the whole opener fit.';
        return;
      }
      s.masks[a.surface] = true;
      s.guesses = [];
      note = 'Mask checked. Pour a piece from the tray.';
      return;
    }
    if (op === 'empty') {
      s.ids = [];
      s.guesses = [];
      note = 'The mold is ready for another pour.';
      return;
    }
    if (op === 'undo') {
      s.ids.pop();
      s.guesses = [];
      note = 'You lifted the last piece.';
      return;
    }
    if (op !== 'pour') return;
    if (!a.live.includes(v)) {
      note =
        v === 'end'
          ? 'The key is still open. Fit all closing marks before the end seal.'
          : 'That entire token would leave no way to finish a key. The press kept the belt as it was.';
      return;
    }
    if (v === 'end') {
      const right = [
        a.surface === E.molds[0] && s.ids[0] === 7 && s.masks['{"key":"A'],
        a.surface === E.molds[0] && s.ids.length === 2,
        a.surface === E.molds[3],
      ][s.round];
      if (right) {
        advanceRound();
        return;
      }
      note =
        'That shape can be sealed, but the guest asked for ' +
        pressOrders[s.round][0] +
        ' Lift a piece or empty the mold.';
      return;
    }
    s.ids.push(v);
    note = a.matches.length ? 'Piece poured. Inspect the new prefix.' : '';
  }
  function ringsAction(op, v) {
    const s = state;
    if (op === 'undo') {
      s.ids.pop();
      note = 'Last piece lifted. Both locks have read the strip again.';
      return;
    }
    if (op === 'ring') {
      if (s.ids.includes('end')) {
        note = 'Lift the end seal before fitting another piece.';
        return;
      }
      s.ids.push(v);
      note = 'Both locks have read the new strip.';
      return;
    }
    if (op !== 'test') return;
    const a = E.scan(s.ids),
      b = E.scan(s.ids, 1);
    if (
      a.status === 'accepted' &&
      (s.round === 0
        ? a.peak === 1 && b.status === 'accepted'
        : a.peak === 2 && b.status === 'reject')
    )
      advanceRound();
    else
      note =
        'Stack lock · ' +
        a.reason +
        ' One-ring lock · ' +
        b.reason +
        ' Check the guest’s requested depth.';
  }
  function inspectAction(op, v) {
    const s = state;
    if (s.stage === 'sort') {
      const gate = E.gates(E.cases[s.round], s.desk);
      if (op === 'advance' && !s.held) {
        if (s.lamp === gate.stop) {
          s.held = true;
          note = gate.why;
        } else {
          note = lights[s.lamp] + ' passed.';
          s.lamp++;
        }
        return;
      }
      if (op === 'bin' && s.held) {
        if (v !== gate.stop) {
          note = 'That tray handles another gate. ' + gate.why;
          return;
        }
        note = gate.why + ' Packet sorted.';
        s.round++;
        s.lamp = 0;
        s.held = false;
        if (s.round === E.cases.length) s.stage = 'form';
      }
      return;
    }
    if (op === 'dial' && ['form', 'change'].includes(s.stage)) {
      const [k, raw] = v.split('/');
      s.form[k] = k === 'seats' ? Number(raw) : k === 'vip' ? raw === 'true' : raw;
      note = 'Order dial set.';
      return;
    }
    if (op === 'preflight' && ['form', 'change'].includes(s.stage)) {
      const g = E.gates(packet(), s.desk);
      if (g.stop !== 3) {
        note = g.why;
        return;
      }
      const qty = s.stage === 'form' ? 2 : 1;
      if (s.form.show !== 'moon' || s.form.seats !== qty) {
        note = 'This guest requested ' + qty + ' Moon seat(s). Adjust the order.';
        return;
      }
      s.stage = s.stage === 'form' ? 'rival' : 'transient';
      note = 'The preflight lamp is green. The tool has issued zero receipts.';
      return;
    }
    if (op === 'rival' && s.stage === 'rival') {
      s.desk.stock.moon -= 2;
      s.stage = 'commit';
      s.log.push('Koko booked two seats at the other window. Moon has one left.');
      note = s.log.at(-1);
      return;
    }
    if (op !== 'commit' || !['commit', 'transient', 'retry', 'replay'].includes(s.stage)) return;
    const result = E.commit(s.desk, s.op, packet(), s.stage === 'transient');
    switch (result.status) {
      case 'CONFLICT':
        s.stage = 'change';
        s.op = 'moon-single';
        note =
          'CONFLICT · The final stock check found one seat. Cut a new one-seat order with the fresh key.';
        break;
      case 'TRY_AGAIN':
        s.stage = 'retry';
        note = 'TRY_AGAIN · The service failed before committing. One Moon seat remains.';
        break;
      case 'COMMITTED':
        s.stage = 'replay';
        note =
          'COMMITTED · ' +
          result.receipt.id +
          ' reserved one seat. Replay the same key to check the ledger.';
        break;
      case 'REPLAY':
        stamp();
        note = 'REPLAY · ' + result.receipt.id + ' returned again. Zero additional reservations.';
        break;
      default:
        note = result.status;
    }
    s.log.push(note);
  }
  main.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-op]');
    if (!button || !room) return;
    const op = button.dataset.op,
      raw = button.dataset.v,
      v = /^\d+$/.test(raw) ? Number(raw) : raw;
    if (op === 'again') {
      state = start(room);
      note = 'A fresh shift is on the belt.';
    } else if (!state.done)
      ({ press: pressAction, rings: ringsAction, inspect: inspectAction })[room](op, v);
    store();
    const position = window.scrollY;
    paintMachine();
    const next = [...main.querySelectorAll('button[data-op]')].find(
      (el) => el.dataset.op === op && el.dataset.v === raw,
    );
    (next || main.querySelector('.machine button,.machine a'))?.focus({ preventScroll: true });
    window.scrollTo(0, position);
  });
  function route() {
    const id = location.hash.slice(1);
    if (stations.includes(id)) {
      select(id);
      renderRoom();
      paintMachine();
    } else {
      room = '';
      home();
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
