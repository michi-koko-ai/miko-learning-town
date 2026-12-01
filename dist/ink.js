(() => {
  const D = InkDungeon,
    el = (id) => document.getElementById(id),
    key = 'miko-ink-dungeon-v1/';
  const esc = MikoFlow.clean;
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
  let s = D.replay(read('moves')),
    tokenIndex = 0;
  const fmt = (n) => n.toFixed(3),
    x = { plain: 19, call: 48, result: 79 };
  const btn = (cmd, v, label) =>
    '<button type="button" data-cmd="' + cmd + '" data-v="' + v + '">' + label + '</button>';
  function targetToken(i) {
    const c = D.cardAt(s),
      k = s.lens;
    if (!k) return;
    const slice = c.scores[k],
      nll = slice.tokenNll[i],
      prob = Math.exp(-nll);
    el('token-info').textContent =
      'Token ' +
      (i + 1) +
      ' · ' +
      JSON.stringify(slice.pieces[i]) +
      ' · probability ' +
      (prob * 100).toFixed(2) +
      '% · loss ' +
      fmt(nll) +
      ' nats × ' +
      (5 - i) +
      '/15 = ' +
      fmt(nll * D.book.weights[i]) +
      ' weighted nats.';
    el('strip')
      .querySelectorAll('[data-token]')
      .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.token) === i)));
  }
  function page(c) {
    el('story').innerHTML =
      '<b>Story so far</b> ' +
      esc(c.story) +
      '<br><b>Known ending</b> <q>' +
      esc(c.continuation.trim()) +
      '</q><br><b>Candidate</b> <code>' +
      esc(c.call) +
      '</code>' +
      (s.seen.includes('result') ? ' → <b>' + esc(c.result) + '</b>' : '');
    el('meter').innerHTML = D.lenses
      .map(
        (k) =>
          '<span>' +
          D.names[k] +
          ' · <b>' +
          (s.seen.includes(k) ? fmt(D.loss(c.scores[k])) : 'unread') +
          '</b></span>',
      )
      .join('');
    el('strip').innerHTML = '';
    el('token-info').textContent = '';
    if (!s.lens) return;
    const sc = c.scores[s.lens];
    el('strip').innerHTML = sc.pieces
      .map(
        (piece, i) =>
          '<button type="button" data-token="' +
          i +
          '"><small>Token ' +
          (i + 1) +
          '</small><b>' +
          esc(piece === ' ' ? '␠ space' : piece) +
          '</b></button>',
      )
      .join('');
    targetToken(tokenIndex);
  }
  function map() {
    const active = ['hunt', 'baseline', 'judge'].includes(s.stage),
      positions = [23, 55, 89];
    const kitten = document.querySelector('.kittens');
    kitten.style.left = (s.lens ? x[s.lens] : 11) + '%';
    kitten.style.top = [28.4, 60.9, 94.3][s.floor] + '%';
    const seals = ['🍄 Mushroom seal', '✧ Origami seal', '✦ Dragon seal'];
    el('floor-seals').innerHTML = seals
      .slice(0, s.decisions.length)
      .map((label) => '<span>' + label + '</span>')
      .join('');
    el('map-seal').textContent =
      s.stage === 'won'
        ? '✦ Ink Dragon’s Spellbook'
        : s.stage === 'stairs'
          ? '✦ Floor seal earned'
          : '';
    el('shelves').innerHTML = active
      ? D.lenses
          .map(
            (k) =>
              '<button type="button" data-lens="' +
              k +
              '" style="top:' +
              positions[s.floor] +
              '%;left:' +
              x[k] +
              '%" aria-pressed="' +
              (k === s.lens) +
              '">' +
              (s.seen.includes(k) ? '✓ ' : '') +
              D.names[k] +
              '</button>',
          )
          .join('')
      : '';
  }
  function draw(note = '', focus = false) {
    const room = D.rooms[s.floor],
      c = D.cardAt(s),
      r = D.compare(c),
      shelf = ['shelf', 'audit', 'won'].includes(s.stage);
    el('depth').textContent = 'Floor ' + (s.floor + 1) + ' of 3 · ' + room.enemy;
    el('target').hidden = s.stage === 'audit' || s.stage === 'won';
    el('target').textContent = shelf
      ? 'Bind the dragon’s training book. It has space for exactly three of seven annotations.'
      : room.goal;
    const lenses = D.lenses.map((k) => btn('lens', k, D.names[k])).join('');
    const views = {
      hunt: [
        room.name,
        'Walk to each of the three lenses. They score exactly the same five known tokens. Tap a token below to inspect the probability assigned by the model.',
        lenses,
      ],
      baseline: [
        'Choose the stronger baseline',
        'Which version already predicted the ending better before the tool supplied its answer? Pick the smaller of the two baseline losses.',
        btn('baseline', 'plain', 'Bare page') + btn('baseline', 'call', 'Empty call'),
      ],
      judge: [
        'Keep this annotation?',
        'Subtract the answered-call loss from the stronger baseline. The required improvement on this floor is ' +
          fmt(room.threshold) +
          ' nats. Choose what goes into the book.',
        btn('judge', 'keep', 'Keep the annotation') + btn('judge', 'skip', 'Leave it out'),
      ],
      stairs: [
        room.enemy + ' yields a seal',
        'Improvement ' +
          fmt(r.gain) +
          ' nats. The floor’s requirement was ' +
          fmt(room.threshold) +
          '. The manuscript decision is saved.',
        btn('descend', '', s.floor === 2 ? 'Open the dragon’s shelf' : 'Take the stairs down'),
      ],
      shelf: [
        'Tune the dragon’s threshold',
        'Choose a cutoff, inspect which pages it keeps, then bind exactly three. Every page uses the same two-baseline test.',
        [0.25, 1, 2]
          .map((t) => btn('dial', t, (s.threshold === t ? '✓ ' : '') + t + ' nats'))
          .join('') + btn('bind', '', 'Bind the book'),
      ],
      audit: [
        'Can prediction loss certify a fact?',
        'A forged register gives an answer that happens to match a story. Its measured gain passes the cutoff. A travel agent now asks whether the ferry is really running. What should it do?',
        btn('trust', 'always', 'Trust the training-page score') +
          btn('trust', 'verify', 'Check a current ferry source'),
      ],
      won: [
        'Ink Dragon’s Spellbook earned',
        'You read the same true tokens three ways, found a misleading call-only clue, and bound a three-page training selection.',
        btn('export', '', 'Save my spellbook') + btn('restart', '', 'Explore the dungeon again'),
      ],
    };
    const [title, hint, controls] = views[s.stage];
    el('task').textContent = title;
    el('tip').textContent = hint;
    el('moves').innerHTML = controls;
    el('response').textContent = note;
    map();
    page(c);
    el('dragon-shelf').hidden = !shelf;
    if (shelf) {
      const keep = D.kept(s.threshold);
      el('shelf-rule').textContent =
        'Cutoff ' + fmt(s.threshold) + ' nats · ' + keep.length + ' of 7 pages accepted.';
      el('keepers').innerHTML = D.book.cards
        .map(
          (c) =>
            '<span class="' +
            (keep.includes(c.id) ? 'kept' : '') +
            '">' +
            (keep.includes(c.id) ? '✓ Keep' : 'Leave') +
            ' · ' +
            esc(c.id) +
            ' · ' +
            fmt(D.compare(c).gain) +
            '</span>',
        )
        .join('');
    }
    if (focus) el('task').focus({ preventScroll: true });
  }
  function act(cmd, v) {
    if (cmd === 'restart') {
      s = D.initial();
      tokenIndex = 0;
      save('moves', []);
      draw('The inkcap opened the seal press again.', true);
      return;
    }
    if (cmd === 'export') {
      const accepted = D.kept(s.threshold).map((id) => D.book.cards.find((c) => c.id === id));
      const url = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              {
                game: 'Inkcap Spellbook Dungeon',
                model: D.book.model,
                revision: D.book.revision,
                weights: D.book.weights,
                threshold: s.threshold,
                moves: s.moves,
                decisions: s.decisions,
                accepted,
              },
              null,
              2,
            ),
          ],
          { type: 'application/json' },
        ),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'inkcap-spellbook.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (cmd === 'dial') v = Number(v);
    if (!D.move(s, cmd, v === '' ? undefined : v)) {
      if (cmd === 'baseline')
        el('response').textContent =
          'A lower loss means better prediction. Compare the bare-page and empty-call numbers again.';
      if (cmd === 'judge')
        el('response').textContent =
          'The gain is ' +
          fmt(D.compare(D.cardAt(s)).gain) +
          ' nats. Keep a page only if its gain reaches this floor’s requirement.';
      if (cmd === 'bind')
        el('response').textContent =
          'This cutoff keeps ' +
          D.kept(s.threshold).length +
          ' pages. Exactly three fit the binding.';
      if (cmd === 'trust')
        el('response').textContent =
          'This score measured the prediction of a known continuation. The ferry’s current status needs its own evidence.';
      return;
    }
    save('moves', s.moves);
    if (s.stage === 'won') save('stamp/book', true);
    tokenIndex = 0;
    const note =
      cmd === 'lens'
        ? 'Michi read the ' +
          D.names[v].toLowerCase() +
          ' lens. Its weighted loss is ' +
          fmt(D.loss(D.cardAt(s).scores[v])) +
          ' nats.'
        : '';
    draw(note, cmd !== 'lens');
  }
  el('moves').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cmd]');
    if (!b) return;
    const { cmd, v } = b.dataset;
    act(cmd, v);
    if (cmd === 'lens') {
      const next = el('moves').querySelector('[data-cmd="lens"][data-v="' + v + '"]');
      (next || el('task')).focus({ preventScroll: true });
    }
  });
  el('shelves').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lens]');
    if (b) {
      act('lens', b.dataset.lens);
      el('shelves')
        .querySelector('[data-lens="' + b.dataset.lens + '"]')
        ?.focus({ preventScroll: true });
    }
  });
  el('strip').addEventListener('click', (e) => {
    const b = e.target.closest('[data-token]');
    if (b) {
      tokenIndex = Number(b.dataset.token);
      targetToken(tokenIndex);
    }
  });
  el('ink-flow').innerHTML = MikoFlow.html({
    example:
      'The call names a red lantern before its result says red. How much extra information does the result itself supply?',
    stages: [
      {
        label: 'Bare page',
        detail: 'Score the five known next tokens with the original story alone.',
      },
      {
        label: 'Empty call',
        detail:
          'Prefix the same story with the tool name and arguments. The argument already contains the word red.',
      },
      {
        label: 'Answered call',
        detail:
          'Include the actual register result in the prefix. Score the identical five target token IDs at their original positions relative to the story.',
      },
      {
        label: 'Keep or leave',
        detail:
          'Subtract the answered-call loss from the smaller baseline loss. Compare the gain against the chosen threshold before adding a training example.',
      },
    ],
  });
  draw();
})();
