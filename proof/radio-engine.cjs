(function () {
  const assert = require('node:assert/strict'),
    E = require('../dist/radio-engine');
  for (let n = 0; n < 2400; n++) {
    const boundary = E.grid(n);
    assert.ok(boundary >= n && boundary < n + 20 && boundary % 20 === 0);
  }
  assert.equal(E.detect('short', 'silence').time, 1040);
  assert.deepEqual(
    [E.detect('pause', 'silence').time, E.detect('pause', 'silence').early],
    [720, true],
  );
  assert.equal(E.detect('pause', 'semantic').time, 1220);
  assert.equal(E.detect('pause', 'button', 300, 1260).time, 1260);
  assert.equal(E.detect('pause', 'button', 300, 500).early, true);
  for (const shift of ['studio', 'festival']) {
    const targets = { chain: 1500, native: shift === 'studio' ? 1320 : 1580 };
    for (const [route, ids] of Object.entries(E.routes)) {
      const actual = E.patch(ids, shift);
      assert.equal(actual.heard, targets[route]);
      assert.equal(actual.latency, targets[route] - 735);
      assert.equal(actual.spans.at(-1).id, 'player');
    }
  }
  function wires(ids) {
    const a = E.patch(ids);
    assert.equal(a.ok, ['asr,agent,tts,player', 'speech,player'].includes(ids.join(',')));
    if (ids.length < 4) for (const k of Object.keys(E.modules)) wires([...ids, k]);
  }
  wires([]);
  assert.equal(E.spool(0).frames, 0);
  assert.equal(E.spool(720).frames, 9);
  assert.deepEqual(E.spool(735), {
    frames: 10,
    padded: 800,
    samplesPerFrame: 1920,
    indicesPerSpeaker: 80,
    both: 160,
    streams: 17,
  });
  assert.deepEqual(E.overlap(E.callerSteps, E.replySteps), [6, 7]);
  for (const kind of ['ws', 'rtc', 'gem'])
    for (let wall = 0; wall <= 3100; wall += 10) {
      const a = E.clocks(wall, kind);
      assert.ok(
        a.generated >= a.sent && a.sent >= a.delivered && a.delivered >= a.played && a.played >= 0,
      );
      assert.equal(a.queued, a.delivered - a.played);
      assert.equal(a.inFlight, a.sent - a.delivered);
    }
  for (const k of ['ws', 'rtc', 'gem']) {
    let s = E.interrupt(k);
    assert.deepEqual(
      [s.at.generated, s.at.sent, s.at.delivered, s.at.played],
      [2400, k === 'gem' ? 2200 : 2000, 2000, 1300],
    );
    assert.equal(s.receipt, 'BELL-07');
    function apply(op, v) {
      const a = E.reconcile(s, op, v);
      assert.ok(a.ok);
      s = a.state;
    }
    function denied(op, v) {
      const snap = JSON.stringify(s),
        a = E.reconcile(s, op, v);
      assert.equal(a.ok, false);
      assert.equal(JSON.stringify(s), snap);
    }
    if (k !== 'rtc') {
      denied('confirm', 0);
      denied('clear');
      apply('stop');
      apply('clear');
    }
    if (k === 'ws') {
      denied('truncate', 2000);
      apply('truncate', 1300);
      assert.equal(
        s.events.find((e) => e.type === 'conversation.item.truncate').audio_end_ms,
        1300,
      );
    } else denied('truncate', 1300);
    denied('confirm', 111);
    apply('confirm', k === 'gem' ? 900 : 0);
    assert.equal(s.queue, 0);
    assert.equal(s.receipt, 'BELL-07');
    denied('confirm', 0);
  }
  const waveform = (k, ms, mix) => E.audio(k, ms, mix).pcm;
  const full = waveform('broadcast', 2400),
    heard = waveform('broadcast', 1300);
  assert.equal(full.length, 57600);
  assert.equal(heard.length, 31200);
  assert.deepEqual(heard, full.slice(0, 31200));
  const c = waveform('duet', 800, { caller: E.callerSteps, radio: [] }),
    r = waveform('duet', 800, { caller: [], radio: E.replySteps }),
    mix = waveform('duet', 800);
  assert.equal(mix.length, 19200);
  assert.ok(mix.some((v, i) => c[i] && r[i] && v !== c[i]));
  for (let i = 0; i < mix.length; i++) assert.equal(mix[i], c[i] + r[i]);
  const file = Buffer.from(E.waveFile(E.audio('duet', 800)));
  assert.equal(file.toString('ascii', 0, 4), 'RIFF');
  assert.equal(file.readUInt32LE(24), 24000);
  assert.equal(file.readUInt32LE(40), 38400);
  assert.equal(file.length, 38444);
  console.log(
    'PASS chunk rounding, 781 patch paths, two latency races, duplex sample summation, 933 transport clock snapshots, three interruption contracts and exact PCM/WAV boundaries.',
  );
})();
