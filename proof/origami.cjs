const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process');
const O = require('../dist/origami-folds.js');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/';
  const live = process.argv.includes('--live'),
    temp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-origami-'));
  const errors = [],
    reports = [];
  const browser = await chromium.launch();
  const log = (s) => {
    reports.push('PASS ' + s);
    console.log(reports.at(-1));
  };
  try {
    for (const phone of [false, true]) {
      const size = phone ? { width: 390, height: 844 } : { width: 1240, height: 850 };
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        isMobile: phone,
        deviceScaleFactor: 1,
        ...(!live && !phone ? { recordVideo: { dir: temp, size } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
      const go = (u) => p.goto(new URL(u, base).href);
      const see = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const click = async (q) => {
        if (phone) await p.locator(q).tap();
        else await p.locator(q).click();
      };
      const act = async (t, v) => {
        await click('[data-action="' + t + '"]' + (v != null ? '[data-value="' + v + '"]' : ''));
        if (!live && !phone) await p.waitForTimeout(440);
      };
      const snap = async (name, q) => {
        if (!live) {
          await p.locator(q).scrollIntoViewIfNeeded();
          await p.screenshot({
            path: path.join(__dirname, 'origami-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('school.html#unit/route-04');
      await p.getByRole('link', { name: /Fold a conversation aboard/ }).click();
      await see('.lesson-purpose', 'Turn chat messages');
      await snap('pier', '.pier-cover');
      await click('#board');
      await act('place', 2);
      await act('place', 1);
      await act('place', 0);
      await act('launch');
      await see('#notice', 'ask which pier');
      for (let n = 0; n < 3; n++) await act('lift');
      await act('place', 0);
      await act('place', 1);
      await p.reload();
      await see('.thread', 'Which pier?');
      await act('place', 2);
      await act('launch');
      await see('#play', '40 input token IDs');
      await act('stamp', 'fold');
      await see('#notice', 'differs');
      await act('stamp', 'open');
      await see('#play', '28 input token IDs');
      await act('stamp', 'leave');
      await act('encode', 'extra');
      await see('#notice', 'both 1');
      await snap('ink', '#workshop');
      await act('encode', 'direct');
      await act('finish', 'draft_new');
      await see('#notice', 'closes the partial answer');
      await act('finish', 'continue');
      await see('#play', 'Bell Gate');
      await act('cross');
      await see('#notice', 'touched the boom');
      if (phone) await act('steer', 2);
      else {
        await p.locator('[data-action=cross]').focus();
        await p.keyboard.press('ArrowDown');
      }
      await act('cross');
      await see('#play', 'Ink Gate');
      await p.reload();
      await see('#play', 'Ink Gate');
      await act('steer', 0);
      await act('cross');
      await see('#notice', 'touched the boom');
      await p.locator('#play details > summary').first().click();
      await see('#play', 'After the extra encoding pass');
      await see('#play details', '29 input token IDs');
      await snap('gate', '.harbor-water');
      if (phone) await act('steer', 1);
      else await p.keyboard.press('ArrowDown');
      await act('cross');
      await see('#play', 'Moon Gate');
      await act('steer', 0);
      await act('cross');
      await see('#phase-title', 'ferry license earned');
      for (const model of Object.keys(O.tapes)) {
        await p.locator('#inspect-model').selectOption(model);
        for (const [mode, record] of Object.entries(O.tapes[model])) {
          await p.locator('#inspect-mode').selectOption(mode);
          assert.equal(await p.locator('#printout pre').first().textContent(), record.serialized);
          assert.equal(
            await p.locator('#printout details code').textContent(),
            record.ids.join(' '),
          );
        }
      }
      await see('#printout', '31 input token IDs');
      const download = p.waitForEvent('download');
      await act('download');
      const receipt = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'));
      assert.equal(O.replay(receipt.moves).phase, 'done');
      receipt.crossings.forEach((c, i) =>
        assert.deepEqual(c.tape, O.tapes[c.model][O.crossings[i].target]),
      );
      await snap('license', '.seal');
      if (phone)
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await p.getByText('Follow a request through the harness').click();
      await click('#process [data-step="2"]');
      await see('#process .flow-detail', 'another beginning marker');
      const sample = p.waitForEvent('download');
      await click('[download]');
      assert.equal(
        fs.readFileSync(await (await sample).path(), 'utf8'),
        fs.readFileSync(path.join(__dirname, '../examples/fold_chat_ribbon.py'), 'utf8'),
      );
      await act('restart');
      assert.equal(
        await p.evaluate(() => JSON.parse(localStorage.getItem('miko-origami-v1/stamp/pier'))),
        true,
      );
      await go('field-note-46.html');
      await click('[data-step="1"]');
      await see('.flow-detail', '40 to 47');
      await go('walk.html#at/' + encodeURIComponent('origami.html#pier'));
      await see('body', 'Origami Ferry');
      const film = p.video();
      await ctx.close();
      if (!live && !phone)
        execFileSync('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-i',
          await film.path(),
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          path.join(__dirname, 'origami.mp4'),
        ]);
      log(
        (phone ? 'Touch' : 'Desktop') +
          ' assembled both model ribbons, recovered from errors, resumed the ferry, steered three gates and exported a replayable licensed crossing.',
      );
    }
    assert.deepEqual(errors, []);
    log(
      'Verified the curriculum and street entrances, ten-print inspector data, runnable Python download, field letter and worked diagram with no first-party browser errors.',
    );
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'origami-verification.txt'), reports.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
