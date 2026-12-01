const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/';
  const live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bakery-lane-'));
  const browser = await chromium.launch();
  const failures = [],
    notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone;
      const ctx = await browser.newContext({
        viewport: phone ? { width: 384, height: 812 } : { width: 1180, height: 840 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(record ? { recordVideo: { dir: temp, size: { width: 1000, height: 712 } } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(9000);
      p.on('pageerror', (e) => failures.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          failures.push(r.status() + ' ' + r.url());
      });
      const go = (target) => p.goto(new URL(target, base).href);
      const hit = async (selector) => {
        const el = p.locator(selector).first();
        if (phone) await el.tap();
        else await el.click();
        if (record) await p.waitForTimeout(320);
      };
      const action = (a) => hit('[data-breakfast="' + a + '"]');
      const see = (selector, text) =>
        p.locator(selector).filter({ hasText: text }).first().waitFor();
      const snap = async (name) => {
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'breakfast-' + (phone ? 'phone-' : '') + name + '.png'),
          });
      };
      await go('');
      await see('h1', 'Bakery Lane');
      await see('#learn-title', 'reserve the last bun');
      await snap('lane');
      if (phone) await hit('#breakfast-launch');
      else {
        await p.locator('#breakfast-launch').focus();
        await p.keyboard.press('Enter');
      }
      await see('dialog[open] h3', 'What should Koko do first');
      await action('draft');
      await see('.breakfast-hint', 'Words alone');
      await see('.breakfast-docket', '0 buns held');
      await action('model');
      await see('.breakfast-turn', 'read_stock');
      await action('tool');
      await see('.breakfast-facts', '1 left');
      await action('menu');
      await see('.breakfast-hint', 'yesterday');
      await action('model');
      await action('tool');
      await see('.breakfast-docket', 'BUN-7');
      await see('.breakfast-route [aria-current=step]', 'Runtime');
      await action('duplicate');
      await see('.breakfast-hint', 'one hold');
      await snap('recovery');
      if (phone) await hit('#breakfast-close');
      else await p.keyboard.press('Escape');
      assert.equal(await p.locator('#breakfast').evaluate((d) => d.open), false);
      await p.reload();
      await see('#breakfast-launch', 'Continue');
      await hit('#breakfast-launch');
      await see('.breakfast-turn', 'Where is the reply');
      await action('recover');
      await action('model');
      await action('observation');
      await see('.breakfast-hint', 'actually got the hold');
      await action('receipt');
      await see('.breakfast-turn', 'One bun held');
      await action('other');
      await see('.breakfast-chapter', 'Festival morning');
      await action('model');
      await action('tool');
      await action('model');
      await action('receipt');
      await see('.breakfast-hint', 'never issued');
      await action('observation');
      await see('.breakfast-turn', 'One more guest at the ferry');
      await action('ferry-map');
      await see('.breakfast-hint', 'might get one');
      await action('ferry-receipt');
      await see('.breakfast-turn', 'Koko’s breakfast pin');
      assert.equal(
        await p.evaluate(() => JSON.parse(localStorage.getItem('miko-breakfast-order-v1')).earned),
        true,
      );
      await hit('.breakfast-trace summary');
      await see('.breakfast-trace li', 'live tray returned 0');
      const overflow = await p.locator('#breakfast').evaluate((d) => d.scrollWidth - d.clientWidth);
      assert.ok(overflow <= 1);
      await snap('pin');
      await hit('.breakfast-school');
      await see('h1', 'Build your first AI agent');
      await p.getByRole('link', { name: 'Play Koko’s breakfast order' }).click();
      await see('dialog[open] h3', 'Koko’s breakfast pin');
      await hit('#breakfast-close');
      await p.waitForURL(url => !url.searchParams.has('lesson'));
      await go('field-note-53.html');
      await hit('town-flow [data-step="2"]');
      await see('.flow-detail', 'BUN-7');
      await go('walk.html?lesson=breakfast');
      await action('replay');
      await see('.breakfast-keepsake', 'Your breakfast pin');
      await see('.breakfast-docket', 'No receipt');
      await go('school.html#library');
      await see('.books article', 'Thought, action and observation');
      const movie = p.video();
      await ctx.close();
      if (record)
        execFileSync('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-i',
          await movie.path(),
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          path.join(__dirname, 'breakfast.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Keyboard and mouse') +
        ' started at the town entrance, tested a premature confirmation, resumed a committed hold, verified two different mornings, applied the evidence rule to a ferry booking, and retained the pin on replay.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(failures, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'breakfast-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
