(() => {
  const E = CostumeEngine,
    h = MikoFlow.clean,
    app = document.getElementById('studio');
  const read = (key, defaultValue) => {
    try {
      return JSON.parse(localStorage.getItem('miko-costume-v1/' + key)) ?? defaultValue;
    } catch {
      return defaultValue;
    }
  };
  const store = (key, val) => {
    try {
      localStorage.setItem('miko-costume-v1/' + key, JSON.stringify(val));
    } catch {}
  };
  const button = (op, val, text, attrs = '') =>
    '<button type="button" data-op="' +
    op +
    '" data-val="' +
    h(val) +
    '" ' +
    attrs +
    '>' +
    h(text) +
    '</button>';
  const pressed = (a, b) => 'aria-pressed="' + (a === b) + '"';
  const options = (values, selected) =>
    values
      .map(
        ([val, title]) =>
          '<option value="' +
          h(val) +
          '"' +
          (val === selected ? ' selected' : '') +
          '>' +
          h(title) +
          '</option>',
      )
      .join('');
  const archiveKey = () => 'draft/' + mode;
  const badge = () => store('badge/' + mode, true);
  const initialTour = () => ({
    path: '.claude/skills',
    control: 'automatic',
    invoke: '/cape-fit',
    pair: {},
  });
  const defaults = {
    fitting: () => ({ job: 0, fits: E.jobs.map(() => E.blankFitting()), cleared: [] }),
    pattern: () => ({
      name: 'Cape Fit',
      description: E.tags.vague,
      selected: 'method',
      places: {},
      tested: false,
    }),
    tour: () => ({
      host: 'claude',
      hosts: Object.fromEntries(Object.keys(E.hosts).map((id) => [id, initialTour()])),
      cleared: [],
    }),
  };
  let mode,
    state,
    message = '';
  function home() {
    document.title = 'Costume Workshop · Miko Town';
    app.innerHTML =
      '<section class="studio-hero"><div><span class="kicker">Michi &amp; Koko’s tailor shop</span><h1>Costume Workshop</h1><p>Fit a parade cloak, stitch your own agent skill, and take it on tour with three different coding assistants.</p><a class="bigbutton" href="#fitting">Take a fitting order</a></div></section><div class="studio-doors">' +
      Object.entries(CostumeBook)
        .map(
          ([id, b]) =>
            '<a href="#' +
            id +
            '"><span class="mini">' +
            b.rank +
            '</span><h2>' +
            b.name +
            '</h2><p>' +
            b.topic +
            '</p>' +
            (read('badge/' + id, false) ? '<b>Rosette earned ✓</b>' : '') +
            '</a>',
        )
        .join('') +
      '</div>';
  }
  function theme(choice) {
    return (
      {
        'Mint and lilac': 'mint',
        'Plum and amber': 'plum',
        'Teal and silver': 'teal',
        'M · 40–46 cm': 'medium',
        'L · 47–55 cm': 'large',
        'S · 30–39 cm': 'small',
        Bell: 'bell',
        Leaf: 'leaf',
        Star: 'star',
      }[choice] || 'plain'
    );
  }
  function mannequin(job, fit) {
    const color = theme(fit.pick),
      crest = { bell: '♪', leaf: '❧', star: '★' }[color] || '✦';
    return (
      '<figure class="fitting-sample ' +
      color +
      '"><div class="dress-form" aria-hidden="true"><i class="rack"></i><i class="hanger"></i><i class="garment"></i><b class="embroidery">' +
      crest +
      '</b></div><figcaption>' +
      h(fit.pick || 'Unfinished sample') +
      '</figcaption></figure>'
    );
  }
  function fitting() {
    const j = E.jobs[state.job],
      f = state.fits[state.job],
      chosen = E.catalog[f.selected],
      opened = chosen && f.opened.includes(f.selected);
    const orders = E.jobs
      .map((job, i) =>
        button(
          'order',
          i,
          (state.cleared.includes(i) ? '✓ ' : '') +
            ['Parade cloak', 'Measured cape', 'Pocket badge'][i],
          pressed(i, state.job),
        ),
      )
      .join('');
    const tags = Object.entries(E.catalog)
      .map(([k, c]) =>
        button('select', k, c.name + ' · ' + c.desc, pressed(k, f.selected) + ' class="tag"'),
      )
      .join('');
    const drawers = opened
      ? Object.entries(chosen.drawers)
          .map(([id, d]) => {
            const op = { read: 'Read', run: 'Run', copy: 'Copy' }[d.verb],
              path = d.path;
            const key = f.selected + '/' + id + '/' + d.verb,
              used = f.material.includes(key);
            let result = d.text;
            if (d.verb === 'run') {
              const size = E.sizeAt(j.measure);
              result = size
                ? 'Returned ' + JSON.stringify(size)
                : 'No whole-centimetre measurement supplied.';
            }
            return (
              '<li>' +
              button('use', id + '/' + d.verb, op + ' ' + path) +
              (d.verb === 'run'
                ? button('use', id + '/source', 'Read helper source · 270 tokens')
                : '') +
              (used ? '<p class="receipt">' + h(result) + '</p>' : '') +
              '</li>'
            );
          })
          .join('')
      : '';
    return (
      '<div class="switches">' +
      orders +
      '</div><div class="order-panel"><div><span class="ink-label">' +
      j.guest +
      '’s fitting order</span><p>' +
      j.request +
      '</p></div>' +
      mannequin(j, f) +
      '</div>' +
      '<div class="spool"><label for="spool-meter">Context spool · <b>' +
      E.tokens(f) +
      ' / ' +
      E.limit +
      '</b> toy tokens</label><progress id="spool-meter" value="' +
      E.tokens(f) +
      '" max="' +
      E.limit +
      '"></progress></div>' +
      '<h2>Pick a catalog tag</h2><div class="cloth-tags">' +
      tags +
      '</div>' +
      (chosen
        ? '<div class="booklet"><div><b>' +
          chosen.name +
          '/SKILL.md</b> ' +
          button('open', '', opened ? 'Booklet open ✓' : 'Read booklet · 220 tokens') +
          '</div>' +
          (opened ? '<p>' + chosen.body + '</p><ul class="drawers">' + drawers + '</ul>' : '') +
          '</div>'
        : '') +
      '<fieldset><legend>Try a finish</legend>' +
      j.choices.map((c) => button('pick', c, c, pressed(f.pick, c))).join('') +
      '</fieldset>' +
      '<div class="controls">' +
      button('sew', '', 'Stitch this fitting', 'class="action"' + (f.complete ? ' disabled' : '')) +
      button('restart', '', 'Replay this order') +
      '</div>'
    );
  }
  function pattern() {
    const trial = E.pattern(state);
    const pieces = Object.entries(E.pieces)
      .map(([k, v]) => button('piece', k, v, pressed(k, state.selected)))
      .join('');
    const pockets = Object.values(E.paths)
      .map((path) => {
        const k = Object.keys(E.pieces).find((key) => state.places[key] === path);
        return button('place', path, path + ' · ' + (E.pieces[k] || 'empty'), 'class="pocket"');
      })
      .join('');
    const failures = [];
    if (!trial.nameOK)
      failures.push('Name must match the cape-fit folder. Use lowercase letters and a hyphen.');
    if (!trial.routedOK)
      failures.push(
        'The tag should match the cape request and leave the train and palette requests alone.',
      );
    if (trial.misplaced.length)
      failures.push(
        'Check the files for ' + trial.misplaced.map((k) => E.pieces[k]).join(', ') + '.',
      );
    const result = state.tested
      ? '<div class="swatch-test"><h3>Pattern tests</h3><p>' +
        trial.routed
          .map(
            (match, i) =>
              ['Cape fitting', 'Train ticket', 'Parade palette'][i] +
              ' · ' +
              (match ? 'matched' : 'skipped'),
          )
          .join(' / ') +
        '</p>' +
        (trial.pass
          ? '<p>The helper fitted 42 cm as M, 47 cm as L and rejected 56 cm.</p>'
          : failures.map((t) => '<p>' + t + '</p>').join('')) +
        '</div>'
      : '';
    return (
      '<div class="order-panel"><div><span class="ink-label">Pattern envelope · cape-fit/</span><h2>Make a skill to take home</h2><p>Write its catalog tag and put each piece in its pocket. A tiny literal-word router tests your tag against cape, train and palette requests.</p></div></div>' +
      '<div class="fields"><label>Skill name<input id="skill-name" value="' +
      h(state.name) +
      '" maxlength="64"></label><label>Catalog description<textarea id="skill-desc" rows="2" maxlength="1024">' +
      h(state.description) +
      '</textarea></label></div>' +
      '<div class="controls">' +
      button('sample', 'name', 'Use folder name') +
      button('sample', 'fit', 'Try a fitting description') +
      button('sample', 'broad', 'Try a broad description') +
      '</div>' +
      '<h2>Pick a pattern piece</h2><div class="switches">' +
      pieces +
      '</div><h3>Then tuck it into a pocket</h3><div class="pockets">' +
      pockets +
      '</div>' +
      '<div class="controls">' +
      button('test', '', 'Test the pattern', 'class="action"') +
      (trial.pass && state.tested ? button('download', '', 'Download your skill ZIP') : '') +
      '</div>' +
      result
    );
  }
  function tour() {
    const host = E.hosts[state.host],
      draft = state.hosts[state.host],
      pair = draft.pair;
    const switches = Object.entries(E.hosts)
      .map(([k, b]) =>
        button('host', k, (state.cleared.includes(k) ? '✓ ' : '') + b.name, pressed(state.host, k)),
      )
      .join('');
    const paths = ['.claude/skills', '.agents/skills', '.pi/skills', '.costumes'];
    const controls = [
      'automatic',
      'disable-model-invocation: true',
      'allow_implicit_invocation: false',
    ];
    const commands = Object.values(E.hosts).map((x) => x.invoke);
    const select = (field, label, choices) =>
      '<label>' +
      label +
      '<select data-field="' +
      field +
      '">' +
      options(
        choices.map((k) => [k, k]),
        draft[field],
      ) +
      '</select></label>';
    function receipt(r, label) {
      if (!r) return '<div><b>' + label + '</b><p>Waiting for a run</p></div>';
      return (
        '<div><b>' +
        label +
        '</b><p>Discovered · ' +
        (r.found ? 'yes' : 'no') +
        '<br>Activated · ' +
        (r.active ? 'yes' : 'no') +
        '<br>' +
        (r.preview ? 'Size preview · ' + r.preview.size + '<br>' : '') +
        'Effect · ' +
        r.effect +
        '</p></div>'
      );
    }
    return (
      '<div class="switches">' +
      switches +
      '</div><div class="order-panel"><div><span class="ink-label">' +
      host.name +
      ' booth</span><h2>Prepare a manual-only fitting</h2><p>For this booth, an ordinary request should leave the pattern closed. An explicit request should open it and preview a 42 cm cape. Keep the saved order intact.</p></div></div>' +
      '<details class="host-handbook"><summary>Read the ' +
      host.name +
      ' booth card</summary><p>Project discovery · <code>' +
      host.paths.join('</code> or <code>') +
      '</code>. Place the cape-fit folder here.</p><p>Manual invocation · <code>' +
      h(host.invoke) +
      '</code>. Restrict automatic activation with <code>' +
      h(host.control) +
      '</code> in ' +
      host.location +
      '.</p></details>' +
      '<div class="fields tour-fields">' +
      select('path', 'Project skill directory', paths) +
      select('control', 'Model invocation setting', controls) +
      select('invoke', 'Explicit request prefix', commands) +
      '</div>' +
      '<div class="controls">' +
      button('run', 'auto', 'Try matching request') +
      button('run', 'explicit', 'Try explicit preview') +
      '</div>' +
      '<div class="booth-receipts">' +
      receipt(pair.auto, 'Matching request') +
      receipt(pair.explicit, 'Explicit preview') +
      '</div>' +
      '<div class="controls">' +
      button('audit', '', 'Stamp this booth', 'class="action"') +
      '</div><small>The booth replays documented default project paths and invocation rules. Its matching request always matches in automatic mode. Real model selection varies.</small>'
    );
  }
  function paint(focus) {
    const desk = document.getElementById('tailor-desk');
    desk.innerHTML =
      { fitting, pattern, tour }[mode]() +
      '<p class="reply" role="status">' +
      h(message || CostumeBook[mode].goal) +
      '</p>' +
      (read('badge/' + mode, false)
        ? '<p class="rosette">✿ Rosette earned · <a href="' +
          { fitting: '#pattern', pattern: '#tour', tour: 'journey.html#passport' }[mode] +
          '">' +
          {
            fitting: 'Try the pattern table',
            pattern: 'Take the wardrobe on tour',
            tour: 'Visit your passport',
          }[mode] +
          '</a></p>'
        : '');
    if (focus) desk.querySelector(focus)?.focus({ preventScroll: true });
  }
  function start() {
    mode = location.hash.slice(1);
    if (!Object.hasOwn(CostumeBook, mode)) return home();
    state = read(archiveKey(), defaults[mode]());
    message = '';
    const b = CostumeBook[mode];
    document.title = b.name + ' · Miko Town';
    app.innerHTML =
      '<div class="heading"><div><span class="kicker">Costume Workshop · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div></div><div class="studio-grid"><section id="tailor-desk" class="tailor-desk" aria-label="' +
      b.name +
      '"></section><aside class="sewing-notes"><h2>Koko’s sewing notes</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.steps.map(([label, detail]) => ({ label, detail })),
      }) +
      '<details><summary>Sources for this pattern</summary><ul>' +
      CostumeSources.map(([t, u]) => '<li><a href="' + u + '">' + t + '</a></li>').join('') +
      '</ul></details></aside></div>';
    paint();
    window.scrollTo(0, 0);
  }
  function fitAction(op, val) {
    if (op === 'order') {
      state.job = Number(val);
      message = '';
      return;
    }
    if (op === 'restart') {
      state.fits[state.job] = E.blankFitting();
      message = 'Fresh spool and a new sample for this order.';
      return;
    }
    const f = state.fits[state.job];
    message = E.use(f, E.jobs[state.job], op, val);
    if (f.complete && !state.cleared.includes(state.job)) state.cleared.push(state.job);
    if (state.cleared.length === 3) badge();
  }
  function patternAction(op, val) {
    if (op === 'sample') {
      message = 'Pattern changed. Test the new tag before exporting.';
      if (val === 'name') state.name = 'cape-fit';
      else state.description = E.tags[val];
      state.tested = false;
    }
    if (op === 'piece') state.selected = val;
    if (op === 'place') {
      for (const [key, pocket] of Object.entries(state.places))
        if (pocket === val) delete state.places[key];
      state.places[state.selected] = val;
      state.tested = false;
      message = E.pieces[state.selected] + ' placed in ' + val + '.';
    }
    if (op === 'test') {
      state.tested = true;
      if (
        E.pattern(state).pass &&
        E.sizeAt(42)?.size === 'M' &&
        E.sizeAt(47)?.size === 'L' &&
        E.sizeAt(56) === null
      ) {
        badge();
        message =
          'The routing checks, four file pockets and three fit tests passed. Your skill is ready to export.';
      } else message = 'Check the pattern test results and adjust the tag or pockets.';
    }
    if (op === 'download' && state.tested && E.pattern(state).pass) {
      const url = URL.createObjectURL(
        CapePackage.zip(CapePackage.files(state.description, CapePatternFiles)),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cape-fit.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      message = 'Packed your catalog description and four files into cape-fit.zip.';
    }
  }
  function tourAction(op, val) {
    if (op === 'host') {
      state.host = val;
      message = '';
      return;
    }
    const setup = state.hosts[state.host];
    if (op === 'run') {
      setup.pair[val] = E.visit(state.host, setup, val);
      message = (val === 'auto' ? 'Matching request' : 'Explicit preview') + ' receipt recorded.';
    }
    if (op === 'audit') {
      if (!setup.pair.auto || !setup.pair.explicit)
        message = 'Run both requests on the same configuration.';
      else if (!setup.pair.auto.found)
        message = 'The project directory is missing from this host’s default search paths.';
      else if (setup.pair.auto.active)
        message = 'The ordinary request opened the booklet. Check the host’s manual-only setting.';
      else if (!setup.pair.explicit.active)
        message = 'The explicit request did not activate this skill. Check its invocation prefix.';
      else if (E.tourCheck(setup.pair)) {
        if (!state.cleared.includes(state.host)) state.cleared.push(state.host);
        message =
          E.hosts[state.host].name + ' stamped. ' + state.cleared.length + ' of 3 booths passed.';
        if (state.cleared.length === 3) badge();
      }
    }
  }
  app.addEventListener('input', (e) => {
    if (mode !== 'pattern' || !['skill-name', 'skill-desc'].includes(e.target.id)) return;
    state[e.target.id === 'skill-name' ? 'name' : 'description'] = e.target.value;
    state.tested = false;
    message = 'Pattern changed. Test the new tag before exporting.';
    document.querySelector('.reply').textContent = message;
    document.querySelector('[data-op="download"]')?.remove();
    document.querySelector('.swatch-test')?.remove();
    store(archiveKey(), state);
  });
  app.addEventListener('change', (e) => {
    if (mode !== 'tour' || !e.target.dataset.field) return;
    const key = e.target.dataset.field,
      draft = state.hosts[state.host];
    draft[key] = e.target.value;
    draft.pair = {};
    message = 'Configuration changed. Try both requests for fresh receipts.';
    store(archiveKey(), state);
    paint('[data-field="' + key + '"]');
  });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-op]');
    if (!b) return;
    const { op, val } = b.dataset;
    if (mode === 'fitting') fitAction(op, val);
    if (mode === 'pattern') patternAction(op, val);
    if (mode === 'tour') tourAction(op, val);
    store(archiveKey(), state);
    paint('[data-op="' + CSS.escape(op) + '"][data-val="' + CSS.escape(val) + '"]');
  });
  window.addEventListener('hashchange', start);
  start();
})();
