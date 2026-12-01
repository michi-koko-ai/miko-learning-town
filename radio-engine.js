const RadioEngine = (function () {
  const clips = {
    short: {
      name: 'Michi’s station ID',
      end: 735,
      spans: [
        [0, 310],
        [370, 735],
      ],
      complete: [false, true],
    },
    pause: {
      name: 'The unfinished request',
      end: 1035,
      spans: [
        [0, 420],
        [740, 1035],
      ],
      complete: [false, true],
    },
  };
  const grid = (ms, step = 20) => Math.ceil(ms / step) * step;
  function detect(key, kind, silence = 300, release = 1260) {
    const clip = clips[key];
    if (kind === 'button') return { time: release, source: 'release', early: release < clip.end };
    for (const [i, span] of clip.spans.entries()) {
      const wait = kind === 'semantic' ? (clip.complete[i] ? 180 : 600) : silence;
      const time = grid(span[1] + wait),
        next = clip.spans[i + 1];
      if (!next || time < next[0])
        return { time, source: kind, early: !!next, wait, acoustic: span[1] };
    }
  }
  const routes = { chain: ['asr', 'agent', 'tts', 'player'], native: ['speech', 'player'] };
  const modules = {
    asr: { name: 'Speech reader', input: 'caller audio', output: 'transcript' },
    agent: { name: 'Text agent', input: 'transcript', output: 'reply text' },
    tts: { name: 'Voice synth', input: 'reply text', output: 'reply audio' },
    speech: { name: 'Speech model', input: 'caller audio', output: 'reply audio' },
    player: { name: 'Listener buffer', input: 'reply audio', output: 'first heard' },
  };
  function patch(ids, shift = 'studio') {
    const elapsed = {
      asr: 120,
      agent: 180,
      tts: 100,
      speech: shift === 'festival' ? 480 : 220,
      player: 60,
    };
    let socket = 'caller audio',
      time = 1040;
    const spans = [];
    for (const id of ids) {
      const piece = Object.hasOwn(modules, id) ? modules[id] : null;
      if (!piece || piece.input !== socket)
        return { ok: false, spans, why: 'This socket carries ' + socket + '.' };
      const start = time;
      time += elapsed[id];
      spans.push({ id, start, end: time });
      socket = piece.output;
    }
    return {
      ok: socket === 'first heard',
      spans,
      socket,
      heard: socket === 'first heard' ? time : null,
      latency: socket === 'first heard' ? time - 735 : null,
    };
  }
  const callerSteps = [0, 1, 2, 3, 6, 7, 8, 9],
    replySteps = [4, 5, 6, 7];
  function spool(ms) {
    const frames = Math.ceil(ms / 80);
    return {
      frames,
      padded: frames * 80,
      samplesPerFrame: 1920,
      indicesPerSpeaker: frames * 8,
      both: frames * 16,
      streams: 17,
    };
  }
  function overlap(a, b) {
    return a.filter((i) => b.includes(i));
  }
  const transports = {
    ws: { name: 'OpenAI · WebSocket', owner: 'client' },
    rtc: { name: 'OpenAI · WebRTC / SIP', owner: 'server' },
    gem: { name: 'Gemini Live', owner: 'sent' },
  };
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  function clocks(wall, kind) {
    if (!Number.isInteger(wall) || wall < 0 || wall > 3100 || !Object.hasOwn(transports, kind))
      throw Error('Invalid replay clock or transport');
    const generated = clamp(wall + 400, 0, 2400),
      sent = Math.min(generated, clamp(wall + (kind === 'gem' ? 200 : 0), 0, 2400)),
      delivered = Math.min(sent, clamp(wall, 0, 2400)),
      played = Math.min(delivered, clamp(wall - 700, 0, 2400));
    return {
      wall,
      generated,
      sent,
      delivered,
      played,
      queued: delivered - played,
      inFlight: sent - delivered,
    };
  }
  function interrupt(kind, wall = 2000) {
    const at = clocks(wall, kind),
      server = kind === 'rtc';
    return {
      kind,
      at,
      playing: !server,
      queue: server ? 0 : at.queued,
      stopped: server,
      cleared: server,
      history: server ? at.played : kind === 'gem' ? at.sent : null,
      confirmed: false,
      receipt: wall >= 550 ? 'BELL-07' : null,
      events: [
        kind === 'gem' ? 'serverContent.interrupted' : 'input_audio_buffer.speech_started',
        ...(server ? ['server trims unplayed output'] : []),
      ],
    };
  }
  function reconcile(prior, op, value) {
    const a = { ...prior, events: [...prior.events] },
      fail = (why) => ({ ok: false, why, state: prior });
    if (a.confirmed) return fail('This turn is already reconciled.');
    if (op === 'stop') {
      if (a.kind === 'rtc') return fail('The managed output buffer already stopped this turn.');
      if (a.stopped) return fail('The player has already stopped.');
      a.playing = false;
      a.stopped = true;
      a.events.push('local playback stopped');
    } else if (op === 'clear') {
      if (!a.stopped) return fail('Stop the player first so the read head stays fixed.');
      if (a.cleared) return fail('The buffer is already clear.');
      a.queue = 0;
      a.cleared = true;
      a.events.push('local audio queue cleared');
    } else if (op === 'truncate') {
      if (a.kind !== 'ws')
        return fail(
          a.kind === 'rtc'
            ? 'The server already owns this playback boundary.'
            : 'This service retains what it sent.',
        );
      if (!a.cleared) return fail('Stop and clear playback before sending its boundary.');
      if (value !== a.at.played)
        return fail('Use the playout head in milliseconds from the start of this assistant item.');
      if (a.history !== null) return fail('The truncate acknowledgement has already arrived.');
      a.history = value;
      a.events.push(
        {
          type: 'conversation.item.truncate',
          item_id: 'cat-radio-7',
          content_index: 0,
          audio_end_ms: value,
        },
        'conversation.item.truncated',
      );
    } else if (op === 'confirm') {
      if (!a.cleared || a.history === null)
        return fail('Finish handling this transport’s queue and history first.');
      if (value !== a.history - a.at.played)
        return fail('Subtract played milliseconds from the retained item boundary.');
      a.confirmed = true;
      a.events.push('history gap inspected');
    } else return fail('Unknown control.');
    return { ok: true, state: a };
  }
  const toneGroups = {
    short: [
      [0, 310, 370, 560],
      [370, 735, 530, 320],
    ],
    pause: [
      [0, 420, 320, 540],
      [740, 1035, 460, 300],
    ],
    broadcast: [
      [0, 490, 295, 410],
      [550, 1200, 420, 290],
      [1310, 1680, 520, 660],
      [1740, 2360, 650, 410],
    ],
  };
  function notes(key, duet) {
    if (key !== 'duet') return toneGroups[key];
    return [
      ...duet.caller.map((i) => [i * 80, Math.min(i * 80 + 78, 735), 420 + i * 12, 480 + i * 9]),
      ...duet.radio.map((i) => [i * 80, i * 80 + 78, 230 + i * 12, 255 + i * 8]),
    ];
  }
  function audio(key, end, duet = { caller: callerSteps, radio: replySteps }) {
    const rate = key === 'broadcast' || key === 'duet' ? 24000 : 16000,
      pcm = new Int16Array(Math.round((end * rate) / 1000));
    for (const [a, b, f, g] of notes(key, duet)) {
      const first = Math.round((a * rate) / 1000),
        last = Math.min(pcm.length, Math.round((b * rate) / 1000)),
        len = (b - a) / 1000;
      if (len <= 0) continue;
      for (let i = first; i < last; i++) {
        const t = (i - first) / rate,
          p = 2 * Math.PI * (f * t + ((g - f) * t * t) / (2 * len));
        const env = Math.min(1, t / 0.011, (len - t) / 0.026);
        const sample =
          0.27 *
          env *
          (0.72 * Math.sin(p) + 0.18 * Math.sin(2 * p) + 0.1 * Math.sin(3 * p)) *
          (0.86 + 0.14 * Math.cos(2 * Math.PI * 7 * t));
        pcm[i] += Math.round(sample * 32767);
      }
    }
    return { rate, pcm };
  }
  function waveFile(buf) {
    const out = new Uint8Array(44 + buf.pcm.length * 2),
      v = new DataView(out.buffer);
    const word = (at, s) => {
      for (let i = 0; i < s.length; i++) out[at + i] = s.charCodeAt(i);
    };
    word(0, 'RIFF');
    v.setUint32(4, out.length - 8, true);
    word(8, 'WAVE');
    word(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, buf.rate, true);
    v.setUint32(28, buf.rate * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    word(36, 'data');
    v.setUint32(40, out.length - 44, true);
    for (let i = 0; i < buf.pcm.length; i++) v.setInt16(44 + 2 * i, buf.pcm[i], true);
    return out;
  }
  return {
    clips,
    grid,
    detect,
    routes,
    modules,
    patch,
    callerSteps,
    replySteps,
    spool,
    overlap,
    transports,
    clocks,
    interrupt,
    reconcile,
    audio,
    waveFile,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = RadioEngine;
