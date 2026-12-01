const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bell-gate-'));
  const browser = await chromium.launch();
  const errors = [],
    notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !phone && !live;
      const ctx = await browser.newContext({
        viewport: phone ? { width: 375, height: 812 } : { width: 1180, height: 820 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(record ? { recordVideo: { dir: temp, size: { width: 960, height: 668 } } } : {}),
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(12000);
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('response', (response) => {
        if (response.url().startsWith(base) && response.status() >= 400)
          errors.push(response.url());
      });
      const go = (file) => page.goto(new URL(file, base).href);
      const hit = async (selector) => {
        if (phone) await page.locator(selector).tap();
        else await page.locator(selector).click();
        if (record) await page.waitForTimeout(420);
      };
      const step = (key) => hit('[data-move="' + key + '"]');
      const see = (selector, text) =>
        page.locator(selector).filter({ hasText: text }).first().waitFor();
      const snap = async (name) => {
        if (!live) {
          await page.waitForTimeout(340);
          await page.screenshot({
            path: path.join(__dirname, 'bell-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('');
      await see('#street-name', 'Bakery Lane');
      await see('#learn-title', 'What is an AI agent?');
      await snap('town');
      if (phone) await hit('#bell-launch');
      else {
        await page.locator('#bell-launch').focus();
        await page.keyboard.press('Enter');
      }
      await see('#bell-heading', 'What is an AI agent?');
      assert.deepEqual(await page.locator('.bell-pieces dt').allTextContents(), [
        'Model',
        'Tool',
        'Harness',
        'Runtime',
      ]);
      await snap('primer');
      await hit('[data-start]');
      await step('poster');
      await see('.bell-feedback', 'zero observations');
      await step('bakery');
      await step('pretend');
      await see('.bell-feedback', 'this day’s record');
      await step('dispatch');
      await see('.bell-book', 'Red Bridge');
      await snap('clue');
      await hit('#bell-gate [data-close]');
      await page.reload();
      await see('#bell-launch', 'Continue');
      await hit('#bell-launch');
      await see('#bell-heading', 'Where does the clue lead?');
      await step('post');
      await see('.bell-feedback', 'actually name');
      await step('bridge');
      await step('dispatch');
      await step('found');
      await step('sign');
      await see('.bell-feedback', 'One language-model call');
      await step('parcel');
      await see('.bell-dialogue', '1 / 3');
      await snap('stamp');
      for (const [day, decision, expected] of [
        ['lantern', 'found', '2 / 3'],
        ['rain', 'ask', '3 / 3'],
      ]) {
        await hit('[data-day="' + day + '"]');
        for (const action of ['bakery', 'dispatch', 'post', 'dispatch']) await step(action);
        if (day === 'rain') {
          await step('found');
          await see('.bell-feedback', 'no match');
        }
        await step(decision);
        await step('parcel');
        await see('.bell-dialogue', expected);
        assert.equal(await page.locator('.bell-book li').filter({ hasText: 'Tool ·' }).count(), 2);
      }
      assert.ok(
        await page.locator('#bell-gate').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      await hit('.bell-next a[href*="breakfast"]');
      await see('#breakfast[open] h3', 'What should Koko do first');
      await go('school.html#path');
      await see('.pathhead .cta', 'Build the bakery agent');
      assert.equal(await page.locator('.tier-study').count(), 4);
      for (const [i, unit] of ['route-01', 'route-05', 'route-08', 'route-11'].entries()) {
        const card = page.locator('.tier-study').nth(i);
        assert.match(await card.locator('a.ref').getAttribute('href'), /^https:\/\//);
        await card.locator('a[href^="#unit/"]').click();
        await page.locator('#unit-' + unit + '[open]').waitFor();
      }
      await go('field-note-66.html');
      await hit('town-flow [data-step="3"]');
      await see('.flow-detail', 'Blossom morning');
      await go('walk.html?lesson=bell');
      await see('#bell-gate[open]', '3 / 3');
      await go('school.html#library');
      await see('.books article', 'Stanford CS329Z');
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
          path.join(__dirname, 'bell-gate.mp4'),
        ]);
      const message =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop keyboard and mouse') +
        ' entered from the town, read all four roles before play, rejected invented evidence, resumed the saved clue, earned all three day stamps, handed off to breakfast, and opened the course practice for each tier.';
      notes.push(message);
      console.log(message);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'bell-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
