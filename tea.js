(() => {
  const byId = (id) => document.getElementById(id);
  function load(name) {
    try {
      return JSON.parse(localStorage.getItem('miko-tea-v1/' + name));
    } catch {
      return null;
    }
  }
  function save(name, value) {
    try {
      localStorage.setItem('miko-tea-v1/' + name, JSON.stringify(value));
    } catch {}
  }
  let state = TeaShift.replay(load('moves'));
  const stations = {
    window: [
      'Model mill',
      'Michi',
      'A token is a piece of text. Our mill uses one word per token. It predicts the next word by looking for matching earlier tickets.',
    ],
    book: [
      'Recipe shelf',
      'Koko',
      'Old tickets are our training examples. Adding tickets can change the prediction even when the kettle itself stays put.',
    ],
    counter: [
      'Live kettle',
      'Koko',
      'A customer wants a cup. Read the current kettle before deciding to pour or report that it is empty.',
    ],
  };
  const stage = () => (state.phase === 'done' ? 'counter' : state.phase);
  function visit(which) {
    const [place, who, says] = stations[which];
    byId('scene').dataset.area = which;
    byId('location').textContent = place;
    byId('speaker').textContent = who;
    byId('speech').textContent = says;
    document
      .querySelectorAll('[data-spot]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.spot === which)));
  }
  document
    .querySelectorAll('[data-spot]')
    .forEach((b) => (b.onclick = () => visit(b.dataset.spot)));
  const button = (action, text, value, disabled = false) =>
    '<button type="button" data-move="' +
    action +
    '" ' +
    (value == null ? '' : 'data-value="' + value + '" ') +
    (disabled ? 'disabled' : '') +
    '>' +
    text +
    '</button>';
  function bars(rows) {
    if (!rows.length)
      return '<p class="receipt">No matching training tickets. This count model has no prediction for those words.</p>';
    return (
      '<div class="tea-prob" aria-label="Next-word frequencies">' +
      rows
        .map(
          (r) =>
            '<div class="tea-bar"><strong>' +
            r.token +
            '</strong><span class="track" aria-hidden="true"><i style="width:' +
            r.probability * 100 +
            '%"></i></span><b>' +
            r.count +
            '/' +
            r.total +
            '</b></div>',
        )
        .join('') +
      '</div>'
    );
  }
  function tickets() {
    const corpus = TeaModel.menuBook.concat(state.additions.map((i) => TeaShift.slips[i]));
    const flavor = state.phase === 'counter' ? TeaShift.days[state.day].flavor : 'plum';
    const matching = corpus.filter(
      (line) => state.width === 1 || line.startsWith(flavor + ' kettle '),
    );
    return (
      '<details id="tickets"><summary>Inspect the ' +
      matching.length +
      ' matching tickets</summary><ol>' +
      matching.map((l) => '<li>' + l + '</li>').join('') +
      '</ol></details>'
    );
  }
  function windowDesk() {
    const narrow = state.width === 2;
    byId('chapter').textContent = narrow
      ? 'Model mill · Two-word context'
      : 'Model mill · One-word context';
    byId('lesson').textContent = narrow
      ? 'Give Michi one more word'
      : 'Which word follows “kettle”?';
    return (
      (narrow
        ? '<p>The six old tickets are the same. This time the model sees <b>plum kettle</b>. Count only tickets with both words.</p>'
        : '<p>Michi has six tickets from earlier guests. The model sees only <b>kettle</b>. The bars count the words that came next in the old tickets.</p>') +
      bars(TeaShift.forecast(state)) +
      tickets() +
      '<p>Stamp the most frequent next word.</p><div class="tea-actions">' +
      button('predict', 'Stamp “ready”', 'ready') +
      button('predict', 'Stamp “empty”', 'empty') +
      '</div>'
    );
  }
  function bookDesk() {
    byId('chapter').textContent = 'Recipe shelf · Training examples';
    byId('lesson').textContent = 'Teach the mill a new pattern';
    return (
      '<p>Choose two new tickets that will make <b>ready</b> the most frequent word after <b>plum kettle</b>. The bars update as you place each ticket.</p><div class="tiles">' +
      TeaShift.slips
        .map(
          (line, i) =>
            '<button type="button" data-move="add" data-value="' +
            i +
            '" aria-pressed="' +
            state.additions.includes(i) +
            '" ' +
            (state.additions.includes(i) || state.additions.length >= 2 ? 'disabled' : '') +
            '><small>Ticket ' +
            (i + 1) +
            '</small><br>' +
            line +
            '</button>',
        )
        .join('') +
      '</div>' +
      bars(TeaShift.forecast(state)) +
      tickets() +
      '<div class="tea-actions">' +
      button('erase', 'Lift the new tickets', null, !state.additions.length) +
      button('train', 'Ring the opening bell', null, state.additions.length !== 2) +
      '</div>'
    );
  }
  function counterDesk() {
    const day = TeaShift.days[state.day];
    byId('chapter').textContent =
      'Live kettle · Guest ' + (state.day + 1) + ' of ' + TeaShift.days.length;
    byId('lesson').textContent = day.name;
    const obs = state.observation;
    return (
      '<p>Koko asks for one cup of <b>' +
      day.flavor +
      ' tea</b>. Use the agent’s tools to find out what you can promise this guest.</p><span class="mint-label">Model reads “' +
      day.flavor +
      ' kettle”</span>' +
      bars(TeaShift.forecast(state)) +
      tickets() +
      (obs
        ? '<div class="receipt"><strong>Kettle observation</strong><p><code>read_kettle("' +
          day.flavor +
          '") → ' +
          obs.cups +
          '</code> ' +
          (obs.cups === 1 ? 'cup' : 'cups') +
          '</p></div>'
        : '<p><b>Live stock</b> The kettle has not been checked for this guest.</p>') +
      '<div class="tea-actions">' +
      (obs
        ? ''
        : button('promise', 'Answer from the prediction') +
          button('read', 'Read the live kettle')) +
      button('pour', 'Pour one cup') +
      button('empty', 'Report sold out') +
      '</div>'
    );
  }
  function shiftLog() {
    return (
      '<ol>' +
      state.served
        .map(
          (r) =>
            '<li><b>' +
            r.flavor +
            ' tea</b> · model ' +
            (r.prediction ?? 'had no matching tickets') +
            ' · observed ' +
            r.seen +
            ' · ' +
            (r.result.order ? 'poured, receipt ' + r.result.order : 'reported sold out') +
            '</li>',
        )
        .join('') +
      '</ol>'
    );
  }
  function doneDesk() {
    byId('chapter').textContent = 'Closing time · All three guests served';
    byId('lesson').textContent = 'Camellia Cup badge earned';
    return (
      '<div class="stamp"><b>Koko’s shift ledger</b>' +
      shiftLog() +
      '</div><p>The plum prediction stayed the same for two guests. Their actual orders ended differently. The yuzu guest got a cup even though the model had never seen a yuzu ticket.</p><div class="tea-actions">' +
      button('replay', 'Play another shift') +
      '<a class="subcta" href="school.html#first-agent">Build a bakery agent →</a> <a class="subcta" href="kage.html#stage">Change the examples in the shadow theatre →</a></div>'
    );
  }
  function draw(message = '', focus = false) {
    const desks = { window: windowDesk, book: bookDesk, counter: counterDesk, done: doneDesk };
    byId('controls').innerHTML = desks[state.phase]();
    if (state.phase === 'counter' && state.served.length)
      byId('controls').insertAdjacentHTML(
        'beforeend',
        '<details><summary>Earlier guests</summary>' + shiftLog() + '</details>',
      );
    byId('status').textContent = message;
    document.querySelectorAll('[data-mark]').forEach((n) => {
      if (n.dataset.mark === stage()) n.setAttribute('aria-current', 'step');
      else n.removeAttribute('aria-current');
    });
    visit(stage());
    if (state.phase === 'done') byId('speech').textContent = 'Three guests, two cups poured. The ledger tells me exactly what happened.';
    if (focus) byId('lesson').focus({ preventScroll: true });
  }
  byId('controls').addEventListener('click', (e) => {
    const b = e.target.closest('[data-move]');
    if (!b) return;
    const type = b.dataset.move,
      value = type === 'add' ? Number(b.dataset.value) : b.dataset.value;
    const old = state.phase,
      width = state.width;
    if (type === 'replay') {
      state = TeaShift.start();
      save('moves', []);
      draw('Fresh tickets. Your earned badge stays in your town passport.', true);
      return;
    }
    if (!TeaShift.move(state, { type, value })) {
      const text =
        type === 'predict'
          ? 'Count the matching tickets. The larger count gives the most frequent next word.'
          : type === 'train'
            ? 'These two tickets did not give ready a lead for plum. Lift them and choose tickets whose first two words match.'
            : type === 'promise'
              ? 'The prediction comes from old tickets. Check the live kettle before answering this guest.'
              : !state.observation
                ? 'The harness needs a current observation for this guest. Read the kettle first.'
                : state.observation.cups
                  ? 'The kettle has one cup. Pour it and keep the receipt.'
                  : 'The kettle is empty. Tell the guest it is sold out.';
      byId('status').textContent = text;
      return;
    }
    save('moves', state.actions);
    if (state.phase === 'done') save('stamp/counter', true);
    const message =
      type === 'predict'
        ? width === 1
          ? 'Ready followed kettle on four of six tickets. Now use the flavor too.'
          : 'Empty followed plum kettle on two of three tickets. Now try changing the training examples.'
        : type === 'add'
          ? 'Ticket placed. The table has been counted again.'
          : type === 'train'
            ? 'The mill now predicts ready on three of five plum tickets. Open the shop and check the real kettle.'
            : type === 'read'
              ? 'The tool returned the stock for this guest. Choose how to finish the order.'
              : type === 'erase'
                ? 'The original six examples are back.'
                : state.phase === 'done'
                  ? 'Camellia Cup stamped in your town passport.'
                  : 'Order recorded. A new guest needs a fresh observation.';
    draw(message, old !== state.phase || type === 'predict' || type === 'pour' || type === 'empty');
    if (type === 'add')
      byId('controls')
        .querySelector('.tiles button:not(:disabled),[data-move="train"]:not(:disabled)')
        ?.focus({ preventScroll: true });
    if (type === 'read')
      byId('controls').querySelector('[data-move="pour"]').focus({ preventScroll: true });
  });
  byId('tea-flow').innerHTML = MikoFlow.html({
    example: 'Two plum guests arrive with the same words and a different live stock.',
    stages: [
      {
        label: 'Learn',
        detail:
          'Count the word after each matching prefix in the old tickets. Four of six kettle tickets end in ready.',
      },
      {
        label: 'Predict',
        detail:
          'Both plum guests receive the same next-word distribution from the updated recipe book.',
      },
      {
        label: 'Observe',
        detail:
          'The harness dispatches read_kettle and returns the shop’s current stock to the agent.',
      },
      {
        label: 'Act',
        detail:
          'The first plum guest gets a sold-out answer. The second gets a poured cup with receipt TEA-02.',
      },
    ],
  });
  draw();
})();
