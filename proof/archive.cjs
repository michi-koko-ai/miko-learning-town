const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict'),
  { chromium } = require('playwright');
const live = process.argv.includes('--live'),
  film = process.argv.includes('--film'),
  base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
  reports = [];
const pass = (text) => {
  reports.push('PASS ' + text);
  console.log(reports.at(-1));
};
(async () => {
  const browser = await chromium.launch();
  try {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'archive-proof-')),
      ctx = await browser.newContext({
        viewport: { width: 1280, height: 920 },
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 736 } } } : {}),
      }),
      p = await ctx.newPage(),
      errors = [];
    function watch(pg) {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
    }
    watch(p);
    p.setDefaultTimeout(8200);
    const go = (ref) => p.goto(new URL(ref, base).href),
      has = (pg, sel, t) => pg.locator(sel).filter({ hasText: t }).first().waitFor(),
      sel = (a, v) =>
        '[data-action="' + a + '"]' + (v === undefined ? '' : '[data-value="' + v + '"]');
    const act = async (a, v) => {
      await p.locator(sel(a, v)).click();
      if (film) await p.waitForTimeout(310);
    };
    const pick = async (k, v) => p.locator('[data-field="' + k + '"]').selectOption(v);
    async function snap(pg, name) {
      if (film) await pg.waitForTimeout(700);
      if (!live && !film) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, name + '.png') });
      }
    }
    await go('stacks.html');
    await p.getByRole('link', { name: 'Enter the Lantern Archive' }).click();
    await has(p, 'h1', 'Lantern Archive');
    await snap(p, 'archive-home');
    await p.locator('.archive-hero a').click();
    await act('pack', 'M09');
    await act('send');
    await has(p, '.feedback', 'every necessary');
    await p.reload();
    await has(p, '.pocket', 'M09');
    await act('pack', 'M08');
    await act('send');
    await act('pack', 'M10');
    await act('send');
    await has(p, '.feedback', 'after May 6');
    await act('pack', 'M10');
    await act('pack', 'K02');
    await act('send');
    await has(p, '.feedback', 'Another cat');
    await act('pack', 'K02');
    await act('pack', 'M02');
    await act('send');
    await has(p, '.feedback', 'original source');
    await act('pack', 'M02');
    await act('pack', 'M01');
    await act('send');
    await act('send');
    await has(p, '.win', 'Lighthouse seal');
    pass(
      'Collected two original stock records, rejected a post-cutoff fact, guest mismatch and copied reminder, resumed the satchel, and correctly abstained on a missing locker number.',
    );
    await go('archive.html#lenses');
    await act('diagnose', 'both');
    await has(p, '.feedback', 'four lenses');
    for (const [idx, solution] of ['search', 'reader', 'both'].entries()) {
      for (let i = 0; i < 4; i++) await act('lens', String(i));
      if (idx === 0) {
        await act('diagnose', 'reader');
        await has(p, '.feedback', 'which change');
      }
      if (idx === 2) {
        await p.reload();
        assert.equal(await p.locator('.lens-grid .ok').count(), 1);
        await snap(p, 'archive-lenses');
      }
      await act('diagnose', solution);
    }
    await has(p, '.win', 'Lighthouse seal');
    pass(
      'Compared twelve actual reader receipts, diagnosed a retrieval miss, a reader miss and a case requiring both repairs, then restored the opened shutters after reload.',
    );
    await go('archive.html#regatta');
    await act('run');
    await has(p, '.metrics', '2/6');
    await act('audit');
    await has(p, '.feedback', 'misses a case');
    await pick('cutoff', 'asof');
    await pick('depth', 'all');
    await pick('reader', 'careful');
    await act('run');
    await p.locator('#case-picker').selectOption('collar');
    await has(p, '.scorecard', 'K02');
    await has(p, '.scorecard', '6/6');
    await act('audit');
    await has(p, '.feedback', 'ineligible');
    await pick('scope', 'guest');
    await act('audit');
    await has(p, '.feedback', 'differ');
    await act('run');
    await p.locator('#case-picker').selectOption('locker');
    await has(p, '.scorecard', 'no supporting note');
    await act('audit');
    await has(p, '.win', 'Lighthouse seal');
    const dl = p.waitForEvent('download');
    await act('export');
    const file = await dl,
      dest = path.join(tmp, 'score.json');
    await file.saveAs(dest);
    const doc = JSON.parse(fs.readFileSync(dest));
    assert.deepEqual(
      [
        doc.fixture,
        doc.baseline.right,
        doc.selectedRun.right,
        doc.selectedRun.covered,
        doc.selectedRun.answerable,
        doc.selectedRun.foreign,
        doc.selectedRun.future,
      ],
      ['lantern-archive-v1', 2, 6, 5, 5, 0, 0],
    );
    assert.equal(doc.selectedRun.scores.length, 6);
    assert.deepEqual(doc.selectedRun.scores[1].normal.ids, ['M09', 'M08']);
    await go('journey.html#evaluation');
    await p.locator('#query').fill('Lantern Archive');
    await has(p, '#total', '3 matching');
    await has(p, '#total', '3 of ');
    await go('field-note-14.html');
    await p.locator('town-flow [data-step="1"]').click();
    await has(p, '.flow-detail', 'both original');
    pass(
      'A six-correct configuration with a foreign read failed audit. A clean run qualified and exported both baseline and candidate JSON receipts. All three seals registered in the trail.',
    );
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(new URL('archive.html#pack', base).href);
    const mt = (a, v) => m.locator(sel(a, v)).tap();
    await mt('pack', 'M08');
    await mt('pack', 'M09');
    await snap(m, 'archive-mobile');
    await mt('send');
    await mt('pack', 'M01');
    await mt('send');
    await mt('send');
    await has(m, '.win', 'Lighthouse seal');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await m.goto(new URL('journey.html#courses', base).href);
    const courseIds = ['harness', 'memory', 'swarm', 'serving', 'observer', 'cache', 'projection', 'smith', 'keeper', 'radio', 'gardener', 'keeperlight', 'puppeteer', 'miller', 'glazier', 'instructor', 'editor', 'archivist', 'aeronaut', 'keeperfox', 'switchkeeper', 'quiltkeeper', 'postmaster', 'skykeeper', 'bentochef', 'cartographer', 'kitepilot', 'kilnguard', 'mirrorpilot'];
    assert.equal(await m.locator('.course-list a').count(), courseIds.length);
    await m.locator('.course-list a[href="#course-memory"]').tap();
    await has(m, '.project-card .mini', '1 / 6');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    await go('journey.html#courses');
    for (const id of courseIds) {
      await p.locator('.course-list [href="#course-' + id + '"]').click();
      await p.locator('.course-stops li').first().waitFor();
      const stops = await p
        .locator('.course-stops a')
        .evaluateAll((links) => links.map((a) => a.href));
      assert.equal(stops.length, 6);
      for (const target of stops) {
        assert.equal(new URL(target).searchParams.get('course'), id);
        assert.ok(new URL(target).hash.length > 1);
        if (!film) {
          await p.goto(target);
          const back = p.getByRole('link', { name: 'My course', exact: true });
          assert.equal(await back.getAttribute('href'), 'journey.html#course-' + id);
          await back.click();
          await p.locator('.course-stops').waitFor();
        }
      }
      await p.getByRole('link', { name: 'All courses', exact: true }).click();
    }
    await p.locator('.course-list [href="#course-memory"]').click();
    await has(p, '.project-card .mini', '3 / 6');
    await snap(p, 'archive-course');
    await p.locator('.project-card [data-follow]').click();
    assert.match(p.url(), /index\.html\?course=memory#play\/q09$/);
    await p.getByRole('link', { name: 'My course', exact: true }).click();
    await go('journey.html#all');
    await p.reload();
    await p.getByRole('link', { name: 'Resume Memory keeper', exact: true }).click();
    await has(p, '.project-card .mini', '3 / 6');
    pass(
      courseIds.length+' six-stop apprenticeships read actual game progress, link back from each destination, and resume the next uncleared job after a reload.',
    );
    assert.deepEqual(errors, []);
    pass(
      'Completed the evidence desk on a phone by touch. Interactive field-letter diagram, local assets and deep links loaded without browser errors.',
    );
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'archive-verification.txt'), reports.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
