(() => {
  const E = Karuta,
    $ = (id) => document.getElementById(id),
    prefix = 'miko-karuta-v1/';
  const read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(prefix + k));
    } catch {
      return null;
    }
  };
  const save = (k, v) => {
    try {
      localStorage.setItem(prefix + k, JSON.stringify(v));
    } catch {}
  };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const pct = (n) => {
    if (n === 0 || n === 1) return 100 * n + '%';
    if (n < 0.0001) return '<0.01%';
    if (n > 0.9999) return '>99.99%';
    return (100 * n).toFixed(2) + '%';
  };
  const steps = [
    'Learn what a model can propose. Get one current reading and help Michi reach the other bank.',
    'The painted notice can disagree with the tool. Help Koko finish using this morning’s evidence.',
    'The Painted Echo wants another tool call. Keep Koko’s first receipt and use it to finish the hand.',
  ];
  let modelSetSha256 = null;
  let book,
    grades,
    current = 0,
    query = 8,
    pair = [],
    feedback = '';
  const records = {},
    stamps = new Set();
  const ribbons = [E.hands[0].ribbon, E.hands[1].ribbon];
  function syncStamps() {
    for (const h of E.hands) if (read('stamp/' + h.id) === true) stamps.add(h.id);
  }
  function drawGame() {
    syncStamps();
    const h = E.hands[current],
      run = E.play(book, h, records[h.id]);
    const p = E.infer(book, h.model, E.row(h.ribbon, h.poster, run.observed));
    $('number').textContent = 'Hand ' + (current + 1) + ' of 3';
    $('hand-title').textContent = h.title;
    $('objective').textContent = steps[current];
    $('poster').textContent = cap(h.poster);
    $('live').textContent =
      run.observed === 'unknown' ? 'Unread' : cap(run.observed) + ' · receipt 1';
    $('pins').textContent =
      stamps.size === 3 ? '✦ Firefly Reader earned' : stamps.size + '/3 lantern cards earned';
    $('proposal').textContent = run.outcome
      ? 'Hand complete. The verified action was ' + (run.outcome === 'crossed' ? 'Cross.' : 'Wait.')
      : 'Model proposes ' +
        cap(p.proposal) +
        ' · ' +
        pct(p.confidence) +
        ' of its next-token probability.';
    $('follow').disabled = Boolean(run.outcome);
    $('cards')
      .querySelectorAll('button')
      .forEach((b) => (b.disabled = Boolean(run.outcome)));
    $('feedback').textContent =
      feedback ||
      run.trace.at(-1)?.message ||
      'Koko needs evidence from the bridge. Choose a card to start the agent loop.';
    $('feedback').className = run.outcome ? 'finished' : '';
    $('next').hidden = !(run.outcome && current < 2);
    $('again').hidden = !run.outcome;
    $('hands').innerHTML = E.hands
      .map(
        (hand, i) =>
          '<button type="button" class="quiet" data-hand="' +
          i +
          '" aria-pressed="' +
          (current === i) +
          '" ' +
          (i && !stamps.has(E.hands[i - 1].id) ? 'disabled' : '') +
          '>' +
          (stamps.has(hand.id) ? '✓ ' : '') +
          hand.title +
          '</button>',
      )
      .join('');
    $('trace').innerHTML = run.trace.length
      ? run.trace
          .map(
            (t) =>
              '<li><b>' +
              cap(t.proposed) +
              '</b> proposed · ' +
              cap(t.action) +
              ' played · ' +
              (t.accepted ? 'accepted' : 'refused') +
              '. ' +
              t.message +
              '</li>',
          )
          .join('')
      : '<li>No tool calls or decisions yet.</li>';
    document.querySelector('.pavilion').dataset.state = run.outcome || run.observed;
  }
  function deal(i) {
    if (!E.hands[i] || (i > 0 && !stamps.has(E.hands[i - 1].id))) return;
    current = i;
    save('hand', i);
    feedback = '';
    drawGame();
  }
  function choose(action) {
    const h = E.hands[current],
      prior = records[h.id],
      before = E.play(book, h, prior);
    if (before.outcome) return;
    const next = E.play(book, h, [...prior, action]),
      event = next.trace.at(-1);
    if (
      event.accepted ||
      !before.trace.some((x) => !x.accepted && x.choice === action && x.before === event.before)
    ) {
      records[h.id] = [...prior, action];
      save('moves/' + h.id, records[h.id]);
    }
    feedback = event.message;
    if (next.outcome) {
      stamps.add(h.id);
      save('stamp/' + h.id, true);
    }
    if (stamps.size === 3) save('stamp/mat', true);
    drawGame();
  }
  const controls = ['deck', 'seed', 'ribbon', 'lab-poster', 'lab-live', 'edit'];
  function setControl(id, v) {
    if ([...$(id).options].some((o) => o.value === String(v))) $(id).value = String(v);
  }
  function gradesView() {
    $('scores').innerHTML =
      '<table><caption>Held-out scores by training run</caption><thead><tr><th>Seed</th><th>Matching deck</th><th>Mixed deck</th></tr></thead><tbody>' +
      [0, 1, 2, 3, 4]
        .map(
          (seed) =>
            '<tr><th>' +
            seed +
            '</th>' +
            ['matching', 'mixed']
              .map((mode) => {
                const id = mode + '-' + seed,
                  s = grades[id];
                return (
                  '<td><button data-run="' +
                  id +
                  '" aria-label="Inspect ' +
                  mode +
                  ' seed ' +
                  seed +
                  '">' +
                  s.held.join('/') +
                  ' correct<br><small>' +
                  s.conflict.join('/') +
                  ' disagreements</small></button></td>'
                );
              })
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table>';
    $('explain-scores').textContent =
      'The matching deck has 56 distinct training inputs and the mixed deck has 84. All five matching runs and four mixed runs reached 12/12. Mixed seed 1 reached 8/12. These counts describe this town deck.';
  }
  function comparison(p, name) {
    return (
      '<article><b>' +
      name +
      ' · ' +
      cap(p.proposal) +
      '</b><p class="ribbon">' +
      p.tokens.join(' · ') +
      '</p>' +
      E.actions
        .map((a) => {
          const v = p.probs[book.vocab.indexOf(a)];
          return (
            '<div class="bar"><span>' +
            cap(a) +
            '</span><meter min="0" max="1" value="' +
            v +
            '" aria-label="' +
            name +
            ' ' +
            a +
            ' probability"></meter><small>' +
            pct(v) +
            '</small></div>'
          );
        })
        .join('') +
      '</article>'
    );
  }
  function lab() {
    const id = $('deck').value + '-' + $('seed').value,
      ribbon = ribbons[Number($('ribbon').value)];
    const poster = $('lab-poster').value,
      live = $('lab-live').value,
      edit = $('edit').value;
    const opposite = poster === 'open' ? 'shut' : 'open';
    const a = E.infer(book, id, E.row(ribbon, poster, live)),
      b = E.infer(
        book,
        id,
        E.row(ribbon, edit === 'poster' ? opposite : poster, edit === 'poster' ? live : edit),
      );
    pair = [a, b].map((p) => ({
      model: id,
      tokens: p.tokens,
      proposal: p.proposal,
      confidence: p.confidence,
    }));
    $('pair').innerHTML = comparison(a, 'First') + comparison(b, 'Second');
    const caseId = book.cases.findIndex((c) => c.row.join('/') === a.tokens.join('/'));
    const target = book.cases[caseId].target;
    $('training').innerHTML =
      '<p>For this unseen ribbon, the rule calls for <b>' +
      cap(target) +
      '</b>. These PyTorch readings show the probability assigned to that token as training progressed.</p>' +
      book.models[id].checkpoints
        .map(
          (point) =>
            '<div class="bar"><span>Step ' +
            point.step +
            '</span><meter min="0" max="1" aria-label="Target probability at step ' +
            point.step +
            '" value="' +
            point.targetProb[caseId] +
            '"></meter><small>' +
            pct(point.targetProb[caseId]) +
            '</small></div>',
        )
        .join('');
    const idx = book.vocab.indexOf(a.proposal),
      diff = (b.probs[idx] - a.probs[idx]) * 100;
    $('delta').textContent =
      a.tokens.join('/') === b.tokens.join('/')
        ? 'Both readings currently have the same input. Choose a different edit to compare them.'
        : 'With the same weights, ' +
          cap(a.proposal) +
          ' changes by ' +
          (diff >= 0 ? '+' : '') +
          diff.toFixed(2) +
          ' percentage points. The leading card ' +
          (a.proposal === b.proposal
            ? 'stays ' + cap(a.proposal)
            : 'changes to ' + cap(b.proposal)) +
          '.';
    $('tokens').innerHTML = a.tokens
      .map(
        (t, i) =>
          '<button type="button" data-token="' +
          i +
          '" aria-pressed="' +
          (i === query) +
          '">' +
          (i + 1) +
          ' · ' +
          t +
          '</button>',
      )
      .join('');
    const weights = a.attention[query];
    $('weights').innerHTML =
      '<div class="attention">' +
      weights
        .map(
          (v, i) =>
            '<div class="' +
            (i > query ? 'masked' : '') +
            '" style="--heat:' +
            Math.round(10 + 75 * v) +
            '%"><b>' +
            a.tokens[i] +
            '</b><small>' +
            (i > query ? 'masked' : pct(v)) +
            '</small></div>',
        )
        .join('') +
      '</div><p>Query ' +
      (query + 1) +
      ' · ' +
      a.tokens[query] +
      '. ' +
      (query < 8
        ? 'Positions ' + (query + 2) + ' through 9 are in its future.'
        : 'This final position can attend to all nine inputs.') +
      '</p>';
    $('scores')
      .querySelectorAll('[data-run]')
      .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.run === id)));
    save('lab', Object.fromEntries(controls.map((k) => [k, $(k).value])));
  }
  function init() {
    grades = Object.fromEntries(Object.keys(book.models).map((k) => [k, E.score(book, k)]));
    syncStamps();
    for (const h of E.hands) {
      const m = read('moves/' + h.id);
      records[h.id] = Array.isArray(m)
        ? E.play(book, h, m.slice(0, 16)).trace.map((x) => x.choice)
        : [];
    }
    const index = read('hand');
    current =
      Number.isInteger(index) &&
      index >= 0 &&
      index < 3 &&
      (!index || stamps.has(E.hands[index - 1].id))
        ? index
        : 0;
    $('seed').innerHTML = [0, 1, 2, 3, 4].map((i) => '<option>' + i + '</option>').join('');
    const saved = read('lab') || {};
    controls.forEach((k) => {
      setControl(k, saved[k]);
      $(k).onchange = lab;
    });
    $('cards').onclick = (e) => {
      const b = e.target.closest('[data-card]');
      if (b) choose(b.dataset.card);
    };
    $('follow').onclick = () => choose('model');
    $('next').onclick = () => deal(current + 1);
    $('hands').onclick = (e) => {
      const b = e.target.closest('[data-hand]');
      if (b) deal(Number(b.dataset.hand));
    };
    $('again').onclick = () => {
      const key = E.hands[current].id;
      records[key] = [];
      save('moves/' + key, []);
      feedback = '';
      drawGame();
    };
    $('take').onclick = () => {
      const h = E.hands[current],
        r = E.play(book, h, records[h.id]),
        m = book.models[h.model];
      setControl('ribbon', current ? 1 : 0);
      setControl('deck', m.mode);
      setControl('seed', m.seed);
      setControl('lab-poster', h.poster);
      setControl('lab-live', r.observed);
      setControl('edit', 'poster');
      query = 8;
      lab();
      $('deck').focus();
    };
    $('tokens').onclick = (e) => {
      const b = e.target.closest('[data-token]');
      if (b) {
        query = Number(b.dataset.token);
        lab();
        $('tokens')
          .querySelector('[data-token="' + query + '"]')
          .focus({ preventScroll: true });
      }
    };
    $('scores').onclick = (e) => {
      const b = e.target.closest('[data-run]');
      if (b) {
        const m = book.models[b.dataset.run];
        setControl('deck', m.mode);
        setControl('seed', m.seed);
        lab();
        $('deck').focus();
      }
    };
    $('download').onclick = () => {
      const report = {
        lab: 'Firefly Karuta',
        modelSetSha256,
        hands: Object.fromEntries(
          E.hands.map((h) => [h.id, { moves: records[h.id], run: E.play(book, h, records[h.id]) }]),
        ),
        comparison: pair,
      };
      const url = URL.createObjectURL(
          new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
        ),
        a = document.createElement('a');
      a.href = url;
      a.download = 'karuta-ribbon.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    const flow = document.createElement('town-flow');
    flow.model = KarutaFlow;
    $('flow').append(flow);
    gradesView();
    drawGame();
    lab();
    $('game').hidden = false;
    $('loading').hidden = true;
  }
  async function open() {
    $('retry').hidden = true;
    $('loading').hidden = false;
    $('loading').textContent = 'Opening the trained card decks…';
    try {
      const response = await fetch('examples/karuta-models.json');
      if (!response.ok) throw Error('weights');
      const bytes = await response.arrayBuffer();
      book = JSON.parse(new TextDecoder().decode(bytes));
      if (window.crypto?.subtle) {
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        modelSetSha256 = Array.from(new Uint8Array(digest), (v) =>
          v.toString(16).padStart(2, '0'),
        ).join('');
      }
      init();
    } catch {
      $('loading').textContent = 'The trained decks could not open. Reconnect and try again.';
      $('retry').hidden = false;
    }
  }
  $('retry').onclick = open;
  open();
})();
