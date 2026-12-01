const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  { execFileSync } = require('node:child_process');
const T = require('../dist/trio-rehearsal.js'),
  cues = require('../dist/trio-cues.js');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const media = fs.mkdtempSync(path.join(os.tmpdir(), 'orchard-trio-')),
    errors = [],
    notes = [];
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone ? { width: 390, height: 844 } : { width: 1240, height: 850 },
        film = !live && !phone;
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        deviceScaleFactor: 1,
        ...(film ? { recordVideo: { dir: media, size } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(13000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
      const see = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor(),
        go = (url) => p.goto(new URL(url, base).href);
      const tap = async (q) => {
        if (phone) await p.locator(q).tap();
        else await p.locator(q).click();
        if (film) await p.waitForTimeout(230);
      };
      const act = (k, v) => tap('[data-cmd="' + k + '"]' + (v ? '[data-v="' + v + '"]' : ''));
      const actor = (k) => tap('[data-actor="' + k + '"]');
      const snap = async (name, q) => {
        if (!live) {
          await p.locator(q).scrollIntoViewIfNeeded();
          await p.screenshot({
            path: path.join(__dirname, 'trio-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('orchard.html');
      await p.getByRole('link', { name: 'Visit the lantern theater' }).click();
      await see(
        '.lesson-purpose',
        'Choose how an agent coordinator handles a failed parallel worker',
      );
      await snap('stage', '.stage');
      const shows = [
        ['collect', 'early', false],
        ['group', 'late', true],
        ['gather', 'late', true],
        ['collect', 'late', true],
        ['group', 'early', true],
      ];
      for (const [policy, timing, match] of shows) {
        await act('hire', policy);
        await see('#ledgers', 'Blue, Gold, Red');
        await actor('red');
        await see('#beat', 'Red returns');
        if (timing === 'early') {
          await actor('blue');
          await see('#beat', 'Blue returns early');
          await actor('gold');
        } else await actor('gold');
        const frame = cues[policy][timing].at(-2);
        await see('#beat', 'Gold fails');
        await see('#ledgers', frame.parent[0].toUpperCase() + frame.parent.slice(1));
        assert.equal(await p.locator('[data-lit="true"]').count(), frame.borrowed.length);
        await act('lamp', 'red');
        await see('#feedback', 'Check the cabinet again');
        if (policy === 'gather') {
          await p.reload();
          await see('#task', 'Who still holds a lamp?');
          await see('#ledgers', 'First error');
          await see('.blue', 'On assignment');
          await snap('live-sibling', '.stage');
        }
        await act('lamp', frame.borrowed.length ? 'blue' : 'none');
        await act('settle');
        await see('#beat', 'All scouts settled');
        assert.equal(await p.locator('[data-lit="true"]').count(), 0);
        await act('report', 'passed');
        await see('#feedback', 'LookupError');
        await act('report', policy === 'collect' ? 'labeled' : 'failed');
        if (!match) {
          await see('#task', 'Try a different rehearsal');
          await act('again');
        } else {
          await see('#task', 'seal earned');
          await act('next');
        }
      }
      await see('#task', 'Orchard Lantern Conductor earned');
      assert.equal(await p.locator('#stamps span').count(), 4);
      await snap('playbill', '#stamps');
      await tap('details.trio-panel summary');
      await tap('#trio-flow [data-step="2"]');
      await see('#trio-flow .flow-detail', 'keeps the event loop alive');
      const rec = p.waitForEvent('download');
      await act('export');
      const val = JSON.parse(fs.readFileSync(await (await rec).path(), 'utf8'));
      const state = T.replay(val.moves);
      assert.equal(state.stage, 'won');
      assert.deepEqual(state.completed, val.seals);
      assert.deepEqual(state.attempts, val.performances);
      assert.equal(val.performances.filter((x) => !x.matched).length, 1);
      const example = p.waitForEvent('download');
      await tap('[download]');
      assert.deepEqual(
        fs.readFileSync(await (await example).path()),
        fs.readFileSync(path.join(__dirname, '../examples/lantern_trio.py')),
      );
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await act('restart');
      await see('#task', 'Choose the conductor');
      assert.equal(
        await p.evaluate(() =>
          JSON.parse(localStorage.getItem('miko-orchard-trio-v1/stamp/stage')),
        ),
        true,
      );
      await go('field-note-50.html');
      await tap('[data-step="2"]');
      await see('.flow-detail', 'waits for every result');
      await go('school.html#unit/route-08');
      await p.getByRole('link', { name: /Conduct three parallel workers/ }).click();
      await see('#task', 'Choose the conductor');
      await go('walk.html#at/' + encodeURIComponent('trio.html#stage'));
      await see('#door-name', 'Orchard Lantern Trio');
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-i',
          await video.path(),
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          path.join(__dirname, 'trio.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' played five rehearsals, retried a mismatched booking, distinguished an early parent error from a live sibling, resumed mid-show and verified four seals, the Python download and exported runtime frames.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'trio-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
