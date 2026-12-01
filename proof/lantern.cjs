const { chromium } = require('playwright'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/lantern-engine'),
  solver = require('./lantern-engine.cjs'),
  verify = require('../examples/replay-lantern.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    url = (s) => new URL(s, base).href,
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lucky-fox-')),
    browser = await chromium.launch(),
    errors = [],
    lines = [],
    size = { width: 1180, height: 840 };
  function watch(p) {
    p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  const pass = (t) => {
    lines.push('PASS ' + t);
    console.log(lines.at(-1));
  };
  const sel = (a, v) => '[data-a="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]');
  async function snap(p, k) {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(film ? 650 : 180);
    if (!live && !film) await p.screenshot({ path: path.join(__dirname, 'lantern-' + k + '.png') });
  }
  async function download(p, a, f) {
    const pending = p.waitForEvent('download');
    await p.locator(sel(a)).click();
    await (await pending).saveAs(f);
    return fs.readFileSync(f);
  }
  const keys = {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    strike: 'e',
    undo: 'z',
  };
  async function drive(p, list, touch = false) {
    for (const k of list) {
      if (!touch && keys[k]) await p.keyboard.press(keys[k]);
      else if (touch) await p.locator(sel('move', k)).tap();
      else await p.locator(sel('move', k)).click();
    }
  }
  try {
    const ctx = await browser.newContext({
        viewport: size,
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    const go = (s) => p.goto(url(s)),
      hit = (a, v) => p.locator(sel(a, v)).click(),
      msg = (t) => p.locator('.receipt').filter({ hasText: t }).waitFor(),
      next = (k) => p.locator('.board a[href="#' + k + '"]').click();
    await go('');
    await p.locator('#street-frame').focus();
    await p.keyboard.down('ArrowRight');
    try {
      await p.locator('.cat.moving').first().waitFor();
      assert.equal(
        await p
          .locator('.cat.moving')
          .first()
          .evaluate((el) => getComputedStyle(el).backgroundSize),
        '300% 200%',
      );
    } finally {
      await p.keyboard.up('ArrowRight');
    }
    await p.locator('.field-cards a').filter({ hasText: 'Lucky Lantern Arcade' }).click();
    await p.locator('#door-name').filter({ hasText: 'Paper Ticket Stair' }).waitFor();
    await p.locator('#door-enter').click();
    await p.getByRole('heading', { name: 'Paper Ticket Stair' }).waitFor();
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await p.locator('#door-name').filter({ hasText: 'Paper Ticket Stair' }).waitFor();
    await p.locator('#door-enter').click();
    await p.getByRole('link', { name: 'Festival gate', exact: true }).click();
    await snap(p, 'gate');
    await p.getByRole('link', { name: 'Open the festival gate' }).click();
    await hit('bells');
    assert.equal(await p.locator(sel('bells')).getAttribute('aria-pressed'), 'true');
    await hit('wheel', 15);
    await hit('pull');
    await hit('wheel', 5);
    await msg('action-time');
    await hit('run');
    for (let i = 0; i < 3; i++) await hit('cover', 0);
    await hit('snack');
    await hit('cover', 1);
    await hit('wheel', 5);
    await hit('pull');
    await hit('run');
    await hit('cover', 1);
    await msg('Paper Pinwheel');
    const receipts = await p.evaluate(
      () => JSON.parse(localStorage.getItem('miko-lantern-v1/room/draw')).receipts,
    );
    for (const [i, r] of receipts.entries()) {
      const wheel = i === 0 ? 15 : 5,
        scout = r.slip <= wheel;
      assert.equal(r.action, scout ? 'Scout' : 'Archive');
      assert.equal(r.p, (scout ? wheel : 20 - wheel) / 20);
      assert.equal(r.reward, Number(i === 0 ? scout : !scout));
    }
    assert.equal(receipts.length, 2);
    await next('mail');
    for (const [i, m] of [
      ['1', 'pending', 'pending'],
      ['1', '0', 'pending'],
    ].entries()) {
      for (const [k, v] of m.entries()) await hit('mail', ['A', 'B', 'C'][k] + '-' + v);
      if (i === 0) {
        await hit('mail', 'B-0');
        await hit('sort');
        await msg('Check B');
        await hit('mail', 'B-pending');
      }
      await hit('sort');
    }
    await msg('Echo Envelope');
    await next('weights');
    for (const row of [1, 3, 4, 6]) await hit('match', row);
    await hit('weigh');
    await hit('divisor', 'ips-6');
    await hit('divisor', 'snips-16/3');
    await hit('balance');
    await hit('rare', 20);
    await msg('Bronze Bellweight');
    await next('mirror');
    await hit('forge', '0');
    await msg('Keep the sign');
    for (const v of ['8/15', '0']) await hit('forge', v);
    await p.reload();
    await p.getByRole('heading', { name: 'Temper shield piece 3' }).waitFor();
    await snap(p, 'forge');
    for (const v of ['-4/5', '4/15', '0', '4/15']) await hit('forge', v);
    await msg('Mirror Mask');
    await next('bridge');
    await hit('support', 'Sealed');
    await hit('scope', 'invent');
    await msg('cannot create');
    await hit('scope', 'slice');
    await hit('rate', '0.1');
    await hit('utility', '7/15');
    await msg('Moon Bridge Charm');
    await hit('practice');
    await hit('support', 'Sealed');
    await hit('scope', 'alternate');
    await hit('rate', '0.25');
    await hit('utility', '3/16');
    await msg('Moon Bridge Charm');
    await hit('share', 0);
    await hit('cohort');
    await p.getByText(/No Archive support/).waitFor();
    await hit('share', 1);
    await hit('cohort');
    await p.getByText(/draw contains zero matching actions/).waitFor();
    await hit('share', 5);
    await hit('cohort');
    await p.getByText(/2 observed target actions/).waitFor();
    await next('duel');
    await p.locator('#arena canvas').waitFor();
    await p.locator('details summary').filter({ hasText: 'Make a festival flag' }).click();
    await p.locator('[data-dial="2"]').selectOption('1');
    await hit('make');
    await p.waitForURL(/festival\/f1-001/);
    await p.getByRole('link', { name: 'Guest ticket · f1-001', exact: true }).waitFor();
    const guestURL = p.url(),
      cfg = [0, 0, 1],
      game = E.session(cfg),
      bad = solver.routeCrate(game.map, game.state, 1, game.map.pads[0]);
    assert.ok(bad);
    const prefix = [...bad, 'strike', 'strike', 'strike', 'rest', 'rewind'];
    await p.locator('#arena').focus();
    await drive(p, prefix.slice(0, -2));
    assert.deepEqual(
      await p.evaluate(() => JSON.parse(localStorage.getItem('miko-lantern-v1/log/f1-001'))),
      prefix.slice(0, -2),
    );
    await p.getByText(/Koko has a mooncake/).waitFor();
    await p.reload();
    await drive(p, prefix.slice(-2));
    await p.locator('#arena').focus();
    const trail = solver.finish(E.session(cfg));
    const first = trail.indexOf('strike');
    await drive(p, trail.slice(0, first + 1));
    await msg('One fox ward opens');
    await p.reload();
    await p.locator('#arena').focus();
    await snap(p, 'duel');
    await drive(p, trail.slice(first + 1));
    await p.getByText('Foxfire Bell earned', { exact: true }).waitFor();
    await snap(p, 'bell');
    const packet = await download(p, 'scroll', path.join(tmp, 'host.json')),
      pic = await download(p, 'card', path.join(tmp, 'host.png')),
      res = verify(JSON.parse(packet));
    assert.deepEqual(res.commands, [...prefix, ...trail]);
    assert.equal(res.final.rests, 1);
    assert.equal(res.claims.length, 3);
    assert.equal(pic.readUInt32BE(16), 960);
    if (!film && !live) fs.writeFileSync(path.join(__dirname, 'lantern-sample.json'), packet);
    pass(
      'Walked from Bakery Lane, earned five keepsakes, kept an unchosen reward unseen, joined delayed mail, balanced IPS/SNIPS, forged six DR pieces, and priced both valid claim scopes.',
    );
    pass(
      'Moved and pushed through a real three-shrine maze, lost three hearts at a wrong shrine, recovered and rewound, resumed after a sealed ward, and verified the winning replay.',
    );
    const mobile = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await mobile.newPage();
    watch(m);
    await m.goto(guestURL);
    await m.locator(sel('plan')).tap();
    await m.locator('.fox-grid:visible').waitFor();
    await drive(m, [...prefix, ...trail], true);
    assert.deepEqual(await download(m, 'scroll', path.join(tmp, 'guest.json')), packet);
    assert.deepEqual(await download(m, 'card', path.join(tmp, 'guest.png')), pic);
    await snap(m, 'phone');
    for (const k of ['', 'draw', 'mail', 'weights', 'mirror', 'bridge', 'duel']) {
      await m.goto(url('lantern.html#' + k));
      await m.locator('h1').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'phone overflow ' + k,
      );
    }
    const fallback = await mobile.newPage();
    watch(fallback);
    await fallback.addInitScript(() => {
      const fn = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...args) {
        return /webgl/i.test(t) ? null : fn.call(this, t, ...args);
      };
    });
    await fallback.goto(url('lantern.html#festival/bad'));
    await fallback.locator('.fox-grid:visible').waitFor();
    await fallback.locator('button[aria-label="Floor · column 3, row 7"]').tap();
    assert.match(await fallback.locator('#position').textContent(), /column 3, row 7/);
    await mobile.close();
    await go('journey.html#course-keeperfox');
    await p.locator('.course-stops li').first().waitFor();
    assert.equal(await p.locator('.course-stops li').count(), 6);
    assert.match(await p.locator('.project-card').textContent(), /6 \/ 6/);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('field-note-33.html');
    await p.locator('town-flow [data-step="2"]').click();
    assert.match(await p.locator('.flow-detail').textContent(), /67\/90/);
    assert.equal(await p.locator('a[href*="youtube.com"]').count(), 1);
    await go('letters.html');
    assert.ok((await p.locator('li a[href^="field-note-"]').count()) >= 33);
    await go('journey.html#courses');
    assert.ok((await p.locator('.course-list a').count()) >= 20);
    assert.deepEqual(errors, []);
    pass(
      'Guest touch controls reproduced identical scroll and postcard. Seven mobile views fit, a WebGL-free device could walk the tile plan, and all six earned seals appeared in the apprenticeship.',
    );
    const video = p.video();
    await ctx.close();
    if (film)
      execFileSync('ffmpeg', [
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
        path.join(__dirname, 'lantern.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'lantern-verification.txt'), lines.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
