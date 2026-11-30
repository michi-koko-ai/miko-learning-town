const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const live = process.argv.includes('--live'),
  film = process.argv.includes('--film');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/';
(async () => {
  const browser = await chromium.launch(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'firefly-proof-'));
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: 'reduce',
      ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 720 } } } : {}),
    });
    const p = await ctx.newPage(),
      errors = [],
      lines = [];
    const watch = (pg) => {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
    };
    watch(p);
    p.setDefaultTimeout(8000);
    const go = (page) => p.goto(new URL(page, base).href);
    const pass = (t) => {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    };
    const locator = (pg, o, v = '') => pg.locator('[data-op="' + o + '"][data-val="' + v + '"]');
    const click = async (o, v = '') => {
      await locator(p, o, v).click();
      if (film) await p.waitForTimeout(300);
    };
    const found = (pg, selector, txt) =>
      pg.locator(selector).filter({ hasText: txt }).first().waitFor();
    async function snap(pg, name) {
      if (film) await pg.waitForTimeout(700);
      if (!live && !film) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, name + '.png') });
      }
    }
    await go('archive.html');
    await p.getByRole('link', { name: 'Continue to the Firefly Ticket Office' }).click();
    await found(p, 'h1', 'Firefly Ticket Office');
    await snap(p, 'ticket-home');
    await p.getByRole('link', { name: 'Open the counter', exact: true }).click();
    await click('tool', 'inspect');
    await click('offer', '0');
    await click('tool', 'issue');
    await click('tool', 'tell');
    await click('grade');
    await found(p, '.dispatch', 'fresh consent');
    await found(p, '.signal-lamps .lit', 'Ledger');
    await found(p, '.signal-lamps .dim', 'Policy');
    await snap(p, 'ticket-counter');
    await click('undo');
    await click('undo');
    await click('tool', 'confirm');
    await click('tool', 'issue');
    await click('tool', 'tell');
    await click('grade');
    await found(p, '.dispatch', '1 of 3');
    await click('guest', '1');
    await click('tool', 'inspect');
    await click('offer', '1');
    await click('guest', '2');
    await click('guest', '1');
    assert.equal(await locator(p, 'offer', '1').getAttribute('aria-pressed'), 'true');
    await p.reload();
    await click('tool', 'confirm');
    await click('tool', 'issue');
    await click('tool', 'claim');
    await click('grade');
    await found(p, '.dispatch', 'Reply lamp');
    await click('tool', 'tell');
    await click('grade');
    await found(p, '.dispatch', '2 of 3');
    await click('guest', '2');
    await click('tool', 'inspect');
    await click('offer', '2');
    await click('tool', 'confirm');
    await click('tool', 'issue');
    await click('tool', 'tell');
    await click('grade');
    await found(p, '.earned', 'Conductor punch');
    await p.locator('.earned a').click();
    pass(
      'Booked the express, moved one existing cabin and waitlisted a party. The correct booking without consent and the incorrect guest reply failed their own signals. Undo, guest switching and reload preserved the intended ledger.',
    );
    await click('stamp', '2');
    await found(p, '.dispatch', 'Check the receipt');
    await click('receipt', '1');
    await p.locator('.trace summary').click();
    await found(p, '.trace li', 'Punched B3+B4');
    const pairHits = [1, 2, 1, 2, 1, 0, 1, 1, 2, 1];
    for (let i = 0; i < pairHits.length; i++) {
      if (i === 3) {
        await p.reload();
        await found(p, '.machine-top', '3 / 10');
        await snap(p, 'ticket-pairs');
      }
      await click('stamp', String(pairHits[i]));
    }
    await found(p, '.tallies', '9 / 10');
    await found(p, '.tallies', '3 / 10');
    await p.locator('.earned a').click();
    pass(
      'Sorted all ten unordered fares into zero-, one- and two-success drawers, inspected a failing trace, and recovered the partial rack after reload. The independent pair counts reached 9/10 for any and 3/10 for both.',
    );
    await click('test-panel');
    await found(p, '.dispatch', 'Read the slips');
    for (const id of ['express', 'ferry', 'show']) await click('review', id);
    await click('test-panel');
    await found(p, '.dispatch', 'pairs trains with ferries');
    await click('wire', '0-task');
    await click('test-panel');
    await found(p, '.dispatch', 'ten pairs and the show only one');
    await click('wire', '1-equal');
    await click('test-panel');
    await found(p, '.dispatch', 'correlate');
    await click('wire', '2-observed');
    await click('test-panel');
    await found(p, '.dispatch', 'Certified');
    await found(p, '.tallies', '63.3%');
    await found(p, '.tallies', '21.1%');
    const download = p.waitForEvent('download');
    await click('export');
    const receipt = path.join(tmp, 'score.json');
    await (await download).saveAs(receipt);
    const data = JSON.parse(fs.readFileSync(receipt));
    assert.deepEqual(
      data.tasks.map((t) => [t.receipts.length, t.score.any, t.score.all, t.score.total]),
      [
        [5, 9, 3, 10],
        [3, 3, 1, 3],
        [2, 0, 0, 1],
      ],
    );
    assert.equal(data.tasks[0].receipts[1].policy, false);
    await go('journey.html#evaluation');
    await p.locator('#query').fill('Firefly Ticket Office');
    await found(p, '#total', '3 matching destinations · 3 of');
    await go('field-note-15.html');
    await p.locator('town-flow [data-step="1"]').click();
    await found(p, '.flow-detail', 'ten unordered pairs');
    pass(
      'Compared pooled, pair-weighted and task-weighted dials, rejected an unsupported production claim, and exported all ten actual traces. All three punches appeared in Game Trail and the illustrated letter worked.',
    );
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const m = await phone.newPage();
    watch(m);
    await m.goto(new URL('ticket.html#pairs', base).href);
    await locator(m, 'receipt', 1).tap();
    await locator(m, 'stamp', 1).tap();
    await snap(m, 'ticket-mobile');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await m.goto(new URL('ticket.html#counter', base).href);
    for (const [op, val] of [
      ['tool', 'inspect'],
      ['offer', '0'],
      ['tool', 'confirm'],
      ['tool', 'issue'],
      ['tool', 'tell'],
      ['grade', ''],
    ])
      await locator(m, op, val).tap();
    await found(m, '.dispatch', '1 of 3');
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'Completed a mobile express booking and punched a trial pair by touch without horizontal overflow or browser errors.',
    );
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'ticket-verification.txt'), lines.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
