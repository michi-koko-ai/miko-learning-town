(() => {
  const D = RainDojo,
    el = (id) => document.getElementById(id),
    key = 'miko-rain-dojo-v1/';
  const labels = { inspect: 'Read the board', ferry: 'Board the ferry', bridge: 'Walk the bridge' };
  const stamps = { bamboo: '🎋 Bamboo', blossom: '🌸 Blossom', cloud: '☁ Cloud' };
  const shown = (x) => (x === 'unknown' ? 'Unread' : x === 'open' ? 'Ferry open' : 'Ferry closed');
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
  let s = D.replay(read('moves'));
  const button = (cmd, label, value = '') =>
    '<button type="button" data-do="' + cmd + '" data-value="' + value + '">' + label + '</button>';
  const options = (cmd) => D.actions.map((a) => button(cmd, labels[a], a)).join('');
  function model() {
    el('cards').innerHTML = s.cards
      .map(
        (c, i) =>
          '<article><b>Lesson ' +
          (i + 1) +
          ' · ' +
          stamps[c.charm] +
          '</b><span>Board · ' +
          shown(c.board) +
          '</span><span>Teacher · ' +
          labels[c.action] +
          '</span></article>',
      )
      .join('');
    if (!s.model) {
      el('tree').innerHTML = '';
      return;
    }
    const m = s.model;
    const leaves = Object.entries(m.leaves)
      .map(
        ([v, a]) =>
          '<span>' + (m.feature === 'charm' ? stamps[v] : shown(v)) + ' → ' + labels[a] + '</span>',
      )
      .join('');
    el('tree').innerHTML =
      '<h3>Learned rule · use the ' +
      m.feature +
      '</h3><div class="clues">' +
      leaves +
      '</div><details><summary>Why did training pick that clue?</summary><p>Each candidate groups the cards by one clue. Information gain measures how much that grouping reduces uncertainty about the teacher’s action. More bits means a clearer split.</p><p>' +
      m.scores.map((x) => x.feature + ' · ' + x.gain.toFixed(3) + ' bits').join(' / ') +
      '</p><p>' +
      (s.cards.length === 3
        ? 'Both clues each explain every training card. The trainer tries charm first and keeps it on a tie.'
        : 'The blossom charm now appears with two different actions. The board still separates all the actions cleanly.') +
      '</p></details>';
  }
  function describe(e) {
    return e.kind === 'denied'
      ? 'Harness declined. ' + e.detail
      : e.kind === 'observed'
        ? 'Tool returned “' +
          shown(e.detail) +
          '”. The runtime feeds this observation back to the model.'
        : 'Tool moved the guest across by ' + e.detail + '. The runtime stops.';
  }
  function trace() {
    const practicing =
        ['classroom', 'practice', 'repair'].includes(s.phase) || (!s.runner && s.phase === 'ready'),
      g = practicing ? s.practice : s.runner;
    el('known').textContent = shown(g.board);
    const route = g.crossing || (g.board === 'unknown' ? 'dojo' : 'board');
    el('river-scene').dataset.at = route;
    el('river-scene').classList.toggle('graduated', s.phase === 'won');
    const targeting = ['predict', 'repair'].includes(s.phase);
    el('river-scene')
      .querySelectorAll('[data-route]')
      .forEach((b) => {
        b.disabled = !targeting;
      });
    el('river-scene').setAttribute(
      'aria-label',
      'Michi and Koko at the ' + route + '. River board ' + shown(g.board) + '.',
    );
    el('who').textContent =
      g.name +
      ' carries the ' +
      g.charm +
      ' charm. The runtime has used ' +
      g.turns +
      ' of 2 tool turns on this trip.';
    el('trace').innerHTML = g.log
      .map(
        (e) => '<li><b>Model proposed · ' + labels[e.action] + '</b><br>' + describe(e) + '</li>',
      )
      .join('');
    el('results').innerHTML = '';
    if (s.phase === 'won') {
      const pairs = D.evaluate(s.model);
      el('results').innerHTML =
        '<p class="badge">🔔 Rain Bell Guide · ' +
        s.runs.length +
        ' guests home</p><h3>Five reserved board-and-charm pairs</h3><p>These five combinations were set aside before training. The original model predicted ' +
        D.evaluate(D.fit(D.schoolCards)).filter((x) => x.correct).length +
        ' of five correctly. After one correction it predicted ' +
        pairs.filter((x) => x.correct).length +
        ' of five. This score covers the five cases in our tiny world.</p><table><thead><tr><th>Charm</th><th>Observed board</th><th>Model action</th></tr></thead><tbody>' +
        pairs
          .map(
            (x) =>
              '<tr><td>' +
              stamps[x.charm] +
              '</td><td>' +
              shown(x.board) +
              '</td><td>' +
              labels[x.predicted] +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table>';
    }
  }
  function draw(message = '', focus = false) {
    const g = s.runner;
    const views = {
      classroom: [
        'Class 1 · Learn from examples',
        'Train a crossing guide',
        'Michi left three examples below. The trainer will compare the guest’s charm with the board reading and learn one clue for predicting the teacher’s next action.',
        button('fit', 'Train on the three cards'),
      ],
      practice: [
        'Class 1 · Try the rule',
        'A blossom charm on a rainy day',
        'Pip arrives wearing a blossom charm. Koko has not read the board. Run the trained model and see which tool it proposes.',
        button('try', 'Try the first crossing'),
      ],
      repair: [
        'Class 2 · Teach a correction',
        'Which move should the teacher demonstrate?',
        'The model proposed the ferry because Pip wore a blossom charm. The harness blocked the trip before moving Pip. Tap the map or choose below to label this state: blossom charm, unread board.',
        options('label'),
      ],
      ready: [
        'Class 3 · Guided crossings',
        'Welcome ' + D.visitors[s.round].name,
        'The rule is frozen for both trips. Predict what it proposes, then hand the proposal to the harness. Only the board tool can reveal today’s service.',
        button('start', 'Meet ' + D.visitors[s.round].name + ' at the dojo'),
      ],
      predict: [
        'Guest ' + (s.round + 1) + ' of 2 · Model turn',
        'Predict the model’s next move',
        (g?.name || 'The guest') +
          ' has the ' +
          (g?.charm || '') +
          ' charm. The observed board is ' +
          (g ? shown(g.board).toLowerCase() : 'unread') +
          '. Tap the place where you think the rule will send Koko next, or choose below.',
        options('predict'),
      ],
      dispatch: [
        'Guest ' + (s.round + 1) + ' of 2 · Harness turn',
        'Hand the proposal to the harness',
        'Your prediction: ' +
          (labels[s.prediction] || '') +
          '. Model proposal: ' +
          (labels[s.pending] || '') +
          '. The proposal alone leaves the guest where they are.',
        button('dispatch', 'Check and run the tool'),
      ],
      arrival: [
        'Guest ' + (s.round + 1) + ' of 2 · Goal reached',
        (g?.name || 'Guest') + ' reached the other bank',
        'The board was ' +
          (g ? g.river : '') +
          '. The ' +
          (g?.crossing || 'route') +
          ' was the fastest open route. Read the two tool events below.',
        button(
          'next',
          s.round === 0 ? 'Welcome the next guest' : 'Open the ticket-office challenge',
        ),
      ],
      ticket: [
        'Graduation challenge · Try a different job',
        'Who protects the last train seat?',
        'A ticket agent proposes reserving the last seat because this guest wears a gold badge. Its notebook has no current seat reading. Which change catches the bad proposal before the booking tool runs?',
        button('graduate', 'Train on another gold badge', 'train') +
          button('graduate', 'Require a current reading in the harness', 'guard') +
          button('graduate', 'Give the runtime two more turns', 'turns'),
      ],
      won: [
        'Graduation · Two guests home',
        'Rain Bell Guide earned',
        'Michi taught a rule from examples. Koko’s harness checked its proposals and her runtime looped until each guest arrived. Inspect the five held-out predictions below.',
        button('export', 'Save my crossing notebook') + button('restart', 'Train again'),
      ],
    };
    const [tag, title, hint, controls] = views[s.phase];
    el('round').textContent = tag;
    el('task').textContent = title;
    el('help').textContent = hint;
    el('moves').innerHTML = controls;
    el('feedback').textContent = message;
    model();
    trace();
    if (focus) el('task').focus({ preventScroll: true });
  }
  el('river-scene').addEventListener('click', (e) => {
    const target = e.target.closest('[data-route]');
    if (!target || target.disabled) return;
    const action = s.phase === 'repair' ? 'label' : 'predict';
    el('moves')
      .querySelector('[data-do="' + action + '"][data-value="' + target.dataset.route + '"]')
      ?.click();
  });
  el('river-scene').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || !e.target.matches('[data-route]')) return;
    const order = ['ferry', 'inspect', 'bridge'],
      i = order.indexOf(e.target.dataset.route);
    const next = (i + (e.key === 'ArrowLeft' ? 2 : 1)) % 3;
    e.preventDefault();
    el('river-scene')
      .querySelector('[data-route="' + order[next] + '"]')
      .focus({ preventScroll: true });
  });
  function ringBell() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      const sound = new Audio(),
        now = sound.currentTime;
      for (const [i, hz] of [659.25, 987.77, 1318.51].entries()) {
        const tone = sound.createOscillator(),
          amp = sound.createGain(),
          start = now + i * 0.095;
        tone.frequency.value = hz;
        tone.type = 'sine';
        amp.gain.setValueAtTime(0.0001, start);
        amp.gain.exponentialRampToValueAtTime(0.065, start + 0.015);
        amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.85);
        tone.connect(amp);
        amp.connect(sound.destination);
        tone.start(start);
        tone.stop(start + 0.86);
        if (i === 2) tone.onended = () => sound.close().catch(() => {});
      }
    } catch {}
  }
  el('moves').addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (!b) return;
    const cmd = b.dataset.do,
      v = b.dataset.value;
    if (cmd === 'restart') {
      s = D.initial();
      save('moves', []);
      draw('The demonstration cards are back on the mat.', true);
      return;
    }
    if (cmd === 'export') {
      const url = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              {
                game: 'Rain Bell Dojo',
                moves: s.moves,
                model: s.model,
                crossings: s.runs,
                heldOut: D.evaluate(s.model),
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
      a.download = 'rain-bell-notebook.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (cmd === 'graduate' && v !== 'guard') {
      el('feedback').textContent =
        v === 'train'
          ? 'More examples can improve predictions. The current proposal can still reach the booking tool unless something checks its prerequisite.'
          : 'Extra turns give the agent time. They do not require the agent to obtain the seat reading before this call.';
      return;
    }
    if (cmd === 'label' && v !== 'inspect') {
      el('feedback').textContent =
        'The board is unread. Sending Pip by ' +
        v +
        ' would skip the evidence needed to choose the fastest open route. Try acting as the teacher again.';
      return;
    }
    if (!D.move(s, cmd, v || undefined)) return;
    save('moves', s.moves);
    if (s.phase === 'won') {
      save('stamp/mat', true);
      ringBell();
    }
    let note = '';
    if (cmd === 'fit')
      note = 'The two clues tied on all three training cards. The learned rule uses the charm.';
    else if (cmd === 'try') note = describe(s.practice.log[0]);
    else if (cmd === 'label')
      note =
        'The fourth demonstration changed the rule. One clue now explains all four teacher actions: the board reading.';
    else if (cmd === 'predict')
      note =
        v === s.pending
          ? 'You predicted the proposal. The harness still needs to check it.'
          : 'The rule used ' +
            s.model.feature +
            '. Follow its highlighted proposal and see how the tool responds.';
    else if (cmd === 'dispatch') note = describe(s.runner.log.at(-1));
    draw(note, true);
  });
  el('dojo-flow').innerHTML = MikoFlow.html({
    example:
      'Fig wants the fastest open route. Her cloud charm tells Koko nothing about whether a ferry is running.',
    stages: [
      {
        label: 'Model proposes',
        detail:
          'With an unread board the trained rule selects read_board. The guest stays at the dojo.',
      },
      {
        label: 'Harness checks',
        detail:
          'The host accepts the allowed board tool. A crossing request would require a board reading.',
      },
      {
        label: 'Tool observes',
        detail:
          'For Fig the ferry is open. The tool returns that observation and the runtime saves it for the next model turn.',
      },
      {
        label: 'Cross and stop',
        detail:
          'The trained rule now proposes the faster ferry. The harness accepts, the tool moves Fig and the runtime ends the trip.',
      },
    ],
  });
  draw();
})();
