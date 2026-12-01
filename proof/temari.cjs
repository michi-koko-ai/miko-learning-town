const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'temari-counter-'));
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
            'temari-' + (phone ? 'phone-' : '') + file + '.png',
          ),
        });
      };
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      await hit('[data-role-demo="harness"]');
      assert.ok(await p.locator('#model-toy').isHidden());
      await hit('[data-role-demo="model"]');
      await hit('#model-toy a');
      await has('#door-name', 'Temari Capsule Counter');
      await hit('#door-enter');
      await has('.learn-goal', 'language model predicts');
      await has('#room', 'Guess what comes next');
      await has('.wheelbox', '34.2%');
      assert.ok(await p.locator('#open').isDisabled());
      assert.ok(await p.locator('[data-stage="2"]').isDisabled());
      await snap('twins', '#room');
      await hit('[data-guess="green"]');
      await hit('#open');
      await has('.receipt', 'found blue');
      await hit('#other');
      await has('.ticket', 'Pine capsule');
      await has('.wheelbox', '34.2%');
      await hit('[data-guess="blue"]');
      await hit('#open');
      await has('.receipt', 'found green');
      await hit('#to-wheel');
      await has('#room', 'Tune the capsule wheel');
      await hit('#test-wheel');
      await has('#message', 'Turn the handle');
      await hit('#spin');
      const first = await p.locator('#message').innerText();
      await hit('#spin');
      await hit('#rewind');
      await hit('#spin');
      assert.equal(await p.locator('#message').innerText(), first);
      await hit('#test-wheel');
      await has('#message', 'trimming rare gold');
      await p.locator('#mass').selectOption('0.85');
      await hit('#spin');
      await hit('#test-wheel');
      await has('#pins', 'sealed ✓');
      await p.locator('#temperature').selectOption('2');
      await has('#pins', 'sealed ○');
      await p.locator('#temperature').selectOption('1');
      await hit('#spin');
      await hit('#test-wheel');
      await has('#pins', 'sealed ✓');
      await snap('wheel', '.wheelbox');
      await p.locator('#clue').selectOption('blue');
      await has('.wheelbox', '69.2%');
      await p.locator('#clue').selectOption('gold');
      await has('.wheelbox', '14.2%');
      await p.locator('#clue').selectOption('green');
      await has('.wheelbox', '88.6%');
      await hit('#spin');
      await has('.reel', 'green');
      await hit('#test-wheel');
      await has('#pins', 'green receipt ✓');
      await hit('#to-shop');
      await hit('#day');
      await has('#shift-report', '0 of 4 served');
      await p.locator('#inspection').selectOption('inspect');
      await hit('#day');
      await has('#shift-report', '3 of 4 served');
      await hit('#shift-report details:nth-of-type(4) summary');
      await has('#shift-report', 'Greedy model after reading → green');
      await snap('gold', '#shift-report details:nth-of-type(4)');
      await p.locator('#print').selectOption('copy');
      await hit('#day');
      await has('#shift-report', '4 of 4 served');
      await hit('#night');
      await has('#shift-report', '1 of 3 served');
      await p.locator('#fallback').selectOption('ask');
      await hit('#day');
      await hit('#night');
      await has('#shift-report', '2 of 3 served');
      await hit('#shift-report details:first-of-type summary');
      await has('#shift-report', 'inspect(N-21) → T-11 / blue');
      assert.ok(await p.locator('#prize').isHidden());
      await p.locator('#check').selectOption('match');
      await p.reload();
      await has('#room', 'Build the label counter');
      assert.equal(await p.locator('#print').inputValue(), 'copy');
      await hit('#day');
      await hit('#night');
      await has('#shift-report', '3 of 3 served');
      await has('#prize', 'Golden Temari Bell');
      await snap('bell', '#prize');
      await p.reload();
      await has('#prize', 'Golden Temari Bell');
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit('.reader summary');
      const download = p.waitForEvent('download');
      await hit('a[download][href$=".py"]');
      assert.deepEqual(
        fs.readFileSync(await (await download).path()),
        fs.readFileSync(
          path.join(__dirname, '../dist/examples/measure_temari.py'),
        ),
      );
      await hit('header a[href*="walk.html#at/"]');
      await has('#door-place', 'Stamp earned');
      await go('school.html#unit/route-04');
      await hit('#unit-route-04 a[href*="temari"]');
      await has('.brief-nav', 'Harness engineer');
      await go('field-note-72.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'T-14');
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
          path.join(__dirname, 'temari.mp4'),
        ]);
      const result =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop Chromium') +
        ' visited the model room from Bakery Lane, opened two capsules with identical model scores, replayed the same draw ticket, measured a changing top-p nucleus, compared all five model prompts, repaired the gold-label mistake and the night shift’s late receipt, retained the passport reward, downloaded the measurement script and returned to the street, course and field letter.';
      results.push(result);
      console.log(result);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'temari-verification.txt'),
        results.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
