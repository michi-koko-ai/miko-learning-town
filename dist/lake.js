(() => {
  const G = LakeGame,
    B = LakeBook,
    root = document.getElementById('lake'),
    prefix = 'miko-lake-v1/',
    temp = new Map();
  const $ = (id) => document.getElementById(id),
    esc = (v) =>
      String(v ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
  const qp = new URLSearchParams(location.search),
    seed = /^\d{1,2}$/.test(qp.get('tide') || '') ? Number(qp.get('tide')) : 7;
  let s,
    stage,
    actual,
    comparison,
    shownTrace,
    view,
    room = '',
    paper = false;
  function get(k) {
    try {
      return JSON.parse(localStorage.getItem(prefix + k)) ?? temp.get(k);
    } catch {
      return temp.get(k);
    }
  }
  function set(k, v) {
    temp.set(k, v);
    try {
      localStorage.setItem(prefix + k, JSON.stringify(v));
    } catch {}
  }
  const key = (r) => 'paddle/' + seed + '/' + r,
    earned = (r) => get('seal/' + seed + '/' + r) === true,
    moveButton = (a, l) => '<button data-act="' + a + '">' + l + '</button>';
  const pname = (p) => (p === 'pi' ? 'Pi' : 'Anthropic Messages');
  function home() {
    const next = G.rooms.find((r) => !earned(r)) || 'reeds';
    root.innerHTML =
      '<section class="hero"><div><span class="kicker">The moon kiln’s paper ferry</span><h1>Mirror Koi Lake</h1><p>Paddle with Michi and Koko. The lantern spirits speak two different spell languages. Read their ripples, dodge the carp and deliver the right pottery order.</p><a class="btn primary" href="#' +
      next +
      '">' +
      (G.rooms.some(earned) ? 'Return to the water' : 'Launch the paper ferry') +
      ' →</a></div></section><nav class="route-list" aria-label="Lake crossings">' +
      G.rooms
        .map(
          (r, i) =>
            '<a class="route-card" href="#' +
            r +
            '"><span class="kicker">' +
            (i + 1) +
            ' · ' +
            B[r].rank +
            '</span><h2>' +
            B[r].name +
            '</h2><p>' +
            B[r].topic +
            '</p><small class="earned">' +
            (earned(r) ? '✓ ' + B[r].reward : B[r].waves.length + ' crossings') +
            '</small></a>',
        )
        .join('') +
      '</nav><section class="panel"><h2>Choose a tide</h2><p>The tide changes the dock order, splash pattern, glaze and first mirror. Friends can sail the same course with your tide number.</p><form class="tideform" id="tideform"><label for="tiden">Tide number (0–99)</label><input class="tideselect" id="tiden" type="number" min="0" max="99" step="1" value="' +
      seed +
      '" required><button>Launch this tide</button></form></section>' +
      grandPrize();
  }
  function grandPrize() {
    return G.rooms.every(earned)
      ? '<section class="reward"><img src="assets/mirror-carp.webp" alt=""><h2>The carp’s moon bookmark</h2><p>You earned all four seals on tide ' +
          seed +
          '. Koko painted the matching tide number into your bookmark.</p><button data-job="bookmark">Save illustrated bookmark</button><span role="status" id="card-status"></span></section>'
      : '';
  }
  function open() {
    stage?.dispose();
    stage = null;
    s = null;
    room = location.hash.slice(1);
    if (!G.rooms.includes(room)) {
      room = '';
      home();
      return;
    }
    s = G.init(room, seed);
    const log = get(key(room));
    if (Array.isArray(log)) for (const a of log.slice(0, 50000)) if (!G.act(s, a)) break;
    const b = B[room];
    root.innerHTML =
      '<div class="head"><div><span class="kicker">Mirror Koi Lake · ' +
      b.rank +
      ' · Tide ' +
      seed +
      '</span><h1>' +
      b.name +
      '</h1></div><a href="lake.html?tide=' +
      seed +
      '">Lake pier</a></div><div class="layout"><section class="lakeboard" aria-label="Ferry crossing"><div class="bar"><span id="wave"></span><span id="hp"></span></div><div class="stage-box"><div class="three-stage" id="water"></div><div class="paper" id="paper" aria-label="Twelve lily pads" hidden></div></div><div class="boatloc" id="boatloc"></div><div class="cockpit"><div id="race"></div><div class="statusline"><button class="subtle" id="mapmode" data-job="mode">Use paper map</button><small>Arrow keys or WASD · Space to cast</small></div></div></section><aside class="panel"><div class="evidence-head"><div><span class="kicker">Michi’s event journal</span><h2>Read the mirror</h2></div><img src="assets/mirror-carp.webp" alt="Lantern koi"></div><div id="journal"></div></aside></div><section class="panel school"><details id="worked"><summary>Koko’s worked example · ' +
      b.topic +
      '</summary><p>' +
      esc(b.example) +
      '</p><town-flow data-model="' +
      encodeURIComponent(
        JSON.stringify({
          example: b.example,
          stages: b.stages.map(([label, detail]) => ({ label, detail })),
        }),
      ) +
      '"></town-flow><p><a href="field-note-42.html">Read the ferry field letter and source notes</a></p></details></section>';
    paper = qp.get('paper') === '1' || get('paper') === true;
    if (!paper) stage = LakeStage.mount($('water'), tile);
    if (!stage) paper = true;
    if (s.phase !== 'won') readWave();
    paint();
  }
  function readWave() {
    actual = G.sample(s);
    comparison = G.sample(s, actual.provider === 'pi' ? 'anthropic' : 'pi');
    view = actual.provider;
  }
  function coord(x, y) {
    return 'ABC'[x] + (y + 1);
  }
  function tile(x, y) {
    if (!s || s.phase !== 'paddle') return;
    const dx = x - s.x,
      dy = y - s.y;
    if (!dx && !dy) {
      act(y === 3 ? 'cast' : 'wait');
      return;
    }
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      act(dx < 0 ? 'left' : dx > 0 ? 'right' : dy > 0 ? 'up' : 'down');
      return;
    }
    $('advice').textContent =
      'The paper boat paddles one lily at a time. Choose a neighboring pad or use the arrows.';
  }
  function eventSummary(e) {
    if (e.type === 'town.cancel') return 'Town cancels this attempt';
    const parts = [e.type],
      i = e.index ?? e.contentIndex;
    if (i !== undefined) parts.push('wheel ' + i);
    if (e.content_block?.name) parts.push(e.content_block.name + ' · ' + e.content_block.id);
    if (e.toolCall) parts.push(e.toolCall.name + ' · ' + e.toolCall.id);
    const d = typeof e.delta === 'string' ? e.delta : e.delta?.partial_json;
    if (d !== undefined) parts.push(JSON.stringify(d));
    if (e.delta?.stop_reason || e.reason) parts.push(e.delta?.stop_reason || e.reason);
    return parts.join(' · ');
  }
  function clue(v) {
    if (v.kind === 'late')
      return 'The cancel bell rang, then ' + v.late.length + ' late tile landed in the old stream.';
    if (v.kind === 'invalid')
      return 'The closed lamp pot asks for “invisible”. The kiln accepts amber, mint or rose.';
    return 'Latest event: ' + eventSummary(v.records.at(-1)) + '.';
  }
  function journal() {
    const v = view === actual.provider ? actual : comparison;
    if (shownTrace === v && $('event-status')) return;
    shownTrace = v;
    const rawOpen = $('native')?.open,
      toolkitOpen = $('tools')?.open;
    const blocks = v.blocks
      .map(
        (b) =>
          '<div class="field"><strong>Wheel ' +
          b.index +
          '</strong> · ' +
          esc(b.name || 'name at toolcall_end') +
          '<br>Shards ' +
          esc(b.raw || '∅') +
          '<br>' +
          esc(b.id || 'ID at toolcall_end') +
          ' · ' +
          (b.invalid ? 'invalid' : b.closed ? 'block closed' : 'open') +
          '</div>',
      )
      .join('');
    $('journal').innerHTML =
      '<p>Ferry order <strong>' +
      esc(actual.primary) +
      '</strong> · Sailing with <strong>' +
      pname(actual.provider) +
      '</strong>.</p><div class="tabs" aria-label="Compare event formats">' +
      [actual.provider, comparison.provider]
        .map(
          (p) =>
            '<button data-view="' +
            p +
            '" aria-pressed="' +
            (p === view) +
            '">' +
            pname(p) +
            (p === actual.provider ? ' · aboard' : ' · compare') +
            '</button>',
        )
        .join('') +
      '</div><p class="mini">' +
      (view === actual.provider
        ? 'Live classroom trace for your boat.'
        : 'Same festival case in the other format. Your boat still uses ' +
          pname(actual.provider) +
          '.') +
      '</p><div class="field" id="event-status">' +
      esc(clue(v)) +
      '<br>Attempt: ' +
      esc(v.status) +
      ' · Eligible calls: ' +
      v.ready.length +
      '</div>' +
      blocks +
      '<details id="native" ' +
      (rawOpen ? 'open' : '') +
      '><summary>Inspect ' +
      v.records.length +
      ' native events</summary><div class="scroll">' +
      v.records
        .map((e, i) => '<pre>' + String(i + 1) + '. ' + esc(JSON.stringify(e, null, 1)) + '</pre>')
        .join('') +
      '</div></details><details id="tools" ' +
      (toolkitOpen ? 'open' : '') +
      '><summary>Tool result address and files</summary><p>' +
      pname(v.provider) +
      ' uses <code>' +
      v.field +
      '</code> to return a tool result. ' +
      (v.provider === 'pi'
        ? 'Pi is a library that adapts model providers to a common event stream.'
        : 'The Messages API returns an ordered stream of message and content-block events.') +
      '</p><button data-job="events" class="subtle">Download this event trace</button></details>';
  }
  function controls() {
    if (s.phase === 'won') {
      const i = G.rooms.indexOf(room),
        next = G.rooms[i + 1];
      return (
        '<div class="reward"><img src="assets/mirror-carp.webp" alt=""><span class="kicker">Spirit seal earned</span><h2>' +
        B[room].reward +
        '</h2><p>' +
        esc(s.note) +
        '</p>' +
        (next
          ? '<a class="btn primary" href="#' + next + '">Sail to ' + B[next].name + ' →</a>'
          : '<a class="btn primary" href="lake.html?tide=' + seed + '">Visit the seal shelf</a>') +
        '<button data-job="ribbon">Save replay ribbon</button><button data-job="again">Sail this room again</button><p><a href="lake.html?tide=' +
        seed +
        '#' +
        room +
        '">Share this tide and room</a></p></div>' +
        grandPrize()
      );
    }
    if (s.phase === 'rest')
      return (
        '<div class="reward"><h2>Rest at the pier</h2><p>' +
        esc(s.note) +
        '</p>' +
        moveButton('rest', 'Warm up and retry') +
        '</div>'
      );
    if (s.phase === 'effect') {
      const prior = s.ledger.get(actual.job);
      return (
        '<span class="kicker">At the festival ledger</span><h3>Settle the lamp order</h3><p>Town job <code>' +
        esc(actual.job) +
        '</code><br>Original receipt: ' +
        esc(prior?.receipt || 'None') +
        ' · Lanterns already lit: ' +
        s.ledger.size +
        '</p><div class="actionbox">' +
        moveButton('apply', 'Apply the lamp and file its first slip') +
        moveButton('reuse', 'Return the original job receipt') +
        moveButton('provider-key', 'File a new effect under the call ID') +
        '</div><p class="say" role="status" id="advice">' +
        esc(s.note) +
        '</p>'
      );
    }
    const address = s.phase === 'address';
    return (
      '<span class="kicker">' +
      (address ? 'At the Fire dock' : 'Current ' + (s.wave + 1) + ' · ' + pname(actual.provider)) +
      '</span><h3>' +
      (address
        ? 'Return the ' + (actual.primary === 'glaze_label' ? 'sign' : 'lamp') + ' slip'
        : esc(actual.story)) +
      '</h3><p class="help">' +
      (address
        ? 'Match the original call ID and the return field for ' +
          pname(actual.provider) +
          '. Inspect the wheels in Michi’s event journal.'
        : esc(clue(actual)) +
          ' Carry an open attempt, Fire an eligible order, or Shelve a failed attempt.') +
      '</p><div class="controls">' +
      (address
        ? '<div class="actionbox">' +
          G.links(actual)
            .map((c) =>
              moveButton('reply/' + c.field + '/' + c.value, esc(c.field) + ' = ' + esc(c.value)),
            )
            .join('') +
          '</div>'
        : '<div class="pad">' +
          moveButton('up', '↑ Ahead') +
          moveButton('left', '← Left') +
          moveButton('wait', 'Wait') +
          moveButton('right', 'Right →') +
          moveButton('down', '↓ Back') +
          '</div><div class="actionbox"><button class="primary" data-act="cast" ' +
          (s.y === 3 ? '' : 'disabled') +
          '>Cast at this dock</button><p class="mini">Reach row 4 to cast. The coral ripple marks the next splash.</p></div>') +
      '</div><p class="say" role="status" id="advice">' +
      esc(s.note || 'Michi unfolds the boat. Read the mirror before choosing a dock.') +
      '</p>'
    );
  }
  function paint() {
    const n = B[room].waves.length,
      d = G.docks(s),
      q = G.wake(s),
      won = s.phase === 'won';
    $('wave').textContent = B[room].foe + ' · ' + (won ? n : Math.min(s.wave + 1, n)) + ' / ' + n;
    $('hp').textContent = '♥ ' + s.hearts + ' / 3';
    $('boatloc').textContent = won
      ? 'Moored at the moon gate.'
      : coord(s.x, s.y) +
        ' · Next splash ' +
        coord(q.x, q.y) +
        ' · Docks A ' +
        G.names[d[0]] +
        ' / B ' +
        G.names[d[1]] +
        ' / C ' +
        G.names[d[2]];
    $('water').hidden = paper;
    $('paper').hidden = !paper;
    $('mapmode').textContent = paper ? 'Use 3D lake' : 'Use paper map';
    $('paper').innerHTML = [3, 2, 1, 0]
      .flatMap((y) =>
        [0, 1, 2].map((x) => {
          const pos = coord(x, y),
            boat = x === s.x && y === s.y,
            warn = x === q.x && y === q.y;
          return (
            '<button data-tile="' +
            x +
            ',' +
            y +
            '" class="' +
            [y === 3 ? 'tile-gate' : '', boat ? 'boat' : '', warn ? 'warn' : ''].join(' ') +
            '" aria-label="' +
            pos +
            (boat ? ' · boat' : '') +
            (warn ? ' · next splash' : '') +
            (y === 3 ? ' · ' + G.names[d[x]] : '') +
            '">' +
            (boat ? '⛵ ' : warn ? '◉ ' : '') +
            pos +
            (y === 3 ? '<br>' + G.names[d[x]] : '') +
            '</button>'
          );
        }),
      )
      .join('');
    stage?.update(s);
    const focused = document.activeElement?.dataset.act;
    $('race').innerHTML = controls();
    if (focused) {
      const matching = [...$('race').querySelectorAll('button[data-act]')].find(
        (el) => el.dataset.act === focused && !el.disabled,
      );
      (matching || $('race').querySelector('button:not(:disabled),a'))?.focus({
        preventScroll: true,
      });
    }
    if (!won) {
      journal();
    } else {
      $('journal').innerHTML =
        '<h3>Crossing receipts</h3><ol class="ledger">' +
        s.receipts
          .map(
            (r) =>
              '<li>' +
              pname(r.provider) +
              ' · ' +
              esc(r.status) +
              ' → ' +
              G.names[r.dock] +
              (r.returned
                ? ' · ' +
                  esc(r.returned.slip) +
                  (r.returned.applied ? ' · new effect' : ' · reused')
                : '') +
              '</li>',
          )
          .join('') +
        '</ol><p><strong>' +
        s.ledger.size +
        ' applied festival ' +
        (s.ledger.size === 1 ? 'effect' : 'effects') +
        '</strong></p><details><summary>Inspect native return envelopes</summary>' +
        s.receipts
          .filter((r) => r.returned)
          .map(
            (r) =>
              '<pre class="field">' + esc(JSON.stringify(r.returned.envelope, null, 2)) + '</pre>',
          )
          .join('') +
        '</details>';
    }
  }
  function act(action) {
    if (!s) return;
    const prev = s.wave;
    if (!G.act(s, action)) return;
    set(key(room), s.log);
    if (s.phase === 'won') {
      set('stamp/' + room, true);
      set('seal/' + seed + '/' + room, true);
    } else if (s.wave !== prev) readWave();
    paint();
  }
  function save(name, blob) {
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function json(name, value) {
    save(name, new Blob([JSON.stringify(value, null, 2) + '\n'], { type: 'application/json' }));
  }
  async function bookmark() {
    const status = $('card-status');
    try {
      const img = new Image();
      img.src = 'assets/mirror-koi-lake.webp';
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 540;
      c.height = 1000;
      const p = c.getContext('2d');
      p.fillStyle = '#153d48';
      p.fillRect(0, 0, 540, 1000);
      p.drawImage(img, img.width * 0.49, 0, img.width * 0.5, img.height, 20, 22, 500, 640);
      p.strokeStyle = '#e6be75';
      p.lineWidth = 3;
      p.strokeRect(12, 12, 516, 976);
      p.fillStyle = '#ffe5ab';
      p.font = 'bold 43px Georgia';
      p.fillText('Mirror Koi Lake', 34, 725);
      p.font = '27px Georgia';
      p.fillText('Michi & Koko · Tide ' + seed, 34, 774);
      p.font = '24px Georgia';
      G.rooms.forEach((r, i) => p.fillText('✧ ' + B[r].reward, 35, 828 + i * 36));
      const blob = await new Promise((resolve) => c.toBlob(resolve));
      if (!blob) throw Error('No image');
      save('miko-moon-bookmark-' + seed + '.png', blob);
      if (status) status.textContent = ' Bookmark ready.';
    } catch {
      if (status) status.textContent = ' The painting is still loading. Try once more.';
    }
  }
  root.addEventListener('submit', (e) => {
    if (e.target.id !== 'tideform') return;
    e.preventDefault();
    const v = Number($('tiden').value);
    if (Number.isInteger(v) && v >= 0 && v < 100) location.href = 'lake.html?tide=' + v + '#reeds';
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act) {
      act(b.dataset.act);
      return;
    }
    if (b.dataset.tile) {
      tile(...b.dataset.tile.split(',').map(Number));
      return;
    }
    if (b.dataset.view) {
      view = b.dataset.view;
      journal();
      return;
    }
    const job = b.dataset.job;
    if (job === 'bookmark') {
      void bookmark();
      return;
    }
    if (!s) return;
    if (job === 'mode') {
      if (paper && !stage) stage = LakeStage.mount($('water'), tile);
      paper = stage ? !paper : true;
      set('paper', paper);
      paint();
      if (paper && !stage && $('advice'))
        $('advice').textContent =
          'The paper map is active on this device. Both maps use the same paddles and tides.';
    }
    if (job === 'events') {
      const v = view === actual.provider ? actual : comparison;
      json('mirror-' + v.provider + '-events.json', {
        format: 'miko-lake-events/1',
        provider: v.provider,
        room,
        seed,
        wave: s.wave + 1,
        events: v.records,
      });
    }
    if (job === 'ribbon' && s.phase === 'won')
      json('mirror-' + room + '-' + seed + '.json', G.ribbon(s));
    if (job === 'again') {
      set(key(room), []);
      open();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (
      !s ||
      s.phase !== 'paddle' ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest('input,select,textarea,summary,a')
    )
      return;
    if (e.key === ' ' && e.target.closest('button')) return;
    const a = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      w: 'up',
      a: 'left',
      s: 'down',
      d: 'right',
      ' ': 'cast',
    }[e.key];
    if (a) {
      e.preventDefault();
      act(a);
    }
  });
  window.addEventListener('hashchange', open);
  open();
})();
