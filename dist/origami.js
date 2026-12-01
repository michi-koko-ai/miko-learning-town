(() => {
  const O = Origami,
    el = (id) => document.getElementById(id);
  const root = el('play');
  const esc = (t) =>
    String(t)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  function save(key, data) {
    try {
      localStorage.setItem('miko-origami-v1/' + key, JSON.stringify(data));
    } catch {}
  }
  function load(key) {
    try {
      return JSON.parse(localStorage.getItem('miko-origami-v1/' + key));
    } catch {
      return null;
    }
  }
  let state = O.replay(load('moves')),
    inspector = 'zephyr',
    mode = 'start';
  const names = { zephyr: 'Zephyr 7B beta', mistral: 'Mistral Instruct v0.1' };
  const modes = {
    history: 'Print history',
    start: 'Start reply',
    draft_closed: 'Close the draft',
    draft_new: 'Start after the draft',
    continue: 'Continue the draft',
  };
  const headings = {
    sort: ['The paper wharf', 'Put the conversation in order'],
    bows: ['The stamp shop', 'Choose the fold for a fresh reply'],
    encode: ['The ink press', 'Give the model one beginning'],
    continue: ['The half-written ticket', 'Let Michi finish the same sentence'],
    sail: ['Plum Pier crossing', 'Pilot the paper ferry'],
    done: ['Voyage complete', 'Plum Pier ferry license earned'],
  };
  const btn = (type, label, value = null, disabled = false) =>
    '<button type="button" data-action="' +
    type +
    '" ' +
    (value === null ? '' : 'data-value="' + esc(value) + '" ') +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>';
  const code = (t) => '<pre><code>' + esc(t) + '</code></pre>';
  function tape(record, ids = record.ids) {
    return (
      code(record.serialized) +
      '<p><b>' +
      ids.length +
      ' input token IDs</b></p><details><summary>Read the numerical IDs</summary>' +
      code(ids.join(' ')) +
      '</details>'
    );
  }
  function sort() {
    return (
      '<p class="description">Koko wants a ferry ticket. Michi asks which pier. Build the transcript by tapping the three notes in the order they happened.</p><div class="pockets">' +
      [2, 0, 1]
        .map((i) =>
          btn(
            'place',
            '<small>' + O.cards[i].role + ' note</small>' + esc(O.cards[i].content),
            i,
            state.order.includes(i),
          ),
        )
        .join('') +
      '</div><div class="thread" aria-label="Ordered messages">' +
      [0, 1, 2]
        .map((_, slot) => {
          const card = O.cards[state.order[slot]];
          return (
            '<div class="fold ' +
            (card ? 'full' : '') +
            '"><b>Fold ' +
            (slot + 1) +
            '</b>' +
            (card ? esc(card.role) + ' · ' + esc(card.content) : 'Open slot') +
            '</div>'
          );
        })
        .join('') +
      '</div><div class="fold-actions">' +
      btn('lift', 'Lift the last note', null, !state.order.length) +
      btn('launch', 'Send the transcript to the stamp shop', null, state.order.length !== 3) +
      '</div><details><summary>Watch the Zephyr ribbon form</summary>' +
      code(O.print('zephyr', state.order) || 'Place a message to start the ribbon.') +
      '</details>'
    );
  }
  function bows() {
    const block = state.block,
      reference = O.tapes[block].history;
    const recipe =
      block === 'zephyr'
        ? 'Zephyr starts each assistant turn with an assistant role marker on its own line. The last printed turn belongs to the user.'
        : 'This Mistral template wraps a user turn in [INST] and [/INST]. The point just after the closing bracket is already the start of its answer.';
    return (
      '<p class="description"><b>' +
      names[block] +
      '</b> will answer after “Plum Pier.” Inspect the end of this model’s printed history and choose the required bow stamp.</p>' +
      tape(reference) +
      '<p class="hint">' +
      esc(recipe) +
      '</p><div class="fold-actions">' +
      btn('stamp', 'Fold in an end token', 'fold') +
      btn('stamp', 'Open an assistant line', 'open') +
      btn('stamp', 'Leave the ribbon as printed', 'leave') +
      '</div>'
    );
  }
  function encode() {
    const r = O.tapes.mistral.start;
    return (
      '<p class="description">A beginning-of-sequence token tells the model a sequence starts here. For this tokenizer its ID is <b>' +
      r.bos +
      '</b>. The rendered Mistral ribbon already starts with it. Choose the printing path that preserves the template’s input IDs.</p><div class="ink-table">' +
      [
        ['Direct template tokenization', r.ids, 'direct'],
        ['Render, then add special tokens again', r.encoded_with_extra_specials, 'extra'],
      ]
        .map(
          ([name, ids, value]) =>
            '<article><h3>' +
            name +
            '</h3>' +
            code(ids.slice(0, 6).join(' ') + ' …') +
            '<p>' +
            ids.length +
            ' total IDs</p>' +
            btn('encode', 'Use this printing path', value) +
            '</article>',
        )
        .join('') +
      '</div>'
    );
  }
  function draft() {
    return (
      '<p class="description">Michi has already written <b>One ticket for</b> in her final assistant message. The next generated token should finish that sentence. Pick what the Zephyr harness should place on the wire.</p><div class="ink-table">' +
      ['draft_closed', 'draft_new', 'continue']
        .map((key) => {
          const r = O.tapes.zephyr[key];
          return (
            '<article><h3>' +
            modes[key] +
            '</h3>' +
            code(r.serialized.slice(r.serialized.indexOf('One ticket for'))) +
            '<p>' +
            r.ids.length +
            ' IDs</p>' +
            btn('finish', 'Use this ending', key) +
            '</article>'
          );
        })
        .join('') +
      '</div><p class="hint">An end marker closes the draft. A fresh assistant header starts another reply. Look at the characters after “for.”</p>'
    );
  }
  const laneNames = {
    history: 'History ends after the user message',
    start: 'Model’s fresh-reply ribbon',
    draft_closed: 'Close the assistant draft',
    draft_new: 'Open a new reply after the draft',
    continue: 'Keep the current assistant draft open',
    extra: 'Encode again with special tokens',
  };
  function pilot() {
    const gate = O.crossings[state.gate];
    return (
      '<p class="description"><b>Gate ' +
      (state.gate + 1) +
      ' of 3 · ' +
      gate.name +
      ' · ' +
      names[gate.model] +
      '</b><br>' +
      esc(gate.task) +
      '</p><div class="harbor-water" aria-label="Three ferry channels">' +
      gate.lanes
        .map((key, i) => {
          const ids = O.ink(gate.model, key),
            pos = i === state.lane;
          return (
            '<div class="gate-row"><div class="gate-berth">' +
            (pos ? '<i class="paper-boat" aria-label="Your paper ferry" role="img"></i>' : '') +
            '</div><button type="button" data-action="steer" data-value="' +
            i +
            '" aria-pressed="' +
            pos +
            '">Channel ' +
            (i + 1) +
            ' · ' +
            laneNames[key] +
            '<br><small>' +
            ids.length +
            ' IDs · begins ' +
            ids.slice(0, 3).join(' · ') +
            '</small></button></div>'
          );
        })
        .join('') +
      '</div><p>Tap a channel or use ↑ and ↓ to steer. Ring the bell to sail through the chosen gate.</p>' +
      btn('cross', 'Ring the crossing bell') +
      '<details><summary>Read the selected channel’s tape</summary>' +
      tape(
        O.tapes[gate.model][gate.lanes[state.lane] === 'extra' ? 'start' : gate.lanes[state.lane]],
        O.ink(gate.model, gate.lanes[state.lane]),
      ) +
      (gate.lanes[state.lane] === 'extra'
        ? '<p>After the extra encoding pass, the text looks the same but the token sequence starts with two beginning IDs.</p>'
        : '') +
      '</details>'
    );
  }
  function finish() {
    return (
      '<div class="seal"><b>Three lantern gates cleared</b><p>Michi’s three-message history used 40 token IDs on Zephyr and 28 on Mistral. Opening a fresh assistant reply changed Zephyr to 47 IDs. Mistral stayed at 28. Both crossings used the same words.</p></div><h3>Compare the original printouts</h3><label>Model <select id="inspect-model">' +
      Object.keys(names)
        .map(
          (k) =>
            '<option value="' +
            k +
            '" ' +
            (inspector === k ? 'selected' : '') +
            '>' +
            names[k] +
            '</option>',
        )
        .join('') +
      '</select></label> <label>Operation <select id="inspect-mode">' +
      Object.entries(modes)
        .map(
          ([k, n]) =>
            '<option value="' + k + '" ' + (mode === k ? 'selected' : '') + '>' + n + '</option>',
        )
        .join('') +
      '</select></label><div id="printout">' +
      tape(O.tapes[inspector][mode]) +
      '</div><div class="fold-actions">' +
      btn('download', 'Save my crossing record') +
      btn('restart', 'Fold another ferry') +
      '</div>'
    );
  }
  function draw(msg = '', focus = false) {
    const [chapter, title] = headings[state.phase];
    el('phase').textContent = chapter;
    el('phase-title').textContent = title;
    root.innerHTML = { sort, bows, encode, continue: draft, sail: pilot, done: finish }[
      state.phase
    ]();
    el('notice').textContent = msg;
    if (focus) el('phase-title').focus({ preventScroll: true });
  }
  function act(type, value) {
    const old = state.phase;
    if (type === 'download') {
      const file = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              {
                game: 'Origami Ferry',
                moves: state.moves,
                crossings: O.crossings.map((g) => ({
                  gate: g.name,
                  model: g.model,
                  tape: O.tapes[g.model][g.target],
                })),
              },
              null,
              2,
            ),
          ],
          { type: 'application/json' },
        ),
      );
      const a = document.createElement('a');
      a.href = file;
      a.download = 'plum-pier-voyage.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(file), 1000);
      return;
    }
    if (type === 'restart') {
      state = O.begin();
      save('moves', []);
      draw('A fresh stack of paper awaits. Your ferry license stays in the town passport.', true);
      return;
    }
    if (type === 'steer' && value === state.lane) return;
    if (!O.play(state, { type, value })) {
      const problems = {
        launch:
          'Michi can only ask which pier after Koko has requested a ticket. Lift the last notes and try the conversation again.',
        stamp:
          'That ending differs from the selected model’s fresh-reply ribbon. Check what follows its last user message.',
        encode: 'A second beginning token slipped in. The first two IDs are both 1.',
        finish:
          'This ending closes the partial answer. Choose the ribbon whose final visible word is “for”.',
        cross:
          'The paper ferry touched the boom. Inspect the channel’s printout, steer to a matching one and ring again.',
      };
      el('notice').textContent = problems[type] || 'Try a different fold.';
      if (type === 'cross') {
        const b = root.querySelector('.paper-boat')?.parentElement;
        b?.classList.remove('bump');
        if (b) {
          void b.offsetWidth;
          b.classList.add('bump');
        }
      }
      return;
    }
    save('moves', state.moves);
    if (state.phase === 'done') save('stamp/pier', true);
    const success = {
      launch: 'All three turns are in order.',
      stamp: 'The fold matches the pinned tokenizer.',
      encode: 'The direct path kept a single beginning token.',
      finish: 'The draft is open. Take the ferry out on the water.',
      cross:
        state.phase === 'done'
          ? 'Plum Pier stamped your ferry license.'
          : 'Lantern lit. Steer toward the next gate.',
    };
    draw(success[type] || '', old !== state.phase);
    if (type === 'steer') {
      root
        .querySelector('[data-action="steer"][aria-pressed="true"]')
        .focus({ preventScroll: true });
    }
    if (type === 'cross' && state.phase === 'sail')
      root.querySelector('.paper-boat')?.parentElement.classList.add('sailing');
    if (type === 'place' || type === 'lift')
      root.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
    if (type === 'stamp' && state.phase === 'bows')
      el('phase-title').focus({ preventScroll: true });
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const t = b.dataset.action;
    act(t, ['place', 'steer'].includes(t) ? Number(b.dataset.value) : b.dataset.value);
  });
  root.addEventListener('change', (e) => {
    if (e.target.id === 'inspect-model') inspector = e.target.value;
    else if (e.target.id === 'inspect-mode') mode = e.target.value;
    else return;
    el('printout').innerHTML = tape(O.tapes[inspector][mode]);
  });
  el('workshop').addEventListener('keydown', (e) => {
    if (state.phase !== 'sail' || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    act('steer', Math.max(0, Math.min(2, state.lane + (e.key === 'ArrowDown' ? 1 : -1))));
  });
  el('board').onclick = () => {
    el('workshop').scrollIntoView();
    el('phase-title').focus({ preventScroll: true });
  };
  el('process').innerHTML = MikoFlow.html({
    example:
      'Koko says “Plum Pier.” The harness needs the model to produce the next assistant reply.',
    stages: [
      {
        label: 'Order turns',
        detail:
          'Keep the user request, assistant question and user clarification in their original order.',
      },
      {
        label: 'Apply template',
        detail:
          'The model’s print block inserts its actual role markers, separators and turn endings.',
      },
      {
        label: 'Encode once',
        detail:
          'Use the template’s input IDs directly. Encoding an already formatted Mistral ribbon with extra special tokens adds another beginning marker.',
      },
      {
        label: 'Choose boundary',
        detail:
          'Starting a fresh answer and continuing the unfinished assistant message require different boundaries.',
      },
    ],
  });
  draw();
})();
