(function () {
  const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('node:fs'),
    path = require('node:path'),
    os = require('node:os'),
    { execFileSync } = require('node:child_process');
  const film = process.argv.includes('--film'),
    live = process.argv.includes('--live'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/';
  (async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'radio-proof-')),
      browser = await chromium.launch(),
      logs = [],
      errors = [],
      join = (n) => path.join(tmp, n);
    const report = (t) => {
      logs.push('PASS ' + t);
      console.log(logs.at(-1));
    };
    const watch = (p) => {
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      p.on('requestfailed', (r) => {
        if (r.url().startsWith(base) && !r.failure()?.errorText.includes('ABORTED'))
          errors.push(r.url());
      });
    };
    const url = (k) => new URL(k, base).href;
    try {
      const c = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 720 } } } : {}),
      });
      await c.addInitScript(() => {
        const original = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
          window.testMonitor = this;
          return original.call(this);
        };
      });
      const p = await c.newPage();
      watch(p);
      p.setDefaultTimeout(9000);
      const el = (pg, op, v = '') => pg.locator(`[data-op="${op}"][data-v="${v}"]`);
      const click = async (op, v = '') => {
        await el(p, op, v).click();
        if (film) await p.waitForTimeout(130);
      };
      const has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor(),
        msg = (t) => has('#radio-feedback', t);
      async function dial(k, target) {
        const slider = p.locator(`[data-range="${k}"]`),
          step = Number(await slider.getAttribute('step')),
          now = Number(await slider.inputValue()),
          key = now < target ? 'ArrowRight' : 'ArrowLeft';
        for (let n = 0; n < Math.abs(now - target) / step; n++) await slider.press(key);
        assert.equal(Number(await slider.inputValue()), target);
      }
      async function snap(pg, n) {
        await pg.evaluate(() => {
          scrollTo(0, 0);
          return document.fonts.ready;
        });
        if (film) await pg.waitForTimeout(500);
        if (!film && !live)
          await pg.screenshot({ path: path.join(__dirname, 'radio-' + n + '.png') });
      }
      async function shotForSound(label, name) {
        if (!film) return;
        await p.evaluate((text) => {
          scrollTo(0, 0);
          const cap = document.createElement('div');
          cap.id = 'radio-proof-caption';
          cap.textContent = text;
          cap.style.cssText =
            'position:fixed;bottom:30px;left:5%;right:5%;z-index:999;background:#152e29;color:#ffe0a9;font:800 25px Nunito, sans-serif;border:2px solid #d7b67b;padding:14px 22px;border-radius:10px;text-align:center';
          document.body.append(cap);
        }, label);
        await p.screenshot({ path: join(name + '.png') });
        await p.locator('#radio-proof-caption').evaluate((e) => e.remove());
      }
      async function audition(v) {
        await click('listen', v);
        await p.waitForFunction(
          () =>
            (window.testMonitor?.duration > 0 && !window.testMonitor.paused) ||
            window.testMonitor?.ended,
        );
        return Buffer.from(
          await p.evaluate(async () =>
            Array.from(new Uint8Array(await (await fetch(window.testMonitor.src)).arrayBuffer())),
          ),
        );
      }
      const downloaded = async (op) => {
        const wait = p.waitForEvent('download');
        await click(op);
        return fs.readFileSync(await (await wait).path());
      };
      await p.goto(url('tram.html#ride/works'));
      const doors = p
        .locator('#arrivals details')
        .filter({ has: p.locator('a[href*="radio.html"]') });
      if (!(await doors.evaluate((a) => a.open))) await doors.locator('summary').click();
      await doors.locator('a[href$="#turn"]').click();
      await p.getByRole('link', { name: 'Return to tram' }).click();
      await has('#arrivals', 'Purrwave Radio');
      await p.goto(url('observatory.html'));
      await p.getByRole('link', { name: 'Tune in to Purrwave Radio' }).click();
      await snap(p, 'lobby');
      await p.getByRole('link', { name: 'Take the microphone' }).click();
      await click('ring');
      await msg('1,035');
      await dial('cursor', 1040);
      await click('ring');
      await click('ring');
      await msg('720 ms');
      await click('mode', 'semantic');
      await dial('cursor', 1220);
      await p.reload();
      assert.equal(await p.locator('[data-range=cursor]').inputValue(), '1220');
      await audition('turn');
      await has('.audio-read', 'end of this clip');
      await snap(p, 'pause');
      await click('ring');
      await click('respond');
      await msg('Commit');
      await click('mode', 'button');
      await dial('cursor', 1260);
      await click('commit');
      await click('respond');
      await has('.radio-prize', 'stamp earned');
      report(
        'Rounded the silence decision to 1,040 ms, exposed a 720 ms premature bell, resumed the 1,220 ms semantic fixture after reload and committed a manual turn before requesting a response.',
      );
      await p.getByRole('link', { name: 'Visit Koko’s patch bay' }).click();
      await click('plug', 'tts');
      await msg('caller audio');
      for (const k of ['asr', 'agent', 'tts', 'player']) await click('plug', k);
      await click('run');
      for (const k of ['speech', 'player']) await click('plug', k);
      await click('run');
      await click('race', 'chain');
      await msg('remaining');
      await click('race', 'native');
      await snap(p, 'patch');
      await click('race', 'chain');
      await has('.radio-prize', 'stamp earned');
      report(
        'Wired two compatible voice paths and measured both races at the listener. The winning architecture changed when native first-audio time changed.',
      );
      await p.getByRole('link', { name: 'Visit The two-cat duet' }).click();
      await click('cutreel');
      await msg('still on air');
      await dial('frames', 10);
      await click('cutreel');
      for (const v of [4, 5, 6, 7]) await click('beat', v);
      await has('.overlap', '7 and 8');
      await snap(p, 'duet');
      await click('mix');
      await click('print');
      await msg('eight audio');
      await click('indices', 160);
      await click('print');
      const first = await downloaded('wav');
      await click('edit', 'radio/0');
      const second = await downloaded('wav');
      assert.notDeepEqual(first, second);
      assert.equal(second.length, 38444);
      assert.equal(second.readUInt32LE(24), 24000);
      const played = await audition('duet');
      assert.deepEqual(played, second);
      if (film) {
        fs.writeFileSync(join('mix.wav'), second);
        await shotForSound('Studio take · Michi and Koko on a shared 800 ms reel', 'mix');
      }
      report(
        'Overdubbed two simultaneous frames, counted 160 audio-code indices, edited the completed mix and matched the actual browser player WAV byte-for-byte to its download.',
      );
      await p.getByRole('link', { name: 'Visit The interrupted broadcast' }).click();
      const full = await audition('full');
      await p.waitForFunction(() => window.testMonitor.currentTime > 0.17);
      await click('interrupt');
      await has('.audio-read', 'Monitor stopped at');
      assert.equal(full.readUInt32LE(40), 115200);
      if (film) {
        fs.writeFileSync(join('full.wav'), full);
        await shotForSound('Full broadcast · four calls across 2,400 ms', 'full');
      }
      await click('barge');
      await msg('2,000 ms');
      await dial('wall', 2000);
      await click('barge');
      await click('clear');
      await msg('Stop the player first');
      await click('stop');
      await click('clear');
      await p.locator('[data-select=value]').selectOption('2000');
      await click('truncate');
      await msg('playout head');
      await p.locator('[data-select=value]').selectOption('1300');
      await click('truncate');
      await p.reload();
      await has('.event-tape', 'conversation.item.truncated');
      const prefix = await audition('heard');
      assert.deepEqual(prefix.subarray(44), full.subarray(44, 44 + 62400));
      assert.equal(prefix.length, 62444);
      if (film) {
        fs.writeFileSync(join('cut.wav'), prefix);
        await shotForSound('Played prefix · the same broadcast cut at 1,300 ms', 'cut');
      }
      await click('confirm');
      await dial('wall', 2000);
      await click('barge');
      await click('stop');
      await msg('managed output');
      await click('confirm');
      await dial('wall', 2000);
      await click('barge');
      await has('.ledger-tags', '200 ms');
      await click('stop');
      await click('clear');
      await p.locator('[data-select=gap]').selectOption('700');
      await click('confirm');
      await msg('retained');
      await p.locator('[data-select=gap]').selectOption('900');
      await snap(p, 'ledger');
      await click('confirm');
      const book = JSON.parse((await downloaded('download')).toString());
      assert.deepEqual(
        book.transports.map((t) => [t.kind, t.history, t.at.played, t.receipt]),
        [
          ['ws', 1300, 1300, 'BELL-07'],
          ['rtc', 1300, 1300, 'BELL-07'],
          ['gem', 2200, 1300, 'BELL-07'],
        ],
      );
      assert.equal(book.transports[2].at.inFlight, 200);
      report(
        'Stopped real browser playback, validated the exact 1,300 ms PCM prefix, resumed a WebSocket acknowledgement after reload and exported three histories with the same committed booking.',
      );
      await p.goto(url('journey.html#course-radio'));
      await has('.project-card .mini', '4 / 6');
      await p.goto(url('field-note-23.html'));
      await p.locator('town-flow [data-step="2"]').click();
      await has('.flow-detail', 'audio_end_ms');
      const ph = await browser.newContext({
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
          deviceScaleFactor: 1,
        }),
        m = await ph.newPage();
      watch(m);
      for (const k of ['turn', 'patch', 'duet', 'cut']) {
        await m.goto(url('radio.html#' + k));
        assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      }
      await el(m, 'listen', 'full').tap();
      await m.locator('.audio-read').filter({ hasText: 'Playing' }).waitFor();
      await el(m, 'interrupt').tap();
      await m.locator('.audio-read').filter({ hasText: 'Monitor stopped' }).waitFor();
      await snap(m, 'mobile');
      await ph.close();
      report(
        'All four rooms fit a touch phone. A tap started and interrupted the player, the field diagram responded and the course read all four stamps.',
      );
      assert.deepEqual(errors, []);
      report(
        'No first-party request failures or uncaught browser exceptions in the complete walkthrough.',
      );
      const video = p.video();
      await c.close();
      if (film) {
        const ff = (args) =>
          execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
            cwd: tmp,
          });
        const opts = [
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-r',
          '25',
          '-c:a',
          'aac',
          '-ar',
          '48000',
          '-ac',
          '1',
        ];
        ff([
          '-i',
          await video.path(),
          '-f',
          'lavfi',
          '-i',
          'anullsrc=r=48000:cl=mono',
          '-shortest',
          ...opts,
          'walk.mp4',
        ]);
        for (const [name, duration] of [
          ['mix', 1.7],
          ['full', 3.2],
          ['cut', 2.15],
        ]) {
          ff([
            '-loop',
            '1',
            '-framerate',
            '25',
            '-i',
            name + '.png',
            '-i',
            name + '.wav',
            '-vf',
            'scale=1024:720',
            '-af',
            'adelay=250:all=1,apad',
            '-t',
            String(duration),
            ...opts,
            name + '.mp4',
          ]);
        }
        fs.writeFileSync(
          join('parts.txt'),
          ['walk', 'mix', 'full', 'cut'].map((n) => "file '" + n + ".mp4'").join('\n'),
        );
        ff([
          '-f',
          'concat',
          '-safe',
          '1',
          '-i',
          'parts.txt',
          '-c',
          'copy',
          '-movflags',
          '+faststart',
          path.join(__dirname, 'radio.mp4'),
        ]);
      }
      if (!film && !live)
        fs.writeFileSync(path.join(__dirname, 'radio-verification.txt'), logs.join('\n') + '\n');
    } finally {
      await browser.close();
    }
  })().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
})();
