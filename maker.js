(() => {
  const E = createPocketHarness(),
    B = MakerBook,
    ids = Object.keys(B),
    app = document.getElementById('app'),
    esc = MikoFlow.clean;
  const prefix = 'miko-maker-v1/',
    fallback = new Map();
  let active = null,
    state = null;
  function read(k) {
    try {
      const v = localStorage.getItem(prefix + k);
      if (v !== null) return JSON.parse(v);
    } catch {}
    return fallback.get(k);
  }
  function save(k, v) {
    fallback.set(k, v);
    try {
      localStorage.setItem(prefix + k, JSON.stringify(v));
    } catch {}
  }
  function persist() {
    save('desk/' + active, state);
  }
  function home() {
    app.innerHTML =
      '<section class="maker-hero"><div><span class="mini">Michi &amp; Koko’s makerspace</span><h1>Cat Circuit Workshop</h1><p>Wire a little machine, watch it run, and take its JavaScript home.</p><a class="bigbutton" href="#' +
      (ids.find((k) => !read('seal/' + k)) || ids[0]) +
      '">Pick up a patch cord</a></div></section><div class="desk-list">' +
      ids
        .map(
          (k) =>
            '<a class="desk-tile" href="#' +
            k +
            '"><span class="mini">' +
            B[k].rank +
            '</span><h2>' +
            (read('seal/' + k) ? '★ ' : '') +
            B[k].title +
            '</h2><p>' +
            B[k].topic +
            '</p></a>',
        )
        .join('') +
      '</div>';
  }
  const palette = ['#f2b783', '#83d3c7', '#c6afea', '#ef9ba9', '#e4d079'];
  function patchboard() {
    const b = B[active],
      sockets = E.sockets[active],
      port = state.port,
      keys = Object.keys(sockets),
      selected = sockets[port],
      idx = keys.indexOf(port),
      c = state.config;
    const ports = keys
      .map(
        (k, i) =>
          '<button type="button" data-port="' +
          k +
          '" aria-pressed="' +
          (port === k) +
          '" draggable="true" style="--wire:' +
          palette[i] +
          '"><span>' +
          b.ports[k] +
          '</span><small>' +
          esc(b.labels[c[k]] || 'Open socket') +
          '</small></button>',
      )
      .join('');
    const targets = selected
      .map(
        (k) =>
          '<button type="button" data-target="' +
          k +
          '" aria-pressed="' +
          (c[port] === k) +
          '">' +
          esc(b.labels[k]) +
          '</button>',
      )
      .join('');
    const portY = (i) => 18 + 34 * i,
      rightY = (i) => 18 + 34 * i;
    const wires = keys
      .map((k, i) => {
        const j = selected.indexOf(c[k]);
        if (j < 0) return '';
        return (
          '<path class="cord" d="M 6 ' +
          portY(i) +
          ' C 44 ' +
          portY(i) +
          ' 54 ' +
          rightY(j) +
          ' 94 ' +
          rightY(j) +
          '" stroke="' +
          palette[i] +
          '" opacity="' +
          (i === idx ? 1 : 0.6) +
          '"/>'
        );
      })
      .join('');
    return (
      '<div class="patch-panel"><div class="patch-title"><div><span class="mini">Patchboard</span><h2>Connect ' +
      b.ports[port].toLowerCase() +
      '</h2></div><span aria-hidden="true" class="face" style="background-image:url(assets/' +
      b.cat.toLowerCase() +
      '-idle.webp)"></span></div><p>Pick an output on the left, then connect its destination on the right. You can also drag an output to a compatible socket.</p><div class="wiregrid"><div class="ports">' +
      ports +
      '</div><svg aria-hidden="true" viewBox="0 0 100 ' +
      Math.max(keys.length, selected.length) * 34 +
      '" preserveAspectRatio="none">' +
      wires +
      keys
        .map((k, i) => '<circle cx="5" cy="' + portY(i) + '" r="4" fill="' + palette[i] + '"/>')
        .join('') +
      selected
        .map(
          (k, j) =>
            '<circle cx="95" cy="' +
            rightY(j) +
            '" r="4" fill="' +
            (c[port] === k ? palette[idx] : '#aaa399') +
            '"/>',
        )
        .join('') +
      '</svg><div class="targets">' +
      targets +
      '</div></div></div>'
    );
  }
  function trace(s) {
    return s.log.length
      ? '<ol class="trace">' +
          s.log.map((e, i) => '<li><b>' + esc(e.node) + '</b> ' + esc(e.msg) + '</li>').join('') +
          '</ol>'
      : '<p class="quiet">Press Step to watch one transition, or Run to reach the next stop.</p>';
  }
  function bench() {
    const s = state.run,
      cases = E.fixtures[active],
      count = Object.values(state.config).filter(Boolean).length;
    const ink =
      active === 'relay'
        ? '<p class="ink"><b>Printer ledger</b> ' +
          (s.effects.length
            ? s.effects.map((e) => esc(e.parcel) + ' / ' + esc(e.receipt)).join(' · ')
            : 'empty') +
          '</p>'
        : '';
    const dial =
      '<label>Practice case <select id="fixture">' +
      cases
        .map(
          (d, i) =>
            '<option value="' +
            i +
            '" ' +
            (s.i === i ? 'selected' : '') +
            '>' +
            esc(d.label) +
            '</option>',
        )
        .join('') +
      '</select></label>';
    const ctl = (a, l, disabled = false) =>
      '<button data-act="' + a + '" ' + (disabled ? 'disabled' : '') + '>' + l + '</button>';
    const resume = active === 'sorter' ? 'Read owner’s decision' : 'Restore checkpoint';
    const receipt = state.tests
      ? '<p class="test-summary">' +
        (state.tests.every((r) => r.ok)
          ? '★ Workbench badge earned'
          : state.tests.filter((r) => r.ok).length +
            ' of ' +
            cases.length +
            ' cases passed. Rewire and try again.') +
        '</p><ul class="case-checks">' +
        state.tests
          .map(
            (r, i) =>
              '<li><b>' +
              (r.ok ? '✓' : '×') +
              ' ' +
              esc(cases[i].label) +
              '</b><span>' +
              esc(r.msg) +
              '</span></li>',
          )
          .join('') +
        '</ul>'
      : '';
    return (
      '<section class="runner"><div class="runner-head"><span class="mini">Live bench</span>' +
      dial +
      '</div><div class="indicators"><span>' +
      count +
      '/' +
      Object.keys(state.config).length +
      ' connected</span><b>' +
      esc(
        s.done
          ? s.passed
            ? 'Case passed'
            : 'Case needs repair'
          : s.paused
            ? 'Paused'
            : s.node === 'intake'
              ? 'Ready'
              : s.node,
      ) +
      '</b></div><div class="run-controls">' +
      ctl('step', 'Step', s.paused || s.done) +
      ctl('run', 'Run', s.paused || s.done) +
      (s.paused ? ctl('resume', resume) : '') +
      ctl('restart', 'Start case over') +
      '</div>' +
      ink +
      trace(s) +
      '</section><section class="toolbox"><h2>Test the whole harness</h2><p>Run your wiring against ' +
      cases.length +
      ' cases. A passing suite earns this workbench’s badge.</p><div class="run-controls">' +
      ctl('suite', 'Test all cases') +
      ctl('export', 'Download JavaScript') +
      '</div>' +
      receipt +
      '</section>'
    );
  }
  function drawdesk(focus) {
    const d = document.getElementById('desk');
    d.innerHTML = patchboard() + bench();
    if (focus) d.querySelector(focus)?.focus({ preventScroll: true });
  }
  function load() {
    const k = location.hash.slice(1);
    if (!ids.includes(k)) {
      active = null;
      home();
      document.title = 'Cat Circuit Workshop · Miko Town';
      return;
    }
    active = k;
    const b = B[k],
      prev = read('desk/' + k),
      config = E.initial(k);
    for (const p of Object.keys(config))
      if (E.sockets[k][p].includes(prev?.config?.[p])) config[p] = prev.config[p];
    const existing = prev?.run;
    state = {
      config,
      port: Object.keys(config).includes(prev?.port) ? prev.port : Object.keys(config)[0],
      run:
        existing?.id === k &&
        E.fixtures[k][existing.i] &&
        Array.isArray(existing.log) &&
        Array.isArray(existing.effects)
          ? existing
          : E.start(k),
      tests: prev?.tests || null,
    };
    document.title = b.title + ' · Cat Circuit Workshop';
    const model = {
      example: b.example,
      stages: b.stages.map(([label, detail]) => ({ label, detail })),
    };
    if (k === 'repair') {
      model.returnFrom = 2;
      model.returnTo = 0;
    }
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">Circuit workshop · ' +
      b.rank +
      '</span><h1>' +
      b.title +
      '</h1><p>' +
      b.goal +
      '</p></div><a class="head-link" href="#home">Workshop</a></div><div class="maker-grid"><div id="desk"></div><aside class="notebook"><span class="mini">Bench manual</span><h2>A worked example</h2>' +
      MikoFlow.html(model) +
      '<h3>Look inside real systems</h3><ul>' +
      b.refs
        .map(
          ([t, url]) =>
            '<li><a target="_blank" rel="noopener" href="' + url + '">' + t + '</a></li>',
        )
        .join('') +
      '</ul><p class="caption">' +
      (k === 'repair'
        ? 'Pi’s source shows the tool loop. The Claude Code guide describes product behavior. The Codex article traces a model response and its tool result. The talk covers Pi’s design, and the post covers subagent context.'
        : 'This local workshop runs its own interpreter. Each linked source documents the corresponding real-system behavior.') +
      '</p></aside></div>';
    drawdesk();
    window.scrollTo(0, 0);
  }
  function connect(port, target) {
    if (!E.sockets[active][port]?.includes(target)) return;
    state.port = port;
    if (state.config[port] !== target) {
      state.config[port] = target;
      state.run = E.start(active, state.run.i);
      state.tests = null;
    }
    persist();
    drawdesk('[data-target="' + target + '"]');
    announce(B[active].ports[port] + ' connected to ' + B[active].labels[target] + '.');
  }
  function announce(msg) {
    document.getElementById('news').textContent = msg;
  }
  function download() {
    const c = JSON.stringify(state.config, null, 2),
      name = JSON.stringify(active);
    const program =
      '// Generated in Miko Learning Town. Run with: node miko-' +
      active +
      '.cjs\n// Edit wiring below and rerun to compare the case traces. All effects stay in memory.\nconst wiring = ' +
      c +
      ';\nconst workbench = ' +
      name +
      ';\n\n' +
      createPocketHarness.toString() +
      '\n\nconst machine = createPocketHarness();\nfor (const [i, parcel] of machine.fixtures[workbench].entries()) {\n  const result = machine.run(workbench, wiring, i);\n  console.log(JSON.stringify({case: parcel.label, passed: result.passed, trace: result.log, ledger: result.effects}));\n  if (!result.passed) process.exitCode = 1;\n}\n';
    const url = URL.createObjectURL(new Blob([program], { type: 'text/javascript' })),
      a = document.createElement('a');
    a.href = url;
    a.download = 'miko-' + active + '.cjs';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  app.addEventListener('change', (e) => {
    if (e.target.id === 'fixture') {
      state.run = E.start(active, Number(e.target.value));
      persist();
      drawdesk('#fixture');
    }
  });
  app.addEventListener('click', (e) => {
    if (!active) return;
    const el = e.target.closest('button');
    if (!el) return;
    if (el.dataset.port) {
      state.port = el.dataset.port;
      persist();
      drawdesk('[data-port="' + state.port + '"]');
      return;
    }
    if (el.dataset.target) {
      connect(state.port, el.dataset.target);
      return;
    }
    const a = el.dataset.act,
      s = state.run;
    if (a === 'export') {
      download();
      announce('Downloaded the runnable JavaScript harness.');
      return;
    }
    if (a === 'restart') state.run = E.start(active, s.i);
    if (a === 'step') E.step(s, state.config);
    if (a === 'run') for (let i = 0; i < 60 && !s.done && !s.paused; i++) E.step(s, state.config);
    if (a === 'resume') E.resume(s, state.config);
    if (a === 'suite') {
      state.tests = E.fixtures[active].map((d, i) => {
        const r = E.run(active, state.config, i);
        return { ok: r.passed, msg: r.log.at(-1).msg };
      });
      if (state.tests.every((r) => r.ok)) save('seal/' + active, true);
    }
    if (!a) return;
    persist();
    drawdesk(s.paused ? '[data-act="resume"]' : '[data-act="' + a + '"]:not(:disabled)');
    announce(
      a === 'suite'
        ? state.tests.filter((r) => r.ok).length + ' cases passed.'
        : state.run.log.at(-1)?.msg || 'Ready.',
    );
  });
  app.addEventListener('dragstart', (e) => {
    const el = e.target.closest('[data-port]');
    if (el) e.dataTransfer.setData('text/plain', el.dataset.port);
  });
  app.addEventListener('dragover', (e) => {
    if (e.target.closest('[data-target]')) e.preventDefault();
  });
  app.addEventListener('drop', (e) => {
    const dest = e.target.closest('[data-target]');
    if (dest) {
      e.preventDefault();
      connect(e.dataTransfer.getData('text/plain'), dest.dataset.target);
    }
  });
  window.addEventListener('hashchange', load);
  load();
})();
