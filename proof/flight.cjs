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
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'firefly-proof-')),
    browser = await chromium.launch(),
    errors = [],
    results = [];
  const url = (k) => new URL(k, base).href,
    report = (t) => {
      results.push('PASS ' + t);
      console.log(results.at(-1));
    },
    sel = (a, v) => '[data-a="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]');
  function watch(p) {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  async function snap(p, k) {
    await p.evaluate(() => {
      scrollTo(0, 0);
      return document.fonts.ready;
    });
    await p.waitForTimeout(film ? 750 : 520);
    if (!live && !film) await p.screenshot({ path: path.join(__dirname, 'flight-' + k + '.png') });
  }
  async function grab(pg, k, file) {
    const wait = pg.waitForEvent('download');
    await pg.locator(sel(k)).click();
    const d = await wait,
      target = path.join(tmp, file);
    await d.saveAs(target);
    return target;
  }
  try {
    const ctx = await browser.newContext({
        viewport: { width: 1260, height: 880 },
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1260, height: 880 } } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    p.setDefaultTimeout(8000);
    const go = (x) => p.goto(url(x)),
      hit = (a, v) => p.locator(sel(a, v)).click(),
      has = (selector, t) => p.locator(selector).filter({ hasText: t }).first().waitFor(),
      msg = (t) => has('.flight-note', t),
      next = (k) => p.locator('.wing-badge a[href="#' + k + '"]').click();
    await go('');
    await p.getByRole('link', { name: 'Enter Firefly Flight School' }).click();
    await p.locator('.night-poster img').evaluate((i) => i.decode());
    await snap(p, 'yard');
    await p.locator('.night-poster .fly-go').click();
    await has('.school-heading', 'demonstration dock');
    await hit('steer', -1);
    await hit('steer', -1);
    await msg('Start the take again');
    for (let i = 0; i < 8; i++) await hit('steer', 0);
    await hit('fit');
    await has('.lab', 'windy landings 0/4');
    assert.equal(await p.locator('.result-tapes span').count(), 4);
    await next('radio');
    await hit('beat', 1);
    await p.reload();
    await has('.ff-instruments', '1 / 4');
    await hit('beat', 4);
    await has('.roll-summary', 'side-lane visits 3/4');
    await hit('otherTape');
    await hit('beat', 4);
    await hit('refit');
    await msg('0 of four');
    await hit('column', '0-teacher');
    await hit('refit');
    await msg('2 of four');
    await hit('column', '1-teacher');
    await hit('refit');
    await msg('both recovery moves');
    await hit('compare');
    await hit('beat', 4);
    await has('.roll-summary', 'teacher-controlled tape · center landing · side-lane visits 1/4');
    await snap(p, 'radio');
    await next('gusts');
    report(
      'Collected eight expert demonstrations, exposed 0/4 windy landings, resumed a partial learner tape, retrained on one then both expert columns (2/4 then 4/4) and measured teacher versus learner lane occupancy.',
    );
    await hit('steer', 1);
    await hit('steer', 1);
    await hit('redo');
    for (const a of [0, 0, -1, 0]) await hit('steer', a);
    await hit('land');
    for (const a of [0, 0, 0, 1]) await hit('steer', a);
    await hit('land');
    await has('.lab', 'Three exact landings in four');
    await next('glow');
    await hit('capture');
    await msg('warmer');
    await hit('warm', 2);
    await hit('capture');
    await hit('lamp', 1);
    await msg('two losses');
    await hit('lamp', 0);
    await hit('lamp', 1);
    await hit('train');
    await hit('sealLamp');
    await msg('more updates');
    await hit('objective', 'soft');
    for (let j = 0; j < 6; j++) await hit('train');
    await hit('sealLamp');
    await msg('reproduces');
    await snap(p, 'lamp');
    await next('ribbons');
    await hit('stitch', 'R');
    await hit('hang');
    await msg('most brass beads');
    await hit('unpick');
    await hit('stitch', 'L');
    await hit('stitch', 'S');
    await hit('hang');
    await hit('keep', 'LR');
    await hit('prefix', 'L');
    await has('.glow-bars', '64.7%');
    await hit('sealWeave');
    await hit('keep', 'SL');
    await hit('prefix', 'S');
    await hit('sealWeave');
    await msg('rare S prefix');
    await next('hangar');
    report(
      'Flew both hidden-gust solos beside the learned ghost, inspected the unseen weather set, optimized actual student logits, and reproduced the prefix-conditional ribbon probabilities.',
    );
    await hit('audit');
    await msg('Missing');
    await hit('insert', 1);
    await hit('audit');
    await msg('Unexpected');
    await hit('insert', 2);
    await hit('audit');
    await msg('restored');
    await hit('audit');
    await msg('Mask the mistaken');
    await hit('mask', 'west');
    await hit('audit');
    await hit('execute');
    await msg('fresh locator');
    await hit('reroute', 'memorize');
    await msg('no longer reaches');
    await hit('reroute', 'lookup');
    await has('.dock-swap', 'Delivery confirmed');
    await next('airshow');
    await hit('wind', 0);
    await hit('ghost', 2);
    await hit('ghost', 2);
    const link = await p.locator('#flight-link').inputValue();
    assert.match(link, /#race\/v1-221011110$/);
    assert.equal(new URL(link).search, '');
    await hit('launch');
    const canvas = p.locator('.flight-window canvas');
    assert.ok(await canvas.evaluate((c) => !!(c.getContext('webgl2') || c.getContext('webgl'))));
    await p.keyboard.press('ArrowUp');
    await hit('clock');
    await p.keyboard.press('ArrowLeft');
    await has('.ff-instruments', '2 / 6');
    await hit('clock');
    await p.reload();
    await msg('last completed gate');
    await has('.ff-instruments', '2 / 6');
    await snap(p, 'airshow');
    for (const a of [-1, 0, 1, 0]) await hit('steer', a);
    await has('.finish-banner', 'Center landing');
    const log = await grab(p, 'log', 'race.json'),
      picture = await grab(p, 'postcard', 'race.png');
    assert.match(
      execFileSync(
        process.execPath,
        [path.join(__dirname, '../examples/replay-firefly.cjs'), log],
        { encoding: 'utf8' },
      ),
      /Verified 6 player/,
    );
    const png = fs.readFileSync(picture);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1000, 650]);
    const doc = JSON.parse(fs.readFileSync(log));
    assert.equal(doc.player.success, true);
    assert.equal(doc.ghost.success, false);
    if (!live && !film) {
      fs.copyFileSync(picture, path.join(__dirname, 'flight-postcard.png'));
      fs.copyFileSync(log, path.join(__dirname, 'flight-sample.json'));
    }
    const visitor = await browser.newContext({ reducedMotion: 'reduce' }),
      v = await visitor.newPage();
    watch(v);
    await v.goto(link);
    await v.getByRole('heading', { name: 'A visiting wind race' }).waitFor();
    assert.equal(await v.locator(sel('wind')).count(), 0);
    assert.equal(await v.evaluate(() => localStorage.length), 0);
    for (const a of doc.moves) await v.locator(sel('steer', a)).click();
    assert.deepEqual(fs.readFileSync(await grab(v, 'log', 'guest.json')), fs.readFileSync(log));
    assert.deepEqual(fs.readFileSync(await grab(v, 'postcard', 'guest.png')), png);
    assert.equal(
      await v.evaluate(() => Object.keys(localStorage).some((k) => k.includes('/stamp/'))),
      false,
    );
    await v.locator(sel('again')).click();
    await v.locator(sel('steer', 1)).click();
    await v.locator('.finish-banner').filter({ hasText: 'Hedge catch' }).waitFor();
    const crash = JSON.parse(fs.readFileSync(await grab(v, 'log', 'crash.json')));
    assert.equal(crash.player.rows.length, 1);
    assert.ok(crash.player.crash);
    await v.goto(url('flight.html#race/v1-broken'));
    await v.getByRole('status').filter({ hasText: 'incomplete' }).waitFor();
    await visitor.close();
    report(
      'Repaired missing tool evidence and loss masks, observed a changed dock, flew a custom course by keyboard and timed cues, safely resumed the paused race, reproduced JSON and PNG in a fresh invited session and preserved a one-step hedge collision.',
    );
    await go('journey.html#course-instructor');
    await has('.project-card .mini', '6 / 6');
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('tram.html#ride/fair');
    const doors = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="flight.html"]') });
    if (!(await doors.evaluate((e) => e.open))) await doors.locator('summary').click();
    await doors.locator('a[href$="#glow"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await go('field-note-29.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has('.flow-detail', 'learned table');
    await go('journey.html');
    const paths = await p.locator('#games li a').evaluateAll((es) => es.map((e) => e.href));
    assert.equal(new Set(paths).size, paths.length);
    assert.ok(paths.length >= 142);
    await go('journey.html#courses');
    const courses = await p.locator('.course-list a').count();
    assert.ok(courses >= 16);
    await go('letters.html');
    const letters = await p.locator('li a[href^="field-note-"]').count();
    assert.ok(letters >= 29);
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    for (const k of ['', 'roost', 'radio', 'gusts', 'glow', 'ribbons', 'hangar', 'airshow']) {
      await m.goto(url('flight.html#' + k));
      await m.locator('h1').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        k + ' overflow',
      );
    }
    await m.locator(sel('launch')).tap();
    await m.locator(sel('steer', 0)).tap();
    await m.locator('.ff-instruments').filter({ hasText: '1 / 6' }).waitFor();
    await snap(m, 'mobile');
    await phone.close();
    assert.deepEqual(errors, []);
    report(
      'Verified touch flight, eight mobile screens, all six persistent badges, tram and course return paths, interactive letter diagrams, ' +
        paths.length +
        ' destinations, ' +
        courses +
        ' courses and ' +
        letters +
        ' letters without first-party browser errors.',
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
        path.join(__dirname, 'flight.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'flight-verification.txt'), results.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
