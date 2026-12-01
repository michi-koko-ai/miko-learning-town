const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'aizome-dye-'));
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
            'aizome-' + (phone ? 'phone-' : '') + file + '.png',
          ),
        });
      };
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      assert.ok(await p.locator('#runtime-house').isHidden());
      await hit('[data-role-demo="runtime"]');
      await has('#role-demo-text', 'runtime');
      await hit('#runtime-house a');
      await has('#door-name', 'Aizome Dye House');
      await hit('#door-enter');
      await has('.learn-goal', 'agent runtime');
      await has('#room', 'two workbenches');
      const place = (id) => hit('[data-place="' + id + '"]'),
        spool = (id) => hit('[data-spool="' + id + '"]'),
        drawer = (id) => hit('[data-drawer="' + id + '"]');
      assert.ok(await p.locator('[data-stage="1"]').isDisabled());
      await hit('#ring');
      await has('#message', 'cannot run');
      await place('dye');
      await has('#board', 'indigo cloth');
      await has('#board', 'Read an empty board');
      await hit('#ring');
      await has('#message', 'stencil bench');
      await place('crest');
      await hit('#ring');
      await has('#board', 'crane crest + indigo cloth');
      await hit('#rerun');
      await place('crest');
      await place('dye');
      if (phone) await hit('#ring');
      else await p.locator('#ring').press('Enter');
      await has('#story', 'banner is hanging');
      await snap('courtyard', '.scene');
      await hit('#stitch-book');
      await hit('#sew');
      await has('#seam', 'InvalidUpdateError');
      await place('twins');
      await spool('list');
      await hit('#sew');
      await has('#seam', '2 stored · 2 submitted');
      assert.equal(await p.locator('#seam .swatch.crest').count(), 2);
      await spool('design');
      await hit('#sew');
      await has('#seam', '1 stored · 2 submitted');
      await place('parade');
      await hit('#sew');
      await has('#seam', '2 stored · 2 submitted');
      await snap('seam', '#seam');
      await hit('#blueprint summary');
      await has('#step-code', 'combine_designs');
      await hit('#blueprint summary');
      await hit('#rain');
      await place('dye');
      await has('#message', 'Open the published board');
      await drawer('channel');
      await has('#drawer', 'No patches yet');
      await drawer('pending');
      await has('#drawer', 'crane crest');
      await drawer('inspector');
      await has('#drawer', 'Next worker · Koko');
      await place('crest');
      await has('#message', 'already returned');
      await hit('#fresh');
      await has('#recovery', 'New order · fresh input');
      await has('#recovery', '1 total visit for new-parade');
      await snap('checkpoint', '#board');
      await place('dye');
      await has('#recovery', 'Same order · new process');
      await has('#recovery', '2 total visits for parade');
      await has('#recovery', 'read []');
      await hit('#blueprint summary');
      await has('#step-code', 'durability="sync"');
      await hit('#blueprint summary');
      assert.ok(await p.locator('#prize').isHidden());
      await hit('#swap-weather');
      await p.reload();
      await has('#story', 'stencil jammed');
      await drawer('channel');
      await has('#drawer', 'No patches yet');
      await drawer('pending');
      await has('#drawer', 'indigo cloth');
      await drawer('inspector');
      await has('#drawer', 'Next worker · Michi');
      await place('dye');
      await has('#message', 'already returned');
      await place('crest');
      await has('#prize', 'Indigo Crane Pennant');
      await snap('pennant', '#prize');
      await p.reload();
      await has('#prize', 'Indigo Crane Pennant');
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit('.reader:not(#blueprint) summary');
      const job = p.waitForEvent('download');
      await hit('.reader:not(#blueprint) a[download][href$=".py"]');
      assert.deepEqual(
        fs.readFileSync(await (await job).path()),
        fs.readFileSync(
          path.join(__dirname, '../dist/examples/aizome_runtime.py'),
        ),
      );
      await hit('header a[href*="walk.html#at/"]');
      await has('#door-place', 'Stamp earned');
      await go('school.html#unit/route-10');
      await hit('#unit-route-10 a[href*="aizome"]');
      await has('.brief-nav', 'Reliable effects');
      await go('field-note-74.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'pending write');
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
          path.join(__dirname, 'aizome.mp4'),
        ]);
      const result =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop Chromium') +
        ' entered through the Runtime role, played both bench orders, checked the join barrier, reproduced a write conflict, sewed twin prints for two different commissions, inspected raw checkpoint values, pending writes and the materialized view, compared a fresh thread, resumed both storms, kept the pennant after reload, downloaded the lab and returned to the town, course and source letter.';
      results.push(result);
      console.log(result);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'aizome-verification.txt'),
        results.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
