const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-forge-'));
  const browser = await chromium.launch();
  const errors = [];
  const logs = [];
  const pass = (s) => {
    console.log('PASS ' + s);
    logs.push('PASS ' + s);
  };
  try {
    for (const mobile of [false, true]) {
      const size = mobile ? { width: 390, height: 844 } : { width: 1200, height: 800 };
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: 1,
        ...(!live && !mobile ? { recordVideo: { dir: temp, size } } : {}),
      });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href);
      const has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const act = async (t, i) => {
        const b = p.locator(
          '[data-job="' + t + '"]' + (i == null ? '' : '[data-index="' + i + '"]'),
        );
        if (mobile) await b.tap();
        else await b.click();
        if (!live && !mobile) await p.waitForTimeout(210);
      };
      const snap = async (name, sel) => {
        if (!live) {
          await p.locator(sel).scrollIntoViewIfNeeded();
          await p.screenshot({ path: path.join(__dirname, 'forge-' + name + '.png') });
        }
      };
      await go('school.html#unit/route-12');
      await p.getByRole('link', { name: /Spend twelve lanterns/ }).click();
      await has('.lesson-purpose', 'Choose a coding-agent patch');
      await snap(mobile ? 'phone' : 'arrival', '.forge-cover');
      await p.locator('#enter').click();
      await act('probe', 1);
      await has('#message', 'correctly chose to refuse');
      await act('probe', 0);
      await has('#message', 'Bug reproduced');
      await act('draw');
      await act('draw');
      await act('guard', 0);
      await act('draw');
      await has('#bench', 'cannot cover');
      await act('again');
      await act('probe', 0);
      for (let i = 0; i < 3; i++) {
        await act('draw');
        await act('issue', i);
      }
      await has('#fuel', '0 / 12');
      await act('seal');
      await has('.verdict', 'Copper Bell · 2/4 final checks · 12/12');
      await act('again');
      await act('probe', 0);
      for (let i = 0; i < 2; i++) {
        await act('draw');
        await act('issue', i);
        await act('guard', i);
      }
      await p.reload();
      await has('#fuel', '0 / 12');
      await p.locator('.smith').first().getByText('Regression checks').click();
      await has('.smith li', 'Empty request (8, 5, 0)');
      await snap(mobile ? 'phone-tests' : 'tests', '.forge-cards');
      await act('seal');
      await has('.verdict', 'Plum Blossom · 4/4 final checks · 12/12');
      await has('.comparison', 'Copper Bell passed 2/4 for 12 lanterns');
      await snap(mobile ? 'phone-seal' : 'seal', '.verdict');
      if (!live && !mobile) await p.waitForTimeout(750);
      assert.equal(
        await p.evaluate(() => JSON.parse(localStorage.getItem('miko-forge-v1/stamp/gate'))),
        true,
      );
      await p.getByText('Work through an example with Koko').click();
      await p.locator('#flow [data-step="2"]').click();
      await has('#flow .flow-detail', 'available at selection');
      await go('field-note-44.html');
      await p.locator('[data-step="2"]').click();
      await has('.flow-detail', 'submit one');
      if (mobile)
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await go('walk.html#at/' + encodeURIComponent('forge.html#gate'));
      await has('body', 'Tanuki Patch Forge');
      const video = p.video();
      await ctx.close();
      if (!live && !mobile)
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
          path.join(__dirname, 'forge.mp4'),
        ]);
      pass(
        (mobile ? 'Touch' : 'Desktop') +
          ' played the issue reproducer, recovered an exhausted budget, compared 2/4 and 4/4 at equal cost, retained receipts on reload, and earned the Moon-Seal badge.',
      );
    }
    assert.deepEqual(errors, []);
    pass(
      'Verified the expert curriculum entrance, worked flow, field letter, town address, and zero first-party browser errors.',
    );
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'forge-verification.txt'), logs.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
