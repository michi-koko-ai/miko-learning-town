const { chromium } = require('playwright'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/bazaar-engine'),
  verify = require('../examples/replay-bazaar.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    url = (s) => new URL(s, base).href,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-bazaar-')),
    browser = await chromium.launch(),
    errors = [],
    notes = [],
    size = { width: 1200, height: 840 };
  const sel = (a, v) => '[data-a="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]');
  function watch(p) {
    p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  function pass(s) {
    notes.push('PASS ' + s);
    console.log(notes.at(-1));
  }
  async function shot(p, k) {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(film ? 620 : 210);
    if (!live && !film) await p.screenshot({ path: path.join(__dirname, 'bazaar-' + k + '.png') });
  }
  async function download(p, a, name) {
    const d = p.waitForEvent('download');
    await p.locator(sel(a)).click();
    await (await d).saveAs(name);
    return fs.readFileSync(name);
  }
  async function flight(p, c, mobile = false) {
    const click = async (a, v) => {
      const l = p.locator(sel(a, v));
      mobile ? await l.tap() : await l.click();
    };
    for (let leg = 0; leg < 3; leg++) {
      const set = E.manifest(c, leg),
        good = set.top.map((t) => (t ? 0 : 1));
      const attempts = leg === 0 ? 4 : 1;
      for (let attempt = 0; attempt < attempts; attempt++) {
        const desired = attempt < attempts - 1 ? good.map((n, i) => (i === 0 ? 1 - n : n)) : good;
        for (let i = 0; i < 3; i++) {
          const b = p.locator(sel('turn', i));
          if (((await b.getAttribute('aria-pressed')) === 'true') !== Boolean(desired[i])) {
            if (!mobile && leg === 0 && attempt === 0) {
              await p.locator('#track').focus();
              await p.keyboard.press(String(i + 1));
            } else await click('turn', i);
          }
        }
        await click('cmd', 'launch');
        if (leg === 0 && attempt === 0 && !mobile) {
          await click('auto');
          await click('auto');
          await click('auto');
        } else {
          await click('advance');
          if (leg === 1) {
            await p.reload();
            await p.locator('#levers [disabled]').first().waitFor();
          }
          await click('advance');
          await click('advance');
        }
        if (attempt < attempts - 1) {
          await click('cmd', attempt === 2 ? 'rest' : 'retry');
        } else if (leg < 2) {
          if (leg === 1 && !mobile) await shot(p, 'rail');
          await click('cmd', 'next');
        }
      }
    }
    await p.getByText('Maple Switch Whistle earned', { exact: true }).waitFor();
  }
  try {
    const ctx = await browser.newContext({
        viewport: size,
        reducedMotion: film ? 'no-preference' : 'reduce',
        ...(film ? { recordVideo: { dir, size } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    const go = (s) => p.goto(url(s)),
      hit = (a, v) => p.locator(sel(a, v)).click(),
      msg = (t) => p.locator('.receipt').filter({ hasText: t }).waitFor(),
      next = (k) => p.locator('.board a[href="#' + k + '"]').click();
    await go('');
    await p.locator('.field-cards a').filter({ hasText: 'Tanuki Tool Bazaar' }).click();
    await p.locator('#door-name').filter({ hasText: 'Shutter Street' }).waitFor();
    await p.locator('#door-enter').click();
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await p.locator('#door-enter').click();
    await p.getByRole('link', { name: 'Market gate', exact: true }).click();
    await shot(p, 'gate');
    await p.getByRole('link', { name: 'Enter Shutter Street' }).click();
    await hit('shutter', 'tea');
    await p.locator('.shop-door.lift[data-v="tea"]').waitFor();
    assert.equal(await p.locator('.stall').count(), 2);
    await hit('shutter', 'parcel');
    await p.locator('.shop-door.lift[data-v="parcel"]').waitFor();
    await hit('layout', 'eager');
    await hit('pick', 'parcel.track');
    await hit('locate');
    await msg('exceed');
    await hit('layout', 'search');
    await p.locator('#query').fill('tulip');
    await p.locator('#stall-search button').click();
    assert.equal(await p.locator('.stall').count(), 0);
    await p.locator('#query').fill('parcel');
    await p.locator('#stall-search button').click();
    assert.equal(await p.locator('.stall').count(), 2);
    await hit('pick', 'parcel.redirect');
    await hit('locate');
    await msg('read-only');
    await hit('pick', 'parcel.track');
    await shot(p, 'shutters');
    await hit('locate');
    await msg('Brass Shutter Key');
    await next('fold');
    for (let i = 0; i < 3; i++) {
      await hit('recipe', 'parcel-status-card');
      if (i === 1) {
        await hit('skillrun');
        await msg('reference');
        await hit('reference');
      }
      if (i === 2) {
        await hit('skillrun');
        await msg('missing tool');
        await hit('dependency');
        await hit('install');
      }
      await hit('skillrun');
    }
    await msg('Origami Recipe Cat');
    await next('search');
    await hit('scene', 'call');
    await msg('does not follow');
    for (const [i, flow] of Object.values(E.definitions).entries()) {
      for (const v of flow.steps) {
        if (i === 2 && v === 'app_search') {
          await hit('market', 'Mint');
          await hit('scene', v);
          await msg('from Coral');
          await hit('market', 'Coral');
          await p.reload();
        }
        await hit('scene', v);
      }
    }
    await msg('Search Lantern');
    await hit('width', 2);
    assert.match(await p.locator('.machine').textContent(), /6\/6 · top choice correct 5\/6/);
    await next('pages');
    await hit('first');
    await hit('commit');
    await msg('partial');
    await hit('guess');
    await msg('exact server ticket');
    await hit('more');
    await hit('commit');
    await hit('bell');
    await msg('listener');
    await hit('listen');
    await hit('bell');
    await p.reload();
    await p.getByText(/Committed parcel.track field · id · R7 \(stale\)/).waitFor();
    await hit('first');
    await hit('more');
    await hit('commit');
    await p.getByText(/Committed parcel.track field · ticket · R8/).waitFor();
    await p
      .getByText(
        /Opened lantern.count · retired tea.lookup · changed parcel.track, parcel.redirect/,
      )
      .waitFor();
    await hit('legacy', 'stream');
    await hit('legacy', 'session');
    await msg('River Ferry Pass');
    await next('counter');
    await hit('load');
    await hit('draft', 'id');
    await hit('deliver');
    await msg('revision changed');
    await hit('load');
    await hit('deliver');
    await msg('schema rejected');
    await hit('draft', 'ticket');
    await hit('sign', 'Moon Stall');
    await hit('deliver');
    await msg('matching approval');
    await hit('sign', 'Plum Gate');
    await hit('deliver');
    await msg('Retry');
    await p.reload();
    await hit('deliver');
    await msg('Stamped Parcel Seal');
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem('miko-bazaar-v1/room/counter')).store.receipts.length,
      ),
      1,
    );
    await next('rail');
    pass(
      'Located a parcel within 330 toy tokens, ran selected recipes in three host fixtures, and completed three discovery choreographies including private client search.',
    );
    pass(
      'Reassembled both MCP pages after the change bell; a stale schema, old arguments and the wrong signed destination all left the parcel untouched. The exact retry reused one effect receipt.',
    );
    await p.locator('details summary').filter({ hasText: 'Make a market flag' }).click();
    for (const [i, v] of [1, 2, 1].entries())
      await p.locator('[data-dial="' + i + '"]').selectOption(String(v));
    await hit('make');
    await p.getByRole('link', { name: 'Guest ticket · t1-121', exact: true }).waitFor();
    await p.locator('#track canvas').first().waitFor();
    const ticket = p.url(),
      cfg = [1, 2, 1];
    await flight(p, cfg);
    await hit('sound');
    await msg('played all nine');
    const melody = await download(p, 'wav', path.join(dir, 'host.wav'));
    assert.equal(melody.toString('ascii', 0, 4), 'RIFF');
    assert.equal(melody.readUInt32LE(24), 16000);
    assert.equal(melody.length, 44 + 16000 * 0.29 * 9 * 2);
    await shot(p, 'whistle');
    const packet = await download(p, 'json', path.join(dir, 'host.json')),
      picture = await download(p, 'postcard', path.join(dir, 'host.png')),
      res = verify(JSON.parse(packet));
    assert.equal(res.state.repairs, 1);
    assert.equal(res.state.seals[2].output.executed, false);
    assert.match(res.state.seals[2].output.result, /closed in Coral/);
    assert.equal(picture.readUInt32BE(16), 960);
    if (!film && !live) {
      fs.writeFileSync(path.join(__dirname, 'bazaar-sample.json'), packet);
      fs.writeFileSync(path.join(__dirname, 'bazaar-whistle.wav'), melody);
    }
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(ticket);
    await m.locator(sel('plan')).tap();
    await m.locator('.rail-plan:visible').waitFor();
    await shot(m, 'phone');
    await flight(m, cfg, true);
    assert.deepEqual(await download(m, 'json', path.join(dir, 'guest.json')), packet);
    assert.deepEqual(await download(m, 'postcard', path.join(dir, 'guest.png')), picture);
    assert.deepEqual(await download(m, 'wav', path.join(dir, 'guest.wav')), melody);
    for (const k of ['', 'signs', 'fold', 'search', 'pages', 'counter', 'rail']) {
      await m.goto(url('bazaar.html#' + k));
      await m.locator('h1').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'overflow ' + k,
      );
    }
    const no = await phone.newPage();
    watch(no);
    await no.addInitScript(() => {
      const fn = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...a) {
        return /webgl/i.test(t) ? null : fn.call(this, t, ...a);
      };
    });
    await no.goto(url('bazaar.html#express/bad'));
    await no.locator('.rail-plan:visible').waitFor();
    await no.locator(sel('cmd', 'launch')).tap();
    await no.locator(sel('advance')).tap();
    await no.locator('#levers [disabled]').first().waitFor();
    await phone.close();
    await go('journey.html#course-switchkeeper');
    await p.locator('.course-stops li').first().waitFor();
    assert.equal(await p.locator('.course-stops li').count(), 6);
    assert.match(await p.locator('.project-card').textContent(), /6 \/ 6/);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('field-note-34.html');
    await p.locator('town-flow [data-step="2"]').click();
    assert.match(await p.locator('.flow-detail').textContent(), /stale|list_changed|new/i);
    await go('letters.html');
    assert.ok((await p.locator('li a[href^="field-note-"]').count()) >= 34);
    await go('journey.html#courses');
    assert.ok((await p.locator('.course-list a').count()) >= 21);
    assert.deepEqual(errors, []);
    pass(
      'Drove three real turnouts on automatic, keyboard and touch controls, repaired the cart, resumed an in-flight revision change and reproduced an identical guest ledger, postcard and nine-note whistle WAV. All six stamps, the field-letter diagram and seven mobile views passed.',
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
        path.join(__dirname, 'bazaar.mp4'),
      ]);
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'bazaar-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
