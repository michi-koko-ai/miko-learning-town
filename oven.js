(() => {
  const app = document.getElementById('app'),
    E = OvenEngine,
    B = OvenBook,
    f = E.flavors,
    prefix = 'miko-oven-v1/',
    back = new Map(),
    clean = MikoFlow.clean;
  let s = null;
  function get(k) {
    try {
      const v = localStorage.getItem(prefix + k);
      if (v !== null) return JSON.parse(v);
    } catch {}
    return back.get(k);
  }
  function set(k, v) {
    back.set(k, v);
    try {
      localStorage.setItem(prefix + k, JSON.stringify(v));
    } catch {}
  }
  const btn = (a, v, label) =>
    '<button data-action="' + a + '" data-value="' + v + '">' + clean(label) + '</button>';
  const bun = (j, cl = '') =>
    '<span class="bun bun-' + j + ' ' + cl + '"><i aria-hidden="true"></i>' + f[j] + '</span>';
  function home() {
    app.innerHTML =
      '<section class="oven-hero"><div><span class="mini">Koko’s kitchen experiments</span><h1>Speculation Oven</h1><p>A quick baker proposes the next buns. Help Michi verify which ones reach the counter.</p><a class="bigbutton" href="#greedy">Start a draft tray</a></div></section><div class="oven-rooms">' +
      Object.entries(B)
        .map(
          ([k, b]) =>
            '<a href="#' +
            k +
            '"><span class="mini">' +
            b.rank +
            '</span><h2>' +
            (get('badge/' + k) ? '★ ' : '') +
            b.name +
            '</h2><p>' +
            b.topic +
            '</p></a>',
        )
        .join('') +
      '</div>';
  }
  function table(p, q) {
    return (
      '<table class="weights"><caption>Weights out of 10 at this prefix</caption><thead><tr><th>Flavor</th><th>Target p</th><th>Draft q</th></tr></thead><tbody>' +
      f
        .map(
          (name, j) => '<tr><th>' + name + '</th><td>' + p[j] + '</td><td>' + q[j] + '</td></tr>',
        )
        .join('') +
      '</tbody></table>'
    );
  }
  function jars(weights, editable) {
    const total = weights.reduce((a, b) => a + b, 0);
    return (
      '<div class="jars">' +
      weights
        .map(
          (n, j) =>
            '<div><b>' +
            f[j] +
            '</b><span class="jar-fill tone-' +
            j +
            '" style="--fill:' +
            (editable ? n * 10 : total ? (100 * n) / total : 0) +
            '%">' +
            n +
            (editable ? '' : total ? ' / ' + total : '') +
            '</span>' +
            (editable ? btn('take', j, '− ' + f[j]) + btn('add', j, '+ ' + f[j]) : '') +
            '</div>',
        )
        .join('') +
      '</div>'
    );
  }
  const serve = () =>
    '<div class="bake-choices">' +
    f.map((name, j) => btn('serve', j, 'Serve ' + name)).join('') +
    '</div>';
  function bake() {
    const sample = s.id === 'sample',
      c = (sample ? E.sampling : E.greedy)[s.round],
      i = s.pos,
      active = c.draft[i];
    const tray =
      '<div class="tray"><span>Draft tray</span>' +
      c.draft.map((j, k) => bun(j, k < i ? 'kept' : k === i ? 'current' : '')).join('') +
      '</div>';
    const kept =
      '<p class="receipt">Accepted prefix · ' +
      (s.served.length ? s.served.map((j) => f[j]).join(' → ') : 'empty') +
      '</p>';
    const brief =
      '<span class="mini">Batch ' +
      (s.round + 1) +
      ' of ' +
      (sample ? 3 : 2) +
      '</span>' +
      tray +
      kept;
    if (s.phase === 'check')
      return (
        brief +
        '<h2>Check the ' +
        f[active].toLowerCase() +
        ' bun</h2>' +
        (sample
          ? table(c.p[i], c.q[i]) +
            '<p>The proposal is ' +
            f[active] +
            '. The acceptance die reads <b>' +
            c.dice[i] +
            '</b>. Keep it when the die is below min(1, p / q).</p>'
          : '<p>The target’s top flavor at this prefix is <b>' +
            f[c.target[i]] +
            '</b>. Keep a match. On a mismatch, replace the current bun.</p>') +
        '<div class="bake-choices">' +
        btn('keep', '', 'Keep proposal') +
        btn('reject', '', 'Reject and replace') +
        '</div>'
      );
    if (s.phase === 'weights')
      return (
        brief +
        '<h2>Mix the correction jar</h2><p>Add one scoop for each positive target-minus-draft unit. Leave a flavor empty when its draft weight is already high enough.</p>' +
        table(c.p[i], c.q[i]) +
        jars(s.weights, true) +
        btn('jar', '', 'Seal the jar')
      );
    const bonus = s.phase === 'bonus';
    return (
      brief +
      '<h2>' +
      (bonus ? 'Take a target bonus' : 'Serve one replacement') +
      '</h2>' +
      (sample
        ? '<p>Flavor order · Mint, Pear, Plum. ' +
          (bonus ? 'Target' : 'Replacement') +
          ' die · <b>' +
          (bonus ? c.bonusDie : c.replacement) +
          '</b>. Use cumulative probabilities in the order shown.</p>' +
          jars(bonus ? c.bonus : s.weights, false)
        : '<p>Target for this position · <b>' +
          f[bonus ? c.target[c.draft.length] : c.target[i]] +
          '</b>.</p>') +
      serve()
    );
  }
  function clock() {
    const h = E.shifts[s.round];
    return (
      '<span class="mini">Shift ' +
      (s.round + 1) +
      ' of 2</span><h2>' +
      h.name +
      '</h2><p>Produce nine tokens. A plain target step costs ' +
      h.plain +
      ' ticks. Each draft token costs ' +
      h.draftCost +
      ', then each verified block costs ' +
      h.verifyCost +
      ' more. Stop counting output once the nine-token order is full.</p><p class="strip"><b>Draft agrees at each output position</b> ' +
      h.matched.map((x) => (x ? '✓' : '×')).join(' ') +
      '</p><div class="bake-choices">' +
      [0, 2, 3].map((d) => btn('time', d, d ? 'Time depth ' + d : 'Time plain oven')).join('') +
      '</div><div class="ledger">' +
      Object.entries(s.logs)
        .map(
          ([d, r]) =>
            '<details><summary>' +
            (Number(d) ? 'Depth ' + d : 'Plain oven') +
            ' · ' +
            r.time +
            ' ticks · ' +
            r.blocks.length +
            ' steps</summary><ol>' +
            r.blocks
              .map(
                (b) =>
                  '<li>' +
                  b.drafted +
                  ' drafted · ' +
                  b.emitted +
                  ' served · ' +
                  b.cost +
                  ' ticks</li>',
              )
              .join('') +
            '</ol></details>',
        )
        .join('') +
      '</div><p>Which configuration finishes this order fastest?</p><div class="bake-choices">' +
      [0, 2, 3].map((d) => btn('choose', d, d ? 'Use depth ' + d : 'Use plain oven')).join('') +
      '</div>'
    );
  }
  function paint(focus) {
    const d = document.getElementById('kitchen');
    d.innerHTML =
      (s.won
        ? '<span class="mini">Bakery ribbon earned</span><h2>Shift complete</h2><p>' +
          clean(s.msg) +
          '</p><a class="bigbutton" href="#counter">Visit the other ovens</a>'
        : s.id === 'clock'
          ? clock()
          : bake()) +
      '<p class="feedback">' +
      clean(s.won ? 'Ribbon saved in your town passport.' : s.msg || B[s.id].goal) +
      '</p><button data-action="reset" data-value="">Replay station</button>';
    if (focus)
      (d.querySelector(focus) || d.querySelector('.bigbutton, [data-action]'))?.focus({
        preventScroll: true,
      });
  }
  function load() {
    const id = location.hash.slice(1);
    if (!Object.hasOwn(B, id)) {
      s = null;
      home();
      document.title = 'Speculation Oven · Miko Town';
      return;
    }
    const b = B[id],
      old = get('run/' + id);
    s =
      old?.id === id && Array.isArray(old.served) && Array.isArray(old.weights) ? old : E.start(id);
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">Speculation Oven · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div><a href="#counter" class="head-link">Bakery counter</a></div><div class="oven-grid"><section class="batch"><div class="bakers"><span class="face"></span><b>Michi’s work order</b></div><div id="kitchen"></div></section><aside class="notebook"><span class="mini">Bakery notebook</span><h2>A worked example</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.stages.map(([label, detail]) => ({ label, detail })),
      }) +
      '<ul>' +
      b.refs
        .map(
          ([t, u]) => '<li><a href="' + u + '" target="_blank" rel="noopener">' + t + '</a></li>',
        )
        .join('') +
      '</ul></aside></div>';
    document.title = b.name + ' · Miko Town';
    paint();
    window.scrollTo(0, 0);
  }
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!s || !b) return;
    const a = b.dataset.action,
      v = b.dataset.value;
    if (a === 'reset') s = E.start(s.id);
    else E.act(s, a, v);
    if (s.won) set('badge/' + s.id, true);
    set('run/' + s.id, s);
    paint('[data-action="' + a + '"][data-value="' + v + '"]');
    document.getElementById('announce').textContent = s.msg;
  });
  window.addEventListener('hashchange', load);
  load();
})();
