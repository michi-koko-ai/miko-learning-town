const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/dome-duel'),
  B = require('../dist/dome-belief'),
  W = require('../dist/bazaar-whistle'),
  { turns } = require('./dome-duel.cjs'),
  verify = require('../examples/replay-dome.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    size = { width: 1180, height: 850 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-dome-')),
    browser = await chromium.launch(),
    errors = [],
    notes = [];
  const go = (p, s) => p.goto(new URL(s, base).href),
    act = (p, k) => p.locator('#play [data-act="' + k + '"]:visible').last(),
    tap = (p, k) => act(p, k).click(),
    has = (p, k, t) => p.locator(k).filter({ hasText: t }).first().waitFor();
  function watch(p) {
    p.setDefaultTimeout(14000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  function pass(s) {
    notes.push('PASS ' + s);
    console.log(notes.at(-1));
  }
  async function shot(p, name, target) {
    await p
      .locator(target)
      .evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (film) await p.waitForTimeout(700);
    else if (!live) {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(240);
      await p.screenshot({ path: path.join(__dirname, 'dome-' + name + '.png') });
    }
  }
  async function state(p) {
    return p.evaluate(() => {
      const f = JSON.parse(localStorage.getItem('miko-dome-v1/active'));
      return DomeDuel.replay(f, JSON.parse(localStorage.getItem('miko-dome-v1/log/' + f) || '[]'));
    });
  }
  async function file(p, k) {
    const d = p.waitForEvent('download');
    await tap(p, k);
    return fs.readFileSync(await (await d).path());
  }
  async function mirror(p, i, mobile) {
    if (mobile) {
      await p.locator('.glass[data-act="turn:' + i + '"]').tap();
      return;
    }
    const win = p.locator('#optics canvas');
    await win.scrollIntoViewIfNeeded();
    const pos = await win.evaluate((el, i) => {
      const f = JSON.parse(localStorage.getItem('miko-dome-v1/active')),
        g = DomeDuel.replay(f, JSON.parse(localStorage.getItem('miko-dome-v1/log/' + f) || '[]')),
        b = DomeDuel.geometry(g, g.branch),
        a = el.clientWidth / el.clientHeight,
        half = Math.max(3.62, 6.1 / a),
        c = new THREE.OrthographicCamera(-half * a, half * a, half, -half, 0.1, 100);
      c.position.set(0, 11, 7.4);
      c.lookAt(0, 0, -0.12);
      c.updateMatrixWorld();
      const m = b.mirrors[i],
        v = new THREE.Vector3(m.x - 4, 0.31, m.y - 3).project(c);
      return { x: ((v.x + 1) * el.clientWidth) / 2, y: ((1 - v.y) * el.clientHeight) / 2 };
    }, i);
    await win.click({ position: pos });
  }
  async function play(p, mobile) {
    const press = (k) => (mobile ? act(p, k).tap() : tap(p, k));
    const wire = async (branch, target) => {
      await press('view:' + branch);
      const g = await state(p);
      for (const k of turns(g, branch, target)) await mirror(p, +k.slice(-1), mobile);
      await press('trace');
      assert.equal(E.trace(await state(p), branch).action, target);
    };
    const prev = (await state(p)).mirrors.high[0];
    await mirror(p, 0, mobile);
    assert.notEqual((await state(p)).mirrors.high[0], prev);
    if (mobile) await mirror(p, 0, true);
    else await p.keyboard.press('1');
    assert.equal((await state(p)).mirrors.high[0], prev);
    await press('bypass');
    await wire('bypass', 'Moon');
    await press('lock');
    await has(p, '#voice', 'best available policy');
    await press('listen');
    await wire('high', 'Moon');
    await wire('low', 'Star');
    await press('lock');
    await has(p, '#voice', 'rang low');
    await press('tone');
    await press('focus:6/7');
    await has(p, '#voice', 'divide');
    await press('auto');
    await press('focus:3/11');
    await press('step');
    const interrupted = await state(p);
    assert.ok(interrupted.beam);
    await p.reload();
    await p.locator('#optics').waitFor();
    assert.deepEqual(await state(p), interrupted);
    await shot(p, mobile ? 'phone' : 'beam', '#optics');
    await press('auto');
    await has(p, '#job', 'exposure carousel');
    if (!mobile) await shot(p, 'carousel', '#optics');
    await press('right');
    await press('left');
    let wrong = false;
    while ((await state(p)).phase === 'echo') {
      const g = await state(p);
      const item = g.carousel.filter((o) => !g.sorted.includes(o.delivery))[g.selected];
      const bin =
        item.sound === 'timeout' ? 'error' : item.sample === 'obs-17' ? 'repeat' : 'fresh';
      if (bin === 'repeat' && !wrong) {
        await press('file:fresh');
        await has(p, '#voice', 'same exposure');
        if (!(await state(p)).hearts) await press('milk');
        wrong = true;
      }
      await press('file:' + bin);
    }
    await press('price:27/5');
    await has(p, '#voice', '55');
    if (!(await state(p)).hearts) await press('milk');
    await press('price:9/10');
    await press('lock');
    await has(p, '#voice', 'best available policy');
    if (!(await state(p)).hearts) await press('milk');
    await press('bypass');
    await wire('bypass', 'Moon');
    await press('lock');
    await has(p, '.gift', 'Starbell Sky Chart');
    await press('song');
    return { json: await file(p, 'json'), png: await file(p, 'png'), wav: await file(p, 'wav') };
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
    await p.locator('[href="#at/dome.html%23shadows"]').click();
    await has(p, '#door-name', 'Shadow Lanterns');
    await p.locator('#door-enter').click();
    await has(p, 'h1', 'Shadow Lanterns');
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await has(p, '#door-name', 'Shadow Lanterns');
    await go(p, 'dome.html');
    await shot(p, 'gate', '.hero');
    await p.locator('.hero .btn').click();
    await tap(p, 'tone');
    await tap(p, 'accept');
    await has(p, '.status', 'both shutters');
    for (let i = 0; i < 2; i++)
      for (const k of ['open0', 'open1', 'pick0', 'pick1', 'accept']) await tap(p, k);
    await has(p, '.gift', 'Lantern Star');
    await p.locator('.gift a').click();
    for (const k of ['load0', 'load1', 'fraction:3/5']) await tap(p, k);
    await has(p, '.status', 'combined count');
    await shot(p, 'orrery', '#play');
    await tap(p, 'fraction:6/7');
    await tap(p, 'load0');
    await p.reload();
    await has(p, '.reading', 'Moon beads 3');
    await tap(p, 'load1');
    await tap(p, 'fraction:3/11');
    await has(p, '.gift', 'Bead Orbit');
    await p.locator('.gift a').click();
    for (const k of ['weigh0', 'weigh1', 'Moon', 'weigh0', 'weigh1', 'Moon', 'Star'])
      await tap(p, k);
    await has(p, '.gift', 'Gear Pin');
    await p.locator('.gift a').click();
    for (const k of ['branch0', 'branch1', 'branch1', 'buy', 'skip', 'tie']) await tap(p, k);
    await has(p, '.gift', 'Listening Bell');
    await p.locator('#bench summary').click();
    await p.locator('#bench button').click();
    await has(p, '#benchTrace', 'already seen');
    await has(p, '#benchTrace', 'call-2 · turn_gear(Moon)');
    await p.locator('#benchSky').selectOption('1');
    await p.locator('#bench button').click();
    await has(p, '#benchTrace', 'call-1 · turn_gear(Moon)');
    assert.equal(await p.locator('#benchTrace li').count(), 3);
    await p.locator('.gift a').click();
    await tap(p, 'new');
    await tap(p, 'new');
    await has(p, '.status', '24/25');
    for (const k of ['duplicate', 'new', 'fog', 'regret:1.90']) await tap(p, k);
    await has(p, '.gift', 'Fogglass Lens');
    await p.locator('.gift a').click();
    await p.locator('#designLayout').selectOption('1');
    await p.locator('#designTape').selectOption('1');
    await p.locator('#designInk').selectOption('2');
    await tap(p, 'design');
    await p.waitForURL('**#chart/b1-112');
    await p.waitForFunction(
      () => JSON.parse(localStorage.getItem('miko-dome-v1/active')) === 'b1-112',
    );
    await p.locator('#optics canvas:visible').waitFor();
    const result = await play(p, false),
      receipt = JSON.parse(result.json),
      audit = verify(receipt);
    assert.deepEqual(result.wav, Buffer.from(W.wav(audit.melody)));
    assert.equal(result.png.subarray(1, 4).toString(), 'PNG');
    await shot(p, 'reward', '.chart');
    if (!film && !live) {
      fs.writeFileSync(path.join(__dirname, 'dome-sky-chart.png'), result.png);
      fs.writeFileSync(path.join(__dirname, 'dome-star-chime.wav'), result.wav);
    }
    pass(
      'Walked from Bakery Lane to the Shadow Lanterns and returned to the same door. Cleared six floors, including both noisy observations, normalized beliefs, asymmetric payoffs, the exact sensing-price tie, exposure deduplication and the fog regret.',
    );
    const share = await p.locator('#prize a[href^="#chart/"]').getAttribute('href'),
      phone = await browser.newContext({
        viewport: { width: 390, height: 830 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await go(m, 'dome.html?paper=1' + share);
    await m.locator('.sky-cells:visible').waitFor();
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const guest = await play(m, true);
    assert.deepEqual(guest.json, result.json);
    assert.deepEqual(guest.png, result.png);
    assert.deepEqual(guest.wav, result.wav);
    await phone.close();
    pass(
      'Rotated the actual Three.js mirrors and touch chart, traced both contingent paths before exposure, resumed a paused beam on reload, filed three owl receipts and opened the fog bypass. Independent sessions produced byte-identical replay JSON, sky-chart PNG and eight-note WAV.',
    );
    await go(p, 'journey.html#course-skykeeper');
    await has(p, '.project-card', '6 / 6');
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go(p, 'field-note-37.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', 'fee of 4');
    await go(p, 'letters.html');
    assert.ok((await p.locator('a[href^=field-note-]').count()) >= 37);
    await go(p, 'journey.html#courses');
    assert.ok((await p.locator('.course-list a').count()) >= 24);
    assert.deepEqual(errors, []);
    pass(
      'Verified the skykeeper passport, 24 courses, 37 field letters, the worked diagram, source links and no first-party page errors.',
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
        path.join(__dirname, 'dome.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'dome-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
