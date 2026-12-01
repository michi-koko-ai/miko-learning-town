const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'yatai-kitchen-'));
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
            'yatai-' + (phone ? 'phone-' : '') + file + '.png',
          ),
        });
      };
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      assert.ok(await p.locator('#harness-stall').isHidden());
      await hit('[data-role-demo="harness"]');
      await has('#role-demo-text', 'checks');
      await hit('#harness-stall a');
      await has('#door-name', 'Maneki Yatai');
      await hit('#door-enter');
      await has('.learn-goal', 'harness checks');
      await has('#room', 'Bell window');
      assert.ok(await p.locator('[data-stage="1"]').isDisabled());
      await hit('#send-order');
      await has('#capture', '3 pieces on a 2-place tray');
      await snap('cart', '#objective');
      for (const provider of ['pi', 'openai']) {
        await p.locator('#provider').selectOption(provider);
        await p.locator('#bell').selectOption('paper');
        await hit('#send-order');
        await has('#capture', 'Hold for a larger tray');
        await has('#capture', '3 pieces on a 2-place tray');
        await hit('.snippet summary');
        await has(
          '.snippet pre',
          provider === 'pi' ? 'tool_result' : '@tool_output_guardrail',
        );
        await hit('details.ledger summary');
        await has('details.ledger ol', 'Reprinted');
        await p.locator('#bell').selectOption('gate');
        await hit('#send-order');
        await has('#capture', '0 pieces on a 2-place tray');
        await has('#capture', 'Hold for a larger tray');
        await hit('.snippet summary');
        await has(
          '.snippet pre',
          provider === 'pi' ? 'tool_call' : '@tool_input_guardrail',
        );
      }
      await p.locator('#pieces').selectOption('2');
      await hit('#send-order');
      await has('#capture', 'Plated 2 pieces');
      await hit('#binder');
      await hit('#run-binder');
      await has('#binder-slips', '4 pieces on a 3-place tray');
      await hit('#binder-slips article:nth-child(2) details summary');
      await has('#binder-slips article:nth-child(2) ol', '2 → 4 pieces');
      await snap('binder', '#binder-slips article:nth-child(2)');
      await hit('#swap');
      await hit('#run-binder');
      await has(
        '#binder-slips article:nth-child(2)',
        '0 pieces on a 3-place tray',
      );
      await has('#binder-slips article:nth-child(1)', 'Plated 2 pieces');
      await has('#binder-slips article:nth-child(3)', 'Plated 2 pieces');
      await hit('#rush');
      await p.reload();
      await has('#room', 'Lantern rush');
      const cook = (i) => hit('[data-cook="' + i + '"]');
      await cook(0);
      await cook(0);
      await cook(1);
      await has('#message', 'before the other checked');
      await hit('#reset');
      await cook(0);
      await cook(1);
      await cook(0);
      await cook(1);
      await has('#practice', '4 pieces on a 3-place tray');
      await hit('#native-rush summary');
      await hit('#compare');
      await has('#capture', '4 pieces on a 3-place tray');
      await snap('rush', '#turn-log');
      await p.locator('#policy').selectOption('reserve');
      await cook(1);
      await cook(0);
      await cook(1);
      await cook(0);
      await has('#practice', '2 pieces on a 3-place tray');
      await has('#turn-log', 'held');
      await has('#prize', 'Lucky Ladle Charm');
      await snap('ladle', '#prize');
      await hit('#native-rush summary');
      for (const provider of ['pi', 'openai']) {
        await p.locator('#provider').selectOption(provider);
        await hit('#compare');
        await has('#capture', '2 pieces on a 3-place tray');
        await has('#capture', 'Hold for a larger tray');
      }
      await p.reload();
      await has('#prize', 'Lucky Ladle Charm');
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit('.reader summary');
      const waitFile = p.waitForEvent('download');
      await hit('a[download][href$=".zip"]');
      assert.deepEqual(
        fs.readFileSync(await (await waitFile).path()),
        fs.readFileSync(path.join(__dirname, '../dist/examples/yatai-lab.zip')),
      );
      await hit('header a[href*="walk.html#at/"]');
      await has('#door-place', 'Stamp earned');
      await go('school.html#unit/route-10');
      await hit('#unit-route-10 a[href*="yatai"]');
      await has('.brief-nav', 'Reliable effects');
      await go('field-note-73.html');
      await hit('town-flow [data-step="4"]');
      await has('.flow-detail', 'three free places');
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
          path.join(__dirname, 'yatai.mp4'),
        ]);
      const result =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop Chromium') +
        ' walked from the town harness lesson, compared late and early checks in both native runners, read the callback examples, ran both Pi folding orders, scheduled serial and overlapping guests, reproduced the overflow, reserved at the kitchen, compared both native races, retained the charm through reload, downloaded a byte-identical lab and returned to the street, course and field letter.';
      results.push(result);
      console.log(result);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'yatai-verification.txt'),
        results.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
