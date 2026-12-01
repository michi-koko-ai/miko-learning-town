(() => {
  const T = HanamiTrip,
    L = HanamiLedgers,
    D = HanamiLesson,
    id = (k) => document.getElementById(k);
  const esc = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const key = 'miko-hanami-v1/';
  function read(k) {
    try {
      return JSON.parse(localStorage.getItem(key + k));
    } catch {
      return null;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(key + k, JSON.stringify(v));
    } catch {}
  }
  let s = T.replay(read('moves'));
  const places = { bento: [28, 60], cart: [48, 94], ferry: [78, 59] };
  const routes = {
    'bento-cart': [
      [22, 69],
      [27, 86],
      [39, 94],
    ],
    'cart-ferry': [
      [61, 93],
      [71, 83],
      [75, 71],
    ],
    'bento-ferry': [
      [37, 53],
      [47, 47],
      [56, 48],
      [67, 55],
    ],
  };
  const actionNames = {
    plan: 'Record release instructions',
    reserve: 'Send the two-item reservation',
    finish: 'Check receipts and close the order',
    unknown: 'Keep the outcome unknown',
    cancel: 'Begin the picnic cancellation',
    release: 'Release the picnic order by ID',
    retry: 'Retry the same release',
    deliver: 'Deliver the delayed hold',
  };
  const explain = {
    release_registered:
      'The coordinator recorded a release instruction before contacting the shop.',
    held: 'The shop held two items and returned its receipt.',
    sold_out: 'Only one seat is available. The two-seat reservation failed.',
    timeout: 'The coordinator saw a timeout. It has no receipt for this attempt.',
    outcome_unknown:
      'A timeout can follow a committed hold or a message that never arrived. Koko has decided to go home.',
    cancelling:
      'The cancellation is now in the journal. Each registered shop must reply to its release.',
    cancelled_before_arrival:
      'This shop found no matching hold and recorded the cancellation for this order ID.',
    released: 'The shop released only the matching picnic order and returned a receipt.',
    already_released:
      'The first release took effect. The retry recovered its receipt and released nothing else.',
    order_closed: 'The cancellation record blocked the delayed hold. No lunch was taken.',
    booked: 'Both shops confirmed the order for two.',
    cancelled: 'All registered releases have replies. The picnic is now cancelled.',
  };
  const cmd = (k, label, secondary = false) =>
    '<button type="button" data-cmd="' +
    k +
    '" ' +
    (secondary ? 'class="alternate"' : '') +
    '>' +
    label +
    '</button>';
  function position(from) {
    const crew = document.querySelector('.crew'),
      p = places[s.at];
    let points = from && routes[from + '-' + s.at];
    if (!points && from) {
      const r = routes[s.at + '-' + from];
      if (r) points = [...r].reverse();
    }
    crew.getAnimations?.().forEach((a) => a.cancel());
    crew.style.left = p[0] + '%';
    crew.style.top = p[1] + '%';
    if (points && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      crew.animate(
        [places[from], ...points, p].map(([x, y]) => ({ left: x + '%', top: y + '%' })),
        { duration: 550, easing: 'ease-in-out' },
      );
    }
    id('location').textContent = 'Michi and Koko · ' + T.names[s.at];
    document
      .querySelectorAll('[data-walk]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.walk === s.at)));
  }
  function shopCard(k, hidden) {
    const shop = s.world.shops[k];
    if (hidden && k === 'bento')
      return '<article><h3>Bento kitchen</h3><p>The delivery slip is wet. The coordinator has no reply from the kitchen.</p></article>';
    return (
      '<article><h3>' +
      T.names[k] +
      '</h3><p><b>' +
      L.occupied(shop) +
      ' / ' +
      shop.capacity +
      ' held</b></p><ul>' +
      (Object.entries(shop.orders)
        .map(
          ([name, r]) =>
            '<li>' +
            esc(name === 'fig' ? 'Fig’s own order' : name) +
            ' · ' +
            r.qty +
            ' · ' +
            (r.state === 'held' ? 'held' : 'closed') +
            '</li>',
        )
        .join('') || '<li>No orders recorded</li>') +
      '</ul></article>'
    );
  }
  function journal() {
    const j = s.world.journal,
      format = (xs) => xs.map((k) => (k === 'bento' ? 'kitchen' : 'ferry')).join(', ') || 'none';
    id('journal').innerHTML =
      '<b>Koko’s coordinator journal</b><p>Release registered · ' +
      format(j.planned) +
      '</p><p>Hold confirmed · ' +
      format(j.confirmed) +
      '</p><p>Release confirmed · ' +
      format(j.undone) +
      '</p><p>Order · ' +
      (j.outcome || 'in progress') +
      '</p>';
  }
  function summary() {
    const x = s.summaries.at(-1),
      occupied = L.occupied(x.shops.bento);
    if (s.day === 0)
      return 'Both reservations were confirmed. Koko can promise the guests two lunches and two seats.';
    if (s.day === 1)
      return (
        'The picnic was cancelled. The kitchen still holds ' +
        occupied +
        ' lunch for Fig, whose separate order arrived after Koko’s hold.'
      );
    return (
      (s.day === 2
        ? 'The reserve reached the kitchen before the forward reply was lost.'
        : 'The reserve was still in flight when the kitchen recorded the cancellation.') +
      ' The coordinator saw a timeout in both rain shifts. Fig kept her lunch.'
    );
  }
  function panel() {
    const task = T.tasks[s.phase],
      buttons = id('buttons');
    id('chapter').textContent =
      s.phase === 'won'
        ? 'Market closed · Four journeys complete'
        : (s.day < 2
            ? 'Route ' + (s.day + 1) + ' of 3'
            : 'Route 3 of 3 · Rain shift ' + (s.day - 1) + '/2') +
          ' · ' +
          T.days[s.day];
    if (s.phase === 'won') {
      id('task').textContent = 'Sakura Picnic Pass earned';
      id('instruction').textContent =
        'You booked a complete trip and recovered three incomplete ones. Compare the kitchen and ferry outcomes in your exported ledger.';
      buttons.innerHTML =
        cmd('export', 'Save my four trip records') + cmd('restart', 'Play the market again', true);
    } else if (s.phase === 'summary') {
      id('task').textContent = s.day === 0 ? 'The picnic is booked' : 'Cancellation confirmed';
      id('instruction').textContent = summary();
      buttons.innerHTML = cmd(
        'next',
        s.day === 3 ? 'Collect the Sakura Picnic Pass' : 'Open the next picnic order',
      );
    } else {
      const [place, title, instructions, action] = task;
      id('task').textContent = title;
      id('instruction').textContent = instructions;
      if (s.at !== place)
        buttons.innerHTML = cmd('travel', 'Travel to the ' + T.names[place].toLowerCase() + ' →');
      else {
        let options = cmd(action, actionNames[action]);
        if (s.phase === 'diagnose')
          options =
            cmd('assume', 'Assume the kitchen did nothing', true) +
            options +
            cmd('guess', 'Assume two lunches were held', true);
        if (s.phase === 'undoB' && s.day === 1)
          options =
            cmd('fig', 'Try the fig · 1 lunch slip', true) +
            cmd('release', 'Release picnic-bento · 2 lunches') +
            cmd('snapshot', 'Preview restoring the whole kitchen', true);
        if (s.phase === 'retry')
          options += cmd('early', 'Try closing without the release reply', true);
        buttons.innerHTML = options;
      }
    }
    const hidden = s.day >= 2 && ['diagnose', 'stop', 'undoB', 'retry'].includes(s.phase);
    id('witness').textContent = hidden
      ? 'The rain obscures the kitchen ledger. The journal above still shows everything the coordinator has observed.'
      : 'These local shop records show the actual effects. A missing reply can leave the coordinator with a different view.';
    id('records').innerHTML = shopCard('bento', hidden) + shopCard('ferry', hidden);
    journal();
  }
  function draw(text, from = null, focus = false) {
    position(from);
    panel();
    id('message').textContent = text ?? (s.last ? explain[s.last.status] : '');
    if (focus) id('task').focus({ preventScroll: true });
  }
  function walk(k, focus = false) {
    const from = s.at;
    if (!T.apply(s, 'walk', k)) return;
    save('moves', s.moves);
    draw('Arrived at the ' + T.names[k].toLowerCase() + '.', from, focus);
  }
  id('market').addEventListener('click', (e) => {
    const b = e.target.closest('[data-walk]');
    if (b) walk(b.dataset.walk);
  });
  id('market').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const i = T.stops.indexOf(s.at),
      to = T.stops[Math.max(0, Math.min(2, i + (e.key === 'ArrowRight' ? 1 : -1)))];
    walk(to);
    id('market')
      .querySelector('[data-walk="' + to + '"]')
      .focus({ preventScroll: true });
  });
  id('buttons').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cmd]');
    if (!b) return;
    const a = b.dataset.cmd;
    if (a === 'travel') {
      walk(T.tasks[s.phase][0], true);
      return;
    }
    if (a === 'export') {
      const u = URL.createObjectURL(
          new Blob(
            [
              JSON.stringify(
                { game: 'Hanami Picnic Cart', moves: s.moves, trips: s.summaries },
                null,
                2,
              ),
            ],
            { type: 'application/json' },
          ),
        ),
        link = document.createElement('a');
      link.href = u;
      link.download = 'hanami-picnic-ledger.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
      return;
    }
    if (a === 'restart') {
      s = T.begin();
      save('moves', []);
      draw('A fresh picnic order is waiting.', null, true);
      return;
    }
    if (a === 'fig') {
      const preview = structuredClone(s.world.shops.bento);
      L.change(preview, 'fig', 1, 'release');
      id('message').textContent =
        'Preview: ' +
        L.occupied(preview) +
        ' lunches would still be held for Koko, and Fig would lose hers. Try the order ID on Koko’s slip.';
      return;
    }
    if (['assume', 'guess', 'snapshot', 'early'].includes(a)) {
      id('message').textContent = {
        assume:
          'A reply can disappear after the kitchen commits. The coordinator cannot conclude nothing happened.',
        guess:
          'The reserve message itself could still be on the bridge. A timeout gives no proof of a hold.',
        snapshot:
          'Before Koko’s hold the kitchen had zero reservations. Restoring that snapshot would also erase Fig’s later lunch. Use Koko’s order ID.',
        early:
          'The release still lacks a reply. Keep the cancellation pending until the kitchen confirms it.',
      }[a];
      return;
    }
    if (!T.apply(s, a)) return;
    save('moves', s.moves);
    if (s.phase === 'won') save('stamp/cart', true);
    draw(a === 'next' ? '' : explain[s.last.status], null, true);
  });
  id('reading').innerHTML = D.sources
    .map(
      (x) => '<li>' + esc(x.uses) + ' <a href="' + esc(x.url) + '">' + esc(x.title) + '</a></li>',
    )
    .join('');
  id('picnic-flow').innerHTML = MikoFlow.html({
    example: D.example,
    stages: [
      {
        label: 'Record release',
        detail:
          'Before contacting each participant, record the stable order ID and the action that can release that order.',
      },
      {
        label: 'Book each shop',
        detail:
          'The kitchen commits its own lunch hold. The ferry then reports that it has only one seat for two guests.',
      },
      {
        label: 'Compensate',
        detail:
          'Close the ferry request, then release just the matching lunch hold. Fig’s independent order survives.',
      },
      {
        label: 'Confirm',
        detail:
          'If a cleanup reply is lost, retry the same release and wait for its receipt before reporting cancellation.',
      },
    ],
  });
  draw();
})();
