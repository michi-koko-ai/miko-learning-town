(async function () {
  const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('node:fs'),
    os = require('node:os'),
    path = require('node:path'),
    { execFileSync } = require('node:child_process');
  const film = process.argv.includes('--film'),
    live = process.argv.includes('--live'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lighthouse-proof-')),
    browser = await chromium.launch(),
    lines = [],
    errors = [];
  const record = (t) => {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    },
    url = (k) => new URL(k, base).href;
  function monitor(p) {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    p.on('requestfailed', (r) => {
      if (r.url().startsWith(base) && !r.failure()?.errorText.includes('ABORTED'))
        errors.push(r.url());
    });
  }
  async function snap(p, n) {
    await p.evaluate(() => {
      scrollTo(0, 0);
      return document.fonts.ready;
    });
    if (film) await p.waitForTimeout(475);
    else if (!live) await p.screenshot({ path: path.join(__dirname, 'lighthouse-' + n + '.png') });
  }
  try {
    const ctx = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: film ? 'no-preference' : 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 720 } } } : {}),
      }),
      p = await ctx.newPage();
    p.setDefaultTimeout(10000);
    monitor(p);
    const go = (k) => p.goto(url(k)),
      op = (page, k, v = '') => page.locator(`[data-op="${k}"][data-v="${v}"]`),
      has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor(),
      msg = (t) => has('#quay-status', t),
      stamp = () => has('.port-stamp', 'stamp earned');
    async function hit(k, v = '') {
      await op(p, k, v).click();
      if (film) await p.waitForTimeout(80);
    }
    async function berth(i) {
      await p.locator(`[data-berth="${i}"]`).click();
      if (film) await p.waitForTimeout(180);
      await hit('open');
    }
    await go('');
    await p.getByRole('link', { name: 'Sail to Long Scroll Lighthouse' }).click();
    await snap(p, 'quay');
    await p.locator('.charts-shelf summary').click();
    assert.equal(await p.locator('.charts-shelf a').count(), 8);
    await p.getByRole('link', { name: /Launch the mailboat/ }).click();
    await hit('pin');
    await msg('Open');
    await berth(0);
    await hit('pin');
    await hit('color', 'ivory');
    await hit('deliver');
    await msg('color matches');
    await p.locator('[data-berth="0"]').focus();
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowRight');
    await hit('open');
    await has('.opened-slip', 'Thistle · lens → ivory');
    await hit('pin');
    await p.reload();
    await has('.clip-line', 'S3199');
    await snap(p, 'mail');
    await hit('deliver');
    for (const value of [1, 4, 7]) {
      await hit('move', value);
      await hit('sweep');
    }
    await hit('control', 'oracle');
    await hit('control', 'closed');
    await stamp();
    await has('.trial-board>div', 'Buoy 5');
    assert.ok(
      (await p.locator('.trial-board>div').filter({ hasText: 'Buoy 5' }).innerText()).includes(
        '0/30',
      ),
    );
    record(
      'Sailed by click and arrow keys, recovered a clipped stamp after reload, rejected a correct color with the wrong citation and ran 150 paired position/control crossings.',
    );
    await p.getByRole('link', { name: /Sail to Koko/ }).click();
    await hit('hard', 2);
    await hit('launch');
    await msg('zero former');
    await hit('hard', 0);
    for (const n of [5, 9, 17]) {
      await hit('length', n);
      await hit('launch');
    }
    await hit('length', 17);
    await hit('launch');
    await msg('nine slips');
    await hit('length', 9);
    await hit('launch');
    await hit('hard', 2);
    await hit('launch');
    await has('.manifest', 'Verified order');
    await snap(p, 'fog');
    await hit('reader', 'dated');
    await hit('launch');
    await hit('chart', 32);
    await msg('16K');
    await snap(p, 'ruler');
    await hit('chart', 16);
    await stamp();
    await has('.trial-board>div', 'Decoys 2 · dated');
    record(
      'Separated three length fleets from three fixed-length decoy fleets, inspected the stale citation, recovered with the date-aware reader and read the historical 16K threshold from Table 3.',
    );
    await p.getByRole('link', { name: /Sail to The three/ }).click();
    await hit('value', 'Locker-2');
    await hit('send');
    await msg('evidence set needs work');
    await berth(1);
    await hit('tie');
    await hit('send');
    for (const i of [7, 4]) {
      await berth(i);
      await hit('tie');
    }
    await hit('value', 'star');
    await hit('value', 'sun');
    await hit('send');
    for (const i of [1, 6, 5]) {
      await berth(i);
      await hit('tie');
    }
    await hit('value', 'ivory');
    await snap(p, 'relay');
    await hit('send');
    await stamp();
    record(
      'Answered three questions on one frozen log. A value without its source failed. The two flags were accepted in reverse source order and all three route edges were required for the lamp.',
    );
    await hit('charter');
    await hit('index', 'dock');
    await hit('goto', 1);
    await hit('open');
    await has('.opened-slip', 'former');
    await hit('goto', 3);
    await hit('open');
    await hit('tie');
    await hit('index', 'next');
    await hit('goto', 0);
    await hit('open');
    await hit('tie');
    await p.reload();
    await hit('index', 'next');
    await hit('goto', 4);
    await hit('open');
    await hit('tie');
    await hit('value', 'lilac');
    await snap(p, 'charter');
    await hit('send');
    await has('.fare', '7 bells');
    await hit('charter');
    await has('.charter-desk', 'charter 2');
    await hit('return');
    await stamp();
    record(
      'Resumed a fresh charter, followed three directory lookups through four opened scrolls, rejected a former assignment and delivered lilac for seven bells. A second charter opened with a fresh seed.',
    );
    await p.getByRole('link', { name: /Sail to Message/ }).click();
    await hit('cross');
    await hit('cross');
    await hit('cross');
    await msg('0/3');
    for (const i of [1, 6, 5]) {
      await berth(i);
      await hit('tuck');
    }
    await berth(0);
    await hit('tuck');
    await msg('Three scrolls fill');
    await hit('cross');
    await p.reload();
    await hit('cross');
    await has('.bottle-result', 'reader stopped');
    await hit('cause', 'raw');
    await msg('Compare');
    await hit('cause', 'labels');
    await hit('cause', 'bottle-1');
    await stamp();
    const last = p.locator('.bottle-result').last();
    await last.locator('summary').click();
    await has('.bottle-result:last-of-type', 'Locker-2');
    await snap(p, 'bottle');
    const pending = p.waitForEvent('download');
    await hit('download');
    const book = JSON.parse(fs.readFileSync(await (await pending).path(), 'utf8'));
    assert.equal(book.format, 'miko-lighthouse/1');
    assert.equal(book.raw.length, 9);
    assert.equal(book.positionFleets.length, 5);
    assert.equal(book.fogFleets.length, 6);
    assert.deepEqual(
      book.experiments.map((r) => [r.retained.length, r.got.evidence.length, r.cause]),
      [
        [3, 3, 'delivered'],
        [2, 1, 'missing evidence'],
        [3, 3, 'delivered'],
        [3, 1, 'reader stopped'],
      ],
    );
    assert.equal(book.repairTrials[0].retained.length, 0);
    assert.deepEqual(book.experiments[2].visible, book.experiments[3].visible);
    record(
      'Repaired a three-slip context, compared the same bottle under two hop budgets, identified two distinct failure causes and exported exact visible inputs and 330 local fleet receipts.',
    );
    await go('journey.html#course-keeperlight');
    await has('.project-card .mini', '4 / 6');
    await p.locator('.course-stops a[href*="lighthouse.html"]').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('tram.html#ride/library');
    const doors = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="lighthouse.html"]') });
    if (!(await doors.evaluate((e) => e.open))) await doors.locator('summary').click();
    await doors.locator('a[href$="#fog"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await go('field-note-25.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has('.flow-detail', 'Locker-2');
    await go('journey.html');
    assert.equal(
      new Set(await p.locator('#games li a').evaluateAll((es) => es.map((e) => e.href))).size,
      121,
    );
    await go('journey.html#courses');
    assert.equal(await p.locator('.course-list a').count(), 12);
    await go('letters.html');
    assert.equal(await p.locator('li a[href^="field-note-"]').count(), 25);
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    monitor(m);
    for (const k of ['', 'fog', 'relay', 'bottle', 'beam']) {
      await m.goto(url('lighthouse.html#' + k));
      await m.locator(k ? '.stage-work' : '.port-sign').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        k + ' overflow',
      );
    }
    await m.locator('[data-berth="4"]').tap();
    await op(m, 'open').tap();
    await m.locator('.opened-slip').filter({ hasText: 'Thistle · lens → ivory' }).waitFor();
    await op(m, 'pin').tap();
    await snap(m, 'mobile');
    await phone.close();
    assert.deepEqual(errors, []);
    record(
      'Counted 121 distinct destinations, 12 courses and 25 letters. Course and tram return trips, letter diagram, five mobile layouts and touch sailing worked without first-party or browser errors.',
    );
    const video = p.video();
    await ctx.close();
    if (film)
      execFileSync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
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
        path.join(__dirname, 'lighthouse.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(
        path.join(__dirname, 'lighthouse-verification.txt'),
        lines.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
