const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'carp-loom-'));
  const browser = await chromium.launch(),
    errors = [],
    notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone;
      const ctx = await browser.newContext({
        viewport: phone ? { width: 375, height: 812 } : { width: 1200, height: 850 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(record ? { recordVideo: { dir: tmp, size: { width: 980, height: 694 } } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.url());
      });
      const go = (file) => p.goto(new URL(file, base).href),
        has = (sel, text) => p.locator(sel).filter({ hasText: text }).first().waitFor();
      const hit = async (sel) => {
        if (phone) await p.locator(sel).tap();
        else await p.locator(sel).click();
        if (record) await p.waitForTimeout(330);
      };
      const act = (id) => hit('[data-do="' + id + '"]');
      const snap = async (name, sel) => {
        if (!live) {
          await p.locator(sel).scrollIntoViewIfNeeded();
          await p.waitForTimeout(270);
          await p.screenshot({
            path: path.join(__dirname, 'koinobori-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('walk.html#at/koinobori.html%23loom');
      await has('#door-name', 'Koinobori');
      await hit('#door-enter');
      await has('#station', 'carp-scale loom');
      await has('.lesson-purpose', 'budget');
      assert.ok(await p.locator('[data-floor="2"]').isDisabled());
      await snap('flags', '.studio');
      await act('sew:6f/69');
      await has('#feedback', '8 neighboring');
      await act('sew:6b/6f');
      await p.reload();
      await has('#table h3', 'seam 2');
      await act('sew:6b6f/69');
      await act('sew:6b6f/6b6f');
      await act('hem:256');
      await has('#feedback', 'next piece is koi');
      await act('hem:257');
      await act('hem:258');
      await has('#table', 'Indigo Needle');
      await p.locator('#word').fill('koikoko🎏');
      await has('#word-tiles', 'ID 257');
      assert.equal(await p.locator('#word-tiles .tile').count(), 6);
      await p.locator('#word').fill('<img>');
      assert.equal(await p.locator('#word-tiles img').count(), 0);
      await act('next');
      await act('ink:104');
      await has('#feedback', 'next part');
      for (const id of [163, 234]) await act('ink:' + id);
      await has('#table', 'waiting for the rest');
      await p.reload();
      await has('.byte-line', 'E78C');
      await act('ink:104');
      await act('gold');
      await act('ink:48091');
      await has('#table', 'Turquoise Ink Scale');
      await p.locator('#sign').selectOption('1');
      await has('#table h3', 'cl100k_base · 3 tokens');
      await has('#table h3', 'o200k_base · 2 tokens');
      await snap('spirit', '.studio');
      await act('next');
      await has('#budget', '86 input + 8');
      await act('launch');
      await has('#feedback', '10 tokens over');
      await hit('#note');
      await has('#budget', '74 input + 8');
      await act('launch');
      await has('#feedback', 'Boat delivered');
      await act('boat');
      await has('#budget', '89 input + 8');
      await act('launch');
      await has('#feedback', '13 tokens over');
      await p.locator('#kind').selectOption('wrong');
      await act('launch');
      await has('#feedback', 'different call ID');
      await p.locator('#kind').selectOption('none');
      await act('launch');
      await has('#feedback', 'no shop observation');
      await p.locator('#kind').selectOption('count');
      await act('launch');
      await has('#feedback', 'source slip ID disappeared');
      await p.locator('#kind').selectOption('compact');
      await hit('#call');
      await act('launch');
      await has('#feedback', 'missing call');
      await hit('#call');
      await has('#budget', '76 input + 8');
      await hit('#table details summary');
      await has('#table pre', '猫-7');
      await snap('manifest', '#table details');
      await act('launch');
      await has('#table', 'Golden Carp Pennant');
      assert.equal(
        await p.evaluate(() => localStorage.getItem('miko-koinobori-v1/stamp/loom')),
        'true',
      );
      await p.reload();
      await has('#table', 'Golden Carp Pennant');
      await act('post');
      assert.ok(await p.locator('[data-post="weave"]').isDisabled());
      await hit('[data-post="copy"]');
      await has('#delivery', 'Levels');
      await hit('[data-post="weave"]');
      await has('#delivery', '163 · 234 · 104');
      await has('#delivery', '猫');
      await hit('[data-parcel="3"]');
      await hit('[data-post="copy"]');
      await has('#delivery', 'Unknown indigo ID 128194');
      await hit('[data-post="weave"]');
      await has('#delivery', '鯉のぼり');
      await has('#post-desk', 'Reversible Ribbon earned');
      await snap('post', '#night-post');
      await p.reload();
      await has('#post-desk', '2 / 2 signs repaired');
      await hit('details.sheet > summary');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', '89 cl100k_base');
      const downloaded = p.waitForEvent('download');
      await hit('a[download]');
      const file = await downloaded;
      assert.deepEqual(
        fs.readFileSync(await file.path()),
        fs.readFileSync(path.join(__dirname, '../examples/koinobori_tailor.py')),
      );
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await p.getByRole('link', { name: 'Back to my street' }).click();
      await has('#door-name', 'Koinobori');
      await go('school.html#unit/route-05');
      await hit('a[href="koinobori.html?study=route-05#loom"]');
      await has('.brief-nav', 'Context and memory engineer');
      await go('field-note-68.html');
      await hit('town-flow [data-step="4"]');
      await has('.flow-detail', 'c7');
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
          path.join(__dirname, 'koinobori.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop') +
        ' entered from Bakery Lane, trained and resumed the loom, tested a new word, repaired both native sign encodings, caught missing, mismatched and incomplete evidence, earned the pennant, repaired silent and unknown-ID misdeliveries, downloaded the exact lab and returned to its street and curriculum unit.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'koinobori-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
