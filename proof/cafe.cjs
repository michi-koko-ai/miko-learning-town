const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
  live = process.argv.includes('--live'),
  film = process.argv.includes('--film');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cafe-proof-')),
    browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: 'reduce',
      ...(film ? { recordVideo: { dir, size: { width: 1024, height: 720 } } } : {}),
    });
    const p = await ctx.newPage(),
      lines = [],
      errors = [];
    p.setDefaultTimeout(10000);
    function watch(pg) {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
    }
    watch(p);
    const go = (u) => p.goto(new URL(u, base).href);
    const ctrl = (pg, op, v = '') => pg.locator('[data-do="' + op + '"][data-value="' + v + '"]');
    const click = async (op, v = '') => {
      await ctrl(p, op, v).click();
      if (film) await p.waitForTimeout(210);
    };
    const has = (pg, sel, t) => pg.locator(sel).filter({ hasText: t }).first().waitFor();
    const status = (t) => has(p, '.barista', t);
    function pass(t) {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    }
    async function snap(pg, id) {
      await pg.evaluate(() => {
        scrollTo(0, 0);
        return document.fonts.ready;
      });
      if (film) await pg.waitForTimeout(700);
      if (!film && !live)
        await pg.screenshot({ path: path.join(__dirname, 'cafe-' + id + '.png') });
    }
    await go('tram.html#ride/plaza');
    const directory = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="cafe.html"]') });
    if (!(await directory.evaluate((el) => el.open))) await directory.locator('summary').click();
    await directory.locator('[href$="#press"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await has(p, '#arrivals', 'Mochi Cache Café');
    await go('playhouse.html#bakery');
    await p.getByRole('link', { name: 'Visit Mochi Cache Café', exact: true }).click();
    await snap(p, 'home');
    await p.getByRole('link', { name: 'Take the first order' }).click();
    const sources = p.locator('.cafe-journal details').filter({ hasText: 'Read the sources' });
    await sources.locator('summary').click();
    assert.equal(await sources.locator('a').count(), 11);
    assert.match(
      await sources.getByText('ACM SIGOPS', { exact: false }).getAttribute('href'),
      /youtube/,
    );
    assert.match(
      await sources.getByText('Anthropic on X', { exact: false }).getAttribute('href'),
      /1823751314444021899/,
    );
    await sources.locator('summary').click();
    await click('press');
    await status('Move it behind');
    await click('card', 'guest');
    await p.reload();
    assert.equal(await ctrl(p, 'card', 'guest').getAttribute('aria-pressed'), 'true');
    await click('card', 'menu');
    await has(p, '.punch-tape', '20 / 32');
    assert.equal(await p.locator('.recipe-block.reused').count(), 3);
    await snap(p, 'press');
    await click('press');
    await click('clock', 'ticket');
    await click('press');
    await status('First run');
    await click('clock', 'header');
    await click('press');
    await status('first block changed');
    await has(p, '.punch-tape', '32 / 32');
    await click('clock', 'ticket');
    await click('press');
    await click('clip', 'one');
    await click('press');
    await status('separate trust');
    await click('clip', 'separate');
    await click('press');
    await has(p, '.cafe-order', 'Apron pin earned');
    await p.locator('.cafe-next a').click();
    pass(
      'Swapped real prompt fields across both orders, resumed a half-swap after reload, measured twelve reused tokens, reproduced the changing-header miss and served the private kitchens separately.',
    );
    await click('bead', 'Miko/serves');
    await click('plant');
    await status('longest matching');
    await click('bead', 'Miko/serves/tea');
    await click('plant', '');
    await click('bead', 'Miko/serves');
    await click('plant');
    await has(p, '.punch-tape', '9 token entries');
    await click('bead', 'Miko/serves/tea');
    await status('one token');
    await click('bead', 'Miko');
    await click('bead', 'Miko/serves');
    await p.reload();
    await has(p, '.garden-count', '2 tokens');
    await click('rewind');
    await click('bead', 'Miko/serves');
    await click('bead', 'Miko/serves/tea');
    await click('bead', 'Miko/serves/tea/peach');
    await snap(p, 'garden');
    await click('plant');
    await has(p, '.punch-tape', '10 token entries');
    await click('leaf', '2');
    await click('prune');
    await status('pinned');
    await click('leaf', '1');
    await click('prune');
    await status('last-touch');
    await click('leaf', '0');
    await click('prune');
    await has(p, '.punch-tape', '8 token entries');
    await p.locator('.cafe-next a').click();
    pass(
      'Split compressed edges, walked the four-token exact prefix in order, rejected a pinned victim, and pruned one cold leaf while retaining the prefixes of the three surviving recipes.',
    );
    for (const choice of ['copy', 'copy']) await click('fork', choice);
    await click('batch');
    await has(p, '.page-result', '9 physical pages');
    await click('batch');
    await status('Extra prompt copies');
    await click('resetfork');
    await click('fork', 'share');
    await click('fork', 'share');
    await click('batch');
    await has(p, '.page-result', '5 physical pages · 3 unused');
    await p.getByRole('button', { name: 'Pick physical tray P0', exact: true }).click();
    await has(p, '.rack-readout', 'Michi + Koko + Pip');
    const pin = p.locator('.rack-pins [data-page="0"]');
    const before = await pin.getAttribute('style');
    await p.locator('[data-turn]').click();
    assert.notEqual(await pin.getAttribute('style'), before);
    await click('batch');
    await p.getByRole('button', { name: 'Pick physical tray P0', exact: true }).click();
    await status('P0 is full');
    const tailPin = p.locator('.rack-pins [data-page="1"]');
    await tailPin.scrollIntoViewIfNeeded();
    const p1 = await tailPin.evaluate((el) => el.getBoundingClientRect().toJSON());
    // Click a bun on the actual canvas above its page label.
    await p.mouse.click(p1.x + p1.width / 2, p1.y - 7);
    await has(p, '.page-tables', 'L1 → P2');
    await has(p, '.physical-pages', 'mint');
    await has(p, '.physical-pages', 'plum');
    await snap(p, 'pages');
    await click('page-done');
    await click('dispatch', 'other');
    await status('faster finish');
    await click('dispatch', 'warm');
    await p.locator('#queue').fill('17');
    await click('dispatch', 'tie');
    await status('crossover');
    await p.locator('#queue').fill('18');
    await has(p, '.serving-window:first-child', '32 ms');
    await click('dispatch', 'tie');
    await snap(p, 'windows');
    await click('dispatch', 'other');
    await click('dispatch', 'warm');
    await status('Inspect the worker');
    await click('inspect');
    await has(p, '.serving-window:first-child', '38 ms');
    await click('dispatch', 'other');
    await p.reload();
    await has(p, '.cafe-order', 'Apron pin earned');
    const pending = p.waitForEvent('download');
    await click('export');
    const d = await pending;
    assert.equal(d.suggestedFilename(), 'mochi-cache-shift.json');
    const file = path.join(dir, d.suggestedFilename());
    await d.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file));
    assert.equal(data.full.pages.length, 5);
    assert.deepEqual(data.partial.tables, { Michi: [0, 1], Koko: [0, 2] });
    assert.deepEqual(
      data.deliveries.map((x) => [x.warm.total, x.other.total, x.choice]),
      [
        [28, 32, 'warm'],
        [32, 32, 'tie'],
        [39, 32, 'other'],
        [38, 32, 'other'],
      ],
    );
    pass(
      'Compared nine copied pages with five shared pages. Rotated the Three.js rack and picked a mochi on its canvas to split only the shared tail. All four window receipts matched the downloaded ledger, including the exact 18 ms tie and an evicted prefix.',
    );
    await go('journey.html#course-cache');
    await has(p, '.project-card .mini', '3 / 6');
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await go('journey.html#serving');
    await p.locator('#query').fill('Mochi Cache Café');
    await has(p, '#total', '3 of ');
    for (const shift of ['press','garden','windows']) await has(p, '#games a[href="cafe.html#'+shift+'"] strong', '★');
    assert.equal(await p.locator('#games a[href="cafe.html#shelf"] strong').textContent(), 'The Two-Clip Tea Rail');
    await go('field-note-19.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', 'seven milliseconds faster');
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const m = await phone.newPage();
    watch(m);
    await m.goto(new URL('cafe.html', base).href);
    await m.getByRole('link', { name: 'Take the first order' }).tap();
    await ctrl(m, 'card', 'guest').tap();
    await ctrl(m, 'card', 'menu').tap();
    await ctrl(m, 'press').tap();
    await has(m, '.cafe-order', 'Keep the time');
    for (const id of ['press', 'garden', 'windows']) {
      await m.goto(new URL('cafe.html#' + id, base).href);
      await m.locator('#bench').waitFor();
      assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), id);
    }
    await ctrl(m, 'fork', 'share').tap();
    await ctrl(m, 'fork', 'share').tap();
    await ctrl(m, 'batch').tap();
    await has(m, '.page-result', '5 physical pages');
    await m.getByRole('button', { name: 'Pick physical tray P0', exact: true }).tap();
    await has(m, '.rack-readout', 'Michi + Koko + Pip');
    await snap(m, 'mobile');
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'Verified the public navigation paths, course badges, interactive field letter, phone touch input and viewport width. No uncaught exceptions or failed first-party responses.',
    );
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'cafe-verification.txt'), lines.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
