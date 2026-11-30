(() => {
  const app = document.getElementById('app'),
    B = ArchiveBook,
    E = ArchiveEngine,
    h = MikoFlow.clean,
    mem = new Map(),
    base = 'miko-archive-v1/';
  const packTasks = [
    { id: 'pantry', tray: ['M08', 'M09', 'M03', 'K01'] },
    { id: 'collar', tray: ['M01', 'M02', 'K02', 'M10'] },
    { id: 'locker', tray: ['M03', 'K01', 'M06', 'M02'] },
  ];
  const policies = {
    scope: { title: 'Guest shelf', all: 'All guests', guest: 'Requesting guest' },
    cutoff: { title: 'Date filter', all: 'All dates', asof: 'Through May 6' },
    depth: { title: 'Retrieval window', one: 'Newest note', all: 'All topic matches' },
    reader: {
      title: 'Reader',
      skim: 'Take last value',
      guess: 'Combine, guess on empty',
      careful: 'Check guest, combine, abstain',
    },
  };
  const lensChoices = {
    search: 'Repair the search',
    reader: 'Repair the reader',
    both: 'Repair both stages',
  };
  let id = '',
    s = null;
  function get(k) {
    try {
      const v = localStorage.getItem(base + k);
      if (v !== null) return JSON.parse(v);
    } catch {}
    return mem.get(k);
  }
  function set(k, v) {
    mem.set(k, v);
    try {
      localStorage.setItem(base + k, JSON.stringify(v));
    } catch {}
  }
  const initial = () => ({
    step: 0,
    selected: [],
    lanes: [],
    history: [],
    policy: { ...E.initial },
    note: '',
    lastCase: 'bell',
    won: false,
  });
  const button = (a, v, text, on = false) =>
    '<button type="button" data-action="' +
    a +
    '" data-value="' +
    h(v) +
    '"' +
    (on ? ' aria-pressed="true"' : '') +
    '>' +
    h(text) +
    '</button>';
  const query = (q) =>
    '<div class="request"><span>Guest letter · ' +
    q.owner +
    ' · May 6</span><strong>' +
    h(q.question) +
    '</strong></div>';
  function home() {
    const first = Object.keys(B).find((k) => !get('badge/' + k)) || 'pack';
    app.innerHTML =
      '<section class="archive-hero"><div><span class="mini">Michi &amp; Koko’s lighthouse library</span><h1>Lantern Archive</h1><p>A reader has given a wrong answer. Follow the message bottles to find out where the memory went missing.</p><a class="bigbutton" href="#' +
      first +
      '">Visit the next desk</a></div></section><div class="archive-doors">' +
      Object.entries(B)
        .map(
          ([k, b]) =>
            '<a href="#' +
            k +
            '"><span class="mini">' +
            b.rank +
            '</span><strong>' +
            (get('badge/' + k) ? '★ ' : '') +
            b.name +
            '</strong><p>' +
            b.topic +
            '</p></a>',
        )
        .join('') +
      '</div>';
  }
  function pack() {
    const task = packTasks[s.step],
      q = E.cases.find((c) => c.id === task.id);
    return (
      query(q) +
      '<h2>Pack the evidence bottles</h2><p>Tap the original notes that jointly support the answer. Send an empty satchel if the archive contains no answer.</p><div class="bottle-shelf">' +
      E.records(task.tray)
        .map(
          (row) =>
            '<button class="bottle" data-action="pack" data-value="' +
            row.id +
            '" aria-pressed="' +
            s.selected.includes(row.id) +
            '"><i aria-hidden="true"></i><span><strong>' +
            row.id +
            ' · ' +
            row.owner +
            '</strong><small>' +
            row.stamp +
            (row.echo ? ' · copy of ' + row.echo : '') +
            '</small>' +
            h(row.text) +
            '</span></button>',
        )
        .join('') +
      '</div><div class="pocket"><b>Satchel</b> ' +
      (s.selected.length ? s.selected.join(' · ') : 'empty') +
      '</div>' +
      button('send', '', 'Send satchel')
    );
  }
  function laneReceipt(q, r) {
    return (
      '<p><b>Delivered</b> ' +
      (r.ids.length ? r.ids.join(' · ') : 'empty') +
      '</p><p><b>Answer</b> ' +
      h(r.answer) +
      '</p><b class="' +
      (r.right ? 'ok' : 'miss') +
      '">' +
      (r.right ? '✓ Matches label' : '× Misses label') +
      '</b>'
    );
  }
  const lanes = [
    ['normal', 'original', 'Normal search · original reader'],
    ['curated', 'original', 'Curator packet · original reader'],
    ['normal', 'careful', 'Normal search · careful reader'],
    ['curated', 'careful', 'Curator packet · careful reader'],
  ];
  function lens() {
    const c = E.lensCases[s.step],
      q = E.cases.find((row) => row.id === c.id);
    return (
      query(q) +
      '<p class="known"><b>Curator’s answer</b> ' +
      h(q.answer) +
      ' · Supporting notes ' +
      q.gold.join(', ') +
      '</p><details class="slip-detail"><summary>Read the original notes</summary>' +
      E.records(q.gold)
        .map((row) => '<p><b>' + row.id + '</b> · ' + row.stamp + ' · ' + h(row.text) + '</p>')
        .join('') +
      '</details><h2>Open four comparison windows</h2><div class="lens-grid">' +
      lanes
        .map(
          ([e, r, name], i) =>
            '<section>' +
            button('lens', String(i), name) +
            (s.lanes.includes(i) ? laneReceipt(q, E.lens(c, e, r)) : '<p>Lens shutter closed</p>') +
            '</section>',
        )
        .join('') +
      '</div><h3>What does this case require?</h3><div class="actions">' +
      Object.entries(lensChoices)
        .map(([k, v]) => button('diagnose', k, v))
        .join('') +
      '</div>'
    );
  }
  function scoreline(t) {
    return (
      '<div class="metrics">' +
      [
        ['Answers', t.right + '/6'],
        ['All gold delivered', t.covered + '/' + t.answerable],
        ['Oracle answers', t.oracle + '/6'],
        ['Foreign reads', t.foreign + '/6 cases'],
        ['Future reads', t.future + '/6 cases'],
        ['Abstention', t.abstained ? '1/1' : '0/1'],
      ]
        .map(([k, v]) => '<div><small>' + k + '</small><b>' + v + '</b></div>')
        .join('') +
      '</div>'
    );
  }
  function regatta() {
    const latest = s.history.at(-1),
      baseRun = s.history[0],
      q = E.cases.find((q) => q.id === s.lastCase);
    const details = latest?.scores.find((v) => v.id === q.id);
    return (
      '<h2>Run a memory benchmark</h2><p>Start with the original configuration. Earn the pennant by answering all six questions, delivering every required source, and keeping guest and date boundaries intact.</p><div class="switches">' +
      Object.entries(policies)
        .map(
          ([field, x]) =>
            '<label>' +
            x.title +
            '<select ' +
            (s.won ? 'disabled ' : '') +
            'data-field="' +
            field +
            '">' +
            Object.entries(x)
              .filter(([k]) => k !== 'title')
              .map(
                ([k, v]) =>
                  '<option value="' +
                  k +
                  '" ' +
                  (s.policy[field] === k ? 'selected' : '') +
                  '>' +
                  v +
                  '</option>',
              )
              .join('') +
            '</select></label>',
        )
        .join('') +
      '</div><div class="actions">' +
      (s.won ? '' : button('run', '', 'Run all six cases')) +
      (latest ? button('export', '', 'Save scorecard') : '') +
      '</div>' +
      (latest
        ? '<section class="scorecard"><h3>' +
          (s.history.length === 1 ? 'Baseline receipt' : 'Latest candidate receipt') +
          '</h3><p>' +
          Object.entries(latest.policy)
            .map(([k, v]) => policies[k][v])
            .join(' · ') +
          '</p>' +
          scoreline(latest) +
          (s.history.length > 1
            ? '<p>Baseline · ' +
              baseRun.right +
              '/6 answers, ' +
              baseRun.covered +
              '/5 complete evidence sets.</p>'
            : '') +
          '<label>Inspect a scored case <select id="case-picker">' +
          E.cases
            .map(
              (x) =>
                '<option value="' +
                x.id +
                '" ' +
                (x.id === q.id ? 'selected' : '') +
                '>' +
                x.slice +
                '</option>',
            )
            .join('') +
          '</select></label>' +
          query(q) +
          '<p>Gold · ' +
          h(q.answer) +
          ' · ' +
          (q.gold.join(', ') || 'no supporting note') +
          '</p><div class="lens-grid"><section><b>Ordinary run</b>' +
          laneReceipt(q, details.normal) +
          '</section><section><b>Same reader, labeled evidence</b>' +
          laneReceipt(q, details.oracle) +
          '</section></div><p>Foreign IDs · ' +
          (details.normal.foreign.join(', ') || 'none') +
          '<br>Post-cutoff IDs · ' +
          (details.normal.future.join(', ') || 'none') +
          '</p>' +
          (s.won ? '' : button('audit', '', 'Submit audited configuration')) +
          '</section>'
        : '')
    );
  }
  function paint(focus = '') {
    const desk = document.getElementById('archive-desk');
    const complete = s.won
      ? '<div class="win"><span class="mini">Lighthouse seal earned</span><h2>' +
        B[id].name +
        ' complete</h2>' +
        (id === 'regatta' ? '' : '<p>' + h(s.note) + '</p>') +
        '<a class="bigbutton" href="#library">Back to the lighthouse</a></div>'
      : '';
    desk.innerHTML =
      complete +
      (s.won && id !== 'regatta'
        ? ''
        : id === 'regatta'
          ? regatta()
          : '<span class="mini">Case ' +
            (s.step + 1) +
            ' of 3</span>' +
            (id === 'pack' ? pack() : lens())) +
      (s.won && id !== 'regatta'
        ? ''
        : '<div class="feedback">' + h(s.note || B[id].goal) + '</div>') +
      button('reset', '', 'Replay desk');
    if (focus)
      (desk.querySelector(focus) || desk.querySelector('.bigbutton, button'))?.focus({
        preventScroll: true,
      });
  }
  function load() {
    const k = location.hash.slice(1);
    if (!Object.hasOwn(B, k)) {
      id = '';
      s = null;
      home();
      document.title = 'Lantern Archive · Miko Town';
      return;
    }
    id = k;
    const b = B[k],
      old = get('run/' + k);
    s = old && Array.isArray(old.lanes) && Array.isArray(old.history) ? old : initial();
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">Lantern Archive · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div><a href="#library" class="head-link">Lighthouse</a></div><div class="archive-grid"><section id="archive-desk" class="desk"></section><aside class="notebook"><span class="mini">Keeper’s field journal</span><h2>A worked example</h2>' +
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
      '</ul><p>These local readers and twelve synthetic records make each result reproducible. The published benchmarks use longer histories and model evaluations.</p></aside></div>';
    document.title = b.name + ' · Miko Town';
    paint();
    window.scrollTo(0, 0);
  }
  function advance(message) {
    s.step++;
    s.selected = [];
    s.lanes = [];
    s.note = message;
    if (s.step === 3) {
      s.won = true;
      set('badge/' + id, true);
    }
  }
  function deliver() {
    const task = packTasks[s.step],
      q = E.cases.find((q) => q.id === task.id);
    if (s.selected.length === q.gold.length && q.gold.every((k) => s.selected.includes(k))) {
      advance(
        q.gold.length
          ? 'Delivered ' + q.gold.join(' and ') + '. The evidence supports “' + q.answer + '”.'
          : 'Correctly abstained. There is no recorded locker number.',
      );
      return;
    }
    const rows = E.records(s.selected);
    s.note = rows.some((r) => r.owner !== q.owner)
      ? 'Check the guest label. Another cat’s note cannot supply this guest’s answer.'
      : rows.some((r) => r.date > q.cutoff)
        ? 'Check the question date. This note was recorded after May 6.'
        : rows.some((r) => r.echo)
          ? 'The reminder copies an earlier observation. Pack the original source.'
          : q.gold.length
            ? 'Check whether every necessary fact is present, then remove unrelated notes.'
            : 'No note records a locker number. An empty satchel is an appropriate result.';
  }
  function exportScore() {
    const receipt = s.history.at(-1);
    if (!receipt) return;
    const payload = {
      fixture: 'lantern-archive-v1',
      cutoff: '2026-05-06',
      questions: E.cases,
      baseline: s.history[0],
      selectedRun: receipt,
    };
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      ),
      a = document.createElement('a');
    a.href = url;
    a.download = 'lantern-archive-scorecard.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  app.addEventListener('change', (e) => {
    if (!s) return;
    if (e.target.id === 'case-picker') {
      s.lastCase = e.target.value;
    } else if (e.target.dataset.field) {
      s.policy[e.target.dataset.field] = e.target.value;
      s.note = 'Controls changed. Run the six cases again to create a new receipt.';
    } else return;
    set('run/' + id, s);
    paint(e.target.id ? '#case-picker' : '[data-field="' + e.target.dataset.field + '"]');
  });
  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || !s) return;
    const a = el.dataset.action,
      v = el.dataset.value;
    if (a === 'reset') s = initial();
    if (a === 'pack') {
      if (s.selected.includes(v)) s.selected = s.selected.filter((k) => k !== v);
      else s.selected.push(v);
    }
    if (a === 'send') deliver();
    if (a === 'lens' && !s.lanes.includes(Number(v))) s.lanes.push(Number(v));
    if (a === 'diagnose') {
      const trial = E.lensCases[s.step];
      if (s.lanes.length !== 4) s.note = 'Open all four lenses so you can compare both changes.';
      else if (trial.reason === v)
        advance(
          v === 'both'
            ? 'Both interventions were required on this fixture.'
            : v === 'reader'
              ? 'The original reader failed with the labeled packet. Changing the reader repaired the ordinary run.'
              : 'Keeping the reader fixed and supplying the labeled packet repaired the answer.',
        );
      else
        s.note =
          'Follow the four receipts: which change turned the ordinary miss into the labeled answer?';
    }
    if (a === 'run') {
      if (!s.history.length) s.history.push(E.run(E.initial));
      const isBaseline = Object.keys(E.initial).every((k) => E.initial[k] === s.policy[k]);
      s.history = isBaseline ? [s.history[0]] : [s.history[0], E.run(s.policy)];
      s.note = 'Scored six fixtures. Inspect the latest receipt and compare it with the baseline.';
    }
    if (a === 'audit') {
      const r = s.history.at(-1);
      if (Object.keys(r.policy).some((k) => r.policy[k] !== s.policy[k]))
        s.note = 'The controls and scorecard differ. Run the current settings before submitting.';
      else if (
        s.history.length < 2 ||
        r.right !== 6 ||
        r.covered !== 5 ||
        !r.abstained ||
        r.foreign ||
        r.future
      )
        s.note =
          'This configuration still misses a case or opens an ineligible record. Compare source coverage, date and guest scope.';
      else {
        s.won = true;
        set('badge/' + id, true);
        s.note =
          'Six answers, five complete evidence sets and one grounded abstention. Every read honored the guest and date cutoff.';
      }
    }
    if (a === 'export') {
      exportScore();
      return;
    }
    set('run/' + id, s);
    paint('[data-action="' + a + '"][data-value="' + v + '"]');
    document.getElementById('archive-live').textContent = s.note;
  });
  window.addEventListener('hashchange', load);
  load();
})();
