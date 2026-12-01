(async function () {
  const { chromium } = require('playwright'),
    fs = require('node:fs'),
    path = require('node:path'),
    os = require('node:os'),
    assert = require('node:assert/strict'),
    { execFileSync } = require('node:child_process');
  const film = process.argv.includes('--film'),
    live = process.argv.includes('--live'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mill-check-')),
    browser = await chromium.launch(),
    errors = [],
    report = [];
  const record = (t) => {
    report.push('PASS ' + t);
    console.log(report.at(-1));
  };
  function watch(p) {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  const snap = async (p, k) => {
    await p.evaluate(() => {
      scrollTo(0, 0);
      return document.fonts.ready;
    });
    if (film) await p.waitForTimeout(650);
    else if (!live) await p.screenshot({ path: path.join(__dirname, 'mill-' + k + '.png') });
  };
  try {
    const ctx = await browser.newContext({
        viewport: { width: 1220, height: 850 },
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1220, height: 850 } } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    p.setDefaultTimeout(9000);
    const go = (url) => p.goto(new URL(url, base).href),
      act = (k, v) =>
        p.locator('[data-act="' + k + '"]' + (v === undefined ? '' : '[data-val="' + v + '"]')),
      hit = (k, v) => act(k, v).click(),
      msg = (str) => p.getByRole('status').filter({ hasText: str }).first().waitFor(),
      next = (k) => p.locator('.reward-strip a[href="#' + k + '"]').click();
    await go('');
    await p.getByRole('link', { name: 'Turn the wheel at Mosaic Mill' }).click();
    await p.locator('.cover-art img').evaluate((i) => i.decode());
    await snap(p, 'yard');
    await p.locator('.launch').click();
    await hit('sort', 'token');
    await msg('whole job');
    await hit('sort', 'request');
    await hit('sort', 'token');
    await p.reload();
    assert.equal(await p.locator('.slips li').count(), 2);
    await hit('sort', 'token');
    await hit('sort', 'request');
    await next('glaze');
    await hit('bowl', 2);
    await hit('bowl', 0);
    await hit('fire');
    await msg('largest masses');
    await hit('bowl', 2);
    await hit('bowl', 1);
    await hit('fire');
    await msg('3 of the 5');
    await hit('scoop', 1);
    await hit('fire');
    await msg('5.6');
    await hit('bowl', 0);
    await hit('bowl', 2);
    await hit('fire');
    await msg('8.8');
    await snap(p, 'wheel');
    record(
      'Sorted whole requests and token layers, resumed a partial bench, corrected both route choice and weights, and fired 5.6 then 8.8.',
    );
    await next('racks');
    await hit('roll', 1);
    await hit('roll', 8);
    await hit('rackCheck');
    await msg('numbered tiles');
    await hit('skip', 1);
    await hit('skip', 1);
    await hit('rackCheck');
    await hit('roll', 8);
    await hit('skip', -1);
    await hit('skip', -1);
    await hit('rackCheck');
    await msg('longer queue');
    await next('aprons');
    await hit('clip', -5);
    await hit('freeze');
    await msg('overloaded');
    await hit('clip', 5);
    await hit('freeze');
    assert.equal(await act('clip').count(), 0);
    await hit('affinity', 53);
    await hit('apronCheck');
    await msg('shared apron');
    await hit('shared');
    await hit('apronCheck');
    await msg('original affinity');
    await hit('affinity', 48);
    await hit('apronCheck');
    await msg('0.48');
    await next('ferry');
    record(
      'Observed the fixed and dropless batches, locked the trained clips, distinguished selection from raw affinity, and included the shared expert.',
    );
    for (let i = 0; i < 3; i++) await hit('sail');
    await hit('arrival');
    await msg('Add outward');
    for (let i = 0; i < 5; i++) await hit('clock', 1);
    await hit('arrival');
    await msg('Eleven ticks');
    await hit('switch');
    await hit('sail');
    await hit('sail');
    await p.reload();
    assert.equal(await p.locator('.river .on').count(), 2);
    await hit('sail');
    await hit('clock', 1);
    await hit('clock', 1);
    await hit('arrival');
    await msg('Eight ticks');
    await snap(p, 'ferry');
    await hit('openDock');
    await hit('testDock');
    await msg('Too many tiles crossed');
    for (const [order, [a, b]] of [
      [0, [1, 2]],
      [1, [0, 3]],
      [2, [3, 1]],
    ]) {
      await hit('seat', a);
      await hit('seat', b);
      await hit('testDock');
      await msg('Order delivered');
      await p
        .locator('.port-report')
        .filter({ hasText: order === 2 ? '6 ticks' : '4 ticks' })
        .waitFor();
      if (order < 2) await hit('nextDock');
    }
    await p.reload();
    await p.getByText('Three orders delivered.', { exact: false }).waitFor();
    if (!film && !live)
      await p
        .locator('.harbor-master')
        .screenshot({ path: path.join(__dirname, 'mill-dockmaster.png') });
    record(
      'Moved the actual expert benches for three additional orders. All 16 logical routes survived each rearrangement, with optimum times of 4, 4 and 6.',
    );
    await next('studio');
    await hit('brush', 3);
    await hit('paint', 0);
    await p.reload();
    const visit = await p.locator('#visiting').inputValue();
    assert.match(visit, /#panel\/3[0-3]{35}$/);
    assert.equal(new URL(visit).search, '');
    await snap(p, 'studio');
    async function download(pg, k) {
      const wait = pg.waitForEvent('download');
      await pg.locator('[data-act="' + k + '"]').click();
      return await (await wait).path();
    }
    const ledger = await download(p, 'ledger');
    assert.match(
      execFileSync(
        process.execPath,
        [path.join(__dirname, '../examples/check-mosaic.cjs'), ledger],
        { encoding: 'utf8' },
      ),
      /72 expert/,
    );
    const png = fs.readFileSync(await download(p, 'png'));
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [720, 800]);
    if (!live && !film) fs.writeFileSync(path.join(__dirname, 'mill-sample.png'), png);
    const guest = await browser.newContext(),
      g = await guest.newPage();
    watch(g);
    await g.goto(visit);
    assert.equal(await g.locator('.panel-grid span').count(), 36);
    assert.deepEqual(fs.readFileSync(await download(g, 'png')), png);
    assert.deepEqual(fs.readFileSync(await download(g, 'ledger')), fs.readFileSync(ledger));
    assert.equal(await g.evaluate(() => localStorage.length), 0);
    await g.goto(new URL('mill.html#panel/garbled', base).href);
    await g.getByRole('status').filter({ hasText: '36 tile motifs' }).waitFor();
    await guest.close();
    record(
      'Sailed both manifests in 11 and 8 ticks, resumed mid-crossing, painted a personalized tile, verified the PNG and JSON export, and reproduced both byte-for-byte in a fresh visitor session.',
    );
    await go('journey.html#course-miller');
    await p.locator('.project-card .mini').filter({ hasText: '5 / 6' }).waitFor();
    await p.locator('.course-stops a[href*="mill.html"]').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('tram.html#ride/plaza');
    const doors = p.locator('#arrivals details').filter({ has: p.locator('a[href*="mill.html"]') });
    if (!(await doors.evaluate((e) => e.open))) await doors.locator('summary').click();
    await doors.locator('a[href$="#glaze"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await go('field-note-27.html');
    await p.locator('town-flow [data-step="2"]').click();
    await p.locator('.flow-detail').filter({ hasText: 'remote contribution' }).waitFor();
    await go('journey.html');
    const urls = await p.locator('#games li a').evaluateAll((es) => es.map((e) => e.href));
    assert.equal(new Set(urls).size, urls.length);
    assert.ok(urls.length >= 130);
    await go('journey.html#courses');
    const courses = await p.locator('.course-list a').count();
    assert.ok(courses >= 14);
    await go('letters.html');
    const letters = await p.locator('li a[href^="field-note-"]').count();
    assert.ok(letters >= 27);
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    for (const id of ['', 'gate', 'glaze', 'racks', 'aprons', 'ferry', 'studio']) {
      await m.goto(new URL('mill.html#' + id, base).href);
      await m.locator('h1').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        id + ' overflow',
      );
    }
    await m.getByLabel('Select moon motif').tap();
    await m.getByLabel('Paint row 1 column 1', { exact: true }).tap();
    assert.match(await m.locator('#visiting').inputValue(), /#panel\/3/);
    await snap(m, 'mobile');
    await phone.close();
    assert.deepEqual(errors, []);
    record(
      'Verified touch painting, seven responsive screens, a source-linked diagram, tram and course returns, five persisted stamps, ' +
        urls.length +
        ' destinations, ' +
        courses +
        ' courses and ' +
        letters +
        ' letters without first-party errors.',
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
        path.join(__dirname, 'mill.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'mill-verification.txt'), report.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
