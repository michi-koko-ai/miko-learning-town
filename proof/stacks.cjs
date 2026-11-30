const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { chromium } = require('playwright');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
  film = process.argv.includes('--film'),
  live = process.argv.includes('--live'),
  records = [];
const pass = (msg) => {
  records.push('PASS ' + msg);
  console.log(records.at(-1));
};
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({
      viewport: { width: 1250, height: 920 },
      reducedMotion: 'reduce',
      ...(film
        ? {
            recordVideo: {
              dir: fs.mkdtempSync(path.join(os.tmpdir(), 'stacks-film-')),
              size: { width: 1000, height: 736 },
            },
          }
        : {}),
    });
    const p = await ctx.newPage(),
      errs = [];
    p.setDefaultTimeout(9500);
    const watch = (pg) => {
      pg.on('pageerror', (e) => errs.push(e.message));
      pg.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errs.push(r.status() + ' ' + r.url());
      });
    };
    watch(p);
    const go = (ref) => p.goto(new URL(ref, base).href),
      sel = (a, v) =>
        '[data-action="' + a + '"]' + (v === undefined ? '' : '[data-value="' + v + '"]');
    const tap = async (a, v) => {
      await p.locator(sel(a, v)).click();
      if (film) await p.waitForTimeout(300);
    };
    const has = (pg, css, t) => pg.locator(css).filter({ hasText: t }).first().waitFor();
    async function snap(pg, f) {
      if (!live && !film) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, f + '.png') });
      }
    }
    await go('playhouse.html#tea');
    await p.getByRole('link', { name: 'Visit the Hidden Stacks' }).click();
    await has(p, 'h1', 'The Hidden Stacks');
    await snap(p, 'stacks-entrance');
    await p.getByRole('link', { name: 'Meet the catalogs' }).click();
    for (const [i, [word, vec, cite]] of [
      ['A', 'B', 'A'],
      ['D', 'C', 'C'],
    ].entries()) {
      if (i) await go('stacks.html#find/2');
      await tap('check');
      await has(p, '.feedback', 'Recount');
      await tap('word', word);
      await tap('vec', vec);
      await tap('cite', cite === word ? vec : word);
      await tap('check');
      await has(p, '.feedback', 'Read the guest');
      await tap('cite', cite);
      await tap('check');
      await has(p, '#game', 'Bookplate earned');
    }
    pass(
      'Walked from the Teacup Library into its annex, predicted both rankers on two requests, rejected an unsupported citation and delivered the relevant note.',
    );
    for (const [i, order] of [
      ['Q', 'P', 'S'],
      ['F', 'G', 'E'],
    ].entries()) {
      await go('stacks.html#fuse/' + (i + 1));
      await p.locator('summary').click();
      await has(p, 'details', '0');
      await p.locator('summary').click();
      await tap('pick', order[1]);
      await tap('pick', order[0]);
      await tap('pick', order[2]);
      await tap('check');
      await has(p, '.feedback', 'Recheck slot 1');
      for (const k of order) await tap('remove', k);
      await tap('pick', order[0]);
      await p.reload();
      await has(p, '.ordered', '1 · ' + order[0]);
      await tap('pick', order[1]);
      await tap('pick', order[2]);
      await tap('check');
      await has(p, '#game', 'Bookplate earned');
    }
    pass(
      'Bound two partial rankings with missing-note contributions and deterministic exact ties. Incorrect orders can be unwoven, and a half-filled ribbon survives reload.',
    );
    for (const [i, [rec, rr, pair, finalRec]] of [
      ['1/2', '1/2', ['B', 'D'], '1'],
      ['0', '0', ['L', 'P'], '2/3'],
    ].entries()) {
      await go('stacks.html#judge/' + (i + 1));
      await tap('recall', rec);
      await tap('rr', '1');
      await tap('check');
      await has(p, '.feedback', 'Check how many');
      await tap('rr', rr);
      await tap('check');
      await has(p, '#game', 'baseline is recorded');
      await tap('widen');
      await tap('pick', i ? 'K' : 'A');
      await tap('pick', pair[1]);
      await tap('check');
      await has(p, '.feedback', 'explicitly answer');
      await tap('remove', i ? 'K' : 'A');
      await tap('pick', pair[0]);
      if (i === 1) await snap(p, 'stacks-cart');
      await tap('check');
      await tap('recall', finalRec);
      await tap('rr', '1');
      await tap('check');
      await has(p, '#game', 'Bookplate earned');
      await has(p, '#game', 'Final cart · Recall@2 ' + finalRec);
    }
    await go('journey.html#memory');
    await p.locator('#query').fill('The Hidden Stacks');
    await has(p, '#total', '6 matching destinations');
    await has(p, '#total', '6 of ');
    await p.locator('#todo').check();
    await has(p, '#next', 'No games');
    pass(
      'Measured recall and reciprocal rank on two narrow pools, widened and reranked both, and verified six persistent shift stamps in Game Trail.',
    );
    const mob = await b.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await mob.newPage();
    watch(m);
    await m.goto(new URL('stacks.html#fuse/2', base).href);
    for (const k of ['F', 'G', 'E']) await m.locator(sel('pick', k)).tap();
    await snap(m, 'stacks-mobile');
    await m.locator(sel('check')).tap();
    await has(m, '#game', 'Bookplate earned');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await m.goto(new URL('field-note-10.html', base).href);
    await m.locator('town-flow [data-step="1"]').tap();
    await has(m, '.flow-detail', 'reciprocal rank');
    await mob.close();
    assert.deepEqual(errs, []);
    pass(
      'A phone player completed ribbon fusion by touch and followed letter 10’s interactive diagram. No first-party request or page errors.',
    );
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'stacks-verification.txt'), records.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
