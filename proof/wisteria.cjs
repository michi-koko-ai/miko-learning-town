const { chromium } = require('playwright');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const E = require('../examples/wisteria-engine.cjs'),
  { exam, practice } = require('../src/wisteria/tickets.json');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wisteria-')),
    browser = await chromium.launch(),
    errors = [],
    notes = [];
  const recipe = {
    menu: true,
    stock: true,
    hold: false,
    checkEvidence: true,
    keepNotebook: true,
    limit: 4,
  };
  try {
    for (const phone of [false, true]) {
      const film = !live && !phone;
      const ctx = await browser.newContext({
        viewport: phone ? { width: 390, height: 844 } : { width: 1240, height: 850 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir, size: { width: 1000, height: 686 } } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(10000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (x) => p.goto(new URL(x, base).href),
        has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = async (q) => {
        const b = p.locator(q).first();
        if (phone) await b.tap();
        else await b.click();
        if (film) await p.waitForTimeout(180);
      };
      const move = (a) => hit('[data-practice="' + a + '"]'),
        select = (key, v) => p.locator('[name="' + key + '"]').selectOption(v);
      const snap = async (n) => {
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'wisteria-' + (phone ? 'phone-' : '') + n + '.png'),
          });
      };
      const grab = async (id) => {
        const next = p.waitForEvent('download');
        await hit('#' + id);
        return (await next).path();
      };
      await go('school.html#tier/0');
      await p.getByRole('link', { name: /Build the Wisteria Café helper/ }).click();
      await has('h1', 'Wisteria Café Apprenticeship');
      await has('.lesson-purpose', 'Build and test');
      await p.locator('.w-bench').scrollIntoViewIfNeeded();
      await snap('window');
      if (!phone) {
        await p.locator('[data-practice=step]').focus();
        await p.keyboard.press('Enter');
      } else await move('step');
      await has('#tray-board', 'Count unknown');
      await move('run');
      await has('#practice-result', 'ended blocked');
      await hit('#submit');
      await has('#test-status', 'Submission 1');
      assert.ok((await p.locator('.w-pass').count()) < 6);
      await hit('[name=stock]');
      await select('limit', '4');
      await select('checkEvidence', 'yes');
      await select('keepNotebook', 'yes');
      await has('#test-status', 'counter settings have changed');
      await p.locator('#ticket').selectOption('Busy rehearsal');
      await hit('#interrupt');
      await move('run');
      await has('#practice-result', 'Worker paused');
      await has('#tray-board', '0 observed');
      await p.reload();
      await has('#practice-result', 'Worker paused');
      await move('resume');
      await move('run');
      await has('#practice-result', 'Guest served · Rice leaf');
      await has('.recommended', 'Rice leaf');
      await hit('#practice-trace summary');
      await has('#trace', 'Restored the ticket');
      await snap('notebook');
      await hit('[name=hold]');
      await hit('#submit');
      await has('#test-status', '5 / 6');
      await hit('.w-report:has-text("One curious paw") summary');
      await has('#test-results', 'held an item on a read-only ticket');
      await hit('[name=hold]');
      await hit('#submit');
      await has('#test-status', '6 / 6');
      assert.equal(await p.locator('.w-pass').count(), 6);
      const events = E.run(
        exam.find((t) => t.interruptAfter),
        recipe,
      ).trace;
      const rows = p.locator('[data-label]');
      assert.equal(await rows.count(), 6);
      for (let i = 0; i < 6; i++) await rows.nth(i).selectOption('Model');
      await hit('#grade-labels');
      await has('#label-status', 'Revisit events');
      const labels = await p.locator('.w-match span').allTextContents();
      for (const [i, text] of labels.entries())
        await rows.nth(i).selectOption(events.find((e) => e.text === text).role);
      await hit('#grade-labels');
      await has('.w-earned', 'apron earned');
      await p.reload();
      await has('.w-earned', 'apron earned');
      await p.locator('.w-earned').scrollIntoViewIfNeeded();
      await snap('apron');
      const ledger = JSON.parse(fs.readFileSync(await grab('download-report')));
      assert.deepEqual(ledger.program, recipe);
      assert.ok(ledger.annotated);
      assert.equal(ledger.cases.length, 6);
      for (const [i, entry] of ledger.cases.entries()) {
        const r = E.run(exam[i], recipe);
        assert.equal(entry.answer, r.answer);
        assert.equal(entry.holds, 0);
        assert.deepEqual(entry.toolCalls, r.calls);
        assert.deepEqual(entry.trace, r.trace);
        assert.ok(entry.pass);
      }
      const helper = path.join(dir, phone ? 'touch.cjs' : 'desktop.cjs');
      fs.copyFileSync(await grab('download-helper'), helper);
      const custom = path.join(dir, 'new-ticket.json'),
        newTicket = {
          id: 'New guest',
          guest: 'Mori',
          shape: 'leaf',
          trays: [
            { name: 'Cedar biscuit', shape: 'leaf', count: 0 },
            { name: 'Ume biscuit', shape: 'leaf', count: 2 },
          ],
        };
      fs.writeFileSync(custom, JSON.stringify(newTicket));
      const run = (args) =>
        JSON.parse(execFileSync(process.execPath, [helper, ...args], { encoding: 'utf8' }));
      const builtin = run([]);
      assert.equal(builtin.answer, 'Rice leaf');
      assert.deepEqual(builtin.program, recipe);
      assert.ok(builtin.grade.pass);
      const result = run([custom]);
      assert.equal(result.answer, 'Ume biscuit');
      assert.ok(result.grade.pass);
      assert.deepEqual(result.trace, E.run(newTicket, recipe).trace);
      fs.writeFileSync(custom, '{}');
      const invalid = spawnSync(process.execPath, [helper, custom], { encoding: 'utf8' });
      assert.equal(invalid.status, 1);
      assert.match(invalid.stderr, /ticket needs/);
      await select('limit', '2');
      await has('#test-status', 'changed');
      assert.equal(await p.locator('.w-earned').count(), 0);
      const prior = JSON.parse(fs.readFileSync(await grab('download-report')));
      assert.equal(prior.program.limit, 4);
      await hit('#w-flow [data-step="2"]');
      await has('#w-flow .flow-detail', 'restores the menu');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await go('school.html#tier/0');
      await has('.tierhead a', '✓ Build the Wisteria');
      await go('field-note-56.html');
      await hit('[data-step="3"]');
      await has('.flow-detail', 'Cocoa moon');
      await go('walk.html#at/' + encodeURIComponent('wisteria.html#window'));
      await has('#door-name', 'Wisteria Café');
      const video = p.video();
      await ctx.close();
      if (film)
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
          path.join(__dirname, 'wisteria.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' repaired a blocked helper, resumed an observed empty tray, caught an unauthorized hold, served six tickets, annotated the actual recovered run, and executed the downloaded Node helper on an unseen guest. The frozen report survived later edits.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'wisteria-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
