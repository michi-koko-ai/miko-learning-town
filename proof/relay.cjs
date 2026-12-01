const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'orchard-relay-')),
    browser = await chromium.launch(),
    errors = [],
    notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone,
        ctx = await browser.newContext({
          viewport: phone ? { width: 390, height: 844 } : { width: 1220, height: 850 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: 'reduce',
          ...(record ? { recordVideo: { dir: tmp, size: { width: 1000, height: 700 } } } : {}),
        });
      const p = await ctx.newPage();
      p.setDefaultTimeout(9000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (x) => p.goto(new URL(x, base).href),
        has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = async (q) => {
        if (phone) await p.locator(q).first().tap();
        else await p.locator(q).first().click();
        if (record) await p.waitForTimeout(240);
      };
      const snap = async (n) => {
        if (record) await p.waitForTimeout(1200);
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'relay-' + (phone ? 'phone-' : '') + n + '.png'),
          });
      };
      const grab = async (sel) => {
        const next = p.waitForEvent('download');
        await hit(sel);
        return (await next).path();
      };
      await go('school.html#tier/2');
      await p.getByRole('link', { name: 'Captain the Swarm Orchard Relay' }).click();
      await has('.lesson-purpose', 'Compare a workflow');
      await hit('#step');
      await has('#mail', 'harvest-1-workflow/2');
      await hit('[data-lane=Pear]');
      await has('#hint', 'another lane');
      await p.locator('.race').scrollIntoViewIfNeeded();
      await snap('gate');
      await hit('[data-lane=Plum]');
      await has('#hint', 'Plum basket');
      await p.reload();
      await has('#mail', 'harvest-1-workflow/1');
      await hit('[data-lane=Pear]');
      await has('#move', 'returned');
      const winners = ['workflow', 'solo', 'team', 'solo', 'none'],
        times = [2, 12, 11, 9, 15],
        reasons = ['posted', 'dependent', 'overlap', 'batch', 'capacity'];
      for (let i = 0; i < 5; i++) {
        await p.locator('#job').selectOption(String(i));
        await hit('#race-all');
        await p.locator('#crew').selectOption(winners[i] === 'none' ? 'solo' : winners[i]);
        await has('#timeline', String(times[i]) + ' simulated ticks');
        await p.locator('[name=pick]').selectOption(winners[i]);
        await p.locator('[name=ticks]').fill(String(times[i]));
        await p.locator('[name=reason]').selectOption(reasons[i]);
        if (i === 2) {
          await p.locator('[name=pick]').selectOption('solo');
          await hit('#defend button');
          await has('#verdict', 'qualifying design');
          await p.locator('[name=pick]').selectOption('team');
          await p.locator('#timeline').scrollIntoViewIfNeeded();
          await hit('#timeline .span[aria-label*="Pear gate"]');
          await has('#span-note', 'Pear gate');
          await snap('ribbon');
        }
        await hit('#defend button');
        await has('#verdict', 'Pinned');
      }
      await hit('[data-boss=start]');
      await hit('[data-boss=lane][data-name=Pear]');
      await has('#challenge-note', 'Match the incoming ID');
      await hit('[data-boss=lane][data-name=Yuzu]');
      await has('#challenge', '3 unanswered');
      await p.reload();
      await hit('[data-boss=wake]');
      await hit('[data-boss=lane][data-name=Yuzu]');
      await has('#challenge-note', 'already been filed');
      await hit('[data-boss=duplicate]');
      await has('#challenge-note', 'Three original requests');
      await p.locator('#finals').scrollIntoViewIfNeeded();
      await snap('satchel');
      await hit('[data-boss=lane][data-name=Plum]');
      await has('#challenge', 'Harvest Captain’s Bell earned');
      assert.equal(
        await p.evaluate(() => localStorage.getItem('miko-orchard-relay-v1/stamp/race')),
        'true',
      );
      const report = JSON.parse(fs.readFileSync(await grab('#report')));
      assert.equal(report.recommendation.crew, 'none');
      assert.equal(report.recovery.state.calls, 12);
      assert.deepEqual(
        report.runs.map((x) => x.score.ticks),
        [4, 15, 17],
      );
      const helper = await grab('#helper'),
        db = path.join(tmp, 'relay-' + phone + '.json'),
        args = [helper, '--case', '3', '--crew', 'team', '--checkpoint', db];
      for (let n = 0; n < 2; n++) execFileSync(process.execPath, [...args, '--step']);
      assert.equal(JSON.parse(fs.readFileSync(db)).state.pending.length, 3);
      const out = JSON.parse(execFileSync(process.execPath, args));
      assert.equal(out.score.pass, true);
      assert.equal(out.reads, 12);
      assert.equal(out.score.ticks, 11);
      await hit('#flow [data-step="3"]');
      await has('.flow-detail', 'nine ticks');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await go('orchard.html');
      await p.getByRole('link', { name: 'Race three crews' }).click();
      await has('#pins', '✦ The posted seals');
      await go('field-note-59.html');
      await hit('town-flow [data-step="2"]');
      await has('.flow-detail', 'eleven ticks');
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
          path.join(__dirname, 'relay.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' sorted reversed replies in the orchard, defended five contracts with fifteen comparable runs, recovered the mixed satchel after reload, rejected an echo, retained the bell and resumed the downloaded runner across three processes.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'relay-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
