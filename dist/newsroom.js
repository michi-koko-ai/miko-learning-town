(() => {
  const E = NewsEngine,
    L = NewsLessons,
    B = NewsBook,
    esc = MikoFlow.clean,
    root = document.getElementById('news'),
    ids = Object.keys(B);
  const btn = L.button,
    group = L.group,
    metrics = L.metrics,
    orderLabels = ['Headline', 'Delivery window', 'Ink', 'Copies', 'Press shift'];
  const shifts = [
    'Finish the edition',
    'Decline at the gate',
    'Brake before ink',
    'Brake after ink',
  ];
  const menu = [E.headlines, E.desks, E.colors, [1, 2, 3, 4], shifts];
  const marks = ['✉', '♧', '✎', '⚙', '⌁', '☾'];
  let id = '',
    state,
    notice = '',
    invited = '',
    animateToss = false;
  const cache = new Map();
  function read(key, def) {
    try {
      let raw = localStorage.getItem('miko-news-v1/' + key);
      return raw === null ? (cache.get(key) ?? def) : JSON.parse(raw);
    } catch {
      return cache.get(key) ?? def;
    }
  }
  function write(key, value) {
    cache.set(key, value);
    try {
      localStorage.setItem('miko-news-v1/' + key, JSON.stringify(value));
    } catch {}
  }
  const stamped = (k) => read('stamp/' + k, false) === true;
  function save() {
    write('desk/' + (invited ? 'visit/' + invited : id), state);
  }
  function stationLink(k) {
    return (
      '<a href="#' +
      k +
      '" ' +
      (k === id ? 'aria-current="page"' : '') +
      '>' +
      esc(B[k].short) +
      (stamped(k) ? ' ✓' : '') +
      '</a>'
    );
  }
  function badge(k) {
    if (!stamped(k)) return '';
    const next = ids[ids.indexOf(k) + 1];
    return (
      '<div class="seal"><b>✦ ' +
      esc(B[k].short) +
      ' seal earned</b><a href="' +
      (next ? '#' + next : 'journey.html#course-editor') +
      '">' +
      (next ? 'Visit ' + esc(B[next].short) : 'Open the editor course') +
      '</a></div>'
    );
  }
  function bench(k, s) {
    const b = B[k];
    return (
      '<aside class="notebook-news"><img src="assets/moonbeam-newsroom.webp" alt=""><div><h2>Michi’s desk notes</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.stages.map(([label, detail]) => ({ label, detail })),
      }) +
      '<nav aria-label="Original sources">' +
      b.sources
        .map(([t, u]) => '<a href="' + u + '" target="_blank" rel="noopener">' + esc(t) + '</a>')
        .join('') +
      '</nav></div></aside>'
    );
  }
  function refresh() {
    const active = document.activeElement,
      focus = active?.dataset?.act ? [active.dataset.act, active.dataset.val] : null;
    NewsPress.mount(null);
    if (!id) {
      const count = ids.filter(stamped).length;
      root.innerHTML =
        '<section class="news-cover"><img src="assets/moonbeam-newsroom.webp" alt="Michi sorts brass tube messages while Koko works a little hand press below a moonlit window."><div><span class="mast-symbol" aria-hidden="true">☾</span><h1>Moonbeam <br>Newsroom</h1><p>The wire is ringing. Help Michi and Koko get tonight’s paper off the press.</p><a class="start" href="#copy">Clock in at the copy desk</a><a href="#edition">Print your own front page</a></div></section><section class="directory"><div><h2>Tonight’s desks</h2><p>' +
        count +
        ' of 6 desk seals</p></div><div class="desk-grid">' +
        ids
          .map(
            (k, i) =>
              '<a href="#' +
              k +
              '"><span class="desk-mark">' +
              marks[i] +
              '</span><span><small>' +
              esc(B[k].rank) +
              '</small><strong>' +
              esc(B[k].name) +
              '</strong><span>' +
              esc(B[k].verb) +
              '</span></span></a>',
          )
          .join('') +
        '</div></section>';
      return;
    }
    const b = B[id];
    root.innerHTML =
      '<nav class="desks" aria-label="Newsroom desks"><a href="newsroom.html">Press hall</a>' +
      ids.map(stationLink).join('') +
      '</nav><section class="workhead"><p>' +
      esc(b.rank) +
      ' · Moonbeam Newsroom</p><h1>' +
      esc(b.name) +
      '</h1><p>' +
      esc(b.story) +
      '</p></section><div class="newslayout"><section class="bench" aria-label="Play the desk">' +
      (id === 'edition' ? editionView() : L.panel(id, state)) +
      '<p role="status" class="news-feedback">' +
      esc(notice) +
      '</p>' +
      badge(id) +
      '</section>' +
      bench(id, state) +
      '</div>';
    if (id === 'brake') {
      const events = E.press({
        permission: state.permission || 'allow',
        cancel: state.cancel,
      }).events.filter((e) => e.beat <= state.clock);
      const lamps = E.lamps(events);
      NewsPress.mount(
        document.getElementById('press-stage'),
        lamps.tool === 'completed' ? 'completed' : events.at(-1)?.kind,
      );
    }
    if (id === 'edition') {
      const run = E.edition(state.order),
        events = run.events.slice(0, Math.max(0, state.beat + 1)),
        last = events.at(-1);
      const press = document.getElementById('press-stage');
      if (press)
        NewsPress.mount(press, E.lamps(events).tool === 'completed' ? 'completed' : last?.kind);
      const roof = document.getElementById('roof');
      if (roof)
        NewsPress.rooftop(
          roof,
          state.order,
          state.throws.length ? E.toss(state.order, state.throws.at(-1)) : null,
          animateToss,
        );
      animateToss = false;
    }
    if (focus) {
      const next = [...root.querySelectorAll('[data-act]')].find(
        (el) => el.dataset.act === focus[0] && el.dataset.val === focus[1],
      );
      if (next && !next.disabled) next.focus({ preventScroll: true });
    }
  }
  function loadDesk() {
    const part = location.hash.slice(1);
    let next = part,
      visit = '';
    notice = '';
    animateToss = false;
    if (part.startsWith('dispatch/')) {
      const key = part.slice(9);
      next = 'edition';
      if (E.readTicket(key)) {
        visit = key;
        notice = 'Guest shift opened. Make this edition at your own press.';
      } else notice = 'This delivery ticket is unreadable. The desk has opened a fresh edition.';
    }
    id = Object.hasOwn(B, next) ? next : '';
    invited = visit;
    if (id) {
      const defaults = L.init(id);
      if (visit) defaults.order = E.readTicket(visit);
      const saved = read('desk/' + (visit ? 'visit/' + visit : id), null);
      state = { ...defaults, ...(saved && typeof saved === 'object' ? saved : {}) };
      if (id === 'edition') {
        try {
          const run = E.bundle(state.order, state.throws);
          if (
            !Array.isArray(state.throws) ||
            !Number.isInteger(state.beat) ||
            state.beat < -1 ||
            state.beat >= run.run.events.length ||
            !Number.isInteger(state.spring) ||
            state.spring < 1 ||
            state.spring > 9
          )
            state = defaults;
        } catch {
          state = defaults;
        }
      }
    }
    refresh();
    window.scrollTo(0, 0);
  }
  function selectDial(value, i) {
    const index = i === 3 ? value - 1 : value;
    return (
      '<label>' +
      esc(orderLabels[i]) +
      '<select data-dial="' +
      i +
      '">' +
      menu[i]
        .map(
          (v, j) =>
            '<option value="' +
            (i === 3 ? j + 1 : j) +
            '" ' +
            (j === index ? 'selected' : '') +
            '>' +
            esc(v) +
            '</option>',
        )
        .join('') +
      '</select></label>'
    );
  }
  function editionView() {
    const o = state.order,
      run = E.edition(o),
      shown = run.events.slice(0, Math.max(0, state.beat + 1)),
      closed = state.beat === run.events.length - 1;
    const link = new URL('newsroom.html', location.href);
    link.hash = 'dispatch/' + E.ticket(o);
    const evidence = E.bundle(o, state.throws);
    const settings =
      state.beat < 0
        ? '<div class="dials">' + o.map(selectDial).join('') + '</div>'
        : '<div class="edition-order"><small>Tonight’s order</small><strong>' +
          esc(run.title) +
          '</strong><span>' +
          o[3] +
          ' copies · ' +
          esc(run.ink) +
          ' · ' +
          esc(run.desk) +
          ' Desk · ' +
          esc(shifts[o[4]]) +
          '</span></div>';
    const commit = shown.some((x) => x.kind === 'commit');
    let html = settings;
    if (closed && run.ledger.length)
      html +=
        '<div class="range"><canvas id="roof" role="img" aria-label="Paper delivery range with Moon, Pond and Orchard windows"></canvas><p>★ ' +
        esc(run.desk) +
        ' window at ' +
        E.windows[o[1]] +
        ' paces · rooftop wind ' +
        ['4 paces left', 'calm', '4 paces right'][o[0] % 3] +
        '</p></div>';
    else html += '<div class="press-stage" id="press-stage"></div>';
    html += group(
      ...(state.beat < 0
        ? [btn('start', '', 'Send model request')]
        : !closed
          ? [btn('beat', '', 'Turn one beat'), btn('finish', '', 'Crank to terminal')]
          : []),
      ...(state.beat >= 0 ? [btn('redesign', '', 'Set a new edition')] : []),
    );
    if (state.beat >= 0)
      html += metrics([
        ['Permission', E.lamps(shown).permission],
        ['Press', E.lamps(shown).tool],
        ['Turn', E.lamps(shown).turn],
        ['Sheets in tray', commit && !evidence.delivered ? o[3] : '0'],
      ]);
    if (closed) {
      const final = run.messages.at(-1);
      html +=
        '<div class="edition-result"><h3>Editor’s report</h3><p>' +
        esc(
          final.role === 'assistant'
            ? final.text
            : 'Turn interrupted. The last entry in context is the matched tool result.',
        ) +
        '</p><p>Tool observation · ' +
        esc(run.messages[2].error || run.messages[2].receipt) +
        '</p></div>';
      if (run.ledger.length) {
        html +=
          '<h3>The rooftop paper toss</h3><p>Wind the spring. Each notch adds eight paces to the base throw of 11. Land within four paces of the lit window. Sparrow returns a missed bundle.</p>' +
          group(
            btn(
              'spring',
              '-1',
              'Loosen one notch',
              state.spring <= 1 || evidence.delivered ? 'disabled' : '',
            ),
            '<strong class="spring">Spring ' + state.spring + ' / 9</strong>',
            btn(
              'spring',
              '1',
              'Wind one notch',
              state.spring >= 9 || evidence.delivered ? 'disabled' : '',
            ),
            btn('toss', '', 'Toss the bundle', evidence.delivered ? 'disabled' : ''),
          ) +
          (evidence.throws.length
            ? '<p class="checks">Last throw · ' +
              evidence.throws.at(-1).x +
              ' paces · ' +
              (evidence.delivered
                ? evidence.delivered + ' copies delivered'
                : 'sparrow returned the bundle') +
              '</p>'
            : '');
      }
      html += group(
        btn('ledger', '', 'Download press ledger'),
        ...(run.ledger.length ? [btn('front', '', 'Download front page')] : []),
      );
    }
    if (shown.length) {
      const messages = run.messages.slice(
        0,
        shown.some((e) => e.kind === 'result') ? (closed ? run.messages.length : 3) : 2,
      );
      html +=
        '<details class="model-context"><summary>Messages in model context · ' +
        messages.length +
        '</summary>' +
        L.list(
          messages.map(
            (m) =>
              m.role +
              ' · ' +
              (m.text ||
                (m.tool
                  ? m.tool + '(' + JSON.stringify(m.args) + ') · ' + m.callId
                  : m.callId + ' · ' + (m.error || m.receipt + ' · ' + m.copies + ' copies'))),
          ),
        ) +
        '</details>';
    }
    if (shown.length)
      html +=
        '<details ' +
        (!closed ? 'open' : '') +
        '><summary>Harness event tape · ' +
        shown.length +
        '</summary>' +
        L.list(
          shown.map(
            (e) =>
              e.beat +
              ' · ' +
              e.kind +
              (e.error ? ' · ' + e.error : '') +
              (e.receipt ? ' · ' + (e.receipt.id || e.receipt) : '') +
              (e.status ? ' · ' + e.status : ''),
          ),
        ) +
        '</details>';
    return (
      html +
      '<label class="ticket-label">A visiting editor’s ticket<input id="news-invite" readonly value="' +
      esc(link.href) +
      '"></label>'
    );
  }
  function download(blob, name) {
    const href = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = href;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  function editionAct(a, v) {
    const s = state,
      run = E.edition(s.order),
      last = run.events.length - 1,
      closed = s.beat === last;
    if (a === 'start' && s.beat < 0) {
      s.beat = 0;
      notice = 'The desk model proposed simulate_print with a complete copy count.';
    }
    if (a === 'beat' && s.beat >= 0 && s.beat < last) s.beat++;
    if (a === 'finish' && s.beat >= 0) s.beat = last;
    if (a === 'redesign') {
      s.beat = -1;
      s.throws = [];
      notice = 'The press is clear for another order.';
    }
    if (a === 'spring' && closed && [-1, 1].includes(Number(v)))
      s.spring = Math.min(9, Math.max(1, s.spring + Number(v)));
    if (a === 'toss' && closed && run.ledger.length && !E.bundle(s.order, s.throws).delivered) {
      s.throws.push(s.spring);
      animateToss = true;
      const t = E.toss(s.order, s.spring);
      notice = t.caught
        ? 'Koko caught the bundle at ' + run.desk + ' Desk.'
        : 'The bundle landed at ' +
          t.x +
          ' paces. Wind ' +
          (t.x < t.target ? 'tighter' : 'less tightly') +
          ' and try again.';
      if (t.caught) write('stamp/edition', true);
    }
    if (a === 'ledger' && closed)
      download(
        new Blob([JSON.stringify(E.bundle(s.order, s.throws), null, 2) + '\n'], {
          type: 'application/json',
        }),
        'moonbeam-edition.json',
      );
    if (a === 'front' && closed && run.ledger.length)
      NewsPress.postcard(run).toBlob((b) => {
        if (b) download(b, 'moonbeam-front-page.png');
      }, 'image/png');
  }
  function move(a, v) {
    if (!id) return;
    if (id === 'edition') editionAct(a, v);
    else {
      const r = L.act(id, state, a, v);
      notice = r.note || '';
      if (r.done) write('stamp/' + id, true);
    }
    save();
    refresh();
  }
  root.addEventListener('click', (e) => {
    const a = e.target.closest('button[data-act]');
    if (a && !a.disabled) move(a.dataset.act, a.dataset.val);
  });
  root.addEventListener('change', (e) => {
    const d = e.target.closest('[data-dial]');
    if (d && id === 'edition' && state.beat < 0) {
      state.order[Number(d.dataset.dial)] = Number(d.value);
      notice = '';
      save();
      refresh();
      root.querySelector('[data-dial="' + d.dataset.dial + '"]')?.focus({ preventScroll: true });
    }
  });
  root.addEventListener('dragstart', (e) => {
    const c = e.target.closest('[data-cargo]');
    if (c) {
      e.dataTransfer.setData('text/plain', c.dataset.cargo + '|' + (c.dataset.val || ''));
      e.dataTransfer.effectAllowed = 'move';
    }
  });
  root.addEventListener('dragover', (e) => {
    if (e.target.closest('[data-drop]')) e.preventDefault();
  });
  root.addEventListener('drop', (e) => {
    const b = e.target.closest('[data-drop]');
    if (!b) return;
    e.preventDefault();
    const [kind, v] = e.dataTransfer.getData('text/plain').split('|');
    if (kind !== b.dataset.drop) return;
    if (kind === 'receipt') L.act(id, state, 'receipt', v);
    move(b.dataset.act, b.dataset.val);
  });
  window.addEventListener('hashchange', loadDesk);
  loadDesk();
})();
