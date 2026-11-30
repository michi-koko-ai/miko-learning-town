const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
  film = process.argv.includes('--film'),
  live = process.argv.includes('--live'),
  log = [];
(async () => {
  const b = await chromium.launch();
  try {
    const opts = film
      ? {
          recordVideo: {
            dir: fs.mkdtempSync(path.join(os.tmpdir(), 'canal-film-')),
            size: { width: 1000, height: 725 },
          },
        }
      : {};
    const ctx = await b.newContext({
        viewport: { width: 1320, height: 940 },
        reducedMotion: film ? 'no-preference' : 'reduce',
        ...opts,
      }),
      p = await ctx.newPage(),
      errors = [];
    p.setDefaultTimeout(7500);
    function watch(page) {
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
    }
    watch(p);
    const has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor();
    const pass = (t) => {
      log.push('PASS ' + t);
      console.log(log.at(-1));
    };
    const go = (ref) => p.goto(new URL(ref, base).href);
    const tap = (op, i) =>
      p.locator('[data-do="' + op + '"]' + (i === undefined ? '' : '[data-i="' + i + '"]')).click();
    async function setLane(n) {
      for (const [op, value] of [
        ['branch', n >> 1],
        ['arm', n % 2],
      ]) {
        const btn = p.locator('[data-do="' + op + '"]');
        if ((await btn.textContent()).includes('Lower') !== !!value) await btn.click();
      }
    }
    async function send(n, i) {
      await setLane(n);
      if (i !== undefined) await tap('stamp', i);
      await tap('send');
      if (film) await p.waitForTimeout(780);
    }
    async function snap(n) {
      if (!live && !film) {
        await p.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await p.screenshot({ path: path.join(__dirname, n + '.png') });
      }
    }
    await go('playhouse.html');
    await p.locator('.trail-door').click();
    await has('h1', 'Find your next game');
    const trailSize = await p.locator('#games li').count();
    assert.ok(trailSize >= 63);
    await has('#total', trailSize + ' matching destinations');
    await p.locator('#routes a[href="#memory"]').click();
    await p.locator('#query').fill('compact');
    assert.equal(await p.locator('#games a[href*="dream.html#suitcase"]').count(), 2);
    await p.locator('#rank').selectOption('Expert');
    assert.equal(await p.locator('#games li').count(), 1);
    await p.locator('#query').fill('zzzzz');
    await has('#next', 'No games');
    await p.locator('#clear').click();
    await go('journey.html#protocols');
    await has('#total', '5 matching destinations');
    await snap('game-trail');
    await p.locator('#games a[href="signal.html#eras"]').click();
    await has('h1', 'Two clocks');
    await send(3);
    await has('#feedback', 'Returned');
    await send(0);
    await has('#feedback', 'agreed');
    await p.reload();
    await has('.work', 'Ready bell');
    await send(1);
    await send(2, 0);
    await has('#feedback', 'requires metadata');
    await send(2, 1);
    await has('.work', 'Postmark earned');
    await go('signal.html#catalogs');
    await send(0);
    await p.locator('summary').filter({ hasText: 'Last local' }).click();
    await has('.wire-pre', 'Ferry departs at 18:00');
    await send(1);
    await send(2);
    await has('.work', 'Postmark earned');
    await p.locator('summary').filter({ hasText: 'Last local' }).click();
    await has('.wire-pre', '3 mint lanterns');
    pass(
      'Searched the complete game trail and filtered by topic/level. Legacy and modern MCP lanes preserve the correct envelopes; local resource and tool receipts match their inputs.',
    );
    await go('signal.html#cursor');
    await send(0);
    await send(0, 2);
    await has('#feedback', 'opaque cursor');
    await send(0, 1);
    await send(1);
    await has('.work', 'Postmark earned');
    await go('signal.html#parcel');
    await send(0);
    await send(1);
    await send(0, 2);
    await has('#feedback', 'server-issued');
    await send(0, 1);
    await has('#feedback', 'T8 resumes');
    await snap('canal-board');
    await send(2);
    await send(3);
    await has('.work', 'Postmark earned');
    await go('signal.html#relay');
    await send(0);
    await send(1);
    await send(2);
    await send(3);
    await has('.work', 'Postmark earned');
    await go('signal.html');
    await has('.notice', '5 / 5');
    pass(
      'All 18 deliveries complete; wrong port, missing version metadata, opaque cursor, interrupted A2A task and separate artifact routes give recoverable feedback.',
    );
    await go('journey.html#protocols');
    await has('#total', '5 of ' + trailSize);
    await p.locator('#todo').check();
    await has('#next', 'No games');
    await go('field-note-07.html');
    await p.locator('town-flow [data-step="2"]').focus();
    await p.keyboard.press('Enter');
    await has('.flow-detail', 'artifact');
    const phone = await b.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const m = await phone.newPage();
    watch(m);
    await m.goto(new URL('signal.html#catalogs', base).href);
    const mt = (op) => m.locator('[data-do="' + op + '"]').tap();
    await mt('send');
    await mt('arm');
    await mt('send');
    await mt('branch');
    await mt('arm');
    if (!live && !film) {
      await m.evaluate(() => window.scrollTo(0, 0));
      await m.screenshot({ path: path.join(__dirname, 'canal-mobile.png') });
    }
    await mt('send');
    await m.locator('.work').filter({ hasText: 'Postmark earned' }).waitFor();
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'Five unique postmarks appear in the cross-town trail, unfinished filtering works, and a full touch-only routing contract fits the phone.',
    );
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'signal-verification.txt'), log.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
