const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'washi-archive-'));
  const browser = await chromium.launch();
  const errors = [],
    results = [];
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1200, height: 850 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(record
          ? { recordVideo: { dir: temp, size: { width: 980, height: 694 } } }
          : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.url() + ' ' + r.status());
      });
      const go = (s) => p.goto(new URL(s, base).href);
      const has = (sel, text) =>
        p.locator(sel).filter({ hasText: text }).first().waitFor();
      const hit = async (sel) => {
        const target = p.locator(sel).first();
        if (phone) await target.tap();
        else await target.click();
        if (record) await p.waitForTimeout(380);
      };
      const snap = async (file, sel) => {
        if (live) return;
        await p.locator(sel).scrollIntoViewIfNeeded();
        await p.screenshot({
          path: path.join(
            __dirname,
            'washi-' + (phone ? 'phone-' : '') + file + '.png',
          ),
        });
      };
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      await hit('.town-syllabus summary');
      await has('.town-syllabus', 'runtime runs those turns');
      await has('.town-syllabus', 'Expert');
      await snap('first-visit', '.town-syllabus');
      await hit('.town-syllabus a[href*="washi"]');
      await has('#door-name', 'Washi Ferry Archive');
      await hit('#door-enter');
      await has('.lesson-purpose', 'current source');
      await has('#desk-title', 'Tie the covers');
      assert.ok(await p.locator('[data-station="1"]').isDisabled());
      await snap('moth', '#finder');
      const search = () => hit('#finder button[type="submit"]');
      await search();
      await has('#hits', '0 matching slips');
      await p.locator('#cover-0').selectOption('S-08');
      await p.locator('#cover-1').selectOption('M-14');
      await search();
      await has('#hits', 'M-14');
      await has('#message', 'Check both seal IDs');
      await p.locator('#cover-0').selectOption('M-14');
      await p.locator('#cover-1').selectOption('S-08');
      await p.locator('#terms').fill('rabbit east');
      await search();
      await has('#hits', 'M-14');
      await p.locator('#terms').fill('fox dock');
      await search();
      await has('#hits', 'S-08');
      await hit('#to-loom');
      await has('.scores', '0.8059');
      await hit('#weave');
      await has('#message', 'Moon Rabbit ranked first');
      await hit('[data-cut="whole"]');
      await hit('#weave');
      await has('#message', 'heading went into the average');
      await p.locator('#guest').selectOption('0');
      await hit('[data-cut="late"]');
      await has('.scores', '0.9216');
      await hit('#weave');
      await has('#message', 'Switch');
      await p.locator('#guest').selectOption('1');
      await has('.scores', '0.9049');
      await has('.attended', 'read for context');
      await has('.pooled', 'west dock');
      await snap('loom', '.ribbons');
      await hit('#weave');
      await hit('#to-gate');
      await p.reload();
      await has('#desk-title', 'keeper’s new seal');
      await hit('#stamp');
      await has('#message', 'Open the signed');
      await hit('#open-book');
      await hit('#stamp');
      await has('#message', 'Pin the current');
      await p.locator('#cite').selectOption('source');
      await hit('#stamp');
      await has('#message', 'festival moved');
      await p.locator('#dock').selectOption('south');
      await hit('#stamp');
      await has('#message', 'Pass issued');
      await hit('#invent');
      await has('#message', 'no return time');
      await hit('#ask');
      await has('#reward', 'Paper Heron Seal');
      await snap('seal', '#reward');
      await p.reload();
      await has('#reward', 'Paper Heron Seal');
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit('.reader summary');
      const job = p.waitForEvent('download');
      await hit('a[download][href$=".py"]');
      const file = await job;
      assert.deepEqual(
        fs.readFileSync(await file.path()),
        fs.readFileSync(
          path.join(__dirname, '../dist/examples/washi_archive.py'),
        ),
      );
      await hit('header a[href*="walk.html#at/"]');
      await has('#door-place', 'Stamp earned');
      await go('school.html#unit/route-05');
      await hit('#unit-route-05 a[href*="washi"]');
      await has('.brief-nav', 'Context and memory');
      await go('field-note-71.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', '0.9049');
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
          path.join(__dirname, 'washi.mp4'),
        ]);
      const result =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop Chromium') +
        ' opened the first-visit curriculum, walked to Washi, observed the zero-hit search, exposed swapped headings, found another ferry with a custom query, compared three measured vector recipes on two passengers, caught a stale source, issued the evidenced pass, declined the unsupported return time, retained the seal across reload, downloaded the native lab, and returned to the street, study unit and illustrated field letter.';
      results.push(result);
      console.log(result);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'washi-verification.txt'),
        results.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
