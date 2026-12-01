const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process');
const verify = require('../examples/replay-hanami.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8214/';
  const media = fs.mkdtempSync(path.join(os.tmpdir(), 'hanami-play-')),
    errors = [],
    report = [];
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone ? { width: 390, height: 844 } : { width: 1240, height: 850 };
      const record = !live && !phone;
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        isMobile: phone,
        deviceScaleFactor: 1,
        ...(record ? { recordVideo: { dir: media, size } } : {}),
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
      const go = (url) => page.goto(new URL(url, base).href);
      const see = (q, t) => page.locator(q).filter({ hasText: t }).first().waitFor();
      const press = async (q) => {
        if (phone) await page.locator(q).tap();
        else await page.locator(q).click();
      };
      const act = async (name) => {
        await press('[data-cmd="' + name + '"]');
        if (record) await page.waitForTimeout(290);
      };
      const walk = async (where) => {
        await press('[data-walk="' + where + '"]');
        if (record) await page.waitForTimeout(410);
      };
      const snap = async (name, q) => {
        if (!live) {
          await page.locator(q).scrollIntoViewIfNeeded();
          await page.screenshot({
            path: path.join(__dirname, 'hanami-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('school.html#unit/route-10');
      assert.equal(await page.getByRole('link', { name: /Race two workers/ }).count(), 1);
      await page.getByRole('link', { name: /Recover two shop reservations/ }).click();
      await see('.lesson-purpose', 'Compensate a partially completed agent booking');
      await see('#task', 'Register the kitchen release');
      await snap('map', '#market');
      if (!phone) {
        await page.locator('[data-walk="cart"]').focus();
        await page.keyboard.press('ArrowRight');
        await see('#location', 'Ferry booth');
        await page.keyboard.press('ArrowLeft');
        await see('#location', 'Picnic pavilion');
      }
      for (let day = 0; day < 4; day++) {
        await act('plan');
        if (day === 0) await act('travel');
        else await walk('bento');
        await act('reserve');
        await walk('cart');
        if (day < 2) {
          await act('plan');
          await walk('ferry');
          await act('reserve');
          await walk('cart');
        } else {
          await see('#witness', 'rain obscures');
          assert.doesNotMatch(await page.locator('#records').innerText(), /picnic-bento/);
          await act('assume');
          await see('#message', 'cannot conclude');
          await act('guess');
          await see('#message', 'no proof');
          await act('unknown');
        }
        if (day > 0) {
          await act('cancel');
          if (day === 1) {
            await walk('ferry');
            await act('release');
          }
          await walk('bento');
          if (day === 1) {
            await act('fig');
            await see('#message', '2 lunches would still be held');
            await see('#records', '3 / 3 held');
            await act('snapshot');
            await see('#message', 'erase Fig');
          }
          await act('release');
          if (day >= 2) {
            await act('early');
            await see('#message', 'pending');
            if (day === 2) {
              await page.reload();
              await see('#task', 'Recover the kitchen');
              await see('#witness', 'rain obscures');
            }
            await act('retry');
            await see('#message', 'recovered its receipt');
            if (day === 3) {
              await act('deliver');
              await see('#message', 'blocked the delayed hold');
            }
          }
          await see('#records', '1 / 3 held');
          await walk('cart');
        }
        await act('finish');
        if (day === 1) {
          await see('#instruction', '1 lunch for Fig');
          await snap('receipts', '#records');
        }
        if (day === 2) await see('#instruction', 'reached the kitchen');
        if (day === 3) await see('#instruction', 'still in flight');
        await act('next');
      }
      await see('#task', 'Sakura Picnic Pass earned');
      await snap('pass', '#task');
      const download = page.waitForEvent('download');
      await act('export');
      const saved = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'));
      assert.deepEqual(
        verify(saved).map((x) => x.outcome),
        ['booked', 'cancelled', 'cancelled', 'cancelled'],
      );
      saved.trips[1].shops.bento.orders.fig.state = 'cancelled';
      assert.throws(() => verify(saved));
      await press('details.market-panel summary');
      await press('#picnic-flow [data-step="2"]');
      await see('#picnic-flow .flow-detail', 'Fig’s independent order');
      assert.equal(await page.locator('#reading a').count(), 4);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await act('restart');
      await see('#task', 'Register the kitchen release');
      assert.equal(
        await page.evaluate(() => JSON.parse(localStorage.getItem('miko-hanami-v1/stamp/cart'))),
        true,
      );
      await go('field-note-48.html');
      await press('[data-step="2"]');
      await see('.flow-detail', 'Fig’s order ID');
      await go('walk.html#at/' + encodeURIComponent('hanami.html#cart'));
      await see('#door-name', 'Hanami Picnic Cart');
      const video = page.video();
      await ctx.close();
      if (record)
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
          path.join(__dirname, 'hanami.mp4'),
        ]);
      const text =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' entered from unit 10, visited three market stops, preserved Fig’s lunch, distinguished the rainy shifts, recovered a lost release after reload, rejected a changed ledger, and earned the pass.';
      report.push(text);
      console.log(text);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'hanami-verification.txt'), report.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
