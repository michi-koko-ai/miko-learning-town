const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mochi-jury-'));
  const browser = await chromium.launch(),
    errors = [],
    notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !phone && !live;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1200, height: 860 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(record
          ? { recordVideo: { dir: tmp, size: { width: 980, height: 702 } } }
          : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + ' ' + r.url());
      });
      const go = (file) => p.goto(new URL(file, base).href);
      const has = (sel, text) =>
        p.locator(sel).filter({ hasText: text }).first().waitFor();
      const hit = async (sel) => {
        if (phone) await p.locator(sel).first().tap();
        else await p.locator(sel).first().click();
        if (record) await p.waitForTimeout(540);
      };
      const act = (key, value) =>
        hit('[data-act="' + key + '"][data-value="' + value + '"]');
      const next = () => hit('#actions button');
      const snap = async (name, sel) => {
        if (live) return;
        await p.locator(sel).first().scrollIntoViewIfNeeded();
        await p.waitForTimeout(220);
        await p.screenshot({
          path: path.join(
            __dirname,
            'mochi-' + (phone ? 'phone-' : '') + name + '.png',
          ),
        });
      };
      await go('walk.html#at/mochi.html%23jury');
      await has('#door-name', 'Mochitsuki');
      await hit('#door-enter');
      await has('#objective', 'Match the customer');
      assert.ok(await p.locator('#stations [data-value="3"]').isDisabled());
      await snap('window', '#room');
      await act('tie', 'L-11');
      await has('#message', 'different customers');
      await act('tie', 'B-11');
      await p.reload();
      await has('#table .slip', 'L-07');
      await act('tie', 'L-07');
      await next();
      await act('sort', 'loss');
      await has('#message', 'signed flavor');
      for (const basket of ['win', 'loss', 'miss', 'both'])
        await act('sort', basket);
      await has('.twoboards .scorecard', '4 regressed');
      await snap('baskets', '.twoboards');
      await p.locator('#inspect-order').selectOption('L-07');
      await has('#trace', 'Pack sesame');
      await has('#trace', 'Signed order matched');
      await has('#trace', 'Wrong flavor');
      await next();
      await act('fold', 'orders');
      await has('#message', 'four slips');
      await act('copies', '4');
      await has('#echo-count', '80 paired slips · 20 distinct orders');
      await has('#table', '8.8 pp');
      await has('#table', '17.9 pp');
      await snap('spirit', '#echo-count');
      await act('fold', 'slips');
      await has('#message', 'no new customer');
      await act('fold', 'orders');
      assert.ok(await p.locator('#stations [data-value="3"]').isDisabled());
      await act('time', 'run');
      await has('#table', '-0.25');
      await next();
      await act('verdict', 'hold');
      await has('#message', 'regressions are 0');
      await act('verdict', 'pilot');
      await next();
      await hit('.coin summary');
      await has('.coin', '0.17957');
      await act('verdict', 'pilot');
      await has('#message', 'regressions are 4');
      await act('verdict', 'hold');
      await has('#apron', 'Moon Rabbit Jury Seal');
      await p.reload();
      await has('#apron', 'Moon Rabbit Jury Seal');
      const slider = p.locator('#late');
      await slider.focus();
      await slider.press('End');
      await has('#custom', '10 improvements');
      await has('#custom', '4 regressions');
      await has('#custom', 'Hold for investigation');
      await snap('seal', '#custom');
      await slider.press('Home');
      await has('#custom', 'Small pilot qualifies');
      await p.locator('#fallback').selectOption('always');
      await hit('#test-recipe');
      await has('#fit', '80 / 50 lookups');
      assert.ok(await p.locator('#rain-desk').isHidden());
      await p.locator('#fallback').selectOption('stale');
      await hit('#test-recipe');
      await has('#fit', '60 / 50 lookups');
      await p.locator('#primary-slip').selectOption('ribbon');
      await hit('#test-recipe');
      await has('#fit', '48 / 50 lookups');
      await has('#fit', 'Silver Sieve');
      await p.reload();
      await hit('#rain-test');
      await has('#rain-slip', '7/8 correct · 14 reads');
      await p.locator('#primary-slip').selectOption('paper');
      await hit('#test-recipe');
      await has('#rain-slip', '7/8 correct · 9 reads');
      await has('#rain-slip', '7/8 correct · 14 reads');
      await snap('rain', '#rain-slip');
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit('.reader summary');
      const pending = p.waitForEvent('download');
      await hit('a[download]');
      const download = await pending,
        file = path.join(tmp, 'mochi-' + phone + '.mjs');
      await download.saveAs(file);
      assert.deepEqual(
        fs.readFileSync(file),
        fs.readFileSync(path.join(__dirname, '../dist/mochi-jury.mjs')),
      );
      await hit('header a[href*="walk.html#at/"]');
      await has('#door-name', 'Mochitsuki');
      await has('#door-place', 'Stamp earned');
      await go('school.html#unit/route-13');
      await hit('#unit-route-13 a[href*="mochi.html"]');
      await has('.brief-nav', 'Test-time search');
      await go('field-note-70.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'ten improvements');
      const video = p.video();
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
          path.join(__dirname, 'mochi.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop mouse and keyboard') +
        ' entered from the street, paired unordered receipts, graded four outcome types, inspected the tools, exposed copied slips, reran one order on four schedules, earned and resumed the seal, restaged the markets, fixed the harness within fifty reads, preserved its first rain-market result through practice, downloaded the runnable lab and returned to the street, study unit and field letter.';
      console.log(note);
      notes.push(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'mochi-verification.txt'),
        notes.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
