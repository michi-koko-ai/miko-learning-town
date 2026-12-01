const { chromium } = require('playwright'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process'),
  E = require('../dist/port-engine'),
  verify = require('../examples/replay-cloudberry.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    url = (s) => new URL(s, base).href;
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-port-')),
    browser = await chromium.launch(),
    errors = [],
    lines = [];
  const pass = (t) => {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    },
    size = { width: 1200, height: 820 };
  const sel = (a, v) => '[data-a="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]');
  function watch(p) {
    p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  async function shot(p, k) {
    await p.evaluate(() => document.fonts.ready);
    if (!live && !film) await p.screenshot({ path: path.join(__dirname, 'port-' + k + '.png') });
  }
  async function save(p, a, file) {
    const done = p.waitForEvent('download');
    await p.locator(sel(a)).click();
    await (await done).saveAs(file);
    return fs.readFileSync(file);
  }
  async function steer(p, n) {
    const labels = await p.locator('.sky-signs span').allTextContents(),
      now = await p.locator('#altitude').textContent(),
      cur = labels.indexOf(now.split(' · ')[1]);
    assert.ok(cur >= 0);
    for (let i = 0; i < Math.abs(cur - n); i++)
      await p.locator(sel('lane', cur < n ? 1 : -1)).click();
    await p.locator(sel('fly')).click();
  }
  async function finish(p, c, start = 0) {
    for (let leg = start; leg < 3; leg++) {
      const shift = E.rallyShift(c, leg),
        idx = shift.scores[1] >= shift.scores[0] ? 1 : 0,
        run = shift.runs[idx],
        lanes = idx ? ['P', 'Link', 'D'] : ['G0', 'Cable idle', 'G1'];
      await steer(p, idx ? 0 : 2);
      for (const mark of E.buoys(run)) await steer(p, lanes.indexOf(mark.resource));
    }
    await p.getByText('Sunrise Compass earned', { exact: true }).waitFor();
  }
  try {
    const ctx = await browser.newContext({
        viewport: size,
        ...(film ? { recordVideo: { dir: out, size } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    const go = (s) => p.goto(url(s)),
      hit = (a, v) => p.locator(sel(a, v)).click(),
      msg = (str) => p.locator('.receipt').filter({ hasText: str }).waitFor();
    async function next(k) {
      await p.locator('.board a[href="#' + k + '"]').click();
    }
    await go('');
    await p.getByRole('heading', { name: 'Bakery Lane' }).waitFor();
    await p.locator('.field-cards a[href="port.html"]').click();
    await p.locator('.hero').waitFor();
    await shot(p, 'port');
    await p.getByRole('link', { name: 'Board the first balloon' }).click();
    await hit('launch', 'decode');
    await msg('D needs');
    for (const move of ['prefill', 'mismatch', 'attach', 'decode', 'prefill', 'finish'])
      await hit('launch', move);
    await msg('Peach pennant');
    await p.locator('town-flow [data-step="2"]').click();
    assert.match(await p.locator('.flow-detail').textContent(), /one-token/);
    await next('cargo');
    await hit('weigh');
    await msg('1024');
    for (let i = 0; i < 4; i++) await hit('crate', 1);
    await hit('weigh');
    for (let i = 0; i < 2; i++) await hit('crate', 1);
    await hit('weigh');
    await msg('Origami crane');
    await next('hangar');
    await hit('protect');
    await hit('protect');
    await hit('dispatch', 'local');
    await msg('Check the other');
    await hit('hang-board', 'split');
    await shot(p, 'dispatch');
    await hit('dispatch', 'split');
    await hit('dispatch', 'local');
    await msg('Twin propellers');
    await next('cable');
    await hit('interval', 'payload');
    await msg('later');
    for (const total of [9, 5]) {
      for (const step of ['queue', 'payload', 'decodeWait', 'decodeStep'])
        await hit('interval', step);
      if (total === 9) {
        await hit('audit', 0.25);
        await msg('Include');
      }
      await hit('audit', total);
    }
    await msg('Silver cable spool');
    await next('weather');
    await hit('flag', 500);
    await msg('largest');
    for (const flag of [375, 187.5, 250, 125, 0]) await hit('flag', flag);
    await msg('Weather vane');
    pass(
      'Launched two replies, packed both KV manifests, compared two-GPU boards, reconciled the 9 and 5 ms gaps, and identified passing and zero-passing loads.',
    );
    await next('rally');
    await p.locator('details summary').filter({ hasText: 'Set up' }).click();
    await p.locator('[data-dial="0"]').selectOption('1');
    await hit('setflag');
    await p.waitForURL(/regatta\/b1-1110/);
    const c = [1, 1, 1, 0];
    await p.locator('#flight canvas').waitFor();
    await p.locator('body').click({ position: { x: 2, y: 120 } });
    await p.keyboard.press('ArrowUp');
    await hit('fly');
    await msg('other route');
    await hit('clock');
    await hit('clock');
    await hit('clock');
    await p.locator('.meter').filter({ hasText: '1 / 3 hearts' }).waitFor();
    await hit('fly');
    await p.reload();
    await hit('refit');
    await msg('New silk');
    await shot(p, 'rally');
    const ticket = p.url();
    await finish(p, c);
    const ledger = await save(p, 'json', path.join(out, 'host.json')),
      pic = await save(p, 'png', path.join(out, 'host.png')),
      packet = verify(JSON.parse(ledger));
    assert.equal(packet.state.repairs, 1);
    assert.equal(pic.readUInt32BE(16), 960);
    assert.equal(pic.readUInt32BE(20), 660);
    if (!live && !film) fs.writeFileSync(path.join(__dirname, 'port-sample.json'), ledger);
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(ticket);
    await m.locator(sel('lane', -1)).tap();
    for (let i = 0; i < 3; i++) await m.locator(sel('fly')).tap();
    await m.locator(sel('refit')).tap();
    await finish(m, c);
    assert.deepEqual(await save(m, 'json', path.join(out, 'guest.json')), ledger);
    assert.deepEqual(await save(m, 'png', path.join(out, 'guest.png')), pic);
    for (const k of ['', 'launch', 'cargo', 'hangar', 'cable', 'weather', 'rally']) {
      await m.goto(url('port.html#' + k));
      await m.locator('h1').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'phone overflow ' + k,
      );
      if (k === 'cable') await shot(m, 'phone');
    }
    const low = await phone.newPage();
    watch(low);
    await low.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/i.test(type) ? null : original.call(this, type, ...rest);
      };
    });
    await low.goto(url('port.html#regatta/b1-9999'));
    await low.locator('.flight-alt:visible').waitFor();
    assert.match(await low.locator('.receipt').textContent(), /Unrecognized/);
    await low.locator(sel('lane', -1)).tap();
    await low.locator(sel('fly')).tap();
    assert.match(await low.locator('.gate-note').textContent(), /token 1/);
    await phone.close();
    pass(
      'Flew all three Nimbus legs, recovered from zero hearts after reload, earned six keepsakes and reproduced the host’s PNG and event ledger with a fresh mobile guest.',
    );
    await go('journey.html#course-aeronaut');
    await p.locator('.course-stops li').first().waitFor();
    assert.equal(await p.locator('.course-stops li').count(), 6);
    assert.match(await p.locator('.project-card').textContent(), /6 \/ 6/);
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course', exact: true }).click();
    await go('field-note-32.html');
    await p.locator('town-flow [data-step="2"]').click();
    assert.match(await p.locator('.flow-detail').textContent(), /42 ms/);
    await go('walk.html#at/' + encodeURIComponent('port.html#rally'));
    await p.locator('#door-place').waitFor();
    await go('port.html?street=' + encodeURIComponent('port.html#rally') + '#rally');
    await p.getByRole('link', { name: 'Back to my street', exact: true }).click();
    assert.equal(decodeURIComponent(new URL(p.url()).hash), '#at/port.html#rally');
    assert.deepEqual(errors, []);
    pass(
      'Verified the earned apprenticeship, exact town return address, worked field-letter diagram and seven mobile views without first-party browser errors.',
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
        path.join(__dirname, 'port.mp4'),
      ]);
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'port-verification.txt'), lines.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
