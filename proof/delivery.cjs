const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
const live = process.argv.includes('--live');
(async () => {
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-delivery-'));
  try {
    for (const mobile of [false, true]) {
      const film = !live && !mobile;
      const ctx = await browser.newContext({
        viewport: mobile
          ? { width: 375, height: 812 }
          : { width: 1280, height: 860 },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: 'reduce',
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1080, height: 720 } } }
          : {}),
      });
      const p = await ctx.newPage();
      const errors = [];
      p.on('pageerror', (err) => errors.push(err.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + ' ' + r.url());
      });
      const hit = async (s) => {
        const el = p.locator(s).first();
        if (mobile) await el.tap();
        else await el.click();
      };
      let demonstrate = film;
      const move = async id => {
        await hit('[data-move="' + id + '"]');
        if (demonstrate) await p.waitForTimeout(1300);
      };
      const has = async (sel, t) =>
        p.locator(sel).filter({ hasText: t }).first().waitFor();
      const go = (s) => p.goto(new URL(s, base).href);
      const snap = async (name) => {
        if (live) return;
        await p.evaluate(() => document.fonts.ready);
        await p.screenshot({
          path: path.join(
            __dirname,
            'delivery-' + (mobile ? 'phone-' : '') + name + '.png',
          ),
        });
        if (film) await p.waitForTimeout(1250);
      };
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      await has('.welcome-copy', 'Yesterday’s address');
      await has('.welcome-copy', 'You’ll learn');
      const street = await p.locator('#street-frame').boundingBox();
      assert.ok(street.y + 80 < p.viewportSize().height);
      await snap('arrival');
      if (mobile) await hit('#delivery-start');
      else {
        await p.locator('#delivery-start').focus();
        await p.keyboard.press('Enter');
      }
      await has('#question', 'What is an AI agent?');
      await snap('counter');
      for (const step of ['model', 'envelope']) await move(step);
      await has('#feedback', 'no date');
      await move('tool');
      await move('neighbor');
      await has('#feedback', 'blocked');
      await has('#ledger', '0 deliveries');
      await move('approve');
      await has('blockquote', 'Red Bridge');
      await move('number-only');
      await has('#feedback', 'address field would be empty');
      await move('save');
      await p.reload();
      await has('#question', 'runtime');
      await has('#ledger', 'Order saved');
      await snap('checkpoint');
      await move('resume');
      await move('post');
      await has('#feedback', 'declined');
      await move('bridge');
      await has('#ledger', 'SLIP-12');
      await p.reload();
      await has('.reward', '1/3');
      await hit('[data-compare]');
      assert.equal(
        await p
          .locator('#compare h2')
          .evaluate((el) => el === document.activeElement),
        true,
      );
      await hit('[data-shift="market"]');
      await has('#trial details:nth-of-type(1) summary', 'Draft only');
      await has('#trial details:nth-of-type(2) summary', 'Post Office');
      await has('#trial details:nth-of-type(3) summary', 'SLIP-18');
      await hit('#trial details:nth-of-type(2) summary');
      await has('#trial details:nth-of-type(2)', '0 model turns');
      await hit('[data-shift="storm"]');
      await hit('#trial details:nth-of-type(3) summary');
      await has('#trial details:nth-of-type(3)', '2 model turns');
      await has('#trial details:nth-of-type(3)', 'Confirmed hold');
      await snap('comparison');
      demonstrate = false;
      for (const [day, answer, result] of [
        ['market', 'post', 'SLIP-18'],
        ['storm', 'hold', '0 deliveries'],
      ]) {
        await hit('[data-day="' + day + '"]');
        for (const action of [
          'model',
          'tool',
          'approve',
          'save',
          'resume',
          answer,
        ])
          await move(action);
        await has('#ledger', result);
      }
      await has('.reward', '3/3');
      const download = p.waitForEvent('download');
      await hit('.notes:has(a[download]) > summary');
      await hit('a[download]');
      assert.deepEqual(
        fs.readFileSync(await (await download).path()),
        fs.readFileSync(path.join(__dirname, '../dist/delivery-engine.mjs')),
      );
      await hit('.forward');
      await has('#bell-heading', 'What is an AI agent?');
      await go('school.html#roadmap');
      await has('#roadmap', 'four problems');
      const course = require('../src/school/path.json');
      assert.deepEqual(
        await p.locator('.unit-question').allTextContents(),
        course.units.map((u) => u.question),
      );
      assert.equal(await p.locator('#roadmap details').count(), 4);
      for (const [i, tier] of course.tiers.entries()) {
        const chapter = p.locator('#roadmap details').nth(i);
        await chapter.locator('summary').click();
        if (i === 0) {
          await p.locator('#roadmap').scrollIntoViewIfNeeded();
          await snap('roadmap');
        }
        assert.ok(
          (await chapter.innerText()).includes(tier.apprenticeship.check),
        );
        assert.equal(
          await chapter.getByRole('link').first().getAttribute('href'),
          course.sources[tier.apprenticeship.course].url,
        );
      }
      await p
        .locator('#roadmap details')
        .nth(2)
        .getByRole('link', { name: 'Open the advanced units' })
        .click();
      await has('#tier-2', 'Multi-agent orchestration');
      await go('field-note-77.html');
      await hit('town-flow [data-step="4"]');
      await has('.flow-detail', 'checkpoint');
      await go('walk.html#at/playhouse.html%23bakery');
      await hit('[aria-label="Walk to Taiyaki Delivery School"]');
      await has('#door-name', 'Taiyaki Delivery School');
      await hit('#door-enter');
      await has('.lesson-purpose', 'Koko’s envelope');
      await has('.reward', '3/3');
      await p
        .getByRole('link', { name: 'Back to my street', exact: true })
        .click();
      await has('#door-name', 'Taiyaki Delivery School');
      if (mobile) {
        await p.setViewportSize({ width: 320, height: 690 });
        await go('delivery.html#counter');
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      }
      assert.deepEqual(errors, []);
      const video = film && p.video();
      await ctx.close();
      if (video)
        execFileSync('ffmpeg', [
          '-loglevel',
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
          path.join(__dirname, 'delivery.mp4'),
        ]);
      console.log(
        'PASS ' +
          (mobile ? 'Phone touch' : 'Desktop keyboard and mouse') +
          ' entered the town, played all three orders, reopened a checkpoint, tested the three helpers, followed the next lesson, four course stages, field letter and return ticket.',
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
