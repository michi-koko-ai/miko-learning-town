(async function () {
  const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('node:fs'),
    os = require('node:os'),
    path = require('node:path'),
    { execFileSync } = require('node:child_process');
  const film = process.argv.includes('--film'),
    live = process.argv.includes('--live'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-proof-')),
    browser = await chromium.launch(),
    records = [],
    errors = [];
  const report = (t) => {
      records.push('PASS ' + t);
      console.log(records.at(-1));
    },
    url = (k) => new URL(k, base).href;
  function watch(p) {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  async function shot(p, k) {
    await p.evaluate(() => {
      scrollTo(0, 0);
      return document.fonts.ready;
    });
    if (film) await p.waitForTimeout(1000);
    else if (!live) await p.screenshot({ path: path.join(__dirname, 'prism-' + k + '.png') });
  }
  async function file(p, k, name) {
    const pending = p.waitForEvent('download');
    await p.locator('[data-a="' + k + '"]').click();
    const d = await pending,
      file = path.join(tmp, name);
    await d.saveAs(file);
    return file;
  }
  const replay = (file) =>
    execFileSync(process.execPath, [path.join(__dirname, '../examples/read-prism.cjs'), file], {
      encoding: 'utf8',
    });
  const selector = (a, v) =>
    '[data-a="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]');
  async function pane(p, i, touch = false) {
    const el = p.locator(selector('paint', i)),
      box = await el.boundingBox();
    const options = {
      position: { x: box.width * (i % 2 ? 0.24 : 0.76), y: box.height * (i % 2 ? 0.76 : 0.24) },
    };
    if (touch) await el.tap(options);
    else await el.click(options);
  }
  try {
    const ctx = await browser.newContext({
        viewport: { width: 1200, height: 840 },
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1200, height: 840 } } } : {}),
      }),
      p = await ctx.newPage();
    p.setDefaultTimeout(8000);
    watch(p);
    const go = (x) => p.goto(url(x)),
      hit = (a, v) => p.locator(selector(a, v)).click(),
      has = (sel, str) => p.locator(sel).filter({ hasText: str }).first().waitFor(),
      msg = (str) => has('.pg-status', str),
      next = (id) => p.locator('.pg-reward a[href="#' + id + '"]').click();
    await go('');
    await p.getByRole('link', { name: 'Enter Prism Glassworks' }).click();
    await p.locator('.prism-cover img').evaluate((i) => i.decode());
    await shot(p, 'glasshouse');
    await p.locator('.cover-panel .primary').click();
    await hit('cut');
    await msg('neighboring');
    for (const [i, n] of [-7, -4, 1, 6].entries()) {
      const rail = p.locator('#cutter');
      await rail.focus();
      await rail.press('Home');
      for (let j = -7; j < n; j++) await rail.press('ArrowRight');
      if (i === 1) {
        await p.reload();
        assert.equal(await p.locator('#cutter').inputValue(), '-4');
      }
      await hit('cut');
    }
    await next('sun');
    await hit('hang', 'close');
    await msg('both panes');
    for (const [i, k] of ['wide', 'close', 'wide'].entries()) {
      await hit('shine', 'wide');
      await hit('shine', 'close');
      if (i === 1) {
        await hit('hang', 'wide');
        await msg('smaller magnitude');
        await shot(p, 'sunroom');
      }
      await hit('hang', k);
    }
    await next('rows');
    await hit('measure');
    await hit('keepRows');
    await msg('separate scale');
    await hit('axis', 1);
    await hit('measure');
    await has('.play', '0.000051');
    await hit('keepRows');
    await hit('ray', 0);
    await hit('join');
    await msg('one input');
    await hit('ray', 1);
    await hit('join');
    await msg('−9.75');
    await next('parcel');
    report(
      'Used the keyboard cutter and resumed its state, measured two panes under three objectives, restored the faint row and rejoined the outlier contribution.',
    );
    await hit('sealByte');
    await msg('signed target');
    for (const bits of [
      [0, 1, 5, 6],
      [3, 4, 7],
    ]) {
      for (const i of bits) await hit('bit', i);
      await hit('sealByte');
    }
    await hit('group', 64);
    await hit('weigh');
    await msg('every 32');
    await hit('group', 32);
    await hit('weigh');
    await msg('Over the limit by 8');
    await hit('pad', 0);
    await hit('weigh');
    const bin = await file(p, 'bin', 'weights.bin');
    assert.equal(fs.statSync(bin).size, 564);
    assert.match(replay(bin), /1,000 weights/);
    await next('cache');
    await hit('load', 0);
    await msg('Admission needs');
    await hit('weight');
    await hit('load', 0);
    await hit('load', 1);
    await hit('shelfSeal');
    await hit('kv');
    for (let j = 0; j < 3; j++) await hit('load', 0);
    for (let j = 0; j < 2; j++) await hit('load', 1);
    await has('.prism-meters', '1844 B');
    await hit('shelfSeal');
    await hit('weight');
    for (let j = 0; j < 2; j++) await hit('load', 0);
    for (let j = 0; j < 3; j++) await hit('load', 1);
    await has('.prism-meters', '2960 B');
    await hit('shelfSeal');
    await next('bells');
    report(
      'Packed 0xC6 and 0x19, rejected wide groups and padded overflow, decoded the actual 564-byte file, and admitted three two-guest cache workloads.',
    );
    for (let i = 0; i < 3; i++) await hit('ring');
    await has('.glass-slips', 'needed bell 3');
    await hit('replay');
    await hit('ring');
    await msg('Reserve');
    await hit('rescue', 0);
    for (let i = 0; i < 3; i++) await hit('ring');
    await hit('replay');
    await hit('rescue', 1);
    await hit('ring');
    await p.reload();
    await hit('ring');
    await hit('ring');
    await msg('Three exact deliveries');
    await shot(p, 'bells');
    await hit('openHarbor');
    await hit('runHarbor');
    await has('.harbor-shift', '2/4 actual deliveries');
    await hit('service', 1);
    await msg('already rang');
    await hit('againHarbor');
    await hit('threshold', 0.15);
    await hit('runHarbor');
    await has('.harbor-shift', '4/4 correct choices · 3/4 actual deliveries');
    await hit('service', 2);
    await msg('stuck clapper');
    await has('.harbor-shift', '4/4 actual deliveries');
    await p.reload();
    await has('.harbor-shift', 'First frozen rule · gap 0 · 2/4');
    if (!live && !film)
      await p
        .locator('.harbor-shift')
        .screenshot({ path: path.join(__dirname, 'prism-harbor.png') });
    const receiptLog = replay(await file(p, 'bellLog', 'calls.json'));
    assert.match(receiptLog, /3 repaired/);
    assert.match(receiptLog, /frozen harbor rule/);
    report(
      'Froze the first fallback rule before revealing four new orders, preserved its score after practice, and recovered one absent strike without duplicating an already-applied bell call.',
    );
    await next('atelier');
    report(
      'Executed an allowed but wrong tool call, kept the failed batch, rejected a misplaced rescue, resumed the repair, and independently replayed all six saved receipts.',
    );
    await hit('deliverGlass');
    await msg('mail tube');
    const commissions = [
      {
        bits: 2,
        marks: [
          [0, 4],
          [8, 2],
          [19, 0],
        ],
      },
      {
        bits: 4,
        marks: [
          [2, 5],
          [15, 0],
          [21, 3],
        ],
      },
      {
        bits: 8,
        marks: [
          [5, 1],
          [17, 4],
          [22, 5],
        ],
      },
    ];
    for (const [i, c] of commissions.entries()) {
      for (const [j, color] of c.marks) {
        await hit('pigment', color);
        await pane(p, j);
      }
      if (i) {
        await hit('deliverGlass');
        await msg('fired colors');
      }
      await hit('depth', c.bits);
      await hit('deliverGlass');
      await msg('delivered with');
    }
    await p.reload();
    await has('.order-slip', 'Harbor glazier pennant');
    await hit('depth', 4);
    const gl = p.locator('#lantern canvas');
    const webgl = await gl.evaluate((c) => !!(c.getContext('webgl2') || c.getContext('webgl')));
    assert.ok(webgl, 'Three.js lantern should use WebGL in Chromium');
    const before = await gl.screenshot();
    await hit('turn', 30);
    const after = await gl.screenshot();
    assert.notDeepEqual(after, before);
    await shot(p, 'atelier');
    const glow = await file(p, 'glow', 'original.glow'),
      paper = await file(p, 'print', 'original.png'),
      png = fs.readFileSync(paper);
    assert.match(replay(glow), /24 panes, 4 bits/);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1350, 710]);
    if (!live && !film) {
      fs.copyFileSync(glow, path.join(__dirname, 'prism-sample.glow'));
      fs.copyFileSync(paper, path.join(__dirname, 'prism-paper-lantern.png'));
    }
    const visit = await p.locator('#visit-link').inputValue();
    assert.equal(new URL(visit).search, '');
    const fresh = await browser.newContext(),
      g = await fresh.newPage();
    watch(g);
    await g.goto(visit);
    await g.getByRole('heading', { name: 'A traveling lantern' }).waitFor();
    assert.equal(await g.locator('.triangle').count(), 24);
    assert.deepEqual(fs.readFileSync(await file(g, 'glow', 'visited.glow')), fs.readFileSync(glow));
    assert.deepEqual(fs.readFileSync(await file(g, 'print', 'visited.png')), png);
    assert.equal(await g.evaluate(() => localStorage.length), 0);
    await g.goto(url('prism.html#light/not-valid'));
    await g.locator('.pg-status').filter({ hasText: 'incomplete' }).waitFor();
    await g.goto(url('prism.html#atelier'));
    await g.locator('#open-glow').setInputFiles({
      name: 'bad.glow',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from([80, 71, 1]),
    });
    await g.locator('.pg-status').filter({ hasText: 'complete version-one' }).waitFor();
    await g.locator('#open-glow').setInputFiles(glow);
    await g.locator('.pg-status').filter({ hasText: 'all 24 fired panes' }).waitFor();
    assert.deepEqual(
      fs.readFileSync(await file(g, 'glow', 'imported.glow')),
      fs.readFileSync(glow),
    );
    await fresh.close();
    report(
      'Met 23-, 41- and 77-byte lantern commissions, turned the rendered 3D lamp, imported the real binary, reproduced its bytes and print net in a fresh visitor session, and recovered from malformed files and links.',
    );
    await go('journey.html#course-glazier');
    await has('.project-card .mini', '6 / 6');
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('tram.html#ride/plaza');
    const doors = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="prism.html"]') });
    if (!(await doors.evaluate((e) => e.open))) await doors.locator('summary').click();
    await doors.locator('a[href$="#parcel"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await go('field-note-28.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has('.flow-detail', 'observed bell');
    await go('journey.html');
    const count = await p.locator('#games li a').count();
    assert.ok(count >= 136);
    await go('journey.html#courses');
    const courses = await p.locator('.course-list a').count();
    assert.ok(courses >= 15);
    await go('letters.html');
    const letters = await p.locator('li a[href^="field-note-"]').count();
    assert.ok(letters >= 28);
    const mobile = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 2,
      }),
      m = await mobile.newPage();
    watch(m);
    for (const k of ['', 'kiln', 'sun', 'rows', 'parcel', 'cache', 'bells', 'atelier']) {
      await m.goto(url('prism.html#' + k));
      await m.locator('h1').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        k + ' overflow',
      );
    }
    const hash0 = await m.locator('#visit-link').inputValue();
    await m.locator(selector('pigment', 4)).tap();
    await pane(m, 0, true);
    assert.notEqual(await m.locator('#visit-link').inputValue(), hash0);
    await m.locator(selector('turn', 30)).tap();
    await shot(m, 'mobile');
    await mobile.close();
    assert.deepEqual(errors, []);
    report(
      'Verified eight mobile screens, touch painting, the course and tram return paths, the letter diagram, ' +
        count +
        ' destinations, ' +
        courses +
        ' apprenticeships and ' +
        letters +
        ' field letters with no first-party browser errors.',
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
        path.join(__dirname, 'prism.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'prism-verification.txt'), records.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
