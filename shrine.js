(async () => {
  const el = (id) => document.getElementById(id),
    esc = MikoFlow.clean,
    lesson = ShrineLesson,
    key = 'miko-shrine-v1/';
  const places = { desk: 'Guestbook', garden: 'Search garden', bridge: 'Courier bridge' };
  const positions = { desk: [27, 52], garden: [75, 54], bridge: [47, 91] };
  const btn = (cmd, v, label) =>
    '<button type="button" data-cmd="' + cmd + '" data-v="' + v + '">' + label + '</button>';
  const walk = (v) => btn('walk', v, 'Walk to the ' + places[v].toLowerCase() + ' →');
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
  el('references').innerHTML = lesson.sources
    .map(
      (x) => '<li>' + esc(x.uses) + ' <a href="' + esc(x.url) + '">' + esc(x.title) + '</a></li>',
    )
    .join('');
  el('shrine-flow').innerHTML = MikoFlow.html({
    example: lesson.example,
    stages: [
      {
        label: 'Retire K-1',
        detail:
          'Check Koko and K-1 together. Keep the ID, clear its value and advance its revision. Hide summaries that depended on it.',
      },
      {
        label: 'Check recall',
        detail:
          'The index can still match the old text. The agent checks the current source and revision before allowing the hit into its answer.',
      },
      {
        label: 'Clean and rebuild',
        detail:
          'Remove the stale index entry and rebuild Koko’s summary from the remaining plum-tea note. Fig’s rabbit belongs to a different guest.',
      },
      {
        label: 'Check the courier',
        detail:
          'Compare the queued revision 1 with the retired source at revision 2. Discard the old job. A retried cleanup has nothing left to remove.',
      },
    ],
  });
  let sqlite;
  try {
    sqlite = await sqlite3InitModule();
  } catch (e) {
    el('task').textContent = 'The local memory store could not open';
    el('prompt').textContent = 'Reload this page to retry, or run the Python example below.';
    console.error(e);
    return;
  }
  let game = createShrineGame(sqlite, read('moves'));
  el('sqlite-version').textContent =
    'Live SQLite ' +
    sqlite.version.libVersion +
    ' · FTS5 search · one database in this tab. The notebook restores your moves on reload.';
  function lastText(r) {
    if (!r) return '';
    switch (r.kind) {
      case 'walk':
        return 'Michi and Koko arrived at the ' + places[r.place].toLowerCase() + '.';
      case 'retire':
        return (
          'K-1 is now at revision ' +
          r.revision +
          '. Its value is empty. The old summary is withheld pending a rebuild.'
        );
      case 'search':
        return (
          r.guest +
          ' · ' +
          (r.channel === 'index' ? 'index only' : 'agent recall') +
          ' · “' +
          r.term +
          '” → ' +
          (r.hits.length ? r.hits.join(' / ') : 'no hits') +
          '.'
        );
      case 'summary':
        return (
          r.guest +
          '’s summary → ' +
          (r.body || 'withheld') +
          ' · source revisions: ' +
          (r.ingredients.map((i) => i.fact + '@' + i.revision).join(', ') || 'none') +
          '.'
        );
      case 'preview':
        return (
          'Unchecked delivery in a rolled-back trial: the index returned ' +
          r.index.join(' / ') +
          ' The guarded agent found ' +
          r.app.length +
          ' hits. The real database is back where you left it.'
        );
      case 'worker':
        return 'The bridge worker ' + r.outcome + '. Its queue entry is gone.';
      case 'sweep':
        return (
          'Removed ' +
          r.removed +
          ' stale search petal. Koko’s rebuilt summary says “' +
          game.store.summary('Koko') +
          '”'
        );
      case 'explained':
        return 'That evidence establishes what the agent can recall now. Copies still need attention.';
      case 'rewind':
        return 'The clock returned to just after K-1 was retired. Your first timeline is saved.';
      case 'won':
        return 'Both orders preserved Fig’s rabbit and Koko’s tea. You earned the paper-crane charm.';
    }
  }
  function map(s) {
    const [x, y] = positions[s.place],
      cats = document.querySelector('.cats');
    cats.style.left = x + '%';
    cats.style.top = y + '%';
    el('map')
      .querySelectorAll('[data-walk]')
      .forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.walk === s.place));
        b.disabled = s.phase === 'won';
      });
    el('charm').textContent = s.phase === 'won' ? '✿ Paper-crane charm' : '';
  }
  function ledger() {
    const t = game.store.snapshot(),
      field = (title, lines) =>
        '<article><h3>' +
        title +
        '</h3>' +
        lines.map((v) => '<p>' + esc(v) + '</p>').join('') +
        '</article>';
    el('ledgers').innerHTML =
      field(
        'Source slips',
        t.facts.map(
          (f) => f.id + ' · ' + f.guest + ' · r' + f.revision + ' · ' + (f.body || 'retired'),
        ),
      ) +
      field(
        'Search petals',
        t.petals.map((p) => p.id + ' · ' + p.guest + ' · indexed r' + p.revision),
      ) +
      field(
        'Guest summaries',
        t.summaries.map((r) => r.guest + ' · ' + (r.dirty ? 'withheld' : r.body)),
      ) +
      field(
        'Courier bag',
        t.jobs.length
          ? t.jobs.map((j) => j.guest + ' · ' + j.fact + ' · queued r' + j.revision)
          : ['Empty'],
      );
  }
  function screen(s) {
    if (s.phase === 'select')
      return [
        'Chapter 1 · The guestbook',
        'Choose Koko’s source slip',
        'Her old nickname is Bean. Keep her plum-tea note and Fig’s rabbit safe.',
        s.place === 'desk'
          ? btn('retire', 'F-1', 'F-1 · Fig’s rabbit') +
            btn('retire', 'K-1', 'K-1 · Koko’s nickname') +
            btn('retire', 'K-2', 'K-2 · Koko’s tea')
          : walk('desk'),
      ];
    if (s.phase === 'inspect') {
      const next = ['index', 'recall', 'fig', 'summary'].find((k) => !s.evidence.includes(k));
      const hints = {
        index: 'Search Koko for Bean with the index-only reader.',
        recall: 'Use the same guest and word with the agent-recall reader.',
        fig: 'Select Fig, search for Bean, and use agent recall.',
        summary: 'Read Koko’s summary at the guestbook. Inspect which source revisions it used.',
      };
      const dest = next === 'summary' ? 'desk' : 'garden';
      return [
        'Chapter 2 · Four observations',
        'Where does Bean still appear?',
        hints[next],
        s.place === dest ? '' : walk(dest),
      ];
    }
    if (s.phase === 'explain')
      return [
        'Chapter 2 · Explain the evidence',
        'What can you tell Koko now?',
        'You saw the index, guarded recall, Fig’s separate fact, and Koko’s old summary.',
        btn('explain', 'erased', 'Every stored copy has been erased') +
          btn('explain', 'withheld', 'Live recall withholds the old nickname') +
          btn('explain', 'everyone', 'Erase Bean for every guest'),
      ];
    if (s.phase === 'race') {
      const need = s.order.length
        ? s.order[0] === 'worker'
          ? 'sweep'
          : 'worker'
        : s.trials.length
          ? s.trials[0].order[0] === 'worker'
            ? 'sweep'
            : 'worker'
          : null;
      let controls = '';
      for (const k of need ? [need] : ['sweep', 'worker']) {
        const location = k === 'sweep' ? 'garden' : 'bridge';
        controls +=
          s.place === location
            ? btn(
                'job',
                k,
                k === 'sweep' ? 'Clean the index and rebuild' : 'Deliver the queued slip',
              )
            : walk(location);
      }
      if (s.place === 'bridge' && !s.order.includes('worker'))
        controls += btn('preview', '', 'Preview an unchecked delivery');
      const ordering = s.trials.length
        ? 'The second timeline must start in the opposite place.'
        : 'Choose which to run first. Both the garden and the bridge have work left.';
      return [
        'Chapter 3 · Timeline ' + (s.trials.length + 1) + ' of 2',
        'Can the old slip come back?',
        s.order.length
          ? 'Complete the other operation and inspect the surviving records.'
          : ordering,
        controls,
      ];
    }
    if (s.phase === 'rewind')
      return [
        'Chapter 3 · First timeline recorded',
        'Rewind the courier clock',
        'Compare both arrival orders from the same retired source. Your first result stays in the notebook.',
        btn('rewind', '', 'Replay with the opposite order'),
      ];
    if (s.phase === 'audit')
      return [
        'Final challenge · Scope of the receipt',
        'What did the shrine verify?',
        'Both timelines have an empty queue and a rebuilt summary. Which statement can the guestbook support?',
        btn('audit', 'weights', 'All model weights and backups forgot Bean') +
          btn('audit', 'live', 'Koko’s live stores passed the scoped checks'),
      ];
    return [
      'Graduation · Two timelines complete',
      'Paper-crane charm earned',
      'Koko keeps her plum tea. Fig’s rabbit still answers to Bean. Your receipt includes the observations and final records for both delivery orders.',
      btn('export', '', 'Save my shrine notebook') + btn('restart', '', 'Visit the shrine again'),
    ];
  }
  function draw(feedback, focus = false) {
    const s = game.state,
      [chapter, title, hint, controls] = screen(s);
    el('chapter').textContent = chapter + ' · ' + places[s.place];
    el('task').textContent = title;
    el('prompt').textContent = hint;
    const atDesk =
      ['inspect', 'explain', 'race', 'rewind', 'audit'].includes(s.phase) && s.place === 'desk';
    el('moves').innerHTML =
      controls +
      (atDesk
        ? btn('summary', 'Koko', 'Read Koko’s summary') +
          btn('summary', 'Fig', 'Read Fig’s summary')
        : '');
    el('probe').hidden = s.place !== 'garden' || s.phase === 'won';
    el('feedback').textContent = feedback ?? lastText(s.last);
    el('stamps').innerHTML = [
      ...s.evidence.map((k) => game.evidenceNames[k]),
      ...s.trials.map((t) =>
        t.order.map((x) => (x === 'sweep' ? 'Garden' : 'Courier')).join(' → '),
      ),
    ]
      .map((x) => '<span>✓ ' + esc(x) + '</span>')
      .join('');
    map(s);
    ledger();
    if (focus) el('task').focus({ preventScroll: true });
  }
  function act(type, v, focus = true) {
    if (type === 'restart') {
      game.close();
      game = createShrineGame(sqlite);
      save('moves', []);
      draw('A fresh guestbook is open.', true);
      return;
    }
    if (type === 'export') {
      const s = game.state,
        data = {
          game: lesson.title,
          sqlite: sqlite.version.libVersion,
          moves: s.moves,
          evidence: s.evidence,
          trials: s.trials,
        };
      const u = URL.createObjectURL(
          new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
        ),
        a = document.createElement('a');
      a.href = u;
      a.download = 'forget-me-not-notebook.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
      return;
    }
    if (!game.move(type, v)) {
      const wrong = {
        retire:
          v === 'F-1'
            ? 'Fig owns that slip. Her rabbit’s name should survive Koko’s request.'
            : 'That is Koko’s tea preference. Find her nickname slip.',
        explain:
          'The index-only search still found the nickname, and Fig owns a different memory. Compare that with Koko’s guarded result.',
        audit:
          'These checks exercised the live application, its queue and its indexes. A backup or model would need a separate investigation.',
      };
      if (wrong[type]) el('feedback').textContent = wrong[type];
      return;
    }
    save('moves', game.state.moves);
    if (game.state.phase === 'won') save('stamp/shrine', true);
    draw(undefined, focus);
  }
  el('map').addEventListener('click', (e) => {
    const b = e.target.closest('[data-walk]');
    if (b) act('walk', b.dataset.walk, false);
  });
  el('map').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const i = game.places.indexOf(game.state.place),
      place = game.places[(i + (e.key === 'ArrowLeft' ? 2 : 1)) % 3];
    act('walk', place, false);
    el('map')
      .querySelector('[data-walk="' + place + '"]')
      .focus({ preventScroll: true });
  });
  el('moves').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cmd]');
    if (b) act(b.dataset.cmd, b.dataset.v || undefined);
  });
  el('probe').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    act(
      'search',
      { guest: form.get('guest'), term: form.get('term'), channel: form.get('channel') },
      false,
    );
  });
  draw();
})();
