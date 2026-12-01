const { chromium } = require('playwright'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { execFileSync } = require('node:child_process');
const verify = require('../examples/replay-newsroom.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    url = (s) => new URL(s, base).href;
  const browser = await chromium.launch(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-news-')),
    logs = [],
    errors = [];
  const sizes = { width: 1260, height: 880 };
  const sel = (a, v) =>
    '[data-act="' + a + '"]' + (v === undefined ? '' : '[data-val="' + v + '"]');
  const say = (s) => {
    logs.push('PASS ' + s);
    console.log(logs.at(-1));
  };
  const watch = (p) => {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    p.setDefaultTimeout(7500);
  };
  async function grab(p, a, name) {
    const pending = p.waitForEvent('download');
    await p.locator(sel(a)).click();
    const d = await pending,
      f = path.join(tmp, name);
    await d.saveAs(f);
    return f;
  }
  async function snap(p, k) {
    await p.evaluate(() => {
      scrollTo(0, 0);
      return document.fonts.ready;
    });
    await p.waitForTimeout(film ? 600 : 220);
    if (!film && !live) await p.screenshot({ path: path.join(__dirname, 'news-' + k + '.png') });
  }
  try {
    const ctx = await browser.newContext({
        viewport: sizes,
        ...(film ? { recordVideo: { dir: tmp, size: sizes } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    const go = (page) => p.goto(url(page)),
      hit = (a, v) => p.locator(sel(a, v)).click(),
      has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
    await go('');
    await p.getByRole('link', { name: 'Enter Moonbeam Newsroom', exact: true }).click();
    await p.locator('.news-cover img').evaluate((x) => x.decode());
    await snap(p, 'hall');
    await p.getByRole('link', { name: 'Clock in at the copy desk' }).click();
    await hit('bin', 'buffer');
    await has('.news-feedback', 'stays on the wire');
    const slots = ['headline', 'headline', 'buffer', 'buffer', 'buffer', 'close'];
    for (const [i, mode] of ['whole', 'cut', 'oversize'].entries()) {
      if (i) await hit('mode', mode);
      for (const [j, slot] of slots.entries()) {
        if (!i && !j) {
          await p.locator('.slip').dragTo(p.locator(sel('bin', slot)));
          continue;
        }
        if (!i && j === 4) {
          await p.reload();
          await has('.meters', 'Tonight in Miko Town.');
        }
        if (mode === 'cut' && j === 5) await snap(p, 'copy');
        await hit('bin', slot);
      }
      await hit('verdict', i === 0 ? 'invalid' : 'ask');
      await has('.news-feedback', 'Check the dispatch status');
      await hit('verdict', ['ask', 'incomplete', 'invalid'][i]);
    }
    await p.locator('.seal a').click();
    await hit('valve');
    await hit('valve');
    await hit('receipt', 'tc_8');
    await hit('slot', 'tc_7');
    await hit('receipt', 'tc_7');
    await hit('slot', 'tc_8');
    await hit('bind');
    await has('.news-feedback', 'crossed');
    for (let i = 0; i < 2; i++) {
      if (i) {
        await hit('reverse');
        await hit('valve');
        await hit('valve');
      }
      for (const c of ['tc_8', 'tc_7'])
        await p.locator(sel('receipt', c)).dragTo(p.locator(sel('slot', c)));
      await hit('bind');
      await has('.news-feedback', 'Model batch sealed');
    }
    await snap(p, 'tubes');
    await p.locator('.seal a').click();
    for (const q of [
      ['follow-up', 'steering'],
      ['steering', 'follow-up'],
    ]) {
      await hit('blue', q[0]);
      await hit('archive', q[1]);
      for (let i = 0; i < 4; i++) await hit('ring');
      await has('.news-feedback', q[0] === 'steering' ? 'second draft' : 'filing times');
    }
    for (const [skin, word] of [
      ['claude', 'ResultMessage'],
      ['codex', 'expectedTurnId'],
      ['pi', 'follow-up'],
    ]) {
      await hit('skin', skin);
      await has('.explainer', new RegExp(word, 'i'));
    }
    say(
      'Sorted whole, cut and oversized calls by drag and tap, resumed a partial stream, corrected crossed returns in both completion orders, and exercised wrong and correct Pi note schedules plus three harness comparison cards.',
    );
    await p.locator('.seal a').click();
    await hit('permit', 'deny');
    await hit('crank');
    await hit('crank');
    await has('.checks', 'declined');
    await hit('shift');
    await hit('permit', 'allow');
    await hit('crank');
    await hit('crank');
    await hit('brake');
    await hit('crank');
    await hit('crank');
    await has('.checks', 'early stop');
    await hit('shift');
    await hit('permit', 'allow');
    for (let i = 0; i < 3; i++) await hit('crank');
    await hit('brake');
    await has('.meters', 'sheet_A');
    await has('.checks', 'late stop');
    await snap(p, 'press');
    await p.locator('.seal a').click();
    await hit('socket', 'item_8');
    await has('.news-feedback', 'request number');
    await hit('socket', '402');
    await has('.slip', 'Two sheets');
    await hit('socket', 'append');
    await has('.news-feedback', 'duplicate');
    await hit('socket', 'replace');
    await has('.slip', 'Two sheets printed at Moon Desk.');
    await hit('socket', 'completed');
    await hit('socket', 'interrupted');
    await has('.meters', 'interrupted');
    say(
      'Compared a declined print, a pre-commit abort and a post-commit interrupt. Repaired an approval envelope, a missing text delta and separate completed-item and interrupted-turn state.',
    );
    await p.locator('.seal a').click();
    for (const [i, v] of [1, 1, 1, 2, 2].entries())
      await p.locator('[data-dial="' + i + '"]').selectOption(String(v));
    await hit('start');
    await hit('finish');
    assert.equal(await p.locator('#roof').count(), 0);
    await has('.edition-result', 'aborted');
    await hit('redesign');
    await p.locator('[data-dial="4"]').selectOption('3');
    const invite = await p.locator('#news-invite').inputValue();
    assert.match(invite, /#dispatch\/n1-11123$/);
    await hit('start');
    await hit('beat');
    await p.reload();
    await has('details', 'allowed');
    await has('.model-context summary', '2');
    await hit('finish');
    await has('.model-context summary', '3');
    await has('.edition-result', 'matched tool result');
    await hit('toss');
    await has('.news-feedback', '35 paces');
    await hit('spring', '1');
    await hit('spring', '1');
    await hit('toss');
    await has('.checks', '2 copies delivered');
    await snap(p, 'delivery');
    const ledger = await grab(p, 'ledger', 'local.json'),
      front = await grab(p, 'front', 'local.png');
    const replay = verify(JSON.parse(fs.readFileSync(ledger, 'utf8')));
    assert.equal(replay.delivered, 2);
    assert.equal(replay.run.state.turn, 'interrupted');
    assert.equal(replay.throws.length, 2);
    assert.equal(fs.readFileSync(front).readUInt32BE(16), 920);
    if (!film && !live) {
      fs.copyFileSync(ledger, path.join(__dirname, 'news-sample.json'));
      fs.copyFileSync(front, path.join(__dirname, 'news-front-page.png'));
    }
    const guest = await browser.newContext({ viewport: sizes }),
      g = await guest.newPage();
    watch(g);
    await g.goto(invite);
    await g.locator(sel('start')).waitFor();
    assert.equal(await g.locator('.seal').count(), 0);
    await g.locator(sel('start')).click();
    await g.locator(sel('finish')).click();
    await g.locator(sel('toss')).click();
    await g.locator(sel('spring', '1')).click();
    await g.locator(sel('spring', '1')).click();
    await g.locator(sel('toss')).click();
    const gledger = await grab(g, 'ledger', 'guest.json'),
      gfront = await grab(g, 'front', 'guest.png');
    assert.deepEqual(fs.readFileSync(ledger), fs.readFileSync(gledger));
    assert.deepEqual(fs.readFileSync(front), fs.readFileSync(gfront));
    await g.goto(url('newsroom.html#dispatch/broken'));
    await g.getByRole('status').filter({ hasText: 'unreadable' }).waitFor();
    await guest.close();
    say(
      'Published two simulated copies from an interrupted turn, returned a missed bundle, landed a 51-pace throw, reproduced the event ledger and PNG in a fresh invited shift, and kept a pre-commit abort out of the delivery tray.',
    );
    await go('journey.html#course-editor');
    await has('.project-card .mini', '6 / 6');
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('tram.html#ride/works');
    const doors = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="newsroom.html"]') });
    if (!(await doors.evaluate((e) => e.open))) await doors.locator('summary').click();
    await doors.locator('a[href*="newsroom.html"]').first().click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await go('field-note-30.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has('.flow-detail', 'two-copy receipt');
    await go('journey.html');
    const paths = await p.locator('#games li a').evaluateAll((a) => a.map((x) => x.href));
    assert.equal(paths.length, new Set(paths).size);
    assert.ok(paths.length >= 148);
    await go('journey.html#courses');
    const courses = await p.locator('.course-list a').count();
    assert.ok(courses >= 17);
    await go('letters.html');
    const letters = await p.locator('li a[href^="field-note-"]').count();
    assert.ok(letters >= 30);
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    for (const k of ['', 'copy', 'tubes', 'notes', 'brake', 'socket', 'edition']) {
      await m.goto(url('newsroom.html#' + k));
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'overflow ' + k,
      );
    }
    await m.goto(invite);
    await m.locator(sel('start')).tap();
    await m.locator(sel('finish')).tap();
    await m.locator(sel('spring', '1')).tap();
    await m.locator(sel('spring', '1')).tap();
    await m.locator(sel('toss')).tap();
    await m.locator('.checks').filter({ hasText: '2 copies delivered' }).waitFor();
    await snap(m, 'mobile');
    await phone.close();
    assert.deepEqual(errors, []);
    say(
      'Verified touch delivery, seven phone layouts, entry and return via tram and course, the interactive field-letter diagram, ' +
        paths.length +
        ' destinations, ' +
        courses +
        ' courses and ' +
        letters +
        ' letters without first-party browser errors.',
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
        path.join(__dirname, 'news.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'news-verification.txt'), logs.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
