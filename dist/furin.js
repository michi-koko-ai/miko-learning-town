(() => {
  const E = Furin,
    model = FurinData.model,
    weights = model.weights;
  const $ = (id) => document.getElementById(id);
  const gameKey = 'miko-furin-v1/concert',
    stamp = 'miko-furin-v1/stamp/stand';
  const icons = ['❧', '≈', '✧', '☀'];
  let moves = [],
    state = E.fresh(),
    audio = null,
    voices = [];
  try {
    const old = JSON.parse(localStorage.getItem(gameKey));
    if (Array.isArray(old)) {
      const restored = E.replay(old, weights);
      moves = old;
      state = restored;
    }
  } catch {}
  function save() {
    try {
      localStorage.setItem(gameKey, JSON.stringify(moves));
      if (state.complete) localStorage.setItem(stamp, 'true');
    } catch {}
  }
  const jump = (n) => (n > 0 ? '↑' : '↓') + Math.abs(n);
  const describe = (s) =>
    [s[0], s[1]].map((n) => (n > 0 ? 'up ' : 'down ') + Math.abs(n)).join(', then ');
  function notation(s) {
    const notes = [0, s[0], s[0] + s[1]];
    const y = (n) => 30 - 3.25 * n;
    const positions = notes.map((n, i) => [17 + 39 * i, y(n)]);
    const circles = positions
      .map(([x, v]) => '<circle cx="' + x + '" cy="' + v + '" r="5" fill="#31595b"/>')
      .join('');
    return (
      '<div class="notation"><svg aria-hidden="true" viewBox="0 0 114 54"><path d="M0 12H114 M0 23H114 M0 34H114 M0 45H114" stroke="#c5c6ac" fill="none"/><polyline points="' +
      positions.map((p) => p.join(',')).join(' ') +
      '" stroke="#b36b52" stroke-width="2.5" fill="none"/>' +
      circles +
      '</svg><div><b>' +
      describe(s) +
      '</b><small>Semitone steps · ' +
      s[3] +
      ' beats/min</small></div></div>'
    );
  }
  async function playNotes(pitches, beat) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw Error();
    audio ||= new Context();
    await audio.resume();
    if (audio.state !== 'running') throw Error();
    for (const voice of voices.splice(0)) {
      try {
        voice.stop();
      } catch {}
    }
    const start = audio.currentTime + 0.025;
    pitches.forEach((midi, i) => {
      const t = start + beat * i;
      const envelope = audio.createGain(),
        voice = audio.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
      envelope.gain.setValueAtTime(0.0001, t);
      envelope.gain.exponentialRampToValueAtTime(0.13, t + 0.015);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + beat * 0.93);
      voice.connect(envelope);
      envelope.connect(audio.destination);
      voices.push(voice);
      voice.onended = () => {
        voice.disconnect();
        envelope.disconnect();
        voices = voices.filter((v) => v !== voice);
      };
      voice.start(t);
      voice.stop(t + beat);
    });
  }
  async function sound(s, where) {
    try {
      const base = 64 + s[2];
      await playNotes([base, base + s[0], base + s[0] + s[1]], 60 / s[3]);
      where.textContent = 'Playing three notes: ' + describe(s) + ' at ' + s[3] + ' beats/min.';
    } catch {
      where.textContent = 'Audio is unavailable here. Follow the drawn notes: ' + describe(s) + '.';
    }
  }
  function controls(action, hidden) {
    document.querySelector('[data-action="' + action + '"]').hidden = hidden;
  }
  function render() {
    const show = E.shows[state.act],
      delivered = state.receipts.length > state.act;
    $('award').textContent = state.complete
      ? '✦ Glass Fox Charm earned'
      : state.receipts.length + ' / 3 performances stamped';
    $('act-number').textContent =
      'Performance ' + (state.act + 1) + ' of 3 · ' + E.sheets[show.scope].name;
    $('act-title').textContent = show.name;
    $('objective').textContent = show.lesson;
    $('score').innerHTML = notation(show.query);
    $('scope').textContent = state.page ? E.sheets[state.page].name : 'Empty stand';
    const page = state.page ? E.examples(state.page) : [];
    const prediction = E.predict(show.query, page, weights);
    $('proposal').textContent = prediction
      ? 'Koko proposes ' +
        E.bells[prediction.best] +
        '. She matched the fox’s two jumps to the examples on this page.'
      : 'Koko has no examples for this request yet. The model cannot propose a bell.';
    if (state.act === 2 && prediction && !delivered) {
      $('proposal').textContent =
        'Your turn. Find the example that goes ' +
        describe(show.query) +
        '. Ring its bell to reveal Koko’s proposal.';
    }
    $('page').innerHTML = page
      .map(
        (ex, i) =>
          '<button class="sample" data-sample="' +
          i +
          '">♪ ' +
          E.bells[ex.bell] +
          ' <span>' +
          jump(ex.song[0]) +
          ' ' +
          jump(ex.song[1]) +
          '</span><small>Hear example · ' +
          ex.song[3] +
          ' beats/min</small></button>',
      )
      .join('');
    $('shelf').innerHTML = state.saved.length
      ? state.saved
          .map(
            (id) =>
              '<button data-action="recall/' +
              id +
              '" ' +
              (state.page === id || delivered ? 'disabled' : '') +
              '>' +
              E.sheets[id].name +
              '</button>',
          )
          .join('')
      : '<small>No pages filed yet.</small>';
    controls('rehearse', !show.teacher || state.page === show.scope || delivered);
    controls('clear', !state.page || delivered);
    controls('save', !state.page || state.saved.includes(state.page));
    $('bells')
      .querySelectorAll('button')
      .forEach((el, i) => {
        el.disabled = delivered;
        el.classList.toggle('fox-perch', delivered && state.receipts[state.act].bell === i);
      });
    $('stamps').hidden = !state.receipts.length;
    $('stamp-list').innerHTML = state.receipts
      .map(
        (r) =>
          '<li>' +
          E.shows[r.act - 1].name +
          ' · ' +
          E.bells[r.bell] +
          ' rang · ' +
          E.sheets[r.page].name +
          '</li>',
      )
      .join('');
    $('feedback').textContent = state.message;
    controls('next', !delivered || state.act === 2 || !state.saved.includes(show.scope));
    if (delivered && !state.saved.includes(show.scope))
      $('feedback').textContent += ' File this page so another session can use it.';
    controls('finish', !delivered || state.act !== 2 || state.complete);
    $('replay').hidden = !state.complete;
  }
  function perform(action) {
    if (!E.move(state, action, weights)) return;
    moves.push(action);
    save();
    render();
    if (action === 'next') {
      $('act-title').tabIndex = -1;
      $('act-title').focus();
    }
  }
  $('bells').innerHTML = E.bells
    .map(
      (b, i) =>
        '<button class="bell" data-action="ring/' +
        i +
        '"><b aria-hidden="true">' +
        icons[i] +
        '</b>' +
        b +
        '</button>',
    )
    .join('');
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.action) {
      if (b.classList.contains('bell') && state.page === E.shows[state.act].scope) {
        const pitch = [76, 79, 83, 86][Number(b.dataset.action.slice(-1))];
        playNotes([pitch], 0.75).catch(() => {
          $('audio-status').textContent = 'The bell can be played using its visual cues.';
        });
        b.classList.remove('struck');
        void b.offsetWidth;
        b.classList.add('struck');
      }
      perform(b.dataset.action);
    } else if (b.dataset.sample !== undefined && state.page)
      sound(E.examples(state.page)[Number(b.dataset.sample)].song, $('audio-status'));
  });
  $('hear').onclick = () => sound(E.shows[state.act].query, $('audio-status'));
  $('replay').onclick = () => {
    moves = [];
    state = E.fresh();
    save();
    render();
    $('hear').focus();
  };
  function labSong() {
    return [...E.songs[+$('lab-motif').value].slice(0, 2), +$('pitch').value, +$('tempo').value];
  }
  function lab() {
    const s = labSong(),
      selected = $('lab-page').value,
      params = $('lab-model').value === 'learned' ? weights : [1, 1, 1, 1];
    const p = E.predict(s, selected === 'none' ? [] : E.examples(selected), params);
    $('pitch-out').textContent = (s[2] > 0 ? '+' : '') + s[2] + ' semitones from E4';
    $('tempo-out').textContent = s[3] + ' beats/min';
    $('lab-score').innerHTML = notation(s);
    $('lab-result').textContent = p
      ? 'Proposed bell: ' + E.bells[p.best] + '. The closest labeled example has the highest score.'
      : 'No proposal. The stand contains no labeled examples.';
    $('probabilities').innerHTML = p
      ? p.probabilities
          .map(
            (v, i) =>
              '<div><span>' +
              E.bells[i] +
              '</span><meter min="0" max="1" value="' +
              v +
              '" aria-label="' +
              E.bells[i] +
              ' score share"></meter><b>' +
              (v > 0 && v < 0.0001 ? '&lt;0.01' : (v * 100).toFixed(2)) +
              '%</b></div>',
          )
          .join('')
      : '';
    $('coefficients').textContent =
      'Distance weights for the first jump, second jump, starting pitch and tempo: ' +
      params.map((x) => x.toFixed(2)).join(' · ') +
      '. First divide each feature by its scale (4, 4, 4, 15). Then square the differences and add them with these weights. Softmax of the negative distances gives the shares above.';
  }
  document.querySelector('.controls').oninput = lab;
  $('lab-hear').onclick = () => sound(labSong(), $('lab-audio'));
  $('native').textContent =
    'Before training the matcher found ' +
    model.report.initial +
    ' of 240 held-out bells. With trained weights it found ' +
    model.report.learned +
    ' of 240 on the same test. All six test assignments use the same four motifs as training.';
  $('download').onclick = () => {
    const a = document.createElement('a');
    const url = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ game: 'Furin Wind-Chime School', weights, moves, state }, null, 2)],
        { type: 'application/json' },
      ),
    );
    a.href = url;
    a.download = 'furin-notebook.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  const flow = document.createElement('town-flow');
  flow.model = FurinData.flow;
  $('flow').append(flow);
  render();
  lab();
})();
