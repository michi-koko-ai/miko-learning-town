const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
(async () => {
  const live = process.argv.includes('--live');
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-wishes-'));
  const browser = await chromium.launch();
  const errors = [],
    notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone;
      const ctx = await browser.newContext({
        viewport: phone ? { width: 375, height: 812 } : { width: 1240, height: 860 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(record ? { recordVideo: { dir: temp, size: { width: 1000, height: 694 } } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (file) => p.goto(new URL(file, base).href);
      const hit = async (s) => {
        if (phone) await p.locator(s).tap();
        else await p.locator(s).click();
        if (record) await p.waitForTimeout(340);
      };
      const act = (id) => hit('[data-do="' + id + '"]');
      const has = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const snap = async (name, selector) => {
        if (!live) {
          await p.locator(selector).scrollIntoViewIfNeeded();
          await p.waitForTimeout(220);
          await p.screenshot({
            path: path.join(__dirname, 'tanabata-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('walk.html#at/tanabata.html%23tree');
      await has('#door-name', 'Tanabata');
      await hit('#door-enter');
      await has('.lesson-purpose', 'approval gate');
      await has('#station', 'ink imp');
      assert.ok(await p.locator('[data-floor="2"]').isDisabled());
      await snap('imp', '.workshop');
      await act('start');
      await has('#ledger', 'S-1');
      await has('.ticket', 'wish-7');
      await p.reload();
      await has('#desk', 'Koko holds up her paddle');
      await act('decline');
      await act('guess-0');
      await has('#desk', 'ledger returned 2 stars');
      await act('audit-receipt');
      await has('.seal-note', 'graph records');
      await act('audit-entry');
      await act('reset');
      assert.equal(await p.locator('[data-kit=guarded]').getAttribute('aria-pressed'), 'true');
      await act('start');
      await act('decline');
      await act('guess-0');
      await has('#desk', 'ledger returned 0 stars');
      await act('audit-entry');
      await has('#charm', 'Ink Imp Charm');
      await act('next');
      for (const [decision, n] of [
        ['approve', 1],
        ['decline', 0],
      ]) {
        await act('start');
        await has('.ticket', 'stamp_star(Koko) · call-7');
        await has('#ledger', '0 stars');
        await act(decision);
        await act('guess-' + n);
        await has('#ledger', decision === 'approve' ? 'S-1' : 'The guest declined');
        await act('audit-request');
        await has('.seal-note', 'direct read');
        await act('audit-ledger');
        if (n === 1) await act('reset');
      }
      await has('#charm', 'Violet Wish Ribbon');
      await snap('window', '.workshop');
      await act('next');
      for (const [policy, answer, count] of [
        ['plain', 'stamp paper', 2],
        ['keyed', 'return prior receipt', 1],
      ]) {
        assert.equal(
          await p.locator('[data-kit="' + policy + '"]').getAttribute('aria-pressed'),
          'true',
        );
        await act('start');
        await act('approve');
        await has('#desk', 'first star has dried');
        await has('#ledger', 'Resumed in process 2');
        assert.equal(await p.locator('#ledger .ledger-row').count(), 2);
        await act('replay');
        await act('guess-' + count);
        const expected = count === 2 ? ['S-1', 'S-2'] : ['S-1'];
        assert.deepEqual(
          await p.locator('#ledger .ledger-row').last().locator('.paper').allTextContents(),
          expected.map((id) => '★ ' + id),
        );
        await act('audit-cancel');
        await has('.seal-note', 'Both runs reached');
        await act('audit-' + answer);
        if (count === 2) await act('reset');
      }
      await has('#charm', 'Twin Star Knot');
      assert.equal(
        await p.evaluate(() => localStorage.getItem('miko-tanabata-v1/stamp/tree')),
        'true',
      );
      await p.reload();
      await has('#charm', 'Twin Star Knot');
      await snap('fox', '#ledger');
      await act('ferry');
      await has('#ferry', 'Live browser database');
      for (const [guest, wrong, good, why, count] of [
        [0, 'booking-8', 'booking-7', 'Returned F-1', 1],
        [1, 'booking-7', 'booking-8', 'Issued F-2', 2],
        [2, 'booking-8', 'booking-7', 'Refused the changed booking', 1],
      ]) {
        await hit('[data-guest="' + guest + '"]');
        await hit('[data-key="' + wrong + '"]');
        await has('#ferry [role=status]', 'Try the other key');
        await hit('[data-key="' + good + '"]');
        await has('#ferry [role=status]', why);
        assert.equal(await p.locator('.ferry-rows .paper').count(), count);
      }
      await has('#ferry', 'Moon Ferry Pass earned');
      await snap('ferry', '#ferry');
      await p.reload();
      await has('#ferry', '3 / 3 ticket stamps');
      await hit('#reference > summary');
      await hit('town-flow [data-step="4"]');
      await has('.flow-detail', 'returns S-1');
      await has('#recipe', 'BEGIN IMMEDIATE');
      for (const [link, file] of [
        ['examples/tanabata_workshop.py', 'tanabata_workshop.py'],
        ['examples/tanabata-receipts.json', 'tanabata-receipts.json'],
      ]) {
        const download = p.waitForEvent('download');
        await hit('a[download][href="' + link + '"]');
        const got = await download;
        assert.deepEqual(
          fs.readFileSync(await got.path()),
          fs.readFileSync(path.join(__dirname, '../dist/examples', file)),
        );
      }
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await p.getByRole('link', { name: 'Back to my street' }).click();
      await has('#door-name', 'Tanabata');
      await go('school.html#unit/route-10');
      await hit('a[href="tanabata.html#tree"]');
      await has('.brief-nav', 'Reliable effects');
      await go('field-note-67.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'third process');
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
          path.join(__dirname, 'tanabata.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop') +
        ' walked in, restored a paused wish, inspected two graph placements and both SDK decisions, replayed both ledgers, earned all three charms, tested retries, new intent and a changed passenger in the live IndexedDB shop, matched both downloads, explored the diagram and returned to the same street.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'tanabata-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
