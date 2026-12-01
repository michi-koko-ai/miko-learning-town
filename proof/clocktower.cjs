const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process');
const engine = require('../dist/clocktower-engine.js');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plum-clock-')),
    errors = [],
    report = [];
  const browser = await chromium.launch(),
    log = (text) => {
      report.push('PASS ' + text);
      console.log(report.at(-1));
    };
  try {
    for (const phone of [false, true]) {
      const size = phone ? { width: 390, height: 844 } : { width: 1240, height: 850 };
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        isMobile: phone,
        deviceScaleFactor: 1,
        ...(!phone && !live ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(14000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
      const go = (u) => p.goto(new URL(u, base).href);
      const see = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const tap = async (q) => {
        if (phone) await p.locator(q).tap();
        else await p.locator(q).click();
      };
      const act = async (command) => {
        await tap('[data-command="' + command + '"]');
        if (!phone && !live) await p.waitForTimeout(450);
      };
      const snap = async (suffix, q) => {
        if (!live) {
          await p.locator(q).scrollIntoViewIfNeeded();
          await p.screenshot({
            path: path.join(__dirname, 'clocktower-' + (phone ? 'phone-' : '') + suffix + '.png'),
          });
        }
      };
      await go('school.html#unit/route-10');
      await p.getByRole('link', { name: /Race two workers/ }).click();
      await see('.lesson-purpose', 'Recover a worker lease');
      await snap('arrival', '.tower-cover');
      await tap('#climb');
      await act('claim_m');
      await act('claim_k');
      await see('#response', 'already has a live worker');
      await act('tick2');
      await act('renew');
      await see('#lease', 'deadline 5');
      await act('tick3');
      await see('#tick', 'Lease expired');
      await act('renew');
      await see('#response', 'rejected that worker ticket');
      await act('claim_k');
      await see('#lease', 'Koko · seal 2');
      await see('#observed', '0');
      const routes = phone ? ['old', 'fence'] : ['fence', 'old'];
      for (let i = 0; i < routes.length; i++) {
        if (routes[i] === 'fence') {
          await act('fence');
          await p.reload();
          await see('#observed', '2');
          await act('old');
          await see('#response', 'refused the older seal');
          await see('#effects', '0 chimes');
          await snap('race', '.tower-boards');
          await act('new');
          await see('#response', 'One plum chime rang');
        } else {
          await act('old');
          await see('#response', 'One plum chime rang');
          await see('#observed', '1');
          await act('new');
          await see('#response', 'original receipt');
        }
        await see('#effects', 'CHIME-1');
        if (i === 0) {
          await act('rewind');
          await see('#effects', '0 chimes');
          await see('#observed', '0');
          assert.equal(await p.locator('.seal.on').count(), 1);
        }
      }
      assert.equal(await p.locator('.seal.on').count(), 2);
      await act('proceed');
      await act('new');
      await see('#effects', '1 chime');
      await act('changed');
      await see('#response', 'refused the change');
      await act('ack_old');
      await see('#response', 'rejected that worker');
      await act('ack_changed');
      await see('#response', 'no matching receipt');
      await act('ack');
      await see('#room-title', 'badge earned');
      await see('#tick', 'Job acknowledged');
      await see('.won', 'Clock spirit tamed');
      await snap('badge', '#room-title');
      if (phone)
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      const rec = p.waitForEvent('download');
      await act('download');
      const exportData = JSON.parse(fs.readFileSync(await (await rec).path(), 'utf8'));
      const check = engine.replay(exportData.commands);
      assert.equal(check.s.room, 'done');
      assert.deepEqual(check.log, exportData.timelines);
      await p.getByText('Walk through the runtime flow').click();
      await tap('#tower-flow [data-step="1"]');
      await see('.flow-detail', 'seals it has received');
      const file = p.waitForEvent('download');
      await tap('[download]');
      assert.equal(
        fs.readFileSync(await (await file).path(), 'utf8'),
        fs.readFileSync(path.join(__dirname, '../examples/clocktower_runtime.py'), 'utf8'),
      );
      await act('restart');
      assert.equal(
        await p.evaluate(() => JSON.parse(localStorage.getItem('miko-clocktower-v1/stamp/bell'))),
        true,
      );
      await go('field-note-47.html');
      await tap('[data-step="2"]');
      await see('.flow-detail', 'CHIME-1');
      await go('walk.html#at/' + encodeURIComponent('clocktower.html#bell'));
      await see('body', 'Plum Bell Clocktower');
      const video = p.video();
      await ctx.close();
      if (!phone && !live)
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
          path.join(__dirname, 'clocktower.mp4'),
        ]);
      log(
        (phone ? 'Touch' : 'Desktop') +
          ' renewed and expired the lease, delivered both races, reloaded the saved clock, recovered one bell receipt and kept the timekeeper badge.',
      );
    }
    assert.deepEqual(errors, []);
    log(
      'Verified the recorded SQLite outcomes, two exported race timelines, Python file, worked diagram, field letter and town address with no first-party browser errors.',
    );
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'clocktower-verification.txt'),
        report.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
