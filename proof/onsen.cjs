const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/onsen-engine'),
  verify = require('../examples/replay-onsen.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'onsen-proof-')),
    browser = await chromium.launch(),
    errors = [],
    notes = [],
    size = { width: 1180, height: 850 };
  const pass = (s) => {
    notes.push('PASS ' + s);
    console.log(notes.at(-1));
  };
  const action = (p, k) => p.locator('[data-play="' + k + '"]');
  const tap = (p, k) => action(p, k).click();
  const go = (p, page) => p.goto(new URL(page, base).href);
  const check = (p, sel, str) => p.locator(sel).filter({ hasText: str }).first().waitFor();
  function watch(p) {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    p.setDefaultTimeout(12000);
  }
  async function shot(p, k, selector) {
    if (selector)
      await p
        .locator(selector)
        .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (film) await p.waitForTimeout(750);
    else if (!live) {
      await p.waitForTimeout(220);
      await p.screenshot({ path: path.join(__dirname, 'onsen-' + k + '.png') });
    }
  }
  async function data(p, k) {
    const d = p.waitForEvent('download');
    await tap(p, k);
    return fs.readFileSync(await (await d).path());
  }
  async function ledger(p) {
    return p.evaluate(() => {
      const f = JSON.parse(localStorage.getItem('miko-onsen-v1/active'));
      return OnsenEngine.replay(
        f,
        JSON.parse(localStorage.getItem('miko-onsen-v1/spool/' + f) || '[]'),
      );
    });
  }
  async function visit(p, k, touch = false) {
    const [x, y] = E.stations[k];
    if (touch) await action(p, 'go' + k).tap();
    else await tap(p, 'go' + k);
    await p.waitForFunction(
      ([tx, ty]) => {
        const f = JSON.parse(localStorage.getItem('miko-onsen-v1/active')),
          s = OnsenEngine.replay(
            f,
            JSON.parse(localStorage.getItem('miko-onsen-v1/spool/' + f) || '[]'),
          );
        return tx === s.x && ty === s.y;
      },
      [x, y],
    );
  }
  async function duel(p, { reload = false, touch = false, wrong = true } = {}) {
    const press = (k) => (touch ? action(p, k).tap() : tap(p, k));
    if (touch) await action(p, 'up').tap();
    else await p.keyboard.press('ArrowUp');
    const g = await ledger(p);
    assert.equal(g.y, 5);
    await visit(p, 'W', touch);
    await press('start');
    await visit(p, 'E', touch);
    if (wrong) {
      await press('start');
      await check(p, '#voice', 'collision');
    }
    await p.locator('[data-choice=port]').selectOption('1');
    await p.locator('[data-choice=db]').selectOption('1');
    await press('start');
    if (reload) {
      const before = await ledger(p);
      await p.reload();
      await p.locator('#meter').waitFor();
      assert.deepEqual(await ledger(p), before);
    }
    await visit(p, 'L', touch);
    while ((await ledger(p)).tick < (await ledger(p)).jobs.E.end) await press('wait');
    await press('join');
    await visit(p, 'V', touch);
    await press('test');
    await check(p, '#voice', 'First scale');
    if (reload) await shot(p, 'bridges', '#stage');
    const c = await ledger(p),
      f = E.data[c.bath],
      ex = f.snap.join.morning + f.snap.join.evening - f.capacity;
    await visit(p, c.guest === 'fox' ? 'E' : 'W', touch);
    if (wrong) {
      await press('defer');
      await check(p, '#voice', 'just enough');
    }
    for (let i = 0; i < ex; i++) await press('more');
    await press('defer');
    await visit(p, 'L', touch);
    await press('review');
    if (wrong) {
      await press('stitch:morning');
      await check(p, '#voice', 'needs both');
    }
    await visit(p, 'V', touch);
    await press('test');
    await check(p, '#voice', 'passed');
    await visit(p, 'L', touch);
    const target = (await ledger(p)).review.slice(0, 8);
    const volley = p.locator('[data-play^="parry:"]');
    if (wrong) await volley.filter({ hasText: 'edited' }).click();
    if (reload) await shot(p, 'volley', '.echo');
    await volley.filter({ hasText: target + ' · clean' }).click();
    await check(p, '#voice', 'echo dissolves');
    for (const thread of E.threadOrder(c)) await press('stitch:' + thread);
    await check(p, '.gift', 'Stitched Koi Quilt');
    return { json: await data(p, 'json'), png: await data(p, 'png') };
  }
  try {
    const ctx = await browser.newContext({
        viewport: size,
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir, size } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    await go(p, '');
    await check(p, 'h1', 'Bakery Lane');
    await p.locator('[href="#at/onsen.html%23lockers"]').click();
    await check(p, '#door-name', 'Twin Quilt');
    await p.locator('#door-enter').click();
    await check(p, 'h1', 'Twin Quilt');
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await check(p, '#door-name', 'Twin Quilt');
    await p.locator('#door-enter').click();
    await go(p, 'onsen.html');
    await shot(p, 'gate', '.hero');
    await p.locator('.hero .btn').click();
    await tap(p, 'step2');
    await check(p, '.status', 'working file');
    for (const k of [
      'step0',
      'step1',
      'step2',
      'outside',
      'locker',
      'locker',
      'shelf',
      'shelf',
      'outside',
      'outside',
    ])
      await tap(p, k);
    await check(p, '.gift', 'Locker Key');
    await p.locator('.gift a').click();
    for (const v of ['09:00', '08:30', '10:00', '10:00', '09:00', '10:00', '08:30', '10:00'])
      await tap(p, 'time' + v);
    await check(p, '.gift', 'Loom Shuttle');
    await p.locator('.gift a').click();
    for (const k of ['michi', 'koko', 'join', 'check', 'plus', 'move']) await tap(p, k);
    await check(p, '.status', 'minimum');
    await tap(p, 'plus');
    await tap(p, 'move');
    await check(p, '.gift', 'Plum Towel');
    await shot(p, 'overflow', '#play');
    await p.locator('.gift a').click();
    for (const k of ['review', 'test', 'seal', 'test']) await tap(p, k);
    await check(p, '.status', 'differs');
    for (const k of ['clean', 'review', 'test', 'seal']) await tap(p, k);
    await check(p, '.gift', 'Receipt Lantern');
    await p.locator('.gift a').click();
    for (const k of ['target', 'patchyes', 'target', 'old', 'award']) await tap(p, k);
    await check(p, '.testlist', '× Failed');
    for (const k of ['patchfixed', 'target', 'old', 'award']) await tap(p, k);
    await check(p, '.gift', 'Test Bell');
    await p.locator('.gift a').click();
    await p.locator('[data-choice=bath]').selectOption('2');
    await p.locator('[data-choice=guest]').selectOption('1');
    await p.locator('[data-choice=pattern]').selectOption('2');
    await tap(p, 'design');
    await p.waitForURL('**/#quilt/o1-212'.replace('/#', '#'));
    await check(p, '#voice', 'ready');
    const primary = await duel(p, { reload: true });
    assert.equal(verify(JSON.parse(primary.json)).tomorrow, 3);
    assert.equal(primary.png.subarray(1, 4).toString(), 'PNG');
    const share = await p.locator('#finish a[href^="#quilt/"]').getAttribute('href');
    await shot(p, 'quilt', '.quilt');
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'onsen-quilt-sample.png'), primary.png);
    pass(
      'Entered through Bakery Lane and returned to the same house. Cleared all six floors, including swapped merge sides, the clean merge trap, a dirty restamp, and an always-allow patch that fails regressions.',
    );
    const mobile = await browser.newContext({
        viewport: { width: 390, height: 830 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await mobile.newPage();
    watch(m);
    await go(m, 'onsen.html?plan=1' + share);
    await m.locator('.bath-grid:visible').waitFor();
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await shot(m, 'phone', '#stage');
    const guest = await duel(m, { touch: true });
    assert.deepEqual(guest.json, primary.json);
    assert.deepEqual(guest.png, primary.png);
    await mobile.close();
    pass(
      'Walked all three bridges, started overlapping workers, recovered from a port collision, resumed after reload, verified volunteer consent, parried the koi’s receipt volley, and exported the exact same replay and quilt from a fresh touch-only tile-map session.',
    );
    await go(p, 'journey.html#course-quiltkeeper');
    await check(p, '.project-card', '6 / 6');
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go(p, 'field-note-35.html');
    await p.locator('town-flow [data-step="2"]').click();
    await check(p, '.flow-detail', 'Count');
    await go(p, 'letters.html');
    assert.ok((await p.locator('a[href^=field-note-]').count()) >= 35);
    await go(p, 'journey.html#courses');
    assert.ok((await p.locator('.course-list a').count()) >= 22);
    assert.deepEqual(errors, []);
    pass(
      'Verified 22 courses, the six-stamp quiltkeeper passport and return ticket, 35 field letters, an interactive source-linked diagram, and no page errors.',
    );
    const video = film ? p.video() : null;
    await ctx.close();
    if (film) {
      execFileSync('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-i',
        await video.path(),
        '-vf',
        'fps=18,scale=960:-2',
        '-vcodec',
        'libx264',
        '-crf',
        '26',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        path.join(__dirname, 'onsen.mp4'),
      ]);
    }
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'onsen-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
