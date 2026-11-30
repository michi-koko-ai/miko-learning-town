const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { chromium } = require('playwright');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
  film = process.argv.includes('--film'),
  live = process.argv.includes('--live'),
  reports = [];
const pass = (m) => {
  reports.push('PASS ' + m);
  console.log(reports.at(-1));
};
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({
        viewport: { width: 1250, height: 925 },
        reducedMotion: 'reduce',
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), 'oven-film-')),
                size: { width: 1000, height: 740 },
              },
            }
          : {}),
      }),
      p = await ctx.newPage(),
      errors = [];
    function watch(pg) {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
      });
    }
    watch(p);
    p.setDefaultTimeout(8200);
    const go = (u) => p.goto(new URL(u, base).href),
      has = (pg, sel, t) => pg.locator(sel).filter({ hasText: t }).first().waitFor();
    const sel = (a, v) =>
      '[data-action="' + a + '"]' + (v === undefined ? '' : '[data-value="' + v + '"]');
    const act = async (a, v) => {
      await p.locator(sel(a, v)).click();
      if (film) await p.waitForTimeout(440);
    };
    async function snap(pg, n) {
      if (film) await pg.waitForTimeout(700);
      if (!film && !live) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, n + '.png') });
      }
    }
    await go('playhouse.html#bakery');
    await p.getByRole('link', { name: 'Try the Speculation Oven' }).click();
    await has(p, 'h1', 'Speculation Oven');
    await snap(p, 'oven-counter');
    await p.getByRole('link', { name: 'Start a draft tray' }).click();
    await act('reject');
    await has(p, '.feedback', 'top flavor');
    await act('keep');
    await act('reject');
    await act('serve', '2');
    await has(p, '.feedback', 'Mint → Plum');
    await act('keep');
    await act('keep');
    await has(p, 'h2', 'target bonus');
    await act('serve', '1');
    await has(p, '#kitchen', 'Bakery ribbon earned');
    pass(
      'Compared greedy proposals at the correct prefix, discarded the suffix after a mismatch, and served the extra target prediction on a full match.',
    );
    await go('oven.html#sample');
    await act('keep');
    await has(p, '.feedback', 'acceptance die');
    await act('reject');
    await act('jar');
    await has(p, '.feedback', 'positive part');
    await act('add', '1');
    await p.reload();
    await has(p, '.jar-fill', '1');
    await act('add', '1');
    await act('jar');
    await has(p, 'h2', 'replacement');
    assert.equal(
      await p.locator('.tone-1').evaluate((el) => el.style.getPropertyValue('--fill')),
      '100%',
    );
    await act('serve', '0');
    await has(p, '.feedback', 'bucket');
    await act('serve', '1');
    await has(p, '.feedback', 'Oven receipt: Pear');
    await act('keep');
    await act('keep');
    await has(p, 'h2', 'target bonus');
    await act('serve', '2');
    await has(p, '.feedback', 'Mint → Pear → Plum');
    await act('keep');
    await act('reject');
    await act('add', '0');
    await act('add', '0');
    await act('add', '2');
    await act('take', '2');
    await act('add', '1');
    await snap(p, 'oven-jar');
    await act('jar');
    await act('serve', '1');
    await has(p, '#kitchen', 'Bakery ribbon earned');
    pass(
      'Solved all three sampled trays: rejected an over-represented proposal, mixed one-flavor and two-flavor correction jars, sampled a target bonus, and resumed a partially filled jar.',
    );
    await go('oven.html#clock');
    await act('choose', '2');
    await has(p, '.feedback', 'Run all three');
    for (const d of [0, 2, 3]) await act('time', d);
    await has(p, '.ledger', '27 ticks');
    await p.locator('.ledger summary').nth(1).click();
    await has(p, '.ledger ol', '3 served');
    await act('choose', '3');
    await has(p, '.feedback', 'total ticks');
    await act('choose', '2');
    for (const d of [0, 2, 3]) await act('time', d);
    await has(p, '.ledger', '87 ticks');
    await act('choose', '0');
    await has(p, '#kitchen', 'Bakery ribbon earned');
    await go('journey.html#serving');
    await p.locator('#query').fill('Speculation Oven');
    await has(p, '#total', '3 matching');
    await has(p, '#total', '3 of ');
    await go('field-note-13.html');
    await p.locator('town-flow [data-step="1"]').click();
    await has(p, '.flow-detail', 'positive part');
    pass(
      'Compared both nine-token workloads across three configurations. The draft oven won the morning and plain decoding won the evening. All three ribbons appear in the passport.',
    );
    const phone = await b.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(new URL('oven.html#greedy', base).href);
    const mt = (a, v) => m.locator(sel(a, v)).tap();
    await mt('keep');
    await mt('reject');
    await snap(m, 'oven-mobile');
    await mt('serve', '2');
    await mt('keep');
    await mt('keep');
    await mt('serve', '1');
    await has(m, '#kitchen', 'Bakery ribbon earned');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'A phone player served both greedy batches by touch. The bakery entrance, illustrated letter, diagrams and hosted assets loaded successfully.',
    );
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'oven-verification.txt'), reports.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
