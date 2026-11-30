const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  { execFileSync } = require('node:child_process');
const film = process.argv.includes('--film'),
  live = process.argv.includes('--live'),
  base = process.env.TOWN_URL || 'http://127.0.0.1:8205/';
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jelly-proof-')),
    browser = await chromium.launch(),
    lines = [],
    errors = [];
  const url = (p) => new URL(p, base).href;
  const watch = (p) => {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    p.on('requestfailed', (r) => {
      if (r.url().startsWith(base) && !r.failure()?.errorText.includes('ABORTED'))
        errors.push(r.url());
    });
  };
  const report = (t) => {
    lines.push('PASS ' + t);
    console.log(lines.at(-1));
  };
  try {
    const c = await browser.newContext({
        viewport: { width: 1280, height: 880 },
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 704 } } } : {}),
      }),
      p = await c.newPage();
    watch(p);
    p.setDefaultTimeout(8500);
    const el = (pg, op, v = '') => pg.locator('[data-op="' + op + '"][data-v="' + v + '"]');
    const click = async (op, v = '') => {
      await el(p, op, v).click();
      if (film) await p.waitForTimeout(150);
    };
    const has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor();
    const feedback = (t) => has('.feedback', t);
    const snap = async (pg, n) => {
      await pg.evaluate(() => {
        scrollTo(0, 0);
        return document.fonts.ready;
      });
      if (film) await pg.waitForTimeout(640);
      if (!live && !film)
        await pg.screenshot({ path: path.join(__dirname, 'jelly-' + n + '.png') });
    };
    const stack = (op, values) =>
      values.reduce((a, v) => a.then(() => click(op, v)), Promise.resolve());
    await p.goto(url('tram.html#ride/works'));
    const group = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="jelly.html"]') });
    if (!(await group.evaluate((e) => e.open))) await group.locator('summary').click();
    await group.locator('a[href$="#press"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await has('#arrivals', 'Jelly Key Factory');
    await p.goto(url('maker.html'));
    await p.getByRole('link', { name: 'Visit Jelly Key Factory' }).click();
    await snap(p, 'home');
    await p.getByRole('link', { name: 'Start the jelly press' }).click();
    await click('guess', 0);
    await click('mask');
    await feedback('Both a fragment');
    await click('guess', 7);
    await click('mask');
    await click('pour', 9);
    await feedback('no way');
    await stack('pour', [7, 8, 1]);
    await stack('guess', [3, 4]);
    await click('mask');
    await p.reload();
    await has('.surface', '{"key":"A');
    await click('pour', 'end');
    await feedback('still open');
    await snap(p, 'press');
    await stack('pour', [3, 'end']);
    await stack('pour', [0, 5, 'end']);
    await stack('pour', [0, 2, 4, 'end']);
    await has('.finished', 'seal earned');
    report(
      'Predicted both live-token masks, rejected a dead token and early EOS, resumed the partial mold after reload, and sealed three guest orders.',
    );
    await p.getByRole('link', { name: 'Visit Koko’s nesting lock' }).click();
    await stack('ring', [5, 'end']);
    await click('test');
    await stack('ring', [3, 2, 4, 'end']);
    await has('.light.reject', 'only 1');
    await has('.light.accepted', 'Finished');
    await snap(p, 'rings');
    await click('test');
    await click('test');
    await feedback('1 open');
    await click('undo');
    await stack('ring', [1, 'end']);
    await click('test');
    await has('.finished', 'seal earned');
    report(
      'Tested both recognizers at depths one and two and repaired a preloaded incomplete strip one closer at a time.',
    );
    await p.getByRole('link', { name: 'Visit The midnight order desk' }).click();
    for (const [idx, stop] of [0, 0, 1, 1, 2, 2].entries()) {
      for (let j = 0; j <= stop; j++) await click('advance');
      if (idx === 0) {
        await click('bin', 2);
        await feedback('another gate');
      }
      await click('bin', stop);
    }
    await click('dial', 'vip/true');
    await click('preflight');
    await feedback('ordinary pass');
    await click('dial', 'vip/false');
    await click('preflight');
    await click('rival');
    await click('commit');
    await feedback('CONFLICT');
    await snap(p, 'desk');
    await click('dial', 'seats/1');
    await click('preflight');
    await click('commit');
    await feedback('TRY_AGAIN');
    await p.reload();
    await click('commit');
    await feedback('JELLY-01');
    await click('commit');
    await feedback('Zero additional');
    await has('.finished', 'Exactly one');
    const downloadP = p.waitForEvent('download');
    await p.getByRole('link', { name: 'Take the JSON Schema' }).click();
    const downloaded = await downloadP;
    assert.deepEqual(
      JSON.parse(fs.readFileSync(await downloaded.path(), 'utf8')),
      require('../dist/jelly-engine').schema,
    );
    report(
      'Sorted six packets, exercised a VIP denial, a stock conflict, a pre-commit failure, a successful retry and a same-receipt replay. Downloaded and parsed the actual schema.',
    );
    await p.goto(url('journey.html#course-smith'));
    await has('.project-card .mini', '3 / 6');
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await p.goto(url('field-note-21.html'));
    await p.locator('town-flow [data-step="2"]').click();
    await has('.flow-detail', 'one-seat order');
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(url('jelly.html'));
    await m.getByRole('link', { name: 'Start the jelly press' }).tap();
    await el(m, 'guess', 0).tap();
    await el(m, 'guess', 7).tap();
    await el(m, 'mask').tap();
    await el(m, 'pour', 7).tap();
    await snap(m, 'mobile');
    for (const id of ['press', 'rings', 'inspect']) {
      await m.goto(url('jelly.html#' + id));
      assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    await phone.close();
    report(
      'Three progress stamps reached the six-stop course. The field-letter diagram responded and all three stations fit a touch phone.',
    );
    assert.deepEqual(errors, []);
    report(
      'No first-party HTTP failures or uncaught browser exceptions occurred during the walkthrough.',
    );
    const video = p.video();
    await c.close();
    if (film)
      execFileSync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-i',
        await video.path(),
        '-an',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        path.join(__dirname, 'jelly.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'jelly-verification.txt'), lines.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
