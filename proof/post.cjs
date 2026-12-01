const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/post-duel'),
  { aim } = require('./post-duel.cjs'),
  verify = require('../examples/replay-post.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    size = { width: 1180, height: 850 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-post-')),
    browser = await chromium.launch(),
    errors = [],
    notes = [];
  const go = (p, route) => p.goto(new URL(route, base).href);
  const el = (p, k) => p.locator('[data-act="' + k + '"]'),
    tap = (p, k) => el(p, k).click();
  const has = (p, selector, phrase) =>
    p.locator(selector).filter({ hasText: phrase }).first().waitFor();
  const pass = (line) => {
    notes.push('PASS ' + line);
    console.log(notes.at(-1));
  };
  function watch(p) {
    p.setDefaultTimeout(14000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  async function shot(p, name, target) {
    await p
      .locator(target)
      .evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (film) await p.waitForTimeout(720);
    else if (!live) {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(210);
      await p.screenshot({ path: path.join(__dirname, 'post-' + name + '.png') });
    }
  }
  async function state(p) {
    return p.evaluate(() => {
      const f = JSON.parse(localStorage.getItem('miko-post-v1/active'));
      return PostDuel.replay(f, JSON.parse(localStorage.getItem('miko-post-v1/log/' + f) || '[]'));
    });
  }
  async function file(p, k) {
    const d = p.waitForEvent('download');
    await tap(p, k);
    return fs.readFileSync(await (await d).path());
  }
  async function play(p, mobile) {
    const press = (k) => (mobile ? el(p, k).tap() : tap(p, k));
    async function launch(dest, { pause = false } = {}) {
      const g = await state(p),
        [l, v] = aim(g, dest),
        target = E.trajectory(l, v, E.wind(g)).at(-1).x;
      await p.locator('#loft').selectOption(String(l));
      const river = p.locator('#river');
      await river.scrollIntoViewIfNeeded();
      const bounds = await river.boundingBox(),
        x = ((target + 22) / 456) * bounds.width,
        y = 0.52 * bounds.height;
      if (mobile) await river.tap({ position: { x, y } });
      else await river.click({ position: { x, y } });
      assert.equal((await state(p)).pull, v);
      if (pause) await press('auto');
      await press('fire');
      if (pause) {
        await press('beat');
        const before = await state(p);
        await p.reload();
        await p.locator('#river').waitFor();
        assert.deepEqual(await state(p), before);
        await press('auto');
      }
      if (g.phase === 'old') {
        await has(p, '.mirror', 'Mirror-mail volley');
        if (!mobile && g.sets[1].seen.length) await shot(p, 'echo', '.mirror');
        await press('echo:same');
      }
      await p.waitForFunction((n) => {
        const f = JSON.parse(localStorage.getItem('miko-post-v1/active')),
          g = PostDuel.replay(f, JSON.parse(localStorage.getItem('miko-post-v1/log/' + f) || '[]'));
        return g.shots.length > n;
      }, g.shots.length);
    }
    await press('forget');
    await launch(0, { pause: true });
    await launch(2);
    await has(p, '#voice', 'Ghost mail');
    await press('retry');
    await press('keep');
    await press('guide');
    await launch(-1);
    await has(p, '#voice', 'Splash');
    await launch(2);
    await has(p, '#voice', 'Wrong address');
    await press('tea');
    await launch(0);
    await launch(2);
    await has(p, '#voice', 'First moon seal');
    await launch(0);
    await has(p, '#boardlog', 'North [1, 0]');
    await has(p, '#boardlog', 'South [0, 1]');
    assert.equal((await state(p)).registers[0].length, 2);
    if (!mobile) await shot(p, 'river', '#river');
    else await shot(p, 'phone', '#river');
    await launch(1);
    await press('North');
    await has(p, '#voice', 'disagrees');
    await press('South');
    await launch(2);
    await press('local');
    await launch(1);
    await launch(1);
    await has(p, '#voice', 'two confirmed');
    await has(p, '#boardlog', '2 / 1');
    await press('retry');
    await press('right');
    await press('from:1');
    await launch(1);
    await launch(1);
    await has(p, '.gift', 'Moonshot Airmail Sheet');
    return { json: await file(p, 'json'), png: await file(p, 'png') };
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
    await has(p, 'h1', 'Bakery Lane');
    await p.locator('[href="#at/post.html%23counter"]').click();
    await has(p, '#door-name', 'Stamp Counter');
    await p.locator('#door-enter').click();
    await has(p, 'h1', 'Stamp Counter');
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await has(p, '#door-name', 'Stamp Counter');
    await go(p, 'post.html');
    await shot(p, 'gate', '.hero');
    await p.locator('.hero .btn').click();
    await tap(p, 'stamp');
    await has(p, '.status', 'maximum');
    for (const target of [1, 1, 5]) {
      for (let n = 0; n < target; n++) await tap(p, 'up');
      await tap(p, 'stamp');
    }
    await tap(p, 'tie');
    await has(p, '.status', 'independent');
    await tap(p, 'edge');
    await has(p, '.gift', 'Handstamp');
    await p.locator('.gift a').click();
    await tap(p, 'ancestor');
    await has(p, '.status', 'incorrectly');
    for (const [ar, br, k] of [
      [2, 2, 'ancestor'],
      [1, 2, 'concurrent'],
      [0, 0, 'equal'],
      [1, 1, 'descendant'],
    ]) {
      for (let n = 0; n < ar; n++) await tap(p, 'turn0');
      for (let n = 0; n < br; n++) await tap(p, 'turn1');
      await tap(p, k);
    }
    await has(p, '.gift', 'Window Charm');
    await p.locator('.gift a').click();
    for (const k of ['read0', 'join', 'south', 'read1', 'join']) await tap(p, k);
    await has(p, '.receipt', 'South [0, 1]');
    await p.reload();
    await has(p, '.receipt', 'North [1, 0]');
    await shot(p, 'siblings', '#play');
    for (const k of ['scan', 'north', 'south']) await tap(p, k);
    await has(p, '.gift', 'Seal Reader');
    await p.locator('.gift a').click();
    for (const k of ['copy', 'pin', 'cancel', 'join']) await tap(p, k);
    await has(p, '.status', 'Moon.2 survived');
    await tap(p, 'final');
    await has(p, '.gift', 'Ribbon Tack');
    await p.locator('.gift a').click();
    for (const k of ['to0', 'to0', 'bagadd', 'to1', 'bagcancel', 'to1', 'bell']) await tap(p, k);
    await has(p, '.status', 'Divergence detected');
    await tap(p, 'bagadd');
    await tap(p, 'to0');
    await tap(p, 'bell');
    await has(p, '.gift', 'Cable Bell');
    await p.locator('.gift a').click();
    await p.locator('#weather').selectOption('2');
    await p.locator('#route').selectOption('1');
    await p.locator('#ink').selectOption('2');
    await tap(p, 'design');
    await p.waitForURL('**#shift/m1-212');
    await p.locator('#river canvas').first().waitFor({ state: 'attached' });
    const result = await play(p, false);
    assert.equal(verify(JSON.parse(result.json)).parcel, 'South');
    assert.equal(result.png.subarray(1, 4).toString(), 'PNG');
    await shot(p, 'reward', '.stamp-sheet');
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'post-airmail-sample.png'), result.png);
    pass(
      'Started on Bakery Lane and returned to the same stamp-counter door. Stamped causal events, sorted four version pairs, inspected concurrent notes, canceled observed add-dots, repaired delayed delivery and earned all six keepsakes.',
    );
    const share = await p.locator('#prize a[href^="#shift/"]').getAttribute('href');
    const mobile = await browser.newContext({
        viewport: { width: 390, height: 830 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await mobile.newPage();
    watch(m);
    await go(m, 'post.html?paper=1' + share);
    await m.locator('.air-paper:visible').waitFor();
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const guest = await play(m, true);
    assert.deepEqual(guest.json, result.json);
    assert.deepEqual(guest.png, result.png);
    await mobile.close();
    pass(
      'Aimed real arcs on the 3D river and on a 390px touch chart. Paused a shot in flight, reloaded it, recovered from splashes, reproduced a ghost invitation and two local seat confirmations, then replayed the repaired shift with byte-identical JSON and PNG exports.',
    );
    await go(p, 'journey.html#course-postmaster');
    await has(p, '.project-card', '6 / 6');
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go(p, 'field-note-36.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', 'supersedes');
    await go(p, 'letters.html');
    assert.ok((await p.locator('a[href^=field-note-]').count()) >= 36);
    await go(p, 'journey.html#courses');
    assert.ok((await p.locator('.course-list a').count()) >= 23);
    assert.deepEqual(errors, []);
    pass(
      'Verified the six-stamp postmaster course, 23 course listings, 36 field letters, the interactive causal diagram, working return tickets and zero page errors.',
    );
    const video = film ? p.video() : null;
    await ctx.close();
    if (film)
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
        path.join(__dirname, 'post.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'post-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
