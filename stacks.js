(() => {
  const app = document.getElementById('app'),
    E = StackEngine,
    book = StackBook,
    sets = { find: StackCases, fuse: StackRibbons, judge: StackJudgments },
    esc = MikoFlow.clean;
  const prefix = 'miko-stacks-v1/',
    stash = new Map();
  function read(k) {
    try {
      const v = localStorage.getItem(prefix + k);
      if (v !== null) return JSON.parse(v);
    } catch {}
    return stash.get(k);
  }
  function put(k, v) {
    stash.set(k, v);
    try {
      localStorage.setItem(prefix + k, JSON.stringify(v));
    } catch {}
  }
  let id = '',
    n = 0,
    c,
    s,
    key;
  const fresh = () => ({ phase: 'start', picks: {}, order: [], wide: false, done: false, msg: '' });
  const btn = (a, v, t, pressed = false) =>
    '<button data-action="' +
    a +
    '" data-value="' +
    esc(v) +
    '" aria-pressed="' +
    pressed +
    '">' +
    esc(t) +
    '</button>';
  const chips = (a, options, val) =>
    '<div class="chips">' + options.map(([v, t]) => btn(a, v, t, v === val)).join('') + '</div>';
  function shelf() {
    app.innerHTML =
      '<section class="shelf-hero"><div><span class="mini">An annex of the Teacup Library</span><h1>The Hidden Stacks</h1><p>Find the right memory in a shelf full of nearly right notes.</p><a class="bigbutton" href="#find/1">Meet the catalogs</a></div></section><div class="shelf-rooms">' +
      Object.entries(book)
        .map(
          ([k, b]) =>
            '<article><span class="mini">' +
            b.rank +
            '</span><h2>' +
            b.name +
            '</h2><p>' +
            b.topic +
            '</p>' +
            sets[k]
              .map(
                (x, i) =>
                  '<a href="#' +
                  k +
                  '/' +
                  (i + 1) +
                  '">' +
                  (read('done/' + k + '/' + (i + 1)) ? '★ ' : '') +
                  x.name +
                  '</a>',
              )
              .join('') +
            '</article>',
        )
        .join('') +
      '</div>';
  }
  function ticket() {
    return (
      '<div class="guest-ticket"><img src="assets/paw.png" alt=""><div><small>Guest request</small><strong>' +
      esc(c.guest || c.name) +
      '</strong></div></div>'
    );
  }
  function find() {
    const options = c.docs.map((d) => [d[0], d[0]]).sort();
    return (
      ticket() +
      '<p>Index tokens <b>' +
      c.tokens.join(' · ') +
      '</b> &nbsp; Query vector <b>[' +
      c.vector.join(', ') +
      ']</b></p><div class="catalog-cards">' +
      [...c.docs]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(
          ([k, title, txt, toks, vec]) =>
            '<article><strong>' +
            k +
            ' · ' +
            esc(title) +
            '</strong><p>' +
            esc(txt) +
            '</p><small>' +
            esc(toks.join(' · ')) +
            ' &nbsp; [' +
            vec.join(', ') +
            ']</small></article>',
        )
        .join('') +
      '</div>' +
      [
        ['word', 'Highest token overlap'],
        ['vec', 'Highest dot product'],
        ['cite', 'Note to cite'],
      ]
        .map(
          ([k, t]) =>
            '<div class="vote-row"><b>' + t + '</b>' + chips(k, options, s.picks[k]) + '</div>',
        )
        .join('') +
      btn('check', '', 'Deliver the note')
    );
  }
  function lane(name, arr) {
    return (
      '<div class="ribbon-lane"><strong>' +
      name +
      '</strong>' +
      arr.map((v, i) => '<span><small>' + (i + 1) + '</small> ' + v + '</span>').join('') +
      '</div>'
    );
  }
  function orderTray(options, max) {
    return (
      '<p>Tap a note to add it to the next slot. Tap an occupied slot to remove it.</p><div class="slips">' +
      options.map((k) => btn('pick', k, k, s.order.includes(k))).join('') +
      '</div><div class="ordered">' +
      Array.from({ length: max }, (_, i) =>
        s.order[i]
          ? btn('remove', s.order[i], i + 1 + ' · ' + s.order[i])
          : '<span>' + (i + 1) + ' · empty</span>',
      ).join('') +
      '</div>'
    );
  }
  function fuse() {
    const data = E.fusion(c);
    return (
      '<h2>Weave three ranked notes</h2>' +
      lane('Word catalog', c.left) +
      lane('Vector catalog', c.right) +
      '<p>Smoothing constant <b>' +
      c.constant +
      '</b>. Add 1 / (' +
      c.constant +
      ' + rank) for each list containing the note. Rank begins at 1. Break exact ties alphabetically.</p>' +
      '<details><summary>Open the vote ledger</summary>' +
      [...data]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map(
          (v) =>
            '<p><b>' +
            v.id +
            '</b> · ' +
            v.ranks.map((r) => (r ? '1/' + (c.constant + r) : '0')).join(' + ') +
            '</p>',
        )
        .join('') +
      '</details>' +
      orderTray(data.map((v) => v.id).sort(), 3) +
      btn('check', '', 'Bind this order')
    );
  }
  function metricForm(order) {
    const possible = [...new Set([0, 1, 2].map((k) => E.fractionText(k, c.relevant.length)))];
    return (
      '<div class="metric-form"><p>Reader results in order <b>' +
      order.join(' → ') +
      '</b>. The full archive contains <b>' +
      c.relevant.length +
      ' relevant notes</b>.</p><div class="vote-row"><b>Recall@2</b>' +
      chips(
        'recall',
        possible.map((v) => [v, v]),
        s.picks.recall,
      ) +
      '</div><div class="vote-row"><b>Reciprocal rank@2</b>' +
      chips(
        'rr',
        ['0', '1/2', '1'].map((v) => [v, v]),
        s.picks.rr,
      ) +
      '</div>' +
      btn('check', '', 'Check the measures') +
      '</div>'
    );
  }
  function judge() {
    const pool = s.wide ? c.candidates : c.candidates.slice(0, 2);
    const notes =
      '<div class="catalog-cards">' +
      pool
        .map(
          (k) => '<article><strong>Note ' + k + '</strong><p>' + esc(c.notes[k]) + '</p></article>',
        )
        .join('') +
      '</div>';
    if (s.phase === 'widen')
      return (
        ticket() +
        notes +
        '<p>Your baseline is recorded. The reranker can only reorder these two notes.</p>' +
        btn('widen', '', 'Open the deeper shelf')
      );
    if (s.phase === 'rank')
      return (
        ticket() +
        notes +
        '<h2>Rerank the candidate cart</h2>' +
        orderTray(pool, 2) +
        btn('check', '', 'Send the top two')
      );
    return (
      ticket() +
      notes +
      '<h2>' +
      (s.wide ? 'Measure your reranked cart' : 'Measure the narrow cart') +
      '</h2>' +
      metricForm(s.wide ? s.order : pool)
    );
  }
  function next() {
    if (n === 0) return '#' + id + '/2';
    const k = Object.keys(book);
    return k.indexOf(id) < 2 ? '#' + k[k.indexOf(id) + 1] + '/1' : '#library';
  }
  function result() {
    const metrics =
      id === 'judge'
        ? '<p>Starting cart · ' + s.baseline + '. Final cart · ' + s.final + '.</p>'
        : '';
    return (
      '<span class="mini">Bookplate earned</span><h2>' +
      esc(c.name) +
      ' complete</h2><p>' +
      esc(s.msg) +
      '</p>' +
      metrics +
      '<a class="bigbutton" href="' +
      next() +
      '">Continue the journey</a>'
    );
  }
  function paint(focus) {
    const pane = document.getElementById('game');
    pane.innerHTML =
      (s.done ? result() : { find, fuse, judge }[id]()) +
      '<div class="feedback">' +
      esc(s.done ? 'Stamped in your town passport.' : s.msg || book[id].goal) +
      '</div><div class="desk-foot">' +
      btn('reset', '', 'Replay this case') +
      '<a href="#library">All six shifts</a></div>';
    if (focus) pane.querySelector(focus)?.focus({ preventScroll: true });
  }
  function load() {
    const burrow = new URL('shiori.html', location.href);
    burrow.search = location.search;
    burrow.searchParams.set('from', 'stacks');
    burrow.searchParams.set('room', location.hash.slice(1));
    document.getElementById('burrow-steps').href = burrow.href;
    const [k, v] = location.hash.slice(1).split('/');
    if (!Object.hasOwn(book, k)) {
      id = '';
      shelf();
      document.title = 'The Hidden Stacks · Miko Town';
      window.scrollTo(0, 0);
      return;
    }
    id = k;
    n = v === '2' ? 1 : 0;
    c = sets[k][n];
    key = id + '/' + (n + 1);
    const prev = read('case/' + key);
    s = prev?.picks && Array.isArray(prev.order) ? prev : fresh();
    const b = book[id];
    document.title = c.name + ' · The Hidden Stacks';
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">' +
      b.rank +
      ' · The Hidden Stacks</span><h1>' +
      b.name +
      '</h1><p>Shift ' +
      (n + 1) +
      ' · ' +
      c.name +
      '</p></div><a class="head-link" href="#library">Library</a></div><div class="stacks-grid"><section class="desk" id="game"></section><aside class="notebook"><span class="mini">Michi’s reading lamp</span><h2>A worked example</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.stages.map(([label, detail]) => ({ label, detail })),
      }) +
      '<ul>' +
      b.refs
        .map(
          ([title, url]) =>
            '<li><a target="_blank" rel="noopener" href="' + url + '">' + title + '</a></li>',
        )
        .join('') +
      '</ul></aside></div>';
    paint();
    window.scrollTo(0, 0);
  }
  function win(msg) {
    s.done = true;
    s.msg = msg;
    put('done/' + key, true);
  }
  function check() {
    if (id === 'find') {
      const [word, vec] = E.catalogs(c),
        p = s.picks;
      if (p.word !== word[0].id) {
        s.msg = 'Recount distinct query tokens in each note’s index.';
        return;
      }
      if (p.vec !== vec[0].id) {
        s.msg = 'Multiply each query coordinate by the matching note coordinate, then add.';
        return;
      }
      if (p.cite !== c.answer) {
        s.msg =
          'The catalog leaders are correct. Read the guest’s request and each note before citing a source.';
        return;
      }
      win(
        'Word catalog ' +
          p.word +
          ' scored ' +
          word[0].score +
          '. Vector catalog ' +
          p.vec +
          ' scored ' +
          vec[0].score +
          '. Note ' +
          p.cite +
          ' supplies the requested evidence.',
      );
      return;
    }
    if (id === 'fuse') {
      const ranks = E.fusion(c).slice(0, 3);
      if (s.order.length !== 3) {
        s.msg = 'Fill all three slots in the ribbon.';
        return;
      }
      const miss = s.order.findIndex((val, i) => val !== ranks[i].id);
      if (miss !== -1) {
        s.msg =
          'Recheck slot ' +
          (miss + 1) +
          '. Add votes from both lists, including zero where a note is absent. Use note ID for an exact tie.';
        return;
      }
      win(
        'Bound order ' +
          s.order.join(' → ') +
          '. Fused scores are ' +
          ranks.map((x) => x.score.toFixed(4)).join(', ') +
          '.',
      );
      return;
    }
    if (s.phase === 'rank') {
      if (s.order.length !== 2 || s.order.some((k) => !c.relevant.includes(k))) {
        s.msg =
          'Read the guest’s constraints. Select two current notes that explicitly answer the request.';
        return;
      }
      s.phase = 'final';
      s.picks = {};
      s.msg = 'Both notes answer the guest. Measure the new ranking.';
      return;
    }
    const m = E.metrics(s.wide ? s.order : c.candidates.slice(0, 2), c.relevant),
      rec = E.fractionText(m.hits, m.total),
      rr = m.first ? E.fractionText(1, m.first) : '0';
    if (s.picks.recall !== rec || s.picks.rr !== rr) {
      s.msg =
        'Check how many relevant notes are in the top two, then locate the first relevant position. A miss has reciprocal rank 0.';
      return;
    }
    const summary = 'Recall@2 ' + rec + ' · RR@2 ' + rr;
    if (s.wide) {
      s.final = summary;
      win('The wider candidate pool contained evidence the narrow cart could not return.');
    } else {
      s.baseline = summary;
      s.phase = 'widen';
      s.msg = 'Baseline recorded · ' + summary + '.';
    }
  }
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b || !id) return;
    const a = b.dataset.action,
      v = b.dataset.value;
    if (a === 'reset') s = fresh();
    else if (s.done) return;
    else if (['word', 'vec', 'cite', 'rr', 'recall'].includes(a)) s.picks[a] = v;
    else if (a === 'pick') {
      if (!s.order.includes(v) && s.order.length < (id === 'fuse' ? 3 : 2)) s.order.push(v);
      else s.msg = 'Tap a filled slot to remove it before changing the order.';
    } else if (a === 'remove') s.order = s.order.filter((x) => x !== v);
    else if (a === 'check') check();
    else if (a === 'widen') {
      s.wide = true;
      s.phase = 'rank';
      s.picks = {};
      s.msg = 'The deeper shelf is open. Compare the actual text.';
    }
    put('case/' + key, s);
    paint('[data-action="' + a + '"][data-value="' + v + '"]');
    document.getElementById('news').textContent = s.msg;
  });
  window.addEventListener('hashchange', load);
  load();
})();
