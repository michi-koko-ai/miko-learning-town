const { chromium } = require('playwright'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/bento-rush.js'),
  verify = require('../examples/replay-bento.cjs'),
  { next } = require('./bento-rush.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bento-')),
    size = { width: 1180, height: 850 },
    notes = [],
    errors = [],
    browser = await chromium.launch();
  const go = (p, s) => p.goto(new URL(s, base).href),
    tap = (p, k, mobile = false) => {
      const b = p.locator('#play [data-act="' + k + '"]:visible').last();
      return mobile ? b.tap() : b.click();
    };
  const pass = (t) => {
    notes.push('PASS ' + t);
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
      .first()
      .evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (film) await p.waitForTimeout(720);
    else if (!live) {
      await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(__dirname, 'bento-' + name + '.png') });
    }
  }
  async function transcript(p) {
    return p.evaluate(() => JSON.parse(localStorage.getItem('miko-bento-v1/log/s1-212') || '[]'));
  }
  async function file(p, k) {
    const ready = p.waitForEvent('download');
    await tap(p, k);
    return fs.readFileSync(await (await ready).path());
  }
  async function ringTap(p, mobile) {
    if (mobile) {
      await tap(p, 'align:1', true);
      return;
    }
    const canvas = p.locator('#belt canvas');
    await canvas.scrollIntoViewIfNeeded();
    const pt = await canvas.evaluate((el) => {
      const w = el.clientWidth,
        h = el.clientHeight,
        ar = w / h,
        half = Math.max(2.75, 5.22 / ar),
        c = new THREE.OrthographicCamera(-ar * half, ar * half, half, -half, 0.1, 90);
      c.position.set(0, 7, 10);
      c.lookAt(0, 1.1, 0);
      c.updateMatrixWorld();
      const v = new THREE.Vector3(3.12, 1.02, 0.25).project(c);
      return { x: ((v.x + 1) * w) / 2, y: ((1 - v.y) * h) / 2 };
    });
    await canvas.click({ position: pt });
  }
  async function play(p, mobile) {
    const press = (k) => tap(p, k, mobile);
    await p.waitForFunction(() => localStorage.getItem('miko-bento-v1/active') === '"s1-212"');
    for (let i = 0; i < 6; i++) await press('serve');
    await press('switch');
    for (let i = 0; i < 6; i++) await press('serve');
    if (!mobile) await shot(p, 'trains', '#job');
    for (let i = 0; i < 3; i++) await press('guest:B1');
    await press('tea');
    await press('guest:A2');
    await ringTap(p, mobile);
    assert.equal(E.replay('s1-212', await transcript(p)).selected, 1);
    if (mobile) await press('left');
    else await p.keyboard.press('ArrowLeft');
    let resumed = false,
      held = false,
      duplicate = false;
    for (let i = 0; i < 125; i++) {
      const log = await transcript(p),
        g = E.replay('s1-212', log);
      if (g.won) break;
      assert.ok(!g.lost);
      const k = next(g);
      if (g.running.length === 2 && !resumed) {
        await p.reload();
        await p.locator('#job').waitFor();
        assert.deepEqual(await transcript(p), log);
        await shot(p, mobile ? 'phone' : 'conveyor', '#belt');
        resumed = true;
      }
      if (
        !held &&
        k === 'tick' &&
        g.focus &&
        g.jobs[g.selected].id === g.focus &&
        !E.gate(g, g.jobs[g.selected]).ok
      ) {
        await press('lift');
        assert.match(await p.locator('#voice').innerText(), /unchanged/);
        held = true;
      }
      if (k === 'file' && !duplicate) {
        await press('repeat');
        duplicate = true;
        if (!mobile) await shot(p, 'receipt', '#job');
      }
      await press(k);
    }
    await p.locator('.gift').filter({ hasText: 'Sakura Bento Recipe Card' }).waitFor();
    assert.ok(resumed && held && duplicate);
    if (!mobile) await shot(p, 'reward', '.recipe');
    const json = await file(p, 'json'),
      png = await file(p, 'png');
    verify(JSON.parse(json));
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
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
    await p.locator('h1').filter({ hasText: 'Bakery Lane' }).waitFor();
    await p.locator('[href="#at/bento.html%23gate"]').click();
    await p.locator('#door-name').filter({ hasText: 'Two-Lamp Counter' }).waitFor();
    await p.locator('#door-enter').click();
    await p.locator('h1').filter({ hasText: 'Two-Lamp Counter' }).waitFor();
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await p.locator('#door-name').filter({ hasText: 'Two-Lamp Counter' }).waitFor();
    await go(p, 'bento.html');
    await shot(p, 'gate', '.hero');
    await p.locator('.hero .btn').click();
    const lesson = async (keys) => {
      for (const k of keys) await tap(p, k);
      await p.locator('.gift').waitFor();
      await p.locator('.gift a').click();
    };
    await lesson([
      'dispatch',
      'dispatch',
      'time',
      'dispatch',
      'slot',
      'time',
      'dispatch',
      'dispatch',
      'request',
    ]);
    await p.getByText('Run Koko’s local model adapter', { exact: true }).click();
    await p.locator('[data-act="adapter"]').click();
    await p
      .locator('#benchLog')
      .filter({ hasText: '3 model calls · final balances 0/0/1' })
      .waitFor();
    await p.locator('#usage').selectOption('3');
    await p.locator('[data-act="adapter"]').click();
    await p
      .locator('#benchLog')
      .filter({ hasText: '2 model calls · final balances 1/2/1' })
      .waitFor();
    await lesson(['Miso', 'Tea', 'Note', 'settle', 'Note']);
    await lesson(['cook', 'flip', 'cook', 'promise', 'next']);
    await tap(p, 'idle');
    const acts = await p.evaluate(() => BentoRooms.visit.map((e) => e.kind));
    await lesson(acts);
    await lesson([
      'sec',
      'sec',
      'sec',
      'tenth',
      'tenth',
      'book',
      'book',
      'file',
      'sec',
      'sec',
      'tenth',
      'tenth',
      'tenth',
      'tenth',
      'book',
      'stop',
    ]);
    pass(
      'Entered the two-lamp kitchen from Bakery Lane and returned to its door. Played both rate gates, output reconciliation, train orders, every DRR cup and both retry clocks.',
    );
    await p.getByText('Design a shift to share', { exact: true }).click();
    await p.locator('#menu').selectOption('2');
    await p.locator('#shift').selectOption('1');
    await p.locator('#ink').selectOption('2');
    await tap(p, 'design');
    const result = await play(p, false);
    if (!live && !film) {
      fs.writeFileSync(path.join(__dirname, 'bento-recipe.png'), result.png);
      fs.writeFileSync(path.join(__dirname, 'bento-replay.json'), result.json);
    }
    const share = await p.locator('#prize a[href^="#recipe/"]').getAttribute('href'),
      phone = await browser.newContext({
        viewport: { width: 390, height: 830 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await go(m, 'bento.html?paper=1' + share);
    const independent = await play(m, true);
    assert.deepEqual(result.json, independent.json);
    assert.deepEqual(result.png, independent.png);
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    pass(
      'Rotated the Three.js conveyor and touch tray strip, compared both six-ticket shifts, recovered three hearts, resumed two in-flight meals on reload, settled five receipts, filed a duplicate, and reproduced the recipe PNG and verified replay JSON in an independent session.',
    );
    await go(p, 'journey.html#course-bentochef');
    await p.locator('.project-card').filter({ hasText: '6 / 6' }).waitFor();
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go(p, 'field-note-38.html');
    await p.locator('town-flow [data-step="2"]').click();
    assert.match(await p.locator('.flow-detail').innerText(), /unused credit/);
    await go(p, 'letters.html');
    assert.ok((await p.locator('a[href^=field-note-]').count()) >= 38);
    await go(p, 'journey.html#courses');
    assert.ok((await p.locator('.course-list a').count()) >= 25);
    assert.deepEqual(errors, []);
    pass(
      'Verified all six chef passport stamps, course return, 25 courses, 38 letters, the selectable worked diagram, and no first-party page errors.',
    );
    const v = film ? p.video() : null;
    await ctx.close();
    if (film)
      execFileSync('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-i',
        await v.path(),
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
        path.join(__dirname, 'bento.mp4'),
      ]);
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'bento-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
