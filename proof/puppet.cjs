(async function () {
  const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('node:fs'),
    zlib = require('node:zlib'),
    crypto = require('node:crypto'),
    os = require('node:os'),
    path = require('node:path'),
    { execFileSync } = require('node:child_process');
  const film = process.argv.includes('--film'),
    live = process.argv.includes('--live'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'puppet-proof-')),
    browser = await chromium.launch(),
    lines = [],
    errors = [];
  const record = (t) => {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    },
    url = (k) => new URL(k, base).href;
  function watch(p) {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    p.on('requestfailed', (r) => {
      if (r.url().startsWith(base) && !r.failure()?.errorText.includes('ABORTED'))
        errors.push(r.url());
    });
  }
  async function snap(p, n) {
    await p.evaluate(() => {
      scrollTo(0, 0);
      return document.fonts.ready;
    });
    if (film) await p.waitForTimeout(560);
    else if (!live) await p.screenshot({ path: path.join(__dirname, 'puppet-' + n + '.png') });
  }
  function decodePng(data) {
    assert.equal(data.subarray(1, 4).toString(), 'PNG');
    let frames = 0,
      loops,
      size,
      seq = 0;
    const hashes = [];
    for (let pos = 8; pos < data.length;) {
      const n = data.readUInt32BE(pos),
        type = data.toString('ascii', pos + 4, pos + 8),
        body = data.subarray(pos + 8, pos + 8 + n);
      pos += 12 + n;
      if (type === 'IHDR') size = [body.readUInt32BE(0), body.readUInt32BE(4)];
      if (type === 'acTL') {
        assert.equal(body.readUInt32BE(0), 24);
        loops = body.readUInt32BE(4);
      }
      if (type === 'fcTL') {
        assert.equal(body.readUInt32BE(0), seq++);
        assert.equal(body.readUInt16BE(20), 1);
        assert.equal(body.readUInt16BE(22), 10);
        frames++;
      }
      if (type === 'fdAT') assert.equal(body.readUInt32BE(0), seq++);
      if (type === 'IDAT' || type === 'fdAT') {
        const raw = zlib.inflateSync(body.subarray(type === 'fdAT' ? 4 : 0));
        assert.equal(raw.length, 180 * (1 + 4 * 320));
        hashes.push(crypto.createHash('sha256').update(raw).digest('hex'));
      }
    }
    assert.deepEqual(size, [320, 180]);
    assert.equal(frames, 24);
    assert.equal(loops, 0);
    assert.equal(hashes.length, 24);
    assert.ok(new Set(hashes).size >= 6);
    return hashes;
  }
  try {
    const ctx = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: film ? 'no-preference' : 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 720 } } } : {}),
      }),
      p = await ctx.newPage();
    p.setDefaultTimeout(10000);
    watch(p);
    const go = (k) => p.goto(url(k)),
      button = (pg, k, v = '') => pg.locator(`[data-op="${k}"][data-v="${v}"]`),
      has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor(),
      msg = (t) => has('#stage-message', t),
      stamp = () => has('.ticket-prize', 'stamp earned');
    async function hit(k, v = '') {
      await button(p, k, v).click();
      if (film) await p.waitForTimeout(75);
    }
    async function aim(pg, x, y, touch = false) {
      const can = pg.locator('canvas[data-aim]');
      await can.scrollIntoViewIfNeeded();
      const bb = await can.boundingBox(),
        dims = await can.evaluate((n) => [n.width, n.height]),
        where = { x: (x / dims[0]) * bb.width, y: (y / dims[1]) * bb.height };
      if (touch) await can.tap({ position: where });
      else await can.click({ position: where });
    }
    async function number(x, y) {
      await p.getByLabel('Pointer X', { exact: true }).fill(String(x));
      await p.getByLabel('Pointer Y', { exact: true }).fill(String(y));
    }
    const capture = () => p.locator('.monitor canvas').evaluate((c) => c.toDataURL());
    await go('');
    const openings = p.getByRole('region', { name: 'Recent town openings' });
    assert.equal(await openings.locator('a').count(), 3);
    await p.getByRole('link', { name: 'Enter Pawprint Puppet Arcade' }).click();
    await snap(p, 'poster');
    await p.locator('.prompt-shelf summary').click();
    assert.equal(await p.locator('.prompt-shelf a').count(), 11);
    await p.getByRole('link', { name: /Enter the stage door/ }).click();
    await hit('pull');
    await msg('Place the pin');
    await aim(p, 360, 180);
    await hit('pull');
    await msg('visual pin hit');
    await hit('mode', 'css');
    await hit('pull');
    await hit('verifyPin');
    await number(12, 20);
    await hit('pull');
    await msg('outside');
    await number(568, 200);
    await hit('mode', 'device');
    await hit('pull');
    await msg('executor landed elsewhere');
    await hit('transform', 'recorded');
    await p.reload();
    assert.equal(await p.getByLabel('Pointer X', { exact: true }).inputValue(), '568');
    await snap(p, 'viewfinder');
    await hit('pull');
    await has('.carbon', '(808, 272)');
    await hit('verifyPin');
    await aim(p, 505, 204);
    await hit('mode', 'css');
    await hit('pull');
    await hit('verifyPin');
    await msg('stayed still');
    await hit('unlatch');
    await hit('pull');
    await hit('verifyPin');
    await stamp();
    record(
      'Mapped a Retina capture, a padded crop and a stretched image. Rejected padding and a copied pin, observed the latched koi despite a hit, and verified movement after releasing the catch.',
    );
    await p.getByRole('link', { name: /Visit The silhouette/ }).click();
    await hit('bin', 'absent');
    await msg('whether');
    for (const v of ['both', 'paint', 'paint', 'blocked', 'blocked', 'absent']) await hit('bin', v);
    await hit('perform', 'ref');
    await msg('disabled');
    await hit('ref', 'N9');
    await hit('perform', 'ref');
    await msg('offstage');
    await hit('ref', 'N5');
    await hit('perform', 'ref');
    await aim(p, 327, 176);
    await snap(p, 'wardrobe');
    await hit('perform', 'point');
    await hit('witness');
    await stamp();
    record(
      'Classified six props from paired observations, rejected blocked and offstage references, raised the curtain via N5 and made a canvas-only koi swim by pointing at it.',
    );
    await p.getByRole('link', { name: /Visit Clockwork/ }).click();
    await hit('queue');
    await msg('closed stage');
    await hit('observe');
    const closed = await capture();
    await hit('queue');
    await hit('raise');
    assert.equal(await capture(), closed);
    await hit('old');
    await msg('v42');
    await hit('wind');
    await has('.cue-tape', 'deadline after 100 ms');
    await hit('waitFor', 'ready');
    await hit('budget', 500);
    await hit('wind');
    await has('.cue-tape', 'condition met after 300 ms');
    await hit('replan');
    await hit('bow');
    await msg('current revision');
    await hit('observe');
    assert.notEqual(await capture(), closed);
    await aim(p, 247, 178);
    await hit('bow');
    await has('.cue-tape', 'missed cue');
    await aim(p, 410, 180);
    await snap(p, 'relay');
    await hit('bow');
    await hit('inspectPose');
    await msg('after the bow');
    await hit('observe');
    await hit('inspectPose');
    await hit('part', 84);
    await hit('chartcheck');
    await msg('attributes');
    await hit('part', 84);
    await hit('part', 268);
    await hit('part', 101);
    await hit('chartcheck');
    await stamp();
    record(
      'Held v42 still through the real state transition, bounded a wait at 100 ms, reached the open condition after 300 more, rejected a stale and a mis-aimed cue, then verified the bow on v45.',
    );
    await p.getByRole('link', { name: /Visit The playbill/ }).click();
    await hit('request');
    await msg('all three');
    await hit('move', 'bow');
    await hit('beat', 1);
    await hit('actor', 'koi');
    await hit('move', 'swing');
    await hit('beat', 2);
    await hit('actor', 'star');
    await hit('move', 'hop');
    await hit('play');
    await msg('Full four-beat');
    await hit('scenery');
    await hit('print');
    await msg('Get current');
    await hit('request');
    await hit('approve');
    await hit('backdrop', 'dusk');
    await hit('print');
    await msg('Get current');
    await hit('play');
    await msg('Full four-beat');
    await hit('request');
    await snap(p, 'score');
    await hit('approve');
    await hit('print');
    await msg('No acknowledgement');
    await hit('print');
    await msg('Resolve');
    await p.reload();
    await hit('inspectReceipt');
    await msg('Receipt found');
    await hit('print');
    await msg('Same operation');
    await hit('file');
    await hit('request');
    await hit('approve');
    await hit('print');
    await hit('inspectReceipt');
    await msg('no effect');
    await hit('print');
    await msg('acknowledged');
    await hit('inspectReceipt');
    await hit('file');
    await stamp();
    const download = async (op, name) => {
      const pending = p.waitForEvent('download');
      await hit(op);
      const file = path.join(tmp, name);
      await (await pending).saveAs(file);
      return file;
    };
    const ledger = await download('ledger', 'receipts.json'),
      doc = JSON.parse(fs.readFileSync(ledger, 'utf8'));
    assert.match(
      execFileSync(
        process.execPath,
        [path.resolve(__dirname, '../examples/check-puppet-show.cjs'), ledger],
        { encoding: 'utf8' },
      ),
      /2 separately verified/,
    );
    assert.deepEqual(
      doc.booths.map((b) => [b.attempts, b.effects]),
      [
        [1, 1],
        [2, 1],
      ],
    );
    assert.ok(
      doc.pulls.some(
        (t) => t.grounded && t.executed && t.observed && !t.observed.pulled && !t.verified,
      ),
    );
    assert.ok(doc.cueTape.some((t) => t.event.includes('stale observation')));
    const apng = await download('apng', 'show.png'),
      bytes = fs.readFileSync(apng);
    decodePng(bytes);
    const ff = execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-count_frames',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=codec_name,width,height,nb_read_frames',
        '-of',
        'json',
        apng,
      ],
      { encoding: 'utf8' },
    );
    assert.equal(JSON.parse(ff).streams[0].nb_read_frames, '24');
    if (!film && !live) fs.copyFileSync(apng, path.join(__dirname, 'puppet-show.png'));
    const audienceUrl = await p
      .getByRole('link', { name: 'Open audience playbill' })
      .getAttribute('href');
    assert.equal(new URL(audienceUrl).hash, '#show/v1-d-100020003000');
    assert.equal(new URL(audienceUrl).search, '');
    const fresh = await browser.newContext({
        viewport: { width: 860, height: 700 },
        reducedMotion: 'reduce',
      }),
      viewer = await fresh.newPage();
    watch(viewer);
    await viewer.goto(audienceUrl);
    await viewer.getByRole('button', { name: 'Watch the show' }).click();
    await viewer.locator('#stage-message').filter({ hasText: 'Final curtain' }).waitFor();
    await viewer.getByRole('button', { name: 'Beat 2' }).click();
    await viewer.locator('.carbon').filter({ hasText: 'koi · swing' }).waitFor();
    assert.equal(
      await viewer.evaluate(() => localStorage.getItem('miko-puppet-v1/stamp/press')),
      null,
    );
    const guestDownload = viewer.waitForEvent('download');
    await viewer.getByRole('button', { name: 'Download animated PNG' }).click();
    const guest = await guestDownload;
    const guestBytes = fs.readFileSync(await guest.path());
    assert.deepEqual(decodePng(guestBytes), decodePng(bytes));
    await snap(viewer, 'audience');
    await viewer.goto(url('puppet.html#show/v1-d-999999999999'));
    await viewer.getByRole('status').filter({ hasText: 'incomplete score' }).waitFor();
    await fresh.close();
    record(
      'Opened the audience link in an empty browser, decoded the identical 24 animation frames, inspected beat two, handled an invalid score, and kept the spectator passport empty.',
    );

    record(
      'Directed a personalized show, invalidated an old approval after a scenery edit, recovered one applied and one absent seal, replayed the JSON receipts in Node and decoded all 24 frames of the looping APNG.',
    );
    await go('journey.html#course-puppeteer');
    await has('.project-card .mini', '4 / 6');
    await p.locator('.course-stops a[href*="puppet.html"]').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('tram.html#ride/works');
    const doors = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="puppet.html"]') });
    if (!(await doors.evaluate((v) => v.open))) await doors.locator('summary').click();
    await doors.locator('a[href$="#cue"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await go('field-note-26.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has('.flow-detail', 'latched');
    await go('journey.html');
    const urls = await p.locator('#games li a').evaluateAll((es) => es.map((e) => e.href));
    assert.equal(new Set(urls).size, urls.length);
    assert.ok(urls.length >= 125);
    await go('journey.html#courses');
    const courses = await p.locator('.course-list a').count();
    assert.ok(courses >= 13);
    await go('letters.html');
    const letters = await p.locator('li a[href^="field-note-"]').count();
    assert.ok(letters >= 26);
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    for (const k of ['', 'wings', 'cue', 'press', 'pins']) {
      await m.goto(url('puppet.html#' + k));
      await m.locator(k ? '.act-body' : '.showbill').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        k + ' overflow',
      );
    }
    await aim(m, 360, 180, true);
    await button(m, 'mode', 'css').tap();
    await button(m, 'pull').tap();
    await button(m, 'verifyPin').tap();
    await m.locator('.cue-order').filter({ hasText: 'moon in the viewfinder' }).waitFor();
    await snap(m, 'mobile');
    await phone.close();
    assert.deepEqual(errors, []);
    record(
      'Counted ' +
        urls.length +
        ' destinations, ' +
        courses +
        ' courses and ' +
        letters +
        ' letters. Course and tram returns, letter diagram and touch targeting worked on the public game path without first-party errors.',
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
        path.join(__dirname, 'puppet.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'puppet-verification.txt'), lines.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
