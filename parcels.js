(() => {
  const { data, lesson } = ParcelBook,
    G = ParcelGame,
    $ = (id) => document.getElementById(id);
  const key = 'miko-parcel-yard-v1/';
  const esc = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const button = (action, label, primary = false, pressed = null) =>
    '<button class="paper-button' +
    (primary ? ' strong' : '') +
    '" type="button" data-action="' +
    action +
    '"' +
    (pressed === null ? '' : ' aria-pressed="' + pressed + '"') +
    '>' +
    esc(label) +
    '</button>';
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(key + 'shift'));
  } catch {}
  let state = G.restore(stored, data),
    message = '';
  function persist() {
    try {
      localStorage.setItem(key + 'shift', JSON.stringify(state));
      if (state.book.length === G.jobs.length) localStorage.setItem(key + 'stamp/yard', 'true');
    } catch {}
  }
  function line(record) {
    if (record.args) return 'Look up the board for ' + record.args.day + '.';
    if (record.receipt) {
      const r = record.receipt;
      return (
        'Revision ' + r.revision + ' · ' + (r.open ? 'Open at ' + r.box : 'Collection closed') + '.'
      );
    }
    return '“' + record.answer + '”';
  }
  function draw(focus) {
    const job = G.jobs[state.job],
      table = state.table,
      sdk = table.counter;
    const t = G.trace(data, job, sdk),
      hand = table.slips[sdk];
    const finished = state.book.length === G.jobs.length && table.sealed;
    $('shift-number').textContent = 'Delivery ' + (state.job + 1) + ' of ' + G.jobs.length;
    $('shift-title').textContent = finished ? 'Moonbell postmark earned' : job.name;
    $('shift-story').textContent = finished
      ? 'All five parcels have safe routes. Take your dispatch book or try both policies on another board below.'
      : job.story;
    $('desk-choice').innerHTML =
      job.sdks.length === 1
        ? '<p class="desk-title">' + G.names[sdk] + ' counter</p>'
        : '<div class="desk-tabs" aria-label="Choose a counter">' +
          job.sdks
            .map(
              (id) =>
                '<button data-counter="' +
                id +
                '" type="button" aria-pressed="' +
                (sdk === id) +
                '">' +
                G.names[id] +
                (table.slips[id].stamp === 1 ? ' ✓' : '') +
                '</button>',
            )
            .join('') +
          '</div>';
    const labels = ['Request', 'Tool result', 'Final reply'];
    $('slips').innerHTML =
      '<ol class="parcel-cards">' +
      t.records
        .slice(0, hand.opened)
        .map(
          (r, i) =>
            '<li class="parcel-slip' +
            (hand.stamp === i ? ' stamped' : '') +
            '"><div><b>' +
            labels[i] +
            ' · ' +
            esc(line(r)) +
            '</b><small>' +
            esc(r.kind) +
            (r.call_id ? ' · ' + esc(r.call_id) : '') +
            '</small></div>' +
            (table.sealed
              ? hand.stamp === i
                ? '✓ Stamped'
                : ''
              : button(
                  'stamp-' + i,
                  hand.stamp === i ? '✓ Stamped' : 'Stamp slip',
                  false,
                  hand.stamp === i,
                )) +
            '</li>',
        )
        .join('') +
      '</ol>';
    const prompts = [
      'Unfold the model’s request',
      'Read the tool result',
      'Open the model’s reply',
    ];
    $('next-slip').innerHTML =
      hand.opened < 3
        ? button('unfold', prompts[hand.opened], true)
        : !table.sealed
          ? '<small class="hint">Stamp the evidence and set a track on the switchyard map.</small>'
          : '';
    $('audit').innerHTML =
      job.audit && !table.sealed
        ? '<b>Does the final reply agree with the board?</b><div>' +
          button('match', 'It agrees', false, table.audit === true) +
          button('differ', 'It contradicts the receipt', false, table.audit === false) +
          '</div>'
        : '';
    $('send').innerHTML = finished
      ? '<span class="parcel-earned">✦ Moonbell postmark</span> ' +
        button('export', 'Save dispatch book') +
        button('replay', 'Play again')
      : table.sealed
        ? button('next', 'Bring the next parcel', true)
        : button('dispatch', 'Dispatch parcel', true);
    $('feedback').textContent =
      message ||
      (table.sealed
        ? 'Delivered to ' + table.lane + '. The stamped receipt is in your dispatch book.'
        : '');
    $('clock').textContent = state.book.length + ' / ' + G.jobs.length + ' delivered';
    $('lane-read').textContent = table.lane || 'Choose a track';
    document.querySelectorAll('[data-lane]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.lane === table.lane));
      b.disabled = table.sealed;
    });
    const dest = table.sealed
      ? { Maple: [19, 63], Cedar: [82, 63], Hold: [50, 48] }[table.lane]
      : [50, 82];
    $('parcel-token').style.left = dest[0] + '%';
    $('parcel-token').style.top = dest[1] + '%';
    $('inside').innerHTML =
      hand.opened === 3
        ? '<p>The ' +
          G.names[sdk] +
          ' runner included this tool result in the next model input. The receipt’s call ID matches the issued request. Each desk ran the tool ' +
          t.tool_calls +
          ' time.</p><pre>' +
          esc(JSON.stringify(t.next_model_input, null, 2)) +
          '</pre>'
        : '<p>Unfold the final reply to compare what the model received with what it said.</p>';
    if (focus) $(focus).focus({ preventScroll: true });
  }
  function lab() {
    const shift = $('lab-shift').value,
      policy = $('lab-policy').value;
    $('lab-result').innerHTML = ['openai', 'adk']
      .map((sdk) => {
        const t = G.trace(data, { shift, policy }, sdk),
          receipt = t.records[1].receipt,
          expected = G.destination(receipt);
        return (
          '<article class="lab-row"><strong>' +
          G.names[sdk] +
          '</strong><p><code>' +
          t.records.map((r) => esc(r.kind)).join(' → ') +
          '</code></p><p>Tool result · ' +
          esc(line(t.records[1])) +
          ' Final reply · ' +
          esc(t.records[2].answer) +
          '. ' +
          (t.records[2].answer === expected
            ? 'Supported by this board.'
            : 'Contradicts this board.') +
          '</p><details><summary>Inspect the run fields</summary><pre>' +
          esc(JSON.stringify(t, null, 2)) +
          '</pre></details></article>'
        );
      })
      .join('');
  }
  function exportBook() {
    const ledger = {
      lesson: lesson.title,
      versions: data.versions,
      deliveries: state.book.map((item) => {
        const j = G.jobs[item.job];
        return {
          name: j.name,
          shift: j.shift,
          policy: j.policy,
          counters: j.sdks.map((sdk) => {
            const t = G.trace(data, j, sdk);
            return {
              sdk,
              stamped: t.records[1],
              model_answer: t.records[2].answer,
              dispatched: G.destination(t.records[1].receipt),
              tool_calls: t.tool_calls,
            };
          }),
        };
      }),
    };
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(ledger, null, 2)], { type: 'application/json' }),
      ),
      a = document.createElement('a');
    a.href = url;
    a.download = 'moonbell-dispatch-book.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  document.querySelector('.parcel-floor').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const job = G.jobs[state.job],
      table = state.table,
      hand = table.slips[table.counter],
      action = b.dataset.action;
    let focusTitle = false;
    message = '';
    if (b.dataset.counter && job.sdks.includes(b.dataset.counter))
      table.counter = b.dataset.counter;
    else if (b.dataset.lane && !table.sealed) table.lane = b.dataset.lane;
    else if (action === 'export' && state.book.length === G.jobs.length) return exportBook();
    else if (action === 'replay' && state.book.length === G.jobs.length) {
      state = G.fresh();
      focusTitle = true;
      message = 'A new shift begins. Your town postmark is saved.';
    } else if (action === 'next' && G.next(state)) focusTitle = true;
    else if (!table.sealed) {
      if (action === 'unfold' && hand.opened < 3) hand.opened++;
      if (action?.startsWith('stamp-')) {
        const i = Number(action.slice(6));
        if (Number.isInteger(i) && i >= 0 && i < hand.opened) hand.stamp = i;
      }
      if (action === 'match' || action === 'differ') table.audit = action === 'match';
      if (action === 'dispatch') {
        message = G.seal(data, state);
        if (!message) {
          message = 'The ' + table.lane + ' switch is set. Delivery recorded.';
          focusTitle = true;
        }
      }
    }
    persist();
    draw(focusTitle ? 'shift-title' : null);
    if (!focusTitle && action && action !== 'dispatch') {
      const nextAction = action === 'unfold' && hand.opened === 3 ? 'stamp-0' : action;
      document.querySelector('[data-action="' + nextAction + '"]')?.focus({ preventScroll: true });
    }
    if (b.dataset.counter)
      document
        .querySelector('[data-counter="' + table.counter + '"]')
        ?.focus({ preventScroll: true });
    if (action === 'dispatch' && !focusTitle)
      document.querySelector('[data-action="dispatch"]')?.focus({ preventScroll: true });
  });
  $('lab-shift').addEventListener('change', lab);
  $('lab-policy').addEventListener('change', lab);
  $('parcel-flow').innerHTML = MikoFlow.html({ example: lesson.example, stages: lesson.stages });
  $('parcel-references').innerHTML = lesson.sources
    .map(
      ([title, url]) =>
        '<li><a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(title) + '</a></li>',
    )
    .join('');
  draw();
  lab();
})();
