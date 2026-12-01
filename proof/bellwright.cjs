const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bellwright-'));
  const browser = await chromium.launch();
  const errors = [],
    notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !phone && !live;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1180, height: 840 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(record
          ? { recordVideo: { dir: temp, size: { width: 980, height: 698 } } }
          : {}),
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + ' ' + r.url());
      });
      const go = (file) => page.goto(new URL(file, base).href);
      const has = (sel, words) =>
        page.locator(sel).filter({ hasText: words }).first().waitFor();
      const hit = async (sel) => {
        if (phone) await page.locator(sel).tap();
        else await page.locator(sel).click();
        if (record) await page.waitForTimeout(700);
      };
      const snap = async (label, sel) => {
        if (!live) {
          await page.locator(sel).first().scrollIntoViewIfNeeded();
          await page.waitForTimeout(220);
          await page.screenshot({
            path: path.join(
              __dirname,
              'bellwright-' + (phone ? 'phone-' : '') + label + '.png',
            ),
          });
        }
      };
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      if (phone) await hit('.bench-link');
      else {
        await page.locator('.bench-link').focus();
        await page.keyboard.press('Enter');
      }
      await has('#learn', 'one model response');
      await snap('entry', '#title');
      await hit('#run');
      await has('.receipt', '1 model call · 0 / 2 shop reads');
      await has('.events', 'white plum charm');
      await snap('notice', '.workshop');
      await hit('#next-order');
      await hit('[value="routine"]');
      await hit('#run');
      await has('.receipt', 'No record tool is installed');
      await hit('#tool');
      await hit('#run');
      await has('.receipt', '0 model calls · 2 / 2 shop reads');
      await has('.receipt', 'Bakery → Red Bridge');
      await hit('#next-order');
      await hit('#run');
      await has('#message', '1 of 3 orders filled');
      await hit('[value="scout"]');
      await hit('#run');
      await has('#message', 'Stamp earned');
      assert.equal(
        await page
          .locator('.receipt h3')
          .filter({ hasText: 'Order filled' })
          .count(),
        3,
      );
      await has('.receipt', 'handoff includes both checked places');
      await snap('routes', '#receipts article:nth-child(2)');
      await hit('#next-order');
      await hit('#run');
      await page.reload();
      await has('#run', 'next worker');
      await hit('#run');
      await has('.receipt', 'Bakery → Bakery');
      await has('.events', 'Both reads are spent');
      await hit('#save');
      await hit('#run');
      await page.reload();
      await hit('#run');
      await has('.receipt', 'Bakery → Post Office');
      await has('.events', 'restored the saved clue');
      await has('#prize', 'Bellwright’s Apron');
      await snap('handoff', '#prize');
      await page.locator('#custom-lead').selectOption('post');
      await page.locator('#custom-tag').selectOption('empty');
      await hit('#compare');
      await has('#race-result li', 'Post Office · handoff · 0 model calls');
      await has('#race-result li', 'Post Office · handoff · 3 model calls');
      await snap('festival', '#guest-book');
      await page.locator('#custom-tag').selectOption('match');
      assert.equal(await page.locator('#race-result li').count(), 0);
      await hit('#compare');
      await has('#race-result li', 'bell returned · 0 model calls');
      await page.reload();
      await has('#prize', 'Bellwright’s Apron');
      assert.equal(
        await page.locator('#orders button').filter({ hasText: '✓' }).count(),
        4,
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit('#prize a');
      await has('#breakfast[open] h3', 'What should Koko do first');
      await go('walk.html#at/bellwright.html%23bench');
      await has('#door-name', 'Bellwright');
      await has('#door-place', 'Stamp earned');
      await hit('#door-enter');
      await hit('header a[href*="walk.html#at/"]');
      await has('#door-name', 'Bellwright');
      await go('school.html#unit/route-01');
      await hit('#unit-route-01 a[href*="bellwright.html"]');
      await has('.lesson-purpose', 'shop tool');
      await go('field-note-69.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'fresh worker');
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
          path.join(__dirname, 'bellwright.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop keyboard and mouse') +
        ' entered from the first town screen, filled four work orders, tested the missing tool and fixed-route failure, followed two destinations, checked the no-match handoff, reloaded both kinds of shift, recovered the award, ran a branching workflow and agent on player-authored clues, and returned through the street, course and field letter.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'bellwright-verification.txt'),
        notes.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
