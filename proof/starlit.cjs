const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { DatabaseSync } = require('node:sqlite');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'starlit-browser-')),
    notes = [],
    errors = [];
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const record = !phone && !live;
      const ctx = await browser.newContext({
        viewport: phone ? { width: 390, height: 844 } : { width: 1210, height: 840 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(record ? { recordVideo: { dir: tmp, size: { width: 960, height: 670 } } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(10000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (url) => p.goto(new URL(url, base).href);
      const has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = async (q) => {
        const el = p.locator(q).first();
        if (phone) await el.tap();
        else await el.click();
        if (record) await p.waitForTimeout(380);
      };
      const snap = async (name) => {
        if (record) await p.waitForTimeout(1600);
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'starlit-' + (phone ? 'phone-' : '') + name + '.png'),
          });
      };
      const dl = async (q) => {
        const d = p.waitForEvent('download');
        await hit(q);
        return (await d).path();
      };
      await go('school.html#tier/1');
      await p.getByRole('link', { name: 'Build the Starlit Theatre ticket helper' }).click();
      await has('.lesson-purpose', 'one guarded write');
      await has('#feedback', 'model proposes');
      await p.locator('.booth').scrollIntoViewIfNeeded();
      await snap('booth');
      await hit('#submit');
      await has('#score', 'Submission 1');
      assert.ok((await p.locator('.lantern.on').count()) < 7);
      await p.locator('.festival details').first().locator('summary').click();
      await has('.festival details[open]', 'matching evidence · no');
      if (record) await p.waitForTimeout(1100);
      await hit('#step');
      await hit('#step');
      await hit('#step');
      await has('#trace', 'Reply lost');
      await has('#ledger', 'Slip 1');
      await p.reload();
      await has('#feedback', 'interrupted');
      await has('#ledger', 'Koko · Firefly · 1 seat');
      await hit('#step');
      await has('#trace', 'booked · no slip');
      for (const [k, v] of Object.entries({ seal: 'exact', key: 'order', recovery: 'retry' }))
        await p.locator('[name="' + k + '"]').selectOption(v);
      await has('#fitted', 'current rehearsal still uses');
      await has('#score', 'Submission 1');
      await p.locator('#curtain').selectOption('1');
      await hit('#step');
      await hit('#step');
      await hit('#step');
      await has('#trace', 'Reply lost');
      await has('#ledger', 'No seats booked');
      const dbFile = await dl('#db-save');
      const sqlite = new DatabaseSync(dbFile, { readOnly: true });
      assert.equal(sqlite.prepare('select phase from shift').get().phase, 'away');
      assert.equal(sqlite.prepare('select count(*) as n from seats').get().n, 0);
      sqlite.close();
      await p.reload();
      await has('#feedback', 'interrupted');
      await hit('#step');
      await hit('#step');
      await hit('#step');
      await has('#trace', 'booked · slip 1');
      assert.equal(await p.locator('.slip').count(), 1);
      await p.locator('#ledger').scrollIntoViewIfNeeded();
      await snap('ledger');
      await hit('#submit');
      await has('#score', 'Submission 2 · 7 of 7');
      if (record) await p.waitForTimeout(1300);
      assert.equal(await p.locator('.lantern.on').count(), 7);
      for (let n = 0; n < 2; n++) {
        await hit('[data-duel=lift]');
        const old = (await p.locator('#flap').textContent()).includes('slip 1');
        if (n === 0) {
          await hit(old ? '[data-duel=issue]' : '[data-duel=return]');
          await has('#duel-note', old ? 'already' : 'no slip');
          await p.reload();
          await has('#flap', 'Under the flap');
        }
        await hit(old ? '[data-duel=return]' : '[data-duel=issue]');
      }
      await has('#encounter', 'Firefly Keeper Seal earned');
      assert.equal(
        await p.evaluate(() => localStorage.getItem('miko-starlit-theatre-v1/stamp/booth')),
        'true',
      );
      await snap('seal');
      const helper = await dl('#helper-save'),
        sampleFile = await dl('#ticket-save');
      const sample = JSON.parse(fs.readFileSync(sampleFile));
      sample.name = 'A new theatre guest';
      sample.orders[0].proposal.guest = 'Aoi';
      sample.orders[0].approval.guest = 'Aoi';
      const guest = path.join(tmp, phone ? 'touch.json' : 'desktop.json'),
        file = guest + '.sqlite';
      fs.writeFileSync(guest, JSON.stringify(sample));
      const command = [helper, '--ticket', guest, '--db', file];
      for (let i = 0; i < 3; i++)
        execFileSync(process.execPath, [...command, '--step'], { stdio: 'ignore' });
      const out = JSON.parse(
        execFileSync(process.execPath, command, { stdio: ['ignore', 'pipe', 'ignore'] }),
      );
      assert.deepEqual(
        out.slips.map((x) => x.guest),
        ['Aoi'],
      );
      assert.equal(out.replies[0].slip, out.slips[0].id);
      await p.locator('[name=seal]').selectOption('trust');
      await has('#score', 'Match guest, show and seats');
      const report = JSON.parse(fs.readFileSync(await dl('#report-save')));
      assert.equal(report.policy.seal, 'exact');
      assert.equal(report.duel.round, 2);
      await hit('#diagram [data-step="2"]');
      await has('.flow-detail', 'original operation key');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await go('field-note-58.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'One seat');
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
          path.join(__dirname, 'starlit.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' reopened the actual rehearsal ledger after two different lost replies, graded seven shifts, beat both Echo Moth curtains, inspected the SQLite download, and ran the exported helper on an unseen guest across Node processes.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'starlit-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
