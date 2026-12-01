(function () {
  'use strict';
  const E = RadioEngine,
    clean = MikoFlow.clean,
    root = document.querySelector('#radio'),
    rooms = Object.keys(RadioBook),
    shorts = ['Pause dial', 'Patch bay', 'Duet loom', 'Cut desk'];
  const cache = {},
    player = new Audio();
  let id = '',
    s = null,
    note = '',
    blobUrl = '',
    playTicket = 0,
    animation = 0;
  function read(type, key) {
    try {
      return JSON.parse(localStorage.getItem('miko-radio-v1/' + type + '/' + key));
    } catch {
      return null;
    }
  }
  function write(type, key, value) {
    try {
      localStorage.setItem('miko-radio-v1/' + type + '/' + key, JSON.stringify(value));
    } catch {}
  }
  function initial(key) {
    if (key === 'turn')
      return { round: 0, cursor: 1020, kind: 'silence', committed: false, log: [] };
    if (key === 'patch') return { round: 0, wire: [], chain: null, native: null, picks: [] };
    if (key === 'duet') return { phase: 'spool', frames: 9, radio: [], count: 80 };
    return { round: 0, wall: 1800, turn: null, value: 0, log: [] };
  }
  function persist() {
    cache[id] = s;
    write('work', id, s);
  }
  function seal() {
    s.done = true;
    write('badge', id, true);
  }
  const fmt = (n) => n.toLocaleString('en-US');
  const btn = (op, v, label, pressed, cls = '') =>
    `<button type="button" data-op="${op}" data-v="${clean(v)}" class="${cls}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${clean(label)}</button>`;
  const prime = (op, label) => btn(op, '', label, undefined, 'brass');
  const group = (...items) => '<div class="knobs">' + items.join('') + '</div>';
  const go = (k, label, cls = '') =>
    `<a class="${cls}" href="${location.search}#${k}">${label}</a>`;
  const order = (t, d) => `<div class="radio-order"><b>${clean(t)}</b><p>${clean(d)}</p></div>`;
  function shelf() {
    return `<details class="radio-shelf"><summary>Studio reading and listening shelf</summary><ul>${RadioSources.map(([t, u]) => `<li><a href="${u}">${clean(t)}</a></li>`).join('')}</ul></details>`;
  }
  function home() {
    const next = rooms.find((k) => !read('badge', k)) || rooms[0];
    root.innerHTML = `<section class="radio-poster"><div class="poster-art"><img src="assets/purrwave-radio.webp" alt="Michi at a brass radio microphone beside Koko wearing headphones and operating two turntables."></div><div class="poster-copy"><small>Michi &amp; Koko’s night station</small><h1>Purrwave <br>Radio</h1><p>The caller takes a breath. Is it your turn? Sit at the desk, patch the sound, and find out what the listener heard.</p>${go(next, 'Take the microphone →', 'brass')}</div></section><div class="radio-rooms">${rooms.map((k, i) => go(k, `<span class="room-mark" aria-hidden="true">${['◉', '⑂', '♫', '◧'][i]}</span><div><small>${RadioBook[k].rank}</small><strong>${RadioBook[k].name}</strong><span>${RadioBook[k].topic}</span></div>`, 'room-card')).join('')}</div>${shelf()}`;
  }
  function feedback(t) {
    note = t;
    const n = root.querySelector('#radio-feedback');
    if (n) n.textContent = t;
  }
  function audioStatus(value) {
    const e = root.querySelector('.audio-read');
    if (e) e.textContent = value;
  }
  function stopPlayer() {
    playTicket++;
    cancelAnimationFrame(animation);
    player.pause();
    player.removeAttribute('src');
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      blobUrl = '';
    }
  }
  function drawNeedle() {
    const e = root.querySelector('.sound-progress');
    if (e && Number.isFinite(player.duration)) {
      e.value = player.currentTime / player.duration;
      e.setAttribute('aria-label', Math.round(player.currentTime * 1000) + ' ms on the monitor');
    }
    if (!player.paused && !player.ended) animation = requestAnimationFrame(drawNeedle);
  }
  async function listen(clip, ms, voice) {
    stopPlayer();
    const ticket = playTicket;
    const bytes = E.waveFile(E.audio(clip, ms, voice));
    blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
    player.src = blobUrl;
    player.volume = 0.78;
    try {
      await player.play();
      if (ticket !== playTicket) return;
      audioStatus('Playing ' + fmt(ms) + ' ms of studio audio.');
      drawNeedle();
    } catch {
      if (ticket === playTicket)
        audioStatus(
          'Playback could not start on this device. The waveform and timing controls are available.',
        );
    }
  }
  player.addEventListener('ended', () => {
    const e = root.querySelector('.sound-progress');
    if (e) e.value = 1;
    audioStatus('The monitor reached the end of this clip.');
  });
  function monitor() {
    return '<div class="monitor"><div class="audio-tools"></div><progress class="sound-progress" value="0" max="1" aria-label="Monitor playback position"></progress><span class="audio-read" role="status">Press Listen to hear the studio’s synthesized cat calls.</span></div>';
  }
  function monitorButtons() {
    if (id === 'turn')
      return group(
        btn('listen', 'turn', 'Listen to caller'),
        btn('listen', 'prefix', 'Listen to dial position'),
        btn('silence', '', 'Stop sound'),
      );
    if (id === 'patch')
      return group(
        btn('listen', 'reply', 'Listen to station jingle'),
        btn('silence', '', 'Stop sound'),
      );
    if (id === 'duet')
      return group(btn('listen', 'duet', 'Listen to my mix'), btn('silence', '', 'Stop sound'));
    return group(
      btn('listen', 'full', 'Listen to full broadcast'),
      btn('interrupt', '', 'Interrupt my playback'),
      btn('listen', 'heard', 'Listen to heard prefix'),
    );
  }
  function download(bytes, mime, name) {
    const u = URL.createObjectURL(new Blob([bytes], { type: mime }));
    const a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }
  function range(name, min, max, step, val, title) {
    return `<label class="radio-slider">${clean(title)}<input data-range="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output data-read="${name}">${fmt(val)}</output></label>`;
  }
  function waveform(clip, end, cursor) {
    const { pcm } = E.audio(clip, end),
      bins = 125,
      mid = 38,
      step = 500 / bins;
    let path = '';
    for (let i = 0; i < bins; i++) {
      const from = Math.floor((i * pcm.length) / bins),
        to = Math.floor(((i + 1) * pcm.length) / bins);
      let peak = 0;
      for (let j = from; j < to; j += 3) peak = Math.max(peak, Math.abs(pcm[j]) / 32768);
      const h = Math.max(0.6, peak * 115),
        x = i * step + 2;
      path += `M${x} ${mid - h}v${h * 2}`;
    }
    const cx = (500 * cursor) / end;
    return `<svg class="wave" viewBox="0 0 500 82" role="img" aria-label="Caller waveform over ${end} milliseconds. Dial at ${cursor}."><path d="${path}" fill="none" stroke="#a3daca" stroke-width="2.6"/><line class="needle" x1="${cx}" y1="3" x2="${cx}" y2="78" stroke="#f9a48d" stroke-width="2"/><path class="needle-tip" d="M${cx - 5} 1h10l-5 6z" fill="#f9a48d"/></svg>`;
  }
  function turnView() {
    const round = s.round,
      clip = round === 0 ? 'short' : 'pause',
      max = round === 0 ? 1160 : 1500;
    const desc = [
      [
        'Catch the first legal bell.',
        'The last voiced sample ends at 735 ms. The silence rule needs 300 ms. Set the dial to the first qualifying 20 ms chunk boundary.',
      ],
      [
        'Hold the unfinished request.',
        'Michi pauses from 420 to 740 ms, then finishes at 1,035 ms. Test the silence detector, then find a policy that keeps both calls and closes within 220 ms of the end.',
      ],
      [
        'Hand the turn to the operator.',
        'The caller releases the talk button at 1,260 ms. Choose manual capture, commit that buffer at release, then request the reply.',
      ],
    ][round];
    return (
      order(...desc) +
      `<div class="tape-screen"><div><b>Caller tape</b><span>16 kHz · 20 ms chunks</span></div>${waveform(clip, max, s.cursor)}</div>` +
      range('cursor', 0, max, 20, s.cursor, 'Receive clock · ms') +
      group(
        ...[
          ['silence', '300 ms silence'],
          ['semantic', 'Semantic cue'],
          ['button', 'Push to talk'],
        ].map(([v, l]) => btn('mode', v, l, s.kind === v)),
      ) +
      (round === 2
        ? group(prime('commit', 'Commit input buffer'), btn('respond', '', 'Request a response'))
        : group(prime('ring', 'Ring at this position'))) +
      `<p class="panel-caption">${round === 1 ? 'Semantic cue fixture: an unfinished phrase waits up to 600 ms. A finished phrase waits 180 ms.' : 'Each captured chunk contains 320 PCM samples, or 640 bytes at 16-bit mono.'}</p>`
    );
  }
  function turnAction(op, v) {
    const r = s.round,
      clip = r === 0 ? 'short' : 'pause',
      a = E.detect(clip, s.kind);
    if (op === 'mode') {
      s.kind = v;
      s.committed = false;
      note = 'Detector changed. The same caller tape stays on the deck.';
      return;
    }
    if (op === 'ring' && r < 2) {
      if (r === 0 && s.kind !== 'silence') {
        note = 'Use the 300 ms silence rule for the first shift.';
        return;
      }
      if (r === 1 && s.kind === 'silence') {
        s.triedSilence = true;
        note =
          'The timer trips at ' +
          a.time +
          ' ms during the 320 ms pause. The last part of the request has yet to arrive.';
        return;
      }
      if (r === 1 && !s.triedSilence) {
        note = 'Test the silence detector once to see which part of the call it loses.';
        return;
      }
      if (r === 1 && s.kind !== 'semantic') {
        note = 'The operator is off duty for this call. Try the semantic cue detector.';
        return;
      }
      if (s.cursor !== a.time) {
        note = `The selected chunk ends at ${fmt(s.cursor)} ms. The timer reaches ${fmt(a.acoustic + a.wait)} ms before chunk rounding. Find the first qualifying boundary.`;
        return;
      }
      s.log.push({ clip, policy: s.kind, acoustic: E.clips[clip].end, bell: a.time });
      s.round++;
      s.cursor = r === 0 ? 720 : 1200;
      s.kind = 'silence';
      note =
        r === 0
          ? '1,040 − 735 = 305 ms from acoustic end to bell.'
          : 'The first pause stayed open. The final phrase closed at 1,220 ms.';
      return;
    }
    if (op === 'commit' && r === 2) {
      if (s.kind !== 'button' || s.cursor !== 1260) {
        note = 'Switch to push to talk and align the dial with the recorded 1,260 ms release.';
        return;
      }
      s.committed = true;
      note = 'Input committed. The response request is a separate event.';
      return;
    }
    if (op === 'respond' && r === 2) {
      if (!s.committed) {
        note = 'Commit the released input buffer first.';
        return;
      }
      s.log.push({
        clip,
        policy: 'manual',
        commit: 1260,
        events: ['input_audio_buffer.commit', 'response.create'],
      });
      seal();
      note = 'Three caller turns logged.';
    }
  }
  const optNames = { chain: 'Chained route', native: 'Native route' };
  function wireTitle(k) {
    return E.modules[k].name;
  }
  function patchView() {
    if (s.round < 2) {
      const target = s.round === 0 ? 'chain' : 'native',
        a = E.patch(s.wire),
        wire = s.wire
          .map((k, i) => `<span class="plug">${i + 1} · ${wireTitle(k)}</span>`)
          .join('<i aria-hidden="true">→</i>');
      return (
        order(
          s.round === 0
            ? 'Wire a voice interface for a text agent.'
            : 'Patch a native speech model.',
          s.round === 0
            ? 'Start with caller audio. Connect a speech reader, the existing text agent, a voice synth, and the listener’s buffer. Each socket expects a specific signal.'
            : 'Rebuild the board with a model that takes caller audio and yields reply audio. Include the final listener buffer.',
        ) +
        `<div class="patch-line"><b>Microphone</b><i>→</i>${wire || '<span>Open socket</span>'}</div><div class="modules">${Object.entries(
          E.modules,
        )
          .map(([k, m]) => btn('plug', k, m.name + ' · ' + m.input + ' → ' + m.output))
          .join('')}</div>` +
        group(btn('unplug', '', 'Unplug last module'), prime('run', 'Send the caller through')) +
        `<p class="panel-caption">Output socket · ${clean(a.socket || 'disconnected')} · ${optNames[target]}</p>`
      );
    }
    const shift = s.round === 2 ? 'studio' : 'festival',
      a = E.patch(E.routes.chain, shift),
      b = E.patch(E.routes.native, shift);
    const timelines = [
      ['chain', a],
      ['native', b],
    ]
      .map(
        ([k, r]) =>
          `<div class="route-strip"><b>${optNames[k]}</b><div>${r.spans.map((t) => `<span style="flex:${t.end - t.start}">${wireTitle(t.id)}<small>+${t.end - t.start} ms</small></span>`).join('')}</div></div>`,
      )
      .join('');
    return (
      order(
        shift === 'studio' ? 'Race the studio routes.' : 'Run the festival shift.',
        shift === 'studio'
          ? 'Both tapes close at 1,040 ms. Read the first-usable stage times, then pick the route whose sound the guest hears first.'
          : 'The native model now needs 480 ms to yield playable audio. All other stage times stay the same. Pick the first route to reach the guest.',
      ) +
      timelines +
      group(btn('race', 'chain', 'Tune to chained'), btn('race', 'native', 'Tune to native')) +
      `<p class="panel-caption">Both shifts use invented timings. The acoustic end is 735 ms. The clock starts at the first input sample.</p>`
    );
  }
  function patchAction(op, v) {
    if (s.round < 2) {
      if (op === 'unplug') {
        s.wire.pop();
        note = 'Last cable lifted.';
        return;
      }
      if (op === 'plug') {
        const test = E.patch([...s.wire, v]);
        if (test.why) {
          note = test.why + ' Check the label on the module you want to connect.';
          return;
        }
        s.wire.push(v);
        note = 'Cable seated.';
        return;
      }
      if (op === 'run') {
        const k = s.round === 0 ? 'chain' : 'native',
          a = E.patch(s.wire);
        if (!a.ok || s.wire.join('/') !== E.routes[k].join('/')) {
          note =
            'The ' +
            optNames[k].toLowerCase() +
            ' must end in a listener buffer and use its requested architecture.';
          return;
        }
        s[k] = a;
        s.round++;
        s.wire = [];
        note =
          'First heard at ' + fmt(a.heard) + ' ms, ' + a.latency + ' ms after the acoustic end.';
      }
      return;
    }
    if (op === 'race') {
      const shift = s.round === 2 ? 'studio' : 'festival',
        a = E.patch(E.routes.chain, shift),
        b = E.patch(E.routes.native, shift),
        winner = a.heard < b.heard ? 'chain' : 'native';
      if (v !== winner) {
        note =
          'Add each route’s remaining first-output times and include the last 60 ms of playout.';
        return;
      }
      s.picks.push({ shift, winner, chain: a.heard, native: b.heard });
      if (s.round === 3) seal();
      else s.round++;
      note =
        'Chained ' +
        fmt(a.heard) +
        ' ms · Native ' +
        fmt(b.heard) +
        ' ms. The ' +
        optNames[v].toLowerCase() +
        ' delivered sound first.';
    }
  }
  function duetView() {
    const cells = Array.from({ length: 10 }, (_, i) => i);
    if (s.phase === 'spool')
      return (
        order(
          'Cut a reel long enough for Michi.',
          'The call reaches 735 ms. A Moshi-style codec frame spans 80 ms. Choose the smallest whole number of frame steps that covers her call.',
        ) +
        range('frames', 6, 12, 1, s.frames, 'Frame steps') +
        `<div class="spool-pips">${Array.from({ length: s.frames }, () => '<i></i>').join('')}</div><p class="panel-caption">Reel span · ${s.frames * 80} ms · 1,920 samples per 80 ms frame at 24 kHz.</p>` +
        prime('cutreel', 'Cut this reel')
      );
    const row = (who, active) =>
      `<div class="track-row"><b>${who}</b>${cells.map((i) => (who === 'Koko' && s.phase === 'mix' ? btn('beat', i, String(i + 1), active.includes(i), 'beat') : `<span class="beat ${active.includes(i) ? 'caller-on' : ''}" aria-label="${who} step ${i + 1}, ${active.includes(i) ? 'voiced' : 'quiet'}">${i + 1}</span>`)).join('')}</div>`;
    return (
      order(
        s.phase === 'mix'
          ? 'Overdub Koko without cutting Michi off.'
          : 'Count audio indices on the reel.',
        s.phase === 'mix'
          ? 'Light Koko’s steps 5 through 8. Michi comes back on step 7. Play the mix and inspect the steps where both cat voices sound.'
          : 'Each of the two speakers has eight codebooks on each step, including quiet steps. Select the number of audio-code indices across this ten-step reel.',
      ) +
      `<div class="duet-tracks">${row('Michi', E.callerSteps)}${row('Koko', s.radio)}</div><p class="overlap">Voices together · steps ${
        E.overlap(E.callerSteps, s.radio)
          .map((x) => x + 1)
          .join(' and ') || 'none'
      }</p>` +
      (s.phase === 'mix'
        ? prime('mix', 'Keep this overdub')
        : group(
            ...[10, 17, 80, 160, 170].map((n) => btn('indices', n, String(n), s.count === n)),
            prime('print', 'Press the record'),
          )) +
      `<p class="panel-caption">One step per ${1000 / 12.5} ms. The paper’s separate text stream is counted outside the audio indices.</p>`
    );
  }
  function duetAction(op, v) {
    if (op === 'cutreel' && s.phase === 'spool') {
      if (s.frames !== E.spool(735).frames) {
        note =
          s.frames * 80 < 735
            ? 'That reel ends while Michi is still on air.'
            : 'A shorter whole-frame reel covers 735 ms.';
        return;
      }
      s.phase = 'mix';
      note = 'Ten frames cover 800 ms. Set Koko’s track.';
      return;
    }
    if (op === 'beat' && s.phase === 'mix') {
      const i = Number(v);
      s.radio = s.radio.includes(i)
        ? s.radio.filter((n) => n !== i)
        : [...s.radio, i].sort((a, b) => a - b);
      note = 'Overdub updated.';
      return;
    }
    if (op === 'mix') {
      if (s.radio.join(',') !== E.replySteps.join(',')) {
        note = 'Koko enters on step 5 and holds through step 8. Leave the other steps quiet.';
        return;
      }
      s.phase = 'count';
      note = 'Both voices occupy steps 7 and 8.';
      return;
    }
    if (op === 'indices') {
      s.count = Number(v);
      return;
    }
    if (op === 'print') {
      if (s.count !== E.spool(735).both) {
        note = 'Multiply ten steps by eight audio codebooks per speaker and by two speakers.';
        return;
      }
      s.mix = { caller: [...E.callerSteps], radio: [...s.radio] };
      seal();
      note = 'Sixteen audio streams plus one text stream. Your two-voice WAV is ready.';
    }
  }
  const keys = ['ws', 'rtc', 'gem'];
  function meters(a, retained) {
    const fields = [
      ['Generated', a.generated],
      ['Sent', a.sent],
      ['Delivered', a.delivered],
      ['Played', a.played],
    ];
    if (retained !== null && retained !== undefined) fields.push(['Retained', retained]);
    return `<div class="meters">${fields.map(([l, v], i) => `<div><b>${l}</b><span><i class="meter-${i}" style="width:${(100 * v) / 2400}%"></i></span><output>${fmt(v)} ms</output></div>`).join('')}</div>`;
  }
  function cutView() {
    const k = keys[s.round],
      a = s.turn?.at || E.clocks(s.wall, k),
      t = s.turn,
      name = E.transports[k].name;
    const msg = !t
      ? 'Cue the recorded interruption at wall time 2,000 ms. The playout head is 700 ms behind the delivered audio.'
      : k === 'ws'
        ? 'Stop local playout and clear the queue. Pick a played offset for the truncate event. Then report how much retained audio the guest has yet to hear.'
        : k === 'rtc'
          ? 'The server-managed buffer has already handled the interruption. Inspect the retained boundary and report its gap from the playout head.'
          : 'The server retains what it sent. Stop local playback and clear queued audio. Look for the extra 200 ms in flight when you calculate the history gap.';
    return (
      order(name, msg) +
      meters(a, t?.history) +
      `<div class="ledger-tags"><span>Queue · ${fmt(t ? t.queue : a.queued)} ms</span><span>In flight at snapshot · ${fmt(a.inFlight)} ms</span><span>Tool receipt · ${a.wall >= 550 ? 'BELL-07' : 'pending'}</span></div>` +
      (!t
        ? range('wall', 1400, 2400, 100, s.wall, 'Wall clock · ms') +
          prime('barge', 'Take the incoming call')
        : group(btn('stop', '', 'Stop local playout'), btn('clear', '', 'Clear local queue')) +
          (k === 'ws' && t.history === null
            ? `<div class="offset">${offSelect('value', 'Truncate offset in ms', [0, 1300, 2000, 2400], s.value)}${prime('truncate', 'Send truncate')}</div>`
            : '') +
          `<div class="offset">${offSelect('gap', 'Retained minus played · ms', [0, 200, 400, 700, 900, 1100], s.gap ?? 0)}${prime('confirm', 'Log this transport')}</div><ol class="event-tape">${t.events.map((e) => `<li>${clean(typeof e === 'string' ? e : JSON.stringify(e))}</li>`).join('')}</ol>`) +
      `<p class="panel-caption">“Played” is the simulated device read head. The source audio is 24 kHz PCM16 mono. The committed bell booking has its own ledger.</p>`
    );
  }
  function offSelect(k, label, vs, val) {
    return `<label>${label}<select data-select="${k}">${vs.map((v) => `<option value="${v}" ${v === val ? 'selected' : ''}>${fmt(v)}</option>`).join('')}</select></label>`;
  }
  function cutAction(op) {
    const k = keys[s.round];
    if (op === 'barge' && !s.turn) {
      if (s.wall !== 2000) {
        note = 'Align the wall clock with the incoming call at 2,000 ms.';
        return;
      }
      s.turn = E.interrupt(k, s.wall);
      s.gap = 0;
      note =
        k === 'rtc'
          ? 'Server-managed output trimmed automatically.'
          : 'Interruption received. Handle the local player now.';
      return;
    }
    if (!s.turn || !['stop', 'clear', 'truncate', 'confirm'].includes(op)) return;
    const a = E.reconcile(s.turn, op, op === 'truncate' ? s.value : (s.gap ?? 0));
    if (!a.ok) {
      note = a.why;
      return;
    }
    s.turn = a.state;
    note = s.turn.events.at(-1);
    if (s.turn.confirmed) {
      s.log.push(s.turn);
      if (s.round === 2) {
        seal();
        note = 'All three transport records are ready. BELL-07 still exists.';
      } else {
        s.round++;
        s.wall = 1800;
        s.turn = null;
        s.value = 0;
        s.gap = 0;
        note = 'Transport logged. Cue the next replay.';
      }
    }
  }
  const prizes = {
    turn: 'Your log contains the silence bell, the held hesitation, and a manually committed turn.',
    patch:
      'The native route won the studio shift. The chained route won the festival shift. Each receipt ends at the listener.',
    duet: 'Your record holds ten codec steps. Michi and Koko overlap on steps 7 and 8.',
    cut: 'Three interruption records preserve the same booking. Compare their playout, queue, retained history and event sequences.',
  };
  function mixDesk() {
    const rows = ['caller', 'radio']
      .map(
        (k) =>
          '<div class="track-row"><b>' +
          (k === 'caller' ? 'Michi' : 'Koko') +
          '</b>' +
          Array.from({ length: 10 }, (_, i) =>
            btn('edit', k + '/' + i, String(i + 1), s.mix[k].includes(i), 'beat'),
          ).join('') +
          '</div>',
      )
      .join('');
    return (
      '<div class="free-mix"><h3>Your studio take</h3><p>Tap either track to write a new duet. Listen below, then press your WAV.</p><div class="duet-tracks">' +
      rows +
      '</div></div>'
    );
  }
  function won() {
    const next = rooms[rooms.indexOf(id) + 1];
    return `<section class="radio-prize"><span class="record-icon" aria-hidden="true">♫</span><small>Studio stamp earned</small><h2>${RadioBook[id].name}</h2><p>${prizes[id]}</p>${id === 'duet' ? mixDesk() : ''}${id === 'cut' ? prime('download', 'Download broadcast ledger') : id === 'duet' ? prime('wav', 'Download my duet WAV') : ''}${next ? go(next, 'Visit ' + RadioBook[next].name + ' →', 'brass') : ''}${btn('again', '', 'Play this shift again')}</section>`;
  }
  function draw() {
    root.querySelector('.desk-controls').innerHTML = s.done
      ? won()
      : { turn: turnView, patch: patchView, duet: duetView, cut: cutView }[id]();
    root.querySelector('.audio-tools').innerHTML = monitorButtons();
    root.querySelector('#radio-feedback').textContent = note;
  }
  function screen() {
    const b = RadioBook[id];
    root.innerHTML = `<div class="radio-head"><small>Purrwave Radio · ${b.rank}</small><h1>${b.name}</h1></div><nav class="studio-tabs" aria-label="Radio rooms">${rooms.map((k, i) => go(k, shorts[i], id === k ? 'here' : '')).join('')}</nav><div class="radio-grid"><section class="radio-desk"><div class="desk-controls"></div><p id="radio-feedback" role="status"></p>${monitor()}</section><aside class="producer"><h2>Producer’s notes</h2>${MikoFlow.html({ example: b.example, stages: b.steps.map(([label, detail]) => ({ label, detail })) })}<a href="field-note-23.html">Read the studio letter ↗</a></aside></div>${shelf()}`;
    draw();
  }
  function setRange(e) {
    const k = e.target.dataset.range;
    if (!k) return;
    s[k] = Number(e.target.value);
    if (k === 'cursor') s.committed = false;
    persist();
    root.querySelector(`[data-read="${k}"]`).textContent = fmt(s[k]);
    if (k === 'cursor') {
      const svg = root.querySelector('.wave'),
        x = (s[k] / Number(e.target.max)) * 500;
      svg.querySelector('.needle').setAttribute('x1', x);
      svg.querySelector('.needle').setAttribute('x2', x);
      svg.querySelector('.needle-tip').setAttribute('d', `M${x - 5} 1h10l-5 6z`);
      svg.setAttribute('aria-label', `Caller waveform. Dial at ${s[k]} ms.`);
    }
    if (k === 'wall') {
      const a = E.clocks(s.wall, keys[s.round]);
      root.querySelector('.meters').outerHTML = meters(a);
      root.querySelector('.ledger-tags span').textContent = 'Queue · ' + fmt(a.queued) + ' ms';
      root.querySelector('.ledger-tags span:nth-child(2)').textContent =
        'In flight at snapshot · ' + fmt(a.inFlight) + ' ms';
    }
    if (k === 'frames') {
      root.querySelector('.spool-pips').innerHTML = Array.from(
        { length: s.frames },
        () => '<i></i>',
      ).join('');
      root.querySelector('.panel-caption').textContent =
        'Reel span · ' + s.frames * 80 + ' ms · 1,920 samples per 80 ms frame at 24 kHz.';
    }
  }
  root.addEventListener('input', setRange);
  root.addEventListener('change', (e) => {
    if (e.target.dataset.select) {
      s[e.target.dataset.select] = Number(e.target.value);
      persist();
    }
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-op]');
    if (!b || !id) return;
    const op = b.dataset.op,
      v = b.dataset.v;
    if (op === 'listen') {
      if (v === 'turn' || v === 'prefix') {
        const clip = s.round === 0 ? 'short' : 'pause';
        if (v === 'prefix' && !s.cursor) {
          stopPlayer();
          audioStatus('The dial is at zero. No samples precede it.');
          return;
        }
        listen(clip, v === 'prefix' ? s.cursor : E.clips[clip].end + 300);
      } else if (v === 'duet')
        listen('duet', 800, s.mix || { caller: E.callerSteps, radio: s.radio });
      else
        listen(
          'broadcast',
          v === 'heard'
            ? (s.turn?.at.played ?? E.clocks(s.wall, keys[s.round]).played)
            : v === 'reply'
              ? 1200
              : 2400,
        );
      return;
    }
    if (op === 'silence' || op === 'interrupt') {
      if (!blobUrl || player.paused) {
        audioStatus('Start a monitor clip to try a manual cut.');
        return;
      }
      const ms = Math.round(player.currentTime * 1000);
      stopPlayer();
      audioStatus(
        `Monitor stopped at ${fmt(ms)} ms. This is the browser player position in your audition.`,
      );
      return;
    }
    if (op === 'wav') {
      download(
        E.waveFile(E.audio('duet', 800, s.mix || { caller: E.callerSteps, radio: s.radio })),
        'audio/wav',
        'miko-purrwave-duet.wav',
      );
      return;
    }
    if (op === 'download') {
      download(
        JSON.stringify(
          {
            edition: 'Purrwave Radio',
            units: 'milliseconds from item start unless marked wall',
            pcm: { sampleRate: 24000, channels: 1, bytesPerSample: 2 },
            transports: s.log,
          },
          null,
          2,
        ),
        'application/json',
        'miko-purrwave-ledger.json',
      );
      return;
    }
    if (op === 'edit' && id === 'duet' && s.done) {
      const [k, n] = v.split('/'),
        i = Number(n);
      s.mix[k] = s.mix[k].includes(i)
        ? s.mix[k].filter((x) => x !== i)
        : [...s.mix[k], i].sort((a, b) => a - b);
      note = 'Studio take updated. Both tracks will be included in your WAV.';
    } else if (op === 'again') {
      s = initial(id);
      note = 'Fresh tape on the machine.';
    } else if (!s.done)
      ({ turn: turnAction, patch: patchAction, duet: duetAction, cut: cutAction })[id](op, v);
    persist();
    const y = scrollY;
    draw();
    const next = [...root.querySelectorAll('.desk-controls button')].find(
      (el) => el.dataset.op === op && el.dataset.v === v,
    );
    (next || root.querySelector('.desk-controls button,.desk-controls a'))?.focus({
      preventScroll: true,
    });
    scrollTo(0, y);
  });
  function route() {
    stopPlayer();
    id = location.hash.slice(1);
    note = '';
    if (rooms.includes(id)) {
      s = cache[id] || read('work', id) || initial(id);
      screen();
    } else {
      id = '';
      home();
    }
    scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', stopPlayer);
  route();
})();
