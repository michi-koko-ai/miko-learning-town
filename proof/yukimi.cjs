const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const { scoreBins, scoreHelper } = await import(
    '../dist/examples/yukimi_delivery.mjs'
  );
  const archive = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../dist/yukimi-airline.json')),
  );
  for (const model of archive.models)
    for (const { k, ...expected } of model.scores)
      assert.deepEqual(scoreBins(model.bins, k), expected);
  assert.deepEqual(scoreHelper('Sparrow', 2), { any: 10, all: 2, total: 12 });
  assert.deepEqual(scoreHelper('Heron', 2), { any: 6, all: 6, total: 12 });
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'yukimi-pavilion-'));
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
      await p.addInitScript(() => {
        window.bellNotes = [];
        const original = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function () {
          const oscillator = original.call(this);
          const start = oscillator.start.bind(oscillator);
          oscillator.start = (...args) => {
            window.bellNotes.push(oscillator.frequency.value);
            start(...args);
          };
          return oscillator;
        };
      });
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
            'yukimi-' + (phone ? 'phone-' : '') + file + '.png',
          ),
        });
      };
      const choice = (name, v) => hit('[data-' + name + '="' + v + '"]');
      const says = (t) => has('#message', t);
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      await hit('.town-syllabus summary');
      await hit('.town-syllabus a[href*="yukimi"]');
      await has('#door-name', 'Yukimi Snow-Globe Pavilion');
      await hit('#door-enter');
      await has('.learn-goal', 'repeated-run evaluation');
      await has('#room', 'delivery records');
      await p.locator('#game:enabled').waitFor();
      assert.ok(await p.locator('[data-stage="1"]').isDisabled());
      await choice('trial', 1);
      await hit('#pass');
      await says('final ledger');
      await has('#board', 'Final ledger · Plum at Pine Lodge');
      await hit('#miss');
      for (const [index, id] of [
        [0, 'pass'],
        [2, 'miss'],
        [3, 'pass'],
      ]) {
        await choice('trial', index);
        await hit('#' + id);
      }
      await has('#board', '4 / 4 outcomes');
      await snap('loft', '.snow-scene');
      await hit('#forward');
      assert.ok(!(await p.locator('#chimes').isChecked()));
      await hit('#chimes');
      await choice('classify', 'mixed');
      await says('two different globes');
      await choice('pick', 0);
      await choice('pick', 1);
      await choice('pick', 2);
      await says('holds two');
      await choice('classify', 'both');
      await says('Count the pass');
      await choice('classify', 'mixed');
      await says('Only the search bell');
      await has('[data-bell=any]', 'Rings');
      await has('[data-bell=all]', 'Silent');
      assert.deepEqual(await p.evaluate(() => window.bellNotes), [660]);
      await choice('pick', 0);
      await choice('pick', 2);
      await choice('classify', 'none');
      await says('Neither bell');
      assert.equal(await p.locator('.bell-seat.rung').count(), 0);
      assert.deepEqual(await p.evaluate(() => window.bellNotes), [660]);
      await hit('#clear-pair');
      await choice('pick', 0);
      await choice('pick', 3);
      if (phone) await choice('classify', 'both');
      else await p.locator('[data-classify="both"]').press('Enter');
      await has('#board', '5 of 6 pairs');
      assert.equal(await p.locator('.bell-seat.rung').count(), 2);
      assert.deepEqual(
        await p.evaluate(() => window.bellNotes),
        [660, 660, 880],
      );
      assert.equal(await p.locator('.pair-sheet span').count(), 6);
      await snap('rink', '#board');
      await hit('#forward');
      await choice('townk', 1);
      await has('tbody', '50.0%');
      await choice('helper', 'Sparrow');
      await says('two attempts');
      await choice('townk', 3);
      await has('tbody', '100.0%');
      await choice('townk', 2);
      await has('tbody', '83.3%');
      await has('tbody', '16.7%');
      await choice('helper', 'Heron');
      await says('Any pass');
      await choice('helper', 'Sparrow');
      await choice('helper', 'Sparrow');
      await says('All pass');
      await choice('helper', 'Heron');
      await choice('repair', 'Almanac');
      await has('.receipt', 'Rerouted season · 0/8');
      assert.ok((await p.locator('#forward').count()) === 0);
      await choice('repair', 'Registrar');
      await has('.receipt', 'Rerouted season · 8/8');
      await snap('dispatch', '#board');
      await hit('#forward');
      await has('#room', 'original airline');
      await choice('ribbon', 'gpt-4o');
      await says('four attempts');
      await choice('archivek', 2);
      await has('tbody', '56.7%');
      await choice('archivek', 4);
      await has('tbody', '72.0%');
      await has('tbody', '71.1%');
      await has('tbody', '22.4%');
      await hit('#board details:nth-of-type(1) summary');
      await has('#board details[open]', '36 of 50');
      await hit('#board details:nth-of-type(1) summary');
      await hit('#board details:nth-of-type(2) summary');
      await has('#board details[open]', '2490 of 3500');
      await snap('archive', '#board');
      await choice('ribbon', 'sonnet-35-new');
      await says('Any pass');
      await choice('ribbon', 'gpt-4o');
      await p.reload();
      await has('#room', 'original airline');
      await choice('archivek', 4);
      await choice('ribbon', 'gpt-4o');
      await says('All pass');
      await choice('ribbon', 'sonnet-35-new');
      await has('.prize', 'Snow Hare’s Crystal Bell');
      await snap('bell', '.prize');
      await p.reload();
      await has('.prize', 'Snow Hare’s Crystal Bell');
      await has('tbody', '72.0%');
      await hit('details.sheet:first-of-type summary');
      await has('#group-code', 'runs.every');
      await hit('details.sheet:last-of-type summary');
      const download = p.waitForEvent('download');
      await hit('a[download][href$=".py"]');
      assert.deepEqual(
        fs.readFileSync(await (await download).path()),
        fs.readFileSync(
          path.join(__dirname, '../dist/examples/yukimi_scores.py'),
        ),
      );
      await hit('#replay');
      await has('#board', '0 / 4 outcomes');
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit('header a[href*="walk.html#at/"]');
      await has('#door-place', 'Stamp earned');
      await go('school.html#unit/route-13');
      await hit('#unit-route-13 a[href*="yukimi"]');
      await has('.brief-nav', 'Test-time search');
      await go('field-note-76.html');
      await hit('town-flow [data-step="5"]');
      await has('.flow-detail', '36 of 50');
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
          path.join(__dirname, 'yukimi.mp4'),
        ]);
      const result =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop Chromium') +
        ' entered from Bakery Lane, graded four terminal ledgers, classified all three pair outcomes, compared both dispatch contracts, repaired a failed reroute, recomputed both historical k=4 rankings, reopened the earned bell, downloaded the exact extractor, and returned to the street, course and letter.';
      results.push(result);
      console.log(result);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'yukimi-verification.txt'),
        results.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
