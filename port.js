(() => {
  const E = PortEngine,
    book = PortBook,
    ids = Object.keys(book),
    icons = ['🎏', '📦', '🛩️', '🪁', '🌦️', '🧭'];
  const app = document.querySelector('#port'),
    base = 'miko-port-v1/',
    ship = E.defaultFlag;
  let id = '',
    config = [...ship],
    commands = [],
    lane = 1,
    steer = () => {},
    effect = 'drift',
    timer = null,
    message = '',
    roomState = {};
  const clean = MikoFlow.clean;
  const action = (a, label, v = '', style = '') =>
    '<button type="button" data-a="' +
    a +
    '" data-v="' +
    clean(v) +
    '" class="' +
    style +
    '">' +
    label +
    '</button>';
  const rows = (headers, body) =>
    '<div class="tablewrap"><table><thead><tr>' +
    headers.map((x) => '<th scope="col">' + x + '</th>').join('') +
    '</tr></thead><tbody>' +
    body.map((r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>';
  function get(k, fb) {
    try {
      return JSON.parse(localStorage.getItem(base + k)) ?? fb;
    } catch {
      return fb;
    }
  }
  function put(k, v) {
    try {
      localStorage.setItem(base + k, JSON.stringify(v));
    } catch {}
  }
  function stamped(k) {
    return get('stamp/' + k, false) === true;
  }
  function prize() {
    put('stamp/' + id, true);
    message = 'Earned ' + book[id].reward + '! ' + message;
  }
  function stopClock() {
    if (timer) clearTimeout(timer);
    timer = null;
  }
  function flight() {
    return E.replay(config, commands).state;
  }
  function trace(run) {
    const t = run.tracks
      .map(
        (k) =>
          '<div class="track"><b>' +
          k +
          '</b>' +
          run.segments
            .filter((s) => s.resource === k)
            .map(
              (s) =>
                '<span class="strip ' +
                s.kind +
                '" style="left:' +
                (100 * s.start) / run.end +
                '%;width:' +
                (100 * (s.end - s.start)) / run.end +
                '%" title="' +
                k +
                ' · ' +
                s.kind +
                ' · ' +
                s.ids.join('+') +
                ' · ' +
                s.start +
                '–' +
                s.end +
                ' ms">' +
                s.ids.join('+') +
                '</span>',
            )
            .join('') +
          '</div>',
      )
      .join('');
    return (
      '<div class="tape" aria-label="Resource timeline">' +
      t +
      '<div class="ruler"><span>0 ms</span><span>' +
      run.end +
      ' ms</span></div></div>' +
      rows(
        ['Guest', 'Output clocks (ms)', 'First wait', 'Mean gap', 'SLO'],
        run.results.map((j) => [
          j.id,
          j.tokens.join(' · '),
          j.ttft,
          j.tpot ?? '—',
          E.passes(j) ? 'Pass' : 'Late',
        ]),
      ) +
      '<p class="legend">Prompt work in teal, decode in plum, mixed work in olive, cable in ochre. Empty track means idle.</p>'
    );
  }
  function home() {
    const n = ids.filter(stamped).length,
      next = ids.find((k) => !stamped(k)) || 'rally';
    return (
      '<section class="hero"><div class="hero-box"><h1>Cloudberry Balloon Port</h1><p>A storm kitten has the Sunrise Compass. Join Michi and Koko on six flights to win it back.</p><a class="btn" href="#' +
      next +
      '">' +
      (n ? 'Return to flight school' : 'Board the first balloon') +
      ' →</a></div></section><h2 style="margin:22px 0 0">Flight school</h2><p>' +
      n +
      ' of 6 keepsakes in your satchel</p><section class="cards">' +
      ids
        .map(
          (k, i) =>
            '<a class="ticket" href="#' +
            k +
            '"><i aria-hidden="true">' +
            icons[i] +
            '</i><small>Flight ' +
            (i + 1) +
            ' · ' +
            book[k].rank +
            '</small><b>' +
            book[k].name +
            '</b>' +
            book[k].topic +
            (stamped(k) ? ' · ✓' : '') +
            '</a>',
        )
        .join('') +
      '</section>'
    );
  }
  function launch(s) {
    const n = s.step || 0,
      acts = [
        ['prefill', 'Read prompt on P'],
        ['attach', 'Pack A’s KV + sampled token ID'],
        ['decode', 'Decode next token on D'],
        ['finish', 'Close one-token order'],
        ['mismatch', 'Pack B’s cache'],
      ];
    return (
      '<h2>Fly the reply</h2><p class="callout">' +
      [
        'A requests two output tokens. The eight-token prompt is waiting at Michi’s tower.',
        'A’s first token is already visible. Koko needs the inputs for this specific guest.',
        'A’s parcel has arrived on D. Finish the two-token reply.',
        'B requests one output token. Read its eight-token prompt.',
        'B’s first token has reached the guest. Decide where this order goes next.',
        'Both guests received the requested replies.',
      ][n] +
      '</p><div class="actions">' +
      (n < 5
        ? acts.map(([v, l]) => action('launch', l, v)).join('')
        : action('practice', 'Fly again')) +
      '</div>'
    );
  }
  function cargo(s) {
    const phase = s.phase || 0,
      heads = phase === 1 ? 1 : 2,
      count = s.count || 0;
    return (
      '<h2>Load the cache gondola</h2><p>' +
      (phase >= 2
        ? 'Both manifests landed.'
        : 'Manifest ' +
          (phase + 1) +
          ' · 8 prompt tokens, 4 layers, ' +
          heads +
          ' KV head' +
          (heads === 1 ? '' : 's') +
          ', head width 4, 2 bytes per element. Each crate holds 256 bytes.') +
      '</p><div class="crates" aria-label="' +
      count +
      ' crates">' +
      Array.from({ length: count }, (_, i) => '<span class="crate">' + (i + 1) + '</span>').join(
        '',
      ) +
      '</div><p><b>' +
      count * 256 +
      ' bytes loaded</b></p><div class="actions">' +
      (phase >= 2
        ? action('practice', 'Load again')
        : action('crate', '+ One crate', 1) +
          action('crate', '− One crate', -1) +
          action('weigh', 'Launch manifest', '', 'primary')) +
      '</div>'
    );
  }
  function hangar(s) {
    const phase = s.phase || 0,
      pattern = phase === 0 ? 'festival' : 'quiet',
      layout = s.board || 'local',
      run = E.simulate({ pattern, layout, protect: !!s.protect });
    return (
      '<h2>Race the hangars</h2><p>' +
      E.labels[pattern] +
      ' · two GPUs · target first wait ≤ 5 ms and mean gap ≤ 1.25 ms. Compare both boards, then dispatch the layout with the most passing guests.</p><div class="tabs">' +
      E.layouts
        .map((l) =>
          action(
            'hang-board',
            l === 'local' ? 'Colocated board' : 'Split board',
            l,
            l === layout ? 'selected' : '',
          ),
        )
        .join('') +
      (layout === 'local'
        ? action('protect', s.protect ? 'Decode first ✓' : 'Mixing chunks · prioritize decode?')
        : '') +
      '</div>' +
      trace(run) +
      '<div class="actions">' +
      (phase >= 2
        ? action('practice', 'Race again')
        : E.layouts.map((l) => action('dispatch', 'Dispatch ' + l, l)).join('')) +
      '</div>'
    );
  }
  const parts = ['queue', 'payload', 'decodeWait', 'decodeStep'],
    partNames = ['FIFO queue', 'Y’s payload', 'Wait for D', 'Decode one token'];
  function cable(s) {
    const phase = s.phase || 0,
      wind = phase === 0 ? 2 : 4,
      run = E.simulate({ pattern: 'queue', bandwidth: wind }),
      j = run.results[1],
      d = E.delay(j),
      marked = s.marked || [];
    return (
      '<h2>Rebuild the delay strip</h2><p>Cable speed ' +
      wind +
      ' KiB/ms. Y emits token one at ' +
      j.tokens[0] +
      ' ms and token two at ' +
      j.tokens[1] +
      ' ms. Tap the four intervals in their time order.</p>' +
      trace(run) +
      '<p class="callout">' +
      (marked.length
        ? marked.map((k) => partNames[parts.indexOf(k)] + ' ' + d[k] + ' ms').join(' → ')
        : 'Start at Y’s first token.') +
      '</p><div class="actions">' +
      (phase >= 2
        ? action('practice', 'Audit again')
        : marked.length === 4
          ? [d.payload, d.queue, d.total]
              .map((n) => action('audit', 'Report ' + n + ' ms', n))
              .join('')
          : [1, 3, 0, 2]
              .filter((i) => !marked.includes(parts[i]))
              .map((i) => action('interval', partNames[i], parts[i]))
              .join('')) +
      '</div>'
    );
  }
  function weather(s) {
    const phase = s.phase || 0,
      layout = phase === 1 ? 'local' : 'split',
      target = phase === 0 ? 0.9 : 1,
      ttft = phase >= 2 ? 1 : 5,
      run = E.sweep({ layout, target, ttft }),
      next = s.unit || false;
    return (
      '<h2>Hoist a weather flag</h2><p>' +
      layout +
      ' workers · ' +
      target * 100 +
      '% of measured guests must meet a ' +
      ttft +
      ' ms first-token deadline and a 1.25 ms mean gap. Four warm-up convoys, twelve measured convoys, two GPUs.</p>' +
      rows(
        ['Offered/s', 'Passed', 'Attainment', 'Qualified/s'],
        run.points.map((p) => [
          p.offered,
          p.pass + ' / ' + p.attempts,
          (p.attain * 100).toFixed(1) + '%',
          +p.qualifiedRate.toFixed(2),
        ]),
      ) +
      '<p class="callout">' +
      (phase >= 3
        ? 'Three weather reports delivered.'
        : next
          ? 'The harbor master needs that passing offer per GPU.'
          : 'Which is the highest tested offer that keeps the promise?') +
      '</p><div class="actions">' +
      (phase >= 3
        ? action('practice', 'Run again')
        : Array.from(
            new Set(
              next
                ? [run.best, run.best / 2, run.best * 2]
                : [0, ...run.points.map((p) => p.offered)],
            ),
          )
            .map((v) => action('flag', String(v), v))
            .join('')) +
      '</div>'
    );
  }
  const choices = [
    ['Festival', 'Quiet', 'Queue'],
    ['1 KiB/ms', '2 KiB/ms', '4 KiB/ms'],
    ['4 tokens', '8 tokens', '16 tokens'],
    ['Mix chunks', 'Decode first'],
  ];
  function rally() {
    const s = flight(),
      shift = E.rallyShift(config, s.leg),
      run = s.layout ? shift.runs[E.layouts.indexOf(s.layout)] : null;
    const signs = !s.layout
      ? ['Split arch', 'Lookout', 'Colocated arch']
      : s.layout === 'split'
        ? ['P', 'Link', 'D']
        : ['G0', 'Cable idle', 'G1'];
    const mark = run && !s.landed ? E.buoys(run)[s.gate] : null;
    const dials =
      '<details><summary>Set up a weather flag for a friend</summary><div class="dials">' +
      choices
        .map(
          (opts, i) =>
            '<label>' +
            ['First convoy', 'Cable speed', 'Prompt chunk', 'Worker policy'][i] +
            '<select data-dial="' +
            i +
            '">' +
            opts
              .map(
                (o, k) =>
                  '<option value="' +
                  k +
                  '" ' +
                  (k === config[i] ? 'selected' : '') +
                  '>' +
                  o +
                  '</option>',
              )
              .join('') +
            '</select></label>',
        )
        .join('') +
      '</div>' +
      action('setflag', 'Open this weather flag') +
      '</details>';
    const controls = s.landed
      ? '<div class="gift"><b>Sunrise Compass earned</b><p>Three convoys reached home. Your flight ledger records every control input.</p>' +
        action('png', 'Save flight postcard') +
        ' ' +
        action('json', 'Save flight ledger') +
        ' ' +
        action('again', 'Fly this flag again') +
        '</div>'
      : !s.hearts
        ? '<div class="gift">Michi caught the basket. Refit keeps your cleared beacons. ' +
          action('refit', 'Refit balloon') +
          '</div>'
        : '<div class="controls">' +
          action('lane', '↑ Climb', -1) +
          action('lane', '↓ Descend', 1) +
          action('fly', 'Fly through gate', '', 'primary') +
          action('clock', timer ? 'Pause countdown' : 'Start 5-second countdown') +
          '</div><p class="legend">↑ / W and ↓ / S steer. Space flies. A countdown sends your balloon through one gate. Leaving the tab pauses the clock.</p>';
    return (
      '<h2>Race Nimbus</h2><p class="meter">Leg ' +
      (s.leg + 1) +
      ' / 3 · ' +
      E.labels[shift.pattern] +
      ' · ' +
      s.hearts +
      ' / 3 hearts · ' +
      s.cleared +
      ' delivered</p><div class="flight" id="flight"></div><p class="gate-note">' +
      (s.landed
        ? 'Back at Cloudberry!'
        : mark
          ? 'Find ' + mark.label + ' at ' + mark.time + ' ms.'
          : 'Choose the arch that qualifies the most orders.') +
      '</p><div id="altitude" aria-live="polite">Altitude · ' +
      signs[lane] +
      '</div>' +
      controls +
      (!s.landed
        ? '<details ' +
          (run ? '' : 'open') +
          '><summary>Dispatch tape</summary>' +
          (!run
            ? rows(
                ['Route', 'Passing guests'],
                E.layouts.map((l, i) => [
                  l,
                  shift.scores[i] + ' / ' + shift.runs[i].results.length,
                ]),
              )
            : trace(run)) +
          '</details>'
        : '') +
      dials +
      '<p><a href="port.html#regatta/' +
      E.flag(config) +
      '">Guest ticket · ' +
      E.flag(config) +
      '</a></p>'
    );
  }
  function signsNow(s) {
    return !s.layout
      ? ['Split arch', 'Lookout', 'Colocated arch']
      : s.layout === 'split'
        ? ['P', 'Link', 'D']
        : ['G0', 'Cable idle', 'G1'];
  }
  const renderers = { launch, cargo, hangar, cable, weather, rally };
  function paint() {
    PortStage.close();
    if (!id) {
      app.innerHTML = home();
      return;
    }
    const room = book[id],
      i = ids.indexOf(id),
      next = ids[i + 1];
    app.innerHTML =
      '<div class="rooms" aria-label="Flights">' +
      ids
        .map(
          (k, j) =>
            '<a ' +
            (k === id ? 'aria-current="page"' : '') +
            ' href="#' +
            k +
            '">' +
            icons[j] +
            ' ' +
            (j + 1) +
            (stamped(k) ? ' ✓' : '') +
            '</a>',
        )
        .join('') +
      '</div><div class="room-head"><div><span class="overline">Flight ' +
      (i + 1) +
      ' · ' +
      room.rank +
      '</span><h1>' +
      room.name +
      '</h1><p>' +
      room.story +
      '</p></div><img src="assets/cloudberry-nimbus.webp" alt="Nimbus, a purple cloud kitten"></div><div class="room-grid"><section class="board">' +
      renderers[id](roomState) +
      '<div class="receipt" role="status">' +
      clean(message || 'Keepsake · ' + room.reward) +
      '</div>' +
      (stamped(id) && next
        ? '<a class="btn" href="#' + next + '">Next flight · ' + book[next].name + ' →</a>'
        : '') +
      '</section><aside><section class="field">' +
      MikoFlow.html(room) +
      '</section><div class="side"><a href="' +
      room.source[1] +
      '">' +
      room.source[0] +
      '</a> · <a href="field-note-32.html">Read the port letter</a></div></aside></div>';
    if (id === 'rally')
      steer = PortStage.mount(document.querySelector('#flight'), signsNow(flight()), lane, effect);
  }
  function route() {
    stopClock();
    effect = 'drift';
    const [raw, flag] = location.hash.slice(1).split('/');
    id = raw === 'regatta' ? 'rally' : ids.includes(raw) ? raw : '';
    config = raw === 'regatta' ? E.decodeFlag(flag) : null;
    message =
      raw === 'regatta' && !config ? 'Unrecognized weather flag. The festival flag is flying.' : '';
    config = config || [...ship];
    commands = get('log/' + E.flag(config), []);
    try {
      E.replay(config, commands);
    } catch {
      commands = [];
    }
    lane = 1;
    roomState = get('room/' + id, {});
    paint();
    window.scrollTo(0, 0);
  }
  function storeRoom() {
    put('room/' + id, roomState);
  }
  function sendLane(to) {
    lane = Math.max(0, Math.min(2, to));
    steer(lane);
    document.querySelector('#altitude').textContent = 'Altitude · ' + signsNow(flight())[lane];
  }
  function fly(command) {
    const s = flight();
    if (s.landed || (!s.hearts && command !== 'refit')) return;
    const move = command === 'refit' ? null : E.rallyMove(config, s, command);
    message = move?.info || 'New silk, same flight.';
    effect = move?.scout || !move ? 'drift' : move.hit ? 'hit' : 'miss';
    stopClock();
    commands.push(command);
    put('log/' + E.flag(config), commands);
    if (flight().landed) prize();
    paint();
  }
  function download(blob, name) {
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function postcard() {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 660;
    const c = canvas.getContext('2d'),
      img = new Image();
    img.src = 'assets/cloudberry-balloon-port.webp';
    await img.decode();
    c.drawImage(img, 0, 0, 960, 640);
    c.fillStyle = '#173b43ed';
    c.fillRect(0, 386, 960, 274);
    c.fillStyle = '#ffebbb';
    c.font = 'bold 39px Georgia';
    c.fillText('Cloudberry · Sunrise Compass', 38, 445);
    c.font = '23px sans-serif';
    flight().course.forEach((leg, i) =>
      c.fillText(
        i +
          1 +
          '  ' +
          E.labels[leg.pattern] +
          '  ·  ' +
          leg.layout +
          '  ·  ' +
          leg.qualified +
          ' qualified',
        40,
        487 + i * 34,
      ),
    );
    c.fillText('Weather flag  ' + E.flag(config), 40, 618);
    canvas.toBlob((b) => {
      if (b) download(b, E.flag(config) + '-flight.png');
    }, 'image/png');
  }
  app.addEventListener('click', (event) => {
    const b = event.target.closest('button[data-a]');
    if (!b) return;
    const a = b.dataset.a,
      v = b.dataset.v,
      s = roomState;
    if (a === 'lane') {
      sendLane(lane + Number(v));
      return;
    }
    if (a === 'fly' || a === 'refit') {
      fly(a === 'refit' ? 'refit' : lane);
      return;
    }
    if (a === 'clock') {
      if (timer) {
        stopClock();
        b.textContent = 'Start 5-second countdown';
      } else {
        timer = setTimeout(() => fly(lane), 5000);
        b.textContent = 'Pause countdown';
      }
      return;
    }
    if (a === 'setflag') {
      const c = [...app.querySelectorAll('[data-dial]')].map((el) => Number(el.value));
      location.hash = 'regatta/' + E.flag(c);
      return;
    }
    if (a === 'json') {
      download(
        new Blob([JSON.stringify(E.replay(config, commands), null, 2) + '\n'], {
          type: 'application/json',
        }),
        E.flag(config) + '.json',
      );
      return;
    }
    if (a === 'png') {
      postcard().catch(() => {
        message = 'Postcard could not load. Try again.';
        paint();
      });
      return;
    }
    if (a === 'again') {
      commands = [];
      put('log/' + E.flag(config), commands);
      lane = 1;
      message = 'Nimbus is ready for another flight.';
    }
    if (a === 'practice') {
      roomState = {};
      message = 'A fresh manifest is ready.';
    }
    if (a === 'launch') {
      const n = s.step || 0,
        expected = ['prefill', 'attach', 'decode', 'prefill', 'finish'];
      if (v === expected[n]) {
        s.step = n + 1;
        message = [
          'A’s first token streamed at 2 ms.',
          'KV and A’s sampled token ID reached D.',
          'A’s second token arrived. B is next.',
          'One token requested, one delivered.',
          'B finished on P. Zero bytes crossed the cable.',
        ][n];
        if (n === 4) prize();
      } else
        message =
          v === 'mismatch'
            ? 'The request IDs disagree. Koko returns this parcel.'
            : v === 'decode'
              ? 'D needs the matching prompt state and previous token before decoding.'
              : 'Read the manifest and the last visible token before dispatch.';
    }
    if (a === 'crate') {
      s.count = Math.max(0, Math.min(12, (s.count || 0) + Number(v)));
      message = 'Scale reads ' + s.count * 256 + ' bytes.';
    }
    if (a === 'weigh') {
      const need = E.kv(8, 4, s.phase === 1 ? 1 : 2);
      if ((s.count || 0) * 256 === need) {
        s.phase = (s.phase || 0) + 1;
        s.count = 0;
        message =
          need +
          ' bytes cleared. ' +
          (s.phase === 1 ? 'The next model shares one KV head.' : 'Both cache loads arrived.');
        if (s.phase === 2) prize();
      } else
        message = 'Manifest needs ' + need + ' bytes. The crane returns the load for adjustment.';
    }
    if (a === 'hang-board') {
      s.board = v;
      message = 'Worker board opened.';
    }
    if (a === 'protect') {
      s.protect = !s.protect;
      message = s.protect
        ? 'The worker finishes ready decodes before starting another prompt chunk.'
        : 'Prompt chunks may join active decodes.';
    }
    if (a === 'dispatch') {
      const pattern = s.phase === 1 ? 'quiet' : 'festival',
        counts = E.layouts.map((layout) =>
          E.qualified(E.simulate({ pattern, layout, protect: !!s.protect })),
        );
      if (counts[E.layouts.indexOf(v)] === Math.max(...counts)) {
        s.phase = (s.phase || 0) + 1;
        s.board = 'local';
        message =
          'Colocated qualified ' +
          counts[0] +
          ', split qualified ' +
          counts[1] +
          '. ' +
          (s.phase === 1 ? 'Try the quiet passenger.' : 'Both boards dispatched.');
        if (s.phase === 2) prize();
      } else
        message =
          'That route qualified ' +
          counts[E.layouts.indexOf(v)] +
          '. Check the other board’s SLO column.';
    }
    if (a === 'interval') {
      const m = s.marked || [],
        correct = parts[m.length];
      if (v === correct) {
        s.marked = [...m, v];
        message = 'Clock interval fitted.';
        if (s.marked.length === 4)
          message = 'All intervals fitted. Report the complete first-to-second gap.';
      } else message = 'That interval happens later. Follow the clock from Y’s previous event.';
    }
    if (a === 'audit') {
      const d = E.delay(
        E.simulate({ pattern: 'queue', bandwidth: s.phase === 1 ? 4 : 2 }).results[1],
      );
      if (+v === d.total) {
        s.phase = (s.phase || 0) + 1;
        s.marked = [];
        message =
          'Reconciled ' +
          d.total +
          ' ms. ' +
          (s.phase === 1 ? 'Try the faster cable.' : 'Both kites delivered.');
        if (s.phase === 2) prize();
      } else message = 'Include the FIFO queue, payload, wait for D and decode step.';
    }
    if (a === 'flag') {
      const r = E.sweep({
          layout: s.phase === 1 ? 'local' : 'split',
          target: s.phase ? 1 : 0.9,
          ttft: s.phase === 2 ? 1 : 5,
        }),
        want = s.unit ? r.perGPU : r.best;
      if (+v === want) {
        if (s.unit || !r.best) {
          s.phase = (s.phase || 0) + 1;
          s.unit = false;
          message =
            want +
            ' requests/s/GPU. ' +
            (s.phase === 1
              ? 'Try colocated workers with a 100% promise.'
              : s.phase === 2
                ? 'The storm shortens the first-token deadline to 1 ms.'
                : 'No tested load met this promise.');
          if (s.phase === 3) prize();
        } else {
          s.unit = true;
          message = want + ' offered requests/s clears the target.';
        }
      } else
        message = s.unit
          ? 'Two GPUs share this passing offered load.'
          : 'Look for the largest offer whose attainment reaches the promise.';
    }
    storeRoom();
    paint();
    const after = [...app.querySelectorAll('button[data-a]')].find(
      (x) => x.dataset.a === a && x.dataset.v === v,
    );
    after?.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    if (
      id !== 'rally' ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      e.target.closest('select,input,textarea,summary')
    )
      return;
    if (['ArrowUp', 'w', 'ArrowDown', 's'].includes(e.key)) {
      e.preventDefault();
      sendLane(lane + (['w', 'ArrowUp'].includes(e.key) ? -1 : 1));
    } else if (e.code === 'Space' && !e.target.closest('button,a')) {
      e.preventDefault();
      fly(lane);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer) {
      stopClock();
      const b = app.querySelector('[data-a="clock"]');
      if (b) b.textContent = 'Start 5-second countdown';
    }
  });
  window.addEventListener('hashchange', route);
  route();
})();
