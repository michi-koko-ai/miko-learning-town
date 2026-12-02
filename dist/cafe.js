(() => {
  const E = CafeEngine,
    h = MikoFlow.clean,
    app = document.getElementById('cafe');
  const keys = Object.keys(CafeBook),
    colors = ['rice', 'peach', 'sage', 'plum'];
  function get(k, def) {
    try {
      return JSON.parse(localStorage.getItem('miko-cafe-v1/' + k)) ?? def;
    } catch {
      return def;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem('miko-cafe-v1/' + k, JSON.stringify(v));
    } catch {}
  }
  const startState = {
    press: () => ({
      level: 0,
      order: ['shop', 'guest', 'rules', 'menu'],
      selected: '',
      clock: 'header',
      testedClock: false,
      clip: '',
      receipts: [],
      won: false,
    }),
    garden: () => ({ level: 0, chosen: '', walk: [], victim: null, won: false }),
    windows: () => ({
      level: 0,
      forks: [],
      served: false,
      split: false,
      rush: 0,
      queue: 14,
      inspected: false,
      receipts: [],
      won: false,
    }),
  };
  let mode = '',
    s,
    msg = '';
  const button = (op, value, label, extra = '') =>
    '<button type="button" data-do="' +
    op +
    '" data-value="' +
    h(value) +
    '" ' +
    extra +
    '>' +
    h(label) +
    '</button>';
  const chosen = (v) => 'aria-pressed="' + Boolean(v) + '"';
  const action = (op, label) => button(op, '', label, 'class="pour"');
  const note = (label, title, text) =>
    '<div class="cafe-order"><small>' +
    h(label) +
    '</small><h2>' +
    h(title) +
    '</h2><p>' +
    h(text) +
    '</p></div>';
  function tag(text, kind) {
    return '<span class="mochi ' + kind + '">' + h(text) + '</span>';
  }
  function kitchen() {
    app.innerHTML =
      '<section class="cafe-hero"><div><span class="kicker">Michi &amp; Koko’s tea shop</span><h1>Mochi Cache Café</h1><p>Two serving windows, a warm rice press and a line of hungry guests. How much work can a pair of cats share?</p><a class="bigbutton" href="#press">Take the first order</a></div></section><nav class="cafe-doors" aria-label="Café counters">' +
      '<a href="#shelf"><i class="bun-sign sage" aria-hidden="true"></i><span class="mini">Memory workshop</span><h2>The Two-Clip Tea Rail</h2><p>Serve the recipe, then decide whether to keep it.</p>' +
      (get('badge/shelf', false) ? '<b>Brass Recipe Clip earned ✓</b>' : '') + '</a>' +
      keys
        .map(
          (id, i) =>
            '<a href="#' +
            id +
            '"><i class="bun-sign ' +
            colors[i] +
            '" aria-hidden="true"></i><span class="mini">' +
            CafeBook[id].rank +
            '</span><h2>' +
            CafeBook[id].name +
            '</h2><p>' +
            CafeBook[id].topic +
            '</p>' +
            (get('badge/' + id, false) ? '<b>Apron pin earned ✓</b>' : '') +
            '</a>',
        )
        .join('') +
      '</nav>';
  }
  function journal() {
    const data = CafeBook[mode];
    return (
      '<aside class="cafe-journal"><h2><i class="cat koko" aria-hidden="true"></i>Koko’s recipe book</h2>' +
      MikoFlow.html({
        example: data.example,
        stages: data.steps.map(([label, detail]) => ({ label, detail })),
      }) +
      '<details><summary>How serving systems use this</summary><p>vLLM’s documented V1 cache indexes full blocks using earlier block identity and exact token IDs. SGLang’s RadixAttention indexes shared prefix paths. The two café counters illustrate these designs separately.</p><p>OpenAI documents cached-input accounting and model-specific eligibility. Anthropic documents automatic caching and explicit cache breakpoints. Provider rules vary by model and request settings. The café’s four-token block and queue timings are classroom fixtures.</p></details>' +
      '<details><summary>Read the sources</summary><ul>' +
      CafeSources.map(([title, url]) => '<li><a href="' + url + '">' + h(title) + '</a></li>').join(
        '',
      ) +
      '</ul></details></aside>'
    );
  }
  function totals(v) {
    return (
      '<div class="punch-tape"><span>Prompt tokens processed <b>' +
      v.prefill +
      ' / ' +
      v.cold +
      '</b></span><span>Prefix tokens reused <b>' +
      v.reused +
      '</b></span><span>Fresh output tokens <b>' +
      v.decode +
      '</b></span></div>'
    );
  }
  function guestView() {
    const clock = s.level === 0 ? 'off' : s.level === 1 ? s.clock : 'ticket';
    const guests = s.level === 2 ? ['pond', 'hill'] : ['pond', 'pond'];
    return E.press(s.order, clock, guests);
  }
  function trays(v) {
    return (
      '<div class="trays">' +
      v.trays
        .map(
          (rows, i) =>
            '<div class="order-tray"><b>' +
            ['First order · cold', 'Second order'][i] +
            '</b><div class="block-row">' +
            rows
              .map(
                (r, j) =>
                  '<div class="recipe-block ' +
                  (i && j * 4 < v.reused ? 'reused' : '') +
                  '"><span class="card-name">' +
                  h(E.names[r.key]) +
                  '</span><div>' +
                  r.tokens.map((t, k) => tag(t, colors[k])).join('') +
                  '</div><small>' +
                  (i ? (j * 4 < v.reused ? 'Reuse ✓' : 'Press fresh') : 'Press fresh') +
                  '</small></div>',
              )
              .join('') +
            '</div></div>',
        )
        .join('') +
      '</div>'
    );
  }
  function pressDesk() {
    const v = guestView();
    let html = '';
    if (s.level === 0) {
      html =
        note(
          'Order 1 of 3',
          'Stack the prompt cards',
          'Tap two cards to swap their positions in both orders. Serve two guests using at most 20 prompt-token computations. Keep all four fields.',
        ) +
        '<fieldset><legend>Order of the four cards</legend><div class="card-rack">' +
        s.order
          .map((k, i) => button('card', k, i + 1 + ' · ' + E.names[k], chosen(s.selected === k)))
          .join('') +
        '</div></fieldset>';
    } else if (s.level === 1) {
      html =
        note(
          'Order 2 of 3',
          'Keep the time on the ticket',
          'The shop needs a different time on each order. Press once with the time in the shop card. Then find a place for it that preserves twelve reusable tokens.',
        ) +
        '<fieldset><legend>Where to print the time</legend>' +
        button('clock', 'header', 'Shop card', chosen(s.clock === 'header')) +
        button('clock', 'ticket', 'Guest ticket', chosen(s.clock === 'ticket')) +
        '</fieldset>';
    } else {
      html =
        note(
          'Order 3 of 3',
          'A guest from another kitchen',
          'The second order now belongs to Hill Kitchen. Both kitchens have private menus. Choose the cache namespace rule that keeps their records separate.',
        ) +
        '<fieldset><legend>Cache namespace</legend>' +
        button('clip', 'one', 'One shared kitchen tag', chosen(s.clip === 'one')) +
        button(
          'clip',
          'separate',
          'A private tag for each kitchen',
          chosen(s.clip === 'separate'),
        ) +
        '</fieldset>';
    }
    return html + trays(v) + totals(v) + action('press', 'Press and serve');
  }
  const planted = () => (s.won ? [1, 2, 3] : [[0], [0, 1], [0, 1, 2], [0, 1, 2, 3]][s.level]);
  function treeView(ids, interactive = true) {
    const tree = E.garden(ids);
    function branches(es) {
      return (
        '<ul>' +
        es
          .map(
            (edge) =>
              '<li><div class="tea-edge">' +
              edge.words
                .map((word, i) => {
                  const path = [...edge.prior, ...edge.words.slice(0, i + 1)],
                    key = path.join('/');
                  const on =
                    s.level === 2 ? path.every((t, j) => s.walk[j] === t) : key === s.chosen;
                  return interactive
                    ? button('bead', key, word, chosen(on) + ' class="tea-bead"')
                    : tag(word, 'sage');
                })
                .join('<span class="twig" aria-hidden="true">─</span>') +
              '</div>' +
              (edge.children.length ? branches(edge.children) : '') +
              '</li>',
          )
          .join('') +
        '</ul>'
      );
    }
    return (
      '<div class="tea-garden" aria-label="Compressed recipe prefix tree">' +
      branches(tree.edges) +
      '</div><div class="punch-tape"><span>Separate orders <b>' +
      tree.unshared +
      ' token entries</b></span><span>Shared tree <b>' +
      tree.entries +
      ' token entries</b></span></div>'
    );
  }
  function newOrder(id) {
    return (
      '<p class="new-order"><b>New recipe</b> ' +
      E.orders[id].map((t, i) => tag(t, colors[i % 4])).join(' ') +
      '</p>'
    );
  }
  function gardenDesk() {
    const ids = planted();
    if (s.level < 2)
      return (
        note(
          'Planting ' + (s.level + 1) + ' of 2',
          s.level === 0 ? 'Grow a peach tea branch' : 'Make room for berry cake',
          'Select the last shared token on the planted recipe path, then graft the new recipe. A compressed edge can split between any two beads.',
        ) +
        newOrder(s.level + 1) +
        treeView(ids) +
        action('plant', 'Graft this recipe')
      );
    if (s.level === 2)
      return (
        note(
          'A fourth recipe',
          'Walk to the first mismatch',
          'Starting at the root, tap each matching bead in order. When the next flavor differs, graft the remaining suffix.',
        ) +
        newOrder(3) +
        treeView(ids) +
        '<p class="garden-count">Shared walk · ' +
        s.walk.length +
        ' token' +
        (s.walk.length === 1 ? '' : 's') +
        '</p>' +
        button('rewind', '', 'Back one bead') +
        action('plant', 'Graft the remaining suffix')
      );
    return (
      note(
        'Space for eight token entries',
        'Prune a cool branch',
        'The new order brought the tree to ten token entries. Clear the least recently touched eligible leaf. Berry cake is still brewing and holds a pin.',
      ) +
      treeView(ids, false) +
      '<fieldset><legend>Last touch · larger numbers are newer</legend>' +
      ids
        .map((i) =>
          button(
            'leaf',
            i,
            ['Mint warm', 'Peach iced', 'Berry cake', 'Peach tart'][i] +
              ' · ' +
              (i + 1) +
              (i === 2 ? ' · pinned' : ''),
            chosen(s.victim === i),
          ),
        )
        .join('') +
      '</fieldset>' +
      action('prune', 'Prune the selected leaf')
    );
  }
  function pageBoard(m, canSplit = false) {
    return (
      '<div class="page-board"><div class="page-tables">' +
      Object.entries(m.tables)
        .map(
          ([owner, table]) =>
            '<div><b>' +
            owner +
            '</b> ' +
            table.map((id, i) => '<span>L' + i + ' → P' + id + '</span>').join(' ') +
            '</div>',
        )
        .join('') +
      '</div><mochi-rack data-board="' +
      h(JSON.stringify(m)) +
      '"' +
      (canSplit ? ' data-split' : '') +
      '></mochi-rack><div class="physical-pages">' +
      m.pages
        .map((words, id) => {
          const refs = E.references(m, id);
          const content =
            '<b>P' +
            id +
            ' · ' +
            refs +
            ' owner' +
            (refs === 1 ? '' : 's') +
            '</b><span>' +
            Array.from({ length: 4 }, (_, i) =>
              tag(
                words[i] || '·',
                words[i] === 'plum'
                  ? 'plum'
                  : words[i] === 'mint'
                    ? 'sage'
                    : words[i]
                      ? colors[i]
                      : 'empty',
              ),
            ).join('') +
            '</span>';
          return canSplit
            ? '<button type="button" data-do="split" data-value="' +
                id +
                '" aria-label="Give Koko a private copy of P' +
                id +
                '">' +
                content +
                '</button>'
            : '<div>' + content + '</div>';
        })
        .join('') +
      '</div></div>'
    );
  }
  function windowsDesk() {
    if (s.level === 0) {
      const m = E.fullBoard(s.forks, s.served),
        who = s.forks.length === 0 ? 'Koko' : 'Pip';
      return (
        note(
          'The morning batch',
          'Fork three samples',
          'Michi has an eight-token prompt. Add Koko and Pip, then append three fresh flavor tokens per sample. Fit all three orders into five physical pages.',
        ) +
        pageBoard(m) +
        (s.forks.length < 2
          ? '<fieldset><legend>Add ' +
            who +
            '’s sample</legend>' +
            button('fork', 'copy', 'Copy both prompt pages') +
            button('fork', 'share', 'Share both prompt pages') +
            '</fieldset>'
          : '') +
        (s.served
          ? '<p class="page-result">' +
            m.pages.length +
            ' physical pages · ' +
            (4 * m.pages.length - m.pages.flat().length) +
            ' unused slots</p>'
          : '') +
        (s.forks.length ? button('resetfork', '', 'Clear batch') : '') +
        (s.forks.length === 2
          ? action('batch', s.served ? 'Deliver this batch' : 'Append the three flavors')
          : '')
      );
    }
    if (s.level === 1)
      return (
        note(
          'One partially filled page',
          'Let Koko add mint',
          'These two samples fork from a six-token prompt. Tap the shared page that Koko must privately copy before writing mint. Michi will write plum at the same logical position.',
        ) +
        pageBoard(E.partialBoard(s.split), !s.split) +
        (s.split ? action('page-done', 'Deliver the two flavors') : '')
      );
    return routing();
  }
  const rushTitles = [
    'Which window is faster?',
    'Balance the two queues',
    'The warm queue grows',
    'The rack changed overnight',
  ];
  function routing() {
    const r = s.rush,
      known = r !== 3 || s.inspected,
      actual = E.route(s.queue, r !== 3),
      view = E.route(s.queue, known ? r !== 3 : true);
    const story = [
      'Michi has a resident prefix and a 14 ms queue. Koko can start a cold order now. Send this guest to the faster window.',
      'Adjust Michi’s queue until her prefill advantage exactly pays for the wait. Mark the tie.',
      'Michi now has a 25 ms queue. The guest wants the earliest finish.',
      'The routing board advertises a warm prefix. Check the worker’s physical rack before dispatching.',
    ][r];
    const windowTile = (w, name, cat, caption) =>
      '<article class="serving-window"><i class="cat ' +
      cat +
      '" aria-hidden="true"></i><h3>' +
      name +
      '</h3><span>' +
      caption +
      '</span><div class="ribbon" aria-label="Queue plus prefill plus decode">' +
      ['queue', 'prefill', 'decode']
        .map((k) => '<i class="' + k + '" style="width:' + (w[k] / 64) * 100 + '%"></i>')
        .join('') +
      '</div><p>' +
      w.queue +
      ' wait + ' +
      w.prefill +
      ' prefill + ' +
      w.decode +
      ' decode</p><b>' +
      w.total +
      ' ms</b></article>';
    return (
      note('Delivery ' + (r + 1) + ' of 4', rushTitles[r], story) +
      (r === 1
        ? '<label class="queue-slider">Michi’s queue <b id="queue-read">' +
          s.queue +
          ' ms</b><input id="queue" type="range" min="0" max="32" step="1" value="' +
          s.queue +
          '"></label>'
        : '') +
      '<div id="window-board" class="window-board">' +
      windowTile(
        view.warm,
        'Michi',
        'michi',
        r === 3
          ? s.inspected
            ? 'Worker rack · evicted'
            : 'Router estimate · warm'
          : 'Worker rack · warm',
      ) +
      windowTile(actual.other, 'Koko', 'koko', 'Worker rack · cold') +
      '</div>' +
      (r === 3 ? button('inspect', '', 'Inspect Michi’s rack') : '') +
      '<fieldset><legend>Dispatch this guest</legend>' +
      button('dispatch', 'warm', 'Michi’s window') +
      button('dispatch', 'tie', 'Either · tie') +
      button('dispatch', 'other', 'Koko’s window') +
      '</fieldset>'
    );
  }
  const next = { press: 'garden', garden: 'windows', windows: '' };
  function finishView() {
    const out = {
      press:
        'Two cold orders needed 32 prompt tokens. You reused twelve, then served two private kitchens in separate cache namespaces.',
      garden:
        'Three recipes first occupied nine shared token entries. After the fourth recipe and one eviction, eight entries remain. A returning mint guest reuses three tokens.',
      windows:
        'You served three samples in five pages, split just the writable tail, and dispatched four guests using measured queue and cache state.',
    };
    return (
      note('Apron pin earned', CafeBook[mode].name, out[mode]) +
      (mode === 'garden'
        ? treeView(planted(), false)
        : mode === 'windows'
          ? pageBoard(E.partialBoard(true)) + action('export', 'Download the café shift ledger')
          : totals(s.receipts[0])) +
      '<div class="cafe-next">' +
      button('replay', '', 'Replay this counter') +
      '<a href="' +
      (next[mode] ? '#' + next[mode] : 'field-note-19.html') +
      '">' +
      (next[mode] ? 'Visit ' + h(CafeBook[next[mode]].name) : 'Read the café field letter') +
      ' →</a></div>'
    );
  }
  function paint(focus) {
    const bench = document.getElementById('bench');
    bench.innerHTML =
      (s.won
        ? finishView()
        : mode === 'press'
          ? pressDesk()
          : mode === 'garden'
            ? gardenDesk()
            : windowsDesk()) +
      '<p class="barista" role="status">' +
      h(
        msg ||
          (s.won
            ? 'Your apron pin is saved on this device.'
            : 'Michi is ready for your next move.'),
      ) +
      '</p>';
    if (focus) bench.querySelector(focus)?.focus({ preventScroll: true });
  }
  function win() {
    s.won = true;
    save('badge/' + mode, true);
    msg = 'Apron pin earned. Your passport is updated.';
  }
  function playPress(op, v) {
    if (op === 'card') {
      if (s.selected && s.selected !== v) {
        const a = s.order.indexOf(s.selected),
          b = s.order.indexOf(v);
        [s.order[a], s.order[b]] = [s.order[b], s.order[a]];
        s.selected = '';
        msg = 'Both trays now use the new card order.';
      } else {
        s.selected = s.selected === v ? '' : v;
        msg = s.selected ? 'Now tap its swap partner.' : 'Selection cleared.';
      }
      return;
    }
    if (op === 'clock') {
      s.clock = v;
      return;
    }
    if (op === 'clip') {
      s.clip = v;
      return;
    }
    if (op !== 'press') return;
    const receipt = guestView();
    if (s.level === 0 && receipt.reused !== 12) {
      msg = 'The changing guest ticket ends the reusable prefix. Move it behind the stable cards.';
      return;
    }
    if (s.level === 1 && s.clock === 'header') {
      s.testedClock = true;
      msg =
        'The first block changed. All later blocks need fresh prefill, even where their words match.';
      return;
    }
    if (s.level === 1 && !s.testedClock) {
      msg = 'First run the header clock to see where reuse stops.';
      return;
    }
    if (s.level === 2 && s.clip !== 'separate') {
      msg =
        'These kitchens are separate trust groups. Give each its own cache namespace before serving.';
      return;
    }
    s.receipts.push({
      prefill: receipt.prefill,
      cold: receipt.cold,
      reused: receipt.reused,
      decode: receipt.decode,
    });
    if (s.level === 2) win();
    else {
      s.level++;
      s.selected = '';
      msg = 'Order delivered. The next guest is at the counter.';
    }
  }
  function playGarden(op, v) {
    const ids = planted();
    if (op === 'bead') {
      if (s.level < 2) {
        s.chosen = v;
        return;
      }
      if (s.level !== 2) return;
      const path = v.split('/'),
        query = E.orders[3];
      if (path.length !== s.walk.length + 1 || path.some((t, i) => query[i] !== t)) {
        msg =
          'Follow the new recipe one token at a time from the root. The walk ends at the first mismatch.';
        return;
      }
      s.walk = path;
      return;
    }
    if (op === 'rewind') {
      s.walk.pop();
      return;
    }
    if (op === 'plant') {
      const id = s.level + 1,
        n = E.longest(ids, E.orders[id]);
      if (s.level < 2 && s.chosen !== E.orders[id].slice(0, n).join('/')) {
        msg =
          'Find the longest matching prefix. Compare the incoming recipe with every planted path.';
        return;
      }
      if (s.level === 2 && s.walk.length !== n) {
        msg = 'There are still matching beads before the new suffix.';
        return;
      }
      s.level++;
      s.chosen = '';
      msg = 'New branch grafted. The shared token entries appear once in the garden.';
      return;
    }
    if (op === 'leaf') {
      s.victim = Number(v);
      return;
    }
    if (op === 'prune') {
      if (s.victim === 2) {
        msg = 'Berry cake is pinned by an active brew. Leave its path in the garden.';
        return;
      }
      if (s.victim !== E.oldest(ids, [1, 2, 3, 4], [2])) {
        msg = 'Compare the last-touch numbers on the unpinned leaves.';
        return;
      }
      win();
    }
  }
  function playWindows(op, v) {
    if (op === 'fork' && s.forks.length < 2) {
      s.forks.push(v);
      return;
    }
    if (op === 'resetfork') {
      s.forks = [];
      s.served = false;
      return;
    }
    if (op === 'batch') {
      if (!s.served) {
        s.served = true;
        msg = 'Three samples appended three private tokens each. Count the physical pages.';
        return;
      }
      if (E.fullBoard(s.forks, true).pages.length !== 5) {
        msg =
          'Extra prompt copies used the page budget. Clear the batch and share the immutable pages.';
        return;
      }
      s.level++;
      return;
    }
    if (op === 'split') {
      if (Number(v) !== 1) {
        msg =
          'P0 is full and both samples still read the same four tokens. Find the partially filled shared tail.';
        return;
      }
      s.split = true;
      msg = 'Koko copied the two-token tail into P2. Michi kept P1. Their next flavors now differ.';
      return;
    }
    if (op === 'page-done') {
      s.level++;
      return;
    }
    if (op === 'inspect') {
      s.inspected = true;
      msg = 'The worker evicted the prefix. Michi must compute the full cold prefill.';
      return;
    }
    if (op === 'dispatch') {
      if (s.rush === 3 && !s.inspected) {
        msg = 'The estimate may be stale. Inspect the worker rack.';
        return;
      }
      const r = E.route(s.queue, s.rush !== 3);
      if ((s.rush === 1 && r.fastest !== 'tie') || v !== r.fastest) {
        msg =
          'Add wait, prefill and decode for each window.' +
          (s.rush === 1 ? ' Slide the queue to the crossover.' : ' Choose the faster finish.');
        return;
      }
      s.receipts.push({ queue: s.queue, resident: s.rush !== 3, choice: v, ...r });
      if (s.rush === 3) {
        win();
        return;
      }
      s.rush++;
      s.queue = [14, 0, 25, 6][s.rush];
      msg = 'Guest served. A new order has reached the counter.';
      return;
    }
    if (op === 'export' && s.won) {
      const data = {
        fixture: 'mochi-cache-cafe-v1',
        pageSize: 4,
        full: E.fullBoard(s.forks, true),
        partial: E.partialBoard(true),
        deliveries: s.receipts,
      };
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mochi-cache-shift.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      msg = 'Saved your page tables and four dispatch receipts.';
    }
  }
  let closeCounter;
  function start() {
    closeCounter?.();
    closeCounter = undefined;
    mode = location.hash.slice(1);
    if (mode === 'shelf') {
      document.title = 'The Two-Clip Tea Rail · Mochi Cache Café';
      app.innerHTML = '<p role="status">Opening the recipe counter…</p>';
      import('./recipe-counter.mjs').then(({openCounter}) => {
        if (mode !== 'shelf') return;
        closeCounter?.();
        closeCounter = openCounter(app);
      }).catch(() => {
        if (mode !== 'shelf') return;
        app.innerHTML = '<p>The recipe counter could not load. <button id="retry-shelf">Reopen the counter</button></p>';
        document.getElementById('retry-shelf').addEventListener('click', () => location.reload(), {once:true});
      });
      return;
    }
    if (!keys.includes(mode)) {
      document.title = 'Mochi Cache Café · Miko Town';
      kitchen();
      return;
    }
    s = get('shift/' + mode, startState[mode]());
    msg = '';
    const b = CafeBook[mode];
    document.title = b.name + ' · Miko Town';
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">Mochi Cache Café · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div><a href="cafe.html">Café</a></div><div class="cafe-grid"><section id="bench" aria-label="' +
      b.name +
      '"></section>' +
      journal() +
      '</div>';
    paint();
    window.scrollTo(0, 0);
  }
  app.addEventListener('input', (e) => {
    if (e.target.id !== 'queue') return;
    s.queue = Number(e.target.value);
    save('shift/' + mode, s);
    document.getElementById('queue-read').textContent = s.queue + ' ms';
    const t = document.createElement('template');
    t.innerHTML = routing();
    document
      .getElementById('window-board')
      .replaceChildren(...t.content.querySelector('#window-board').childNodes);
  });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-do]');
    if (!b) return;
    const { do: op, value: v } = b.dataset;
    msg = '';
    if (op === 'replay') s = startState[mode]();
    else if (mode === 'press') playPress(op, v);
    else if (mode === 'garden') playGarden(op, v);
    else playWindows(op, v);
    save('shift/' + mode, s);
    paint('[data-do="' + op + '"][data-value="' + v + '"]');
  });
  window.addEventListener('hashchange', start);
  start();
})();
