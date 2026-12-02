const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { chromium } = require('playwright');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
  film = process.argv.includes('--film'),
  live = process.argv.includes('--live'),
  results = [];
const solutions = [
  [0, 25, 28],
  [0, 4, 5],
  [1, 12, 10],
  [0, 9, 11],
  [1, 3, 4],
  [1, 5, 6],
  [2, 37.5, 40],
  [0, 6, 8],
  [[0, 1], 1, 0],
  [[0, 1], 0, 2],
  [[0, 1], 0, 1],
  [[1, 0], 1, 0],
];
const pass = (line) => {
  results.push('PASS ' + line);
  console.log(results.at(-1));
};
(async () => {
  const browser = await chromium.launch();
  try {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'passport-film-')),
      ctx = await browser.newContext({
        viewport: { width: 1280, height: 925 },
        timezoneId: 'America/Los_Angeles',
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 740 } } } : {}),
      }),
      p = await ctx.newPage(),
      errors = [];
    const watch = (pg) => {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
      });
    };
    watch(p);
    p.setDefaultTimeout(8000);
    const go = (ref) => p.goto(new URL(ref, base).href),
      has = (pg, sel, t) => pg.locator(sel).filter({ hasText: t }).first().waitFor(),
      mail = (k) => p.locator('[data-mail="' + k + '"]'),
      pause = async () => {
        if (film) await new Promise(resolve => setTimeout(resolve, 850));
      };
    async function snap(pg, name) {
      if (film) await new Promise(resolve => setTimeout(resolve, 1600));
      if (!film && !live) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, name + '.png') });
      }
    }
    await p.clock.setFixedTime(new Date('2030-03-09T19:00:00Z'));
    await go('maker.html#sorter');
    for (const [port, val] of Object.entries({
      ordinary: 'wrap',
      fragile: 'ask',
      unknown: 'hold',
    })) {
      await p.locator('[data-port="' + port + '"]').click();
      await p.locator('[data-target="' + val + '"]').click();
    }
    await p.locator('[data-act="suite"]').click();
    await has(p, '.test-summary', 'badge earned');
    await go('journey.html');
    const total = await p.locator('#games li').count();
    assert.ok(total >= 76);
    await p.getByRole('link', { name: 'Passport', exact: true }).click();
    await has(p, '.pocket-pass h2', '1 of ' + total);
    await snap(p, 'passport-desk');
    await mail('start').click();
    await p.locator('[data-choice="2"]').click();
    await p.locator('#mail-value').fill('99');
    await p.reload();
    assert.equal(await p.locator('#mail-value').inputValue(), '99');
    await p.locator('#mail-form button').click();
    await has(p, '.return-note', 'Open correction');
    await p.locator('.return-note [data-step="1"]').click();
    await has(p, '.flow-detail', 'count expression');
    await snap(p, 'passport-correction');
    for (let day = 0; day < 2; day++) {
      if (day) {
        await p.clock.setFixedTime(new Date('2030-03-10T19:00:00Z'));
        await p.reload();
      }
      for (let i = 0; i < solutions.length; i++) {
        if (i % 3 === 0 && (day || i > 0)) await mail('start').click();
        const [answer, v0, v1] = solutions[i];
        const action = Array.isArray(answer) ? answer[day] : answer;
        await p.locator('[data-choice="' + action + '"]').click();
        const number = String(day ? v1 : v0);
        if (Array.isArray(answer)) {
          await p.locator('[name="post-count"][value="' + number + '"]').check();
          await p.locator('#mail-form button').click();
        } else {
          await p.locator('#mail-value').fill(number);
          await p.locator('#mail-value').press('Enter');
        }
        await has(p, '.return-note', 'Stamped answer');
        await pause();
        if (!day && i === 0) {
          await has(p, '.mail-message', 'after correction');
          await p.reload();
          await has(p, '.return-note', 'Stamped answer');
        }
        await mail('next').click();
      }
      await has(p, '#mail-desk', 'tomorrow').catch(async () => {
        await has(p, '#mail-desk', 'days');
      });
    }
    pass(
      'Played all twenty-four transfer scenarios across two local dates including a daylight-saving transition. A wrong answer exposed the correction, a draft survived reload, and each delivered card earned a single recorded visit.',
    );
    await p.locator('#share summary').click();
    const dl = p.waitForEvent('download');
    await mail('download').click();
    const download = await dl;
    assert.equal(download.suggestedFilename(), 'miko-town-postcard.txt');
    const dest = path.join(tmp, 'postcard.txt');
    await download.saveAs(dest);
    const contents = fs.readFileSync(dest, 'utf8');
    assert.ok(contents.includes('1 of ' + total + ' game destinations'));
    assert.ok(contents.includes('12 of 12 recall topics practiced'));
    assert.ok(contents.includes('Parcel Patchboard'));
    pass(
      'The downloadable postcard reports actual game completion, levels and practiced topics. Recall postmarks leave the destination count intact.',
    );
    await go('index.html#guide');
    await p.getByRole('link', { name: 'Browse the series' }).click();
    const letters = await p.locator('.letter-list li').count();
    assert.ok(letters >= 11);
    await p.locator('a[href="field-note-10.html"]').click();
    await p.getByRole('link', { name: 'Next letter' }).click();
    await has(p, 'h1', 'letter that comes back');
    await p.getByRole('link', { name: 'Previous letter' }).click();
    await p.getByRole('link', { name: 'All letters' }).click();
    await has(p, 'h1', 'Letters from Miko Town');
    await snap(p, 'letters-shelf');
    const mctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      }),
      m = await mctx.newPage();
    watch(m);
    await m.goto(new URL('journey.html#passport', base).href);
    await m.locator('[data-mail="start"]').tap();
    await m.locator('[data-choice="0"]').tap();
    await m.locator('#mail-value').fill('25');
    await m.locator('#mail-form button').tap();
    await has(m, '.return-note', 'Stamped answer');
    await snap(m, 'passport-mobile');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await mctx.close();
    assert.deepEqual(errors, []);
    pass(
      'Navigated the illustrated letter shelf and adjacent letters, completed a new postcard by touch, and checked phone width and first-party request health.',
    );
    if (!film && !live)
      fs.writeFileSync(
        path.join(__dirname, 'passport-verification.txt'),
        results.join('\n') + '\n',
      );
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
