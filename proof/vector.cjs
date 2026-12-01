const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/terrace-atlas.js'),
  verify = require('../examples/replay-vector.cjs'),
  { next } = require('./terrace-atlas.cjs');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    film = process.argv.includes('--film'),
    live = process.argv.includes('--live'),
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'terraces-')),
    size = { width: 1180, height: 850 },
    flag = 'v1-112',
    browser = await chromium.launch(),
    errors = [],
    notes = [];
  const go = (p, url) => p.goto(new URL(url, base).href),
    has = (p, k, t) => p.locator(k).filter({ hasText: t }).first().waitFor(),
    tap = (p, k, m = false) => {
      const b = p.locator('#play [data-act="' + k + '"]:visible').last();
      return m ? b.tap() : b.click();
    };
  function watch(p) {
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  const pass = (s) => {
    notes.push('PASS ' + s);
    console.log(notes.at(-1));
  };
  async function shot(p, name, target) {
    await p
      .locator(target)
      .first()
      .evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (film) await p.waitForTimeout(820);
    else if (!live) {
      await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(__dirname, 'vector-' + name + '.png') });
    }
  }
  async function log(p) {
    return p.evaluate(() => JSON.parse(localStorage.getItem('miko-vector-v1/log/v1-112') || '[]'));
  }
  async function state(p) {
    return E.replay(flag, await log(p));
  }
  async function file(p, k) {
    const wait = p.waitForEvent('download');
    await tap(p, k);
    return fs.readFileSync(await (await wait).path());
  }
  async function physical(p) {
    const canvas = p.locator('#map canvas');
    await canvas.scrollIntoViewIfNeeded();
    const pos = await canvas.evaluate((el) => {
      const w = el.clientWidth,
        h = el.clientHeight,
        ar = w / h,
        half = Math.max(3.72, 5.1 / ar),
        cam = new THREE.OrthographicCamera(-ar * half, ar * half, half, -half, 0.1, 70);
      cam.position.set(0, 11, 8);
      cam.lookAt(0, 0.2, 0);
      cam.updateMatrixWorld();
      const [x, y] = TerraceAtlas.layout(1).pads.L,
        v = new THREE.Vector3(x - 4, 0.5, y - 3).project(cam);
      return { x: ((v.x + 1) * w) / 2, y: ((1 - v.y) * h) / 2 };
    });
    await canvas.click({ position: pos });
  }
  async function play(p, m) {
    const press = (k) => tap(p, k, m);
    await p.waitForFunction(() => localStorage.getItem('miko-vector-v1/active') === '"v1-112"');
    await press('auto');
    if (m) await p.locator('.garden-paper [data-act="go:L"]').tap();
    else await physical(p);
    await press('compass');
    await has(p, '.phase-note', 'Left paper screen');
    await press('compass');
    let g = await state(p);
    assert.deepEqual(g.route, E.path(1, E.layout(1).pads.Gate, E.layout(1).pads.L));
    await press('step');
    const saved = await log(p);
    await p.reload();
    await p.locator('#job').waitFor();
    assert.deepEqual(await log(p), saved);
    assert.ok((await state(p)).route.length > 0);
    await press('auto');
    await p.waitForFunction(() => {
      const g = TerraceAtlas.replay(
        'v1-112',
        JSON.parse(localStorage.getItem('miko-vector-v1/log/v1-112')),
      );
      return !g.route.length;
    });
    if (m) await press('right');
    else await p.keyboard.press('ArrowRight');
    if (m) await press('left');
    else await p.keyboard.press('ArrowLeft');
    let wrong = false,
      wide = false;
    for (let i = 0; i < 95; i++) {
      await p.waitForFunction(
        () =>
          !TerraceAtlas.replay(
            'v1-112',
            JSON.parse(localStorage.getItem('miko-vector-v1/log/v1-112')),
          ).route.length,
      );
      g = await state(p);
      if (g.won) break;
      const k = next(g);
      if (g.phase === 'rank' && g.ef === 1 && !wrong) {
        for (let j = 0; j < 3; j++) await press('rank:N');
        await press('refill');
        wrong = true;
      }
      if (!wide && g.ef === 3 && g.expansions.join() === 'E,A,C' && E.at(g) === 'C') {
        await shot(p, m ? 'phone' : 'bridges', '#map');
        wide = true;
      }
      if (g.phase === 'revision' && !m) await shot(p, 'archive', '#job');
      await press(k);
    }
    await has(p, '.reward', 'Wisteria Firefly Atlas');
    assert.ok(wide && wrong);
    if (!m) await shot(p, 'reward', '.atlas-art');
    await press('chime');
    const json = await file(p, 'json'),
      png = await file(p, 'png');
    const verified = verify(JSON.parse(json));
    assert.equal(verified.events.at(-1).state, 'unavailable');
    return { json, png };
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
    await p.locator('[href="#at/vector.html%23metric"]').click();
    await has(p, '#door-name', 'Moon Ruler');
    await p.locator('#door-enter').click();
    await has(p, 'h1', 'Moon Ruler');
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await has(p, '#door-name', 'Moon Ruler');
    await go(p, 'vector.html');
    await shot(p, 'gate', '.hero');
    await p.locator('.hero .btn').click();
    const actions = async (keys) => {
        for (const k of keys) await tap(p, k);
      },
      advance = async () => {
        await p.locator('.gift-next').click();
      };
    await actions([
      'seal',
      'measure:E',
      'measure:A',
      'measure:C',
      'measure:B',
      'measure:N',
      'thread:C',
      'undo',
      'thread:N',
      'thread:C',
      'thread:A',
      'thread:B',
      'thread:E',
    ]);
    await shot(p, 'ruler', '.ruler');
    await actions(['seal', 'win:X', 'win:Y']);
    await advance();
    await actions(['open:R', 'open:L', 'deliver:X', 'deliver:P', 'open:L', 'open:R', 'deliver:X']);
    await advance();
    await actions([
      'expand:B',
      'expand:E',
      'expand:A',
      'expand:C',
      'close',
      'expand:E',
      'expand:A',
      'expand:C',
      'expand:B',
      'expand:N',
      'close',
    ]);
    await advance();
    await actions([
      'peek:N',
      'peek:C',
      'rank:C',
      'recall:0/0',
      'peek:N',
      'peek:C',
      'peek:A',
      'rank:C',
      'recall:1/0',
    ]);
    await advance();
    await p.getByText('Run Koko’s memory agent', { exact: true }).click();
    const bench = p.locator('[data-act="bench"]');
    await bench.click();
    await has(p, '#benchTrace', 'Abstain');
    await p.locator('#benchWidth').selectOption({ value: '1' });
    await bench.click();
    await has(p, '#benchTrace', 'closes at six');
    await p.locator('#benchWrite').selectOption('1');
    await bench.click();
    await has(p, '#benchTrace', 'Memory unavailable');
    await actions([
      'inspect',
      'keep:empty',
      'inspect',
      'keep:C',
      'inspect',
      'keep:C',
      'inspect',
      'keep:old',
      'keep:fresh',
      'inspect',
      'keep:drop',
    ]);
    await advance();
    pass(
      'Entered the Moon Ruler from Bakery Lane and returned to its exact door. Measured five vectors, changed metrics, opened coarse cells, expanded both graph searches, audited candidate/final recall, and resolved revision and delete cases through the local agent.',
    );
    await p.getByText('Design an expedition to share', { exact: true }).click();
    await p.locator('#terrain').selectOption('1');
    await p.locator('#night').selectOption('1');
    await p.locator('#ink').selectOption('2');
    await tap(p, 'design');
    const r = await play(p, false);
    if (!film && !live) {
      fs.writeFileSync(path.join(__dirname, 'vector-atlas.png'), r.png);
      fs.writeFileSync(path.join(__dirname, 'vector-replay.json'), r.json);
    }
    const share = await p.locator('#prize a[href^="#map/"]').getAttribute('href'),
      phone = await browser.newContext({
        viewport: { width: 390, height: 830 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await go(m, 'vector.html?paper=1' + share);
    const r2 = await play(m, true);
    assert.deepEqual(r.json, r2.json);
    assert.deepEqual(r.png, r2.png);
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    pass(
      'Tapped a real 3D screen and the touch map, walked the mirrored paths, restored a paused route after reload, lost and refilled three hearts, followed the wider B bridge to N, and suppressed the tombstone. Independent expeditions yielded identical atlas PNGs and verified JSON replays.',
    );
    await go(p, 'journey.html#course-cartographer');
    await has(p, '.project-card', '6 / 6');
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go(p, 'field-note-39.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', 'frontier');
    await go(p, 'letters.html');
    assert.ok((await p.locator('a[href^=field-note-]').count()) >= 39);
    await go(p, 'journey.html#courses');
    assert.ok((await p.locator('.course-list a').count()) >= 26);
    assert.deepEqual(errors, []);
    pass(
      'Verified six cartographer stamps, the return ticket, 26 courses, 39 letters, the interactive field diagram and zero first-party page errors.',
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
        path.join(__dirname, 'vector.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'vector-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
