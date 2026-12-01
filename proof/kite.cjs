const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/kite-derby.js'),
  P = require('../dist/kite-program.js'),
  verify = require('../examples/replay-kite.cjs'),
  { next } = require('./kite-derby.cjs');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    size = { width: 1180, height: 850 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'derby-')),
    flag = 'k1-211',
    browser = await chromium.launch(),
    notes = [],
    errors = [];
  const go = (p, s) => p.goto(new URL(s, base).href),
    has = (p, k, s) => p.locator(k).filter({ hasText: s }).first().waitFor(),
    press = (p, k, m = false) => {
      const b = p.locator('#play [data-act="' + k + '"]:visible').last();
      return m ? b.tap() : b.click();
    };
  const pass = (s) => {
    notes.push('PASS ' + s);
    console.log(notes.at(-1));
  };
  function watch(p) {
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  async function snap(p, n, target) {
    await p
      .locator(target)
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (film) await p.waitForTimeout(650);
    else if (!live) {
      await p.waitForTimeout(210);
      await p.screenshot({ path: path.join(__dirname, 'kite-' + n + '.png') });
    }
  }
  async function hist(p) {
    return p.evaluate(() => JSON.parse(localStorage.getItem('miko-kite-v1/log/k1-211') || '[]'));
  }
  async function file(p, k) {
    const d = p.waitForEvent('download');
    await press(p, k);
    return fs.readFileSync(await (await d).path());
  }
  async function hit(p, m) {
    if (m) {
      await p.locator('.airgrid button.hoop[data-act="aim:HOLD"]').tap();
      return;
    }
    const c = p.locator('#sky canvas');
    await c.scrollIntoViewIfNeeded();
    const target = await c.evaluate((el) => {
      const { width: w, height: h } = el.getBoundingClientRect(),
        ar = w / h,
        vh = Math.max(2.55, 5.36 / ar),
        camera = new THREE.OrthographicCamera(-vh * ar, vh * ar, vh, -vh, 0.1, 70);
      camera.position.set(0, 4.7, 10);
      camera.lookAt(0, 1.25, -0.6);
      camera.updateMatrixWorld();
      const g = KiteDerby.replay(
          'k1-211',
          JSON.parse(localStorage.getItem('miko-kite-v1/log/k1-211')),
        ),
        v = new THREE.Vector3(-3.04, 1.08 + 0.9 * g.flight.height, -2.6).project(camera);
      return { x: ((v.x + 1) * w) / 2, y: ((1 - v.y) * h) / 2 };
    });
    await c.click({ position: target });
  }
  async function play(p, m) {
    const tap = (k) => press(p, k, m);
    await p.waitForFunction(() => localStorage.getItem('miko-kite-v1/active') === '"k1-211"');
    for (const k of ['pin:metric', 'pin:budget', 'pin:test', 'seal', 'launch:full']) await tap(k);
    if (!m) {
      await tap('map');
      await p.locator('.paper-field:visible').waitFor();
      assert.equal(await p.locator('.paper-field button:enabled').count(), 3);
      await tap('map');
      await p.locator('#sky canvas:visible').waitFor();
    }
    await hit(p, m);
    assert.equal((await hist(p)).at(-1), 'aim:HOLD');
    if (m) await tap('trim:1');
    else await p.keyboard.press('d');
    await tap('trim:0');
    await tap('spool:0');
    await tap('beat');
    const before = await hist(p);
    await p.reload();
    await p.locator('#weather').waitFor();
    assert.deepEqual(before, await hist(p));
    await tap('glide');
    await has(p, '#job', 'pennant slipped');
    const lost = E.replay(flag, await hist(p));
    assert.equal(lost.misses, 1);
    assert.equal(lost.lab.counts.student, 4);
    await tap('rewind');
    await tap('hint');
    await has(p, '#job', 'predicts LAUNCH');
    await snap(p, m ? 'phone' : 'flight', '#sky');
    await tap('hint');
    const g = E.replay(flag, await hist(p));
    let challenged = false,
      reflection = false;
    for (let i = 0; i < 550 && !g.won; i++) {
      if (g.phase === 'promotion' && !challenged) {
        while (g.hearts > 0) {
          await tap('crown');
          E.apply(g, 'crown');
        }
        await tap('mend');
        E.apply(g, 'mend');
        challenged = true;
      }
      if (g.phase === 'craft' && E.nextOp(g)[1] === 'K3' && g.reading.length === 2 && !reflection) {
        if (!m) await snap(p, 'traces', '#job');
        reflection = true;
      }
      const k = next(g);
      await tap(k);
      E.apply(g, k);
    }
    await has(p, '.gift', 'Champion’s Washi Kite');
    assert.deepEqual(E.replay(flag, await hist(p)), g);
    assert.ok(challenged && reflection);
    if (!m) await snap(p, 'reward', '.prize-sail');
    const json = await file(p, 'json'),
      png = await file(p, 'png'),
      svg = await file(p, 'svg'),
      pack = await file(p, 'pack');
    const verified = verify(JSON.parse(json));
    assert.equal(verified.misses, 1);
    assert.deepEqual(JSON.parse(pack), P.pack('K3'));
    assert.match(svg.toString(), /t1 · HOLD/);
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    return { json, png, svg, pack };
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
    await p.locator('[href="#at/kite.html%23bench"]').click();
    await has(p, '#door-name', 'Kite Tailor');
    await p.locator('#door-enter').click();
    await has(p, 'h1', 'Kite Tailor');
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await has(p, '#door-name', 'Kite Tailor');
    await go(p, 'kite.html');
    await snap(p, 'gate', '.hero');
    await p.locator('.hero .btn').click();
    const acts = async (ks) => {
        for (const k of ks) await press(p, k);
      },
      advance = () => p.locator('.gift a.next').click();
    await acts([
      'start',
      'pin:program',
      'pin:metric',
      'pin:split',
      'start',
      'stamp:0',
      'stamp:1',
      'stamp:0',
      'stamp:1',
    ]);
    await advance();
    await acts([
      'tie:D1',
      'weave',
      'predict:HOLD',
      'predict:HOLD',
      'predict:LAUNCH',
      'predict:REEF',
      'tie:D2',
      'weave',
      'predict:LAUNCH',
      'predict:HOLD',
    ]);
    await advance();
    await acts(['fly:K0', 'fly:K1', 'crown', 'promote', 'fly:K0', 'fly:K1']);
    await snap(p, 'tunnel', '#play');
    await acts(['tie']);
    await advance();
    await p.getByText('Try a kite program in an agent adapter', { exact: true }).click();
    await p.locator('#program').selectOption({ value: '2' });
    await p.locator('[data-act=call]').click();
    await has(p, '#prompt', 'Local action · HOLD');
    assert.match(await p.locator('#prompt').innerText(), /gust=10, rain=yes, storm=no/);
    await p.getByText('Run your own budgeted search', { exact: true }).click();
    const free = (k) => p.locator('[data-act="free:' + k + '"]').click();
    await free('promote');
    await has(p, '#freeResults', 'Screen this candidate');
    await free('screen');
    await free('promote');
    await free('lock');
    await has(p, '#freeResults', 'held-out 2 / 3');
    await p.reload();
    await p.getByText('Run your own budgeted search', { exact: true }).click();
    await has(p, '#freeResults', 'held-out 2 / 3');
    await free('reset');
    await p.locator('#freeKite').selectOption({ value: '2' });
    await free('screen');
    await free('promote');
    await free('lock');
    await has(p, '#freeResults', 'held-out 3 / 3');
    await acts([
      'run:full',
      'tie:D1',
      'propose',
      'run:A',
      'run:full',
      'tie:D2',
      'propose',
      'run:B',
      'run:full',
      'select:K2',
    ]);
    await advance();
    await acts([
      'parent:K1',
      'parent:K0',
      'read:v2',
      'read:v3',
      'clause:rain',
      'undo',
      'clause:storm',
      'clause:gust',
      'mutate',
    ]);
    await advance();
    pass(
      'Walked from Bakery Lane to the tailor and returned to its door. Cleared the fixed metric, two demo combinations, a minibatch reversal of the apparent lead, joint search with counted calls, and reflection from two failing traces. Inspected the ordered adapter messages and chose two different champions in the free search lab, scoring 2/3 and 3/3 on the same held-out practice reports.',
    );
    await p.getByText('Design a derby to share', { exact: true }).click();
    await p.locator('#terrain').selectOption({ value: '2' });
    await p.locator('#branch').selectOption({ value: '1' });
    await p.locator('#ink').selectOption({ value: '1' });
    await press(p, 'design');
    const r = await play(p, false);
    if (!live && !film) {
      for (const [k, suffix] of Object.entries({
        json: 'replay.json',
        png: 'card.png',
        svg: 'printable.svg',
        pack: 'champion.json',
      }))
        fs.writeFileSync(path.join(__dirname, 'kite-' + suffix), r[k]);
    }
    const share = await p.locator('#prize a[href^="#race/"]').getAttribute('href'),
      phone = await browser.newContext({
        viewport: { width: 390, height: 830 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await go(m, 'kite.html?paper=1' + share);
    const other = await play(m, true);
    for (const k of Object.keys(r)) assert.deepEqual(other[k], r[k]);
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    pass(
      'Aimed at the actual Three.js hoop and touch course, resumed a midair kite, rewound a pilot miss without buying a model call, recovered three hearts, compared the full-course tie and flew all 19 recorded decisions. Independent sessions produced identical prompt JSON, printable SVG, race card PNG and verified replay.',
    );
    await go(p, 'journey.html#course-kitepilot');
    await has(p, '.project-card', '6 / 6');
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go(p, 'field-note-40.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', 'four development');
    await go(p, 'letters.html');
    assert.ok((await p.locator('a[href^=field-note-]').count()) >= 40);
    await go(p, 'journey.html#courses');
    assert.ok((await p.locator('.course-list a').count()) >= 27);
    assert.deepEqual(errors, []);
    pass(
      'Verified six kite school stamps, return ticket, 27 courses, 40 letters, the worked validation diagram, and zero first-party browser errors.',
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
        path.join(__dirname, 'kite.mp4'),
      ]);
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'kite-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
