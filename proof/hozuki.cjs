const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'hozuki-cavern-'));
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
            'hozuki-' + (phone ? 'phone-' : '') + file + '.png',
          ),
        });
      };
      const select = (selector, value) =>
        p.locator(selector).selectOption(value);
      const feedback = (text) => has('#feedback', text);
      const lookup = async (stall, watch) => {
        await select('#stall', stall);
        await select('#watch', watch);
        await hit('#lookup');
      };
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      await has('.welcome-copy', 'parcel helper');
      await has('.role-return', 'returns to the model');
      await has('.role-runtime', 'saves the case');
      if (phone) {
        await p.locator('#mobile-workbench #agent-components').waitFor();
        const street = await p.locator('#street-frame').boundingBox();
        assert.ok(
          street.y + 100 < p.viewportSize().height,
          'First phone screen shows the illustrated street',
        );
        await snap('arrival', '.school-arrival');
        await hit('#find-components');
        assert.equal(
          await p
            .locator('[data-role-demo=model]')
            .evaluate((el) => el === document.activeElement),
          true,
        );
      } else {
        await p.locator('.school-arrival #agent-components').waitFor();
      }
      assert.ok(await p.locator('#tool-cavern').isHidden());
      await hit('[data-role-demo="runtime"]');
      await has('#runtime-house', 'saved run');
      await hit('[data-role-demo="tool"]');
      assert.equal(
        await p.locator('.role-tabs [aria-pressed="true"]').count(),
        1,
      );
      assert.ok(await p.locator('#runtime-house').isHidden());
      await has('#role-demo-text', 'function');
      if (!phone) await snap('arrival', '.school-arrival');
      await hit('#tool-cavern a');
      await has('#door-name', 'Hozuki Lantern Cavern');
      if (phone) assert.ok(await p.locator('#mobile-workbench').isHidden());
      let releaseLedger;
      if (!phone) {
        const gate = new Promise((resolve) => {
          releaseLedger = resolve;
        });
        await p.route(
          '**/hozuki-runs.json',
          async (route) => {
            await gate;
            await route.continue();
          },
          { times: 1 },
        );
      }
      await hit('#door-enter');
      await has('.learn-goal', 'what a tool contributes');
      await has('#goal', 'A tool is a function');
      if (releaseLedger) {
        assert.ok(await p.locator('#list').isDisabled());
        await has('#list', 'Opening the keeper');
        releaseLedger();
      }
      assert.ok(await p.locator('[data-map="2"]').isDisabled());
      await hit('#list');
      await hit('[data-tool="describe_lantern"]');
      await has('#lore-answer', 'groundcherries');
      await hit('[data-tool="read_stock"]');
      await snap('sign', '.picture');
      await hit('#to-workshop');
      await hit('#send');
      await hit('#first-response summary');
      await has('#first-response pre', '2 validation errors');
      await select('#field', 'stall');
      await hit('#send');
      await hit('#first-response summary');
      await has('#first-response pre', 'literal_error');
      await select('#field', 'shop');
      await select('#first-watch', 'dusk');
      await hit('#send');
      await hit('#first-response summary');
      await has('#first-response pre', 'Field required');
      await select('#field', 'stall');
      await hit('#send');
      await has('#first-response', '2 ready to borrow · 6 on display');
      await hit('#first-response summary');
      await has('#first-response pre', 'structuredContent');
      await has('#first-response pre', '"isError": false');
      await hit('#first-response summary');
      await snap('slip', '#workshop-floor');
      await hit('#to-bridge');
      await hit('#cross');
      await feedback('before deciding');
      await lookup('reed', 'dusk');
      await hit('#hang');
      await feedback('belongs to Reed');
      await lookup('plum', 'dusk');
      await hit('#wait');
      await feedback('Hang the ready');
      await hit('#hang');
      await hit('#hang');
      await hit('#hang');
      await feedback('display lanterns');
      await hit('#unhang');
      await hit('#hang');
      await hit('#cross');
      await feedback('enter the dark');
      await hit('#wait');
      await feedback('shelter');
      await hit('#next-party');
      await lookup('reed', 'dusk');
      await hit('#hang');
      await hit('#hang');
      if (phone) await hit('#hang');
      else await p.locator('#hang').press('Enter');
      await hit('#wait');
      await feedback('Every traveler');
      await hit('#cross');
      await has('#caption', 'parade');
      await snap('crossing', '#bridge-floor');
      await p.reload();
      await has('#order-text', 'Moon stall');
      await lookup('moon', 'dusk');
      await feedback('zero available');
      await hit('#active-slip summary');
      await has('#active-slip pre', '"isError": false');
      await hit('#active-slip summary');
      await hit('#wait');
      await hit('#next-party');
      await lookup('reed', 'dusk');
      await select('#watch', 'moonrise');
      await hit('#hang');
      await feedback('Reed at dusk');
      await hit('#lookup');
      await has('#active-slip', '1 ready to borrow');
      await hit('#hang');
      await hit('#wait');
      await has('#reward', 'Groundcherry Glow Bell');
      await has(
        '#crossing-book',
        'Moon at dusk · 0 ready for 1 traveler → shelter',
      );
      assert.equal(await p.locator('#crossing-book li').count(), 4);
      await snap('reward', '#reward');
      await p.reload();
      await has('#reward', 'Groundcherry Glow Bell');
      await hit('#replay');
      await has('#night-count', 'Party 1');
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit('details.sheet:first-of-type summary');
      await has('#server-code', '@server.tool()');
      const download = p.waitForEvent('download');
      await hit('a[download]');
      assert.deepEqual(
        fs.readFileSync(await (await download).path()),
        fs.readFileSync(
          path.join(__dirname, '../dist/examples/hozuki_tools.py'),
        ),
      );
      await hit('header a[href*="walk.html#at/"]');
      await has('#door-place', 'Stamp earned');
      await go('school.html#unit/route-09');
      await hit('#unit-route-09 a[href*="hozuki"]');
      await has('.brief-nav', 'protocol literacy');
      await go('field-note-75.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'output schema');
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
          path.join(__dirname, 'hozuki.mp4'),
        ]);
      const result =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop Chromium') +
        ' started on Bakery Lane, entered through Tool, discovered both tools, repaired three rejected input shapes, read structured and text results, confused and corrected a watch, helped all four parties, kept the reward after replay and reload, fetched the exact Python server and returned to the street, course and illustrated field letter.';
      results.push(result);
      console.log(result);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'hozuki-verification.txt'),
        results.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
