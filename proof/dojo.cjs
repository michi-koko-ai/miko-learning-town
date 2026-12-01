const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright'),
  D = require('../dist/dojo-policy.js');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rain-bell-')),
    notes = [],
    errors = [];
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
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
      const see = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const tap = async (q) => {
        if (phone) await p.locator(q).tap();
        else await p.locator(q).click();
        if (film) await p.waitForTimeout(480);
      };
      const act = (cmd, value) =>
        tap('[data-do="' + cmd + '"]' + (value ? '[data-value="' + value + '"]' : ''));
      const onMap = (route) => tap('[data-route="' + route + '"]');
      const go = (url) => p.goto(new URL(url, base).href);
      const snap = async (name, q) => {
        if (!live) {
          await p.locator(q).scrollIntoViewIfNeeded();
          await p.screenshot({
            path: path.join(__dirname, 'dojo-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('school.html#unit/route-01');
      await p.getByRole('link', { name: /Train an action policy/ }).click();
      await see('.lesson-purpose', 'Train a model to choose the next agent action');
      await see('#task', 'Train a crossing guide');
      await snap('map', '#river-scene');
      await act('fit');
      await see('#tree', 'use the charm');
      await tap('#tree summary');
      await see('#tree', '1.585 bits');
      await act('try');
      await see('#feedback', 'Harness declined');
      await see('#known', 'Unread');
      assert.equal(await p.locator('#river-scene').getAttribute('data-at'), 'dojo');
      await onMap('ferry');
      await see('#feedback', 'skip the evidence');
      assert.equal(await p.locator('#cards article').count(), 3);
      if (!phone) {
        await p.locator('[data-route="ferry"]').focus();
        await p.keyboard.press('ArrowRight');
        assert.equal(await p.locator(':focus').getAttribute('data-route'), 'inspect');
        await p.keyboard.press('Enter');
      } else await onMap('inspect');
      await see('#tree', 'use the board');
      assert.equal(await p.locator('#cards article').count(), 4);
      await snap('rule', '#tree');
      await tap('#tree summary');
      await see('#tree', '1.500 bits');
      for (const [i, route] of ['bridge', 'ferry'].entries()) {
        await act('start');
        await see('#known', 'Unread');
        await onMap(i === 0 ? 'ferry' : 'inspect');
        await see('#help', 'Model proposal: Read the board');
        assert.equal(await p.locator('#river-scene').getAttribute('data-at'), 'dojo');
        if (i === 0) {
          await p.reload();
          await see('#help', 'Your prediction: Board the ferry');
        }
        await act('dispatch');
        await see('#trace', i === 0 ? 'Ferry closed' : 'Ferry open');
        assert.equal(await p.locator('#river-scene').getAttribute('data-at'), 'board');
        await onMap(route);
        await see(
          '#help',
          'proposal: ' + (route === 'bridge' ? 'Walk the bridge' : 'Board the ferry'),
        );
        await act('dispatch');
        await see('#task', 'reached the other bank');
        assert.equal(await p.locator('#river-scene').getAttribute('data-at'), route);
        if (i === 0) await snap('bridge', '#river-scene');
        await act('next');
      }
      await see('#task', 'Who protects the last train seat?');
      await act('graduate', 'turns');
      await see('#feedback', 'Extra turns');
      await act('graduate', 'train');
      await see('#feedback', 'More examples');
      assert.equal(
        await p.evaluate(() => localStorage.getItem('miko-rain-dojo-v1/stamp/mat')),
        null,
      );
      await act('graduate', 'guard');
      await see('#task', 'Rain Bell Guide earned');
      await see('#results', '0 of five');
      await see('#results', '5 of five');
      assert.equal(await p.locator('#results tbody tr').count(), 5);
      await snap('badge', '#results');
      await tap('details.dojo-panel summary');
      await tap('#dojo-flow [data-step="2"]');
      await see('#dojo-flow .flow-detail', 'runtime saves it');
      const receipt = p.waitForEvent('download');
      await act('export');
      const val = JSON.parse(fs.readFileSync(await (await receipt).path(), 'utf8'));
      const played = D.replay(val.moves);
      assert.equal(played.phase, 'won');
      assert.deepEqual(played.runs, val.crossings);
      assert.deepEqual(played.model, val.model);
      assert.deepEqual(val.heldOut, D.evaluate(played.model));
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await act('restart');
      await see('#task', 'Train a crossing guide');
      assert.equal(
        await p.evaluate(() => JSON.parse(localStorage.getItem('miko-rain-dojo-v1/stamp/mat'))),
        true,
      );
      await go('field-note-49.html');
      await tap('[data-step="2"]');
      await see('.flow-detail', 'four cards now favor');
      await go('walk.html#at/' + encodeURIComponent('dojo.html#mat'));
      await see('#door-name', 'Rain Bell Dojo');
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
          path.join(__dirname, 'dojo.mp4'),
        ]);
      const msg =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' trained two different policies, tried an unsafe crossing, corrected its demonstration, resumed a pending model proposal, inspected both live boards and crossed by both routes. The saved notebook reproduced both trips and all five held-out cases.';
      notes.push(msg);
      console.log(msg);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'dojo-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
