const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { spawnSync } = require('node:child_process'),
  { chromium } = require('playwright');
const E = require('../dist/maker-engine.js')(),
  base = process.env.TOWN_URL || 'http://127.0.0.1:8205/';
const film = process.argv.includes('--film'),
  live = process.argv.includes('--live'),
  reports = [];
const pass = (line) => {
  reports.push('PASS ' + line);
  console.log(reports.at(-1));
};
(async () => {
  const b = await chromium.launch();
  try {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-maker-')),
      ctx = await b.newContext({
        viewport: { width: 1240, height: 900 },
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 992, height: 720 } } } : {}),
      });
    const p = await ctx.newPage(),
      errors = [];
    p.setDefaultTimeout(8000);
    function watch(pg) {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
      });
    }
    watch(p);
    const go = (ref) => p.goto(new URL(ref, base).href),
      sel = (attr, k) => '[' + attr + '="' + k + '"]',
      btn = (attr, k) => p.locator(sel(attr, k));
    const wait = (pg, css, t) => pg.locator(css).filter({ hasText: t }).first().waitFor();
    const delay = async () => {
      if (film) await p.waitForTimeout(310);
    };
    const act = async (k) => {
      await btn('data-act', k).click();
      await delay();
    };
    async function wire(port, v) {
      await btn('data-port', port).click();
      await btn('data-target', v).click();
      await delay();
    }
    async function snap(pg, n) {
      if (!live && !film) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, n + '.png') });
      }
    }
    async function exportRun(id, ok) {
      const dl = p.waitForEvent('download');
      await act('export');
      const file = await dl;
      assert.equal(file.suggestedFilename(), 'miko-' + id + '.cjs');
      const dest = path.join(tmp, file.suggestedFilename());
      await file.saveAs(dest);
      const result = spawnSync(process.execPath, [dest], { encoding: 'utf8' });
      assert.equal(result.status, ok ? 0 : 1, result.stderr);
      const records = result.stdout.trim().split('\n').map(JSON.parse);
      assert.equal(records.length, E.fixtures[id].length);
      assert.equal(
        records.every((x) => x.passed),
        ok,
      );
      return records;
    }
    await go('journey.html');
    await p.locator('#query').fill('Cat Circuit Workshop');
    await wait(p, '#total', '3 matching destinations');
    await p.locator('#games a[href="maker.html#sorter"]').click();
    await p.locator('a[href="#home"]').click();
    await wait(p, 'h1', 'Cat Circuit Workshop');
    await p.locator('.maker-hero').waitFor();
    await snap(p, 'maker-workshop');
    await p.locator('a.bigbutton').click();
    await act('step');
    await wait(p, '.trace', 'open port');
    await exportRun('sorter', false);
    await wire('ordinary', 'wrap');
    await btn('data-port', 'fragile').dragTo(btn('data-target', 'ask'));
    await wire('unknown', 'hold');
    await p.locator('#fixture').selectOption('3');
    await act('run');
    await wait(p, '.indicators', 'Paused');
    await p.reload();
    await act('resume');
    await act('run');
    await wait(p, '.trace', 'declined wrapping');
    await wait(p, '.indicators', 'Case passed');
    await act('suite');
    await wait(p, '.test-summary', 'badge earned');
    assert.equal((await exportRun('sorter', true)).filter((r) => r.ledger.length).length, 2);
    pass(
      'Built and dragged conditional edges. Declined and approved review branches obey the recorded decision; exported Node program returned all four case traces.',
    );
    await go('maker.html#repair');
    for (const [k, v] of Object.entries({
      sense: 'read',
      adjust: 'turn',
      listen: 'test',
      report: 'finish',
      limit: '3',
    }))
      await wire(k, v);
    await p.locator('#fixture').selectOption('2');
    await act('run');
    await wait(p, '.trace', 'budget exhausted');
    await wire('limit', '8');
    await act('step');
    await wait(p, '.trace', 'requests sense');
    await act('run');
    await wait(p, '.trace', 'Bell test failed at pitch 1');
    await wait(p, '.indicators', 'Case passed');
    await act('suite');
    await wait(p, '.test-summary', 'badge earned');
    await exportRun('repair', true);
    await p.locator('town-flow [data-step="2"]').click();
    await wait(p, '.flow-detail', 'failed test');
    pass(
      'The bounded planner stopped at three turns. With a sufficient budget it consumed a failed test, adjusted again, verified pitch and reported. All three downloaded JS fixtures passed.',
    );
    await go('maker.html#relay');
    for (const [k, v] of Object.entries({ thread: 'original', key: 'attempt', printer: 'reuse' }))
      await wire(k, v);
    await act('suite');
    await wait(p, '.test-summary', '0 of 2');
    await wire('key', 'desk');
    await act('suite');
    await wait(p, '.test-summary', '0 of 2');
    await wire('key', 'parcel');
    await act('run');
    await wait(p, '.trace', 'power cut');
    await wait(p, '.ink', 'M-17 / ink-1');
    await p.reload();
    await wait(p, '.indicators', 'Paused');
    await act('resume');
    await act('step');
    await wait(p, '.trace', 'Reused ink-1');
    await snap(p, 'maker-bench');
    await act('run');
    await act('suite');
    await wait(p, '.test-summary', 'badge earned');
    const ledger = (await exportRun('relay', true))[0].ledger;
    assert.deepEqual(
      ledger.map((r) => r.parcel),
      ['M-17', 'K-23'],
    );
    await go('journey.html#harnesses');
    await p.locator('#query').fill('Cat Circuit Workshop');
    await wait(p, '#total', '3 of ');
    await p.locator('#todo').check();
    await wait(p, '#next', 'No games');
    pass(
      'Reproduced duplicate receipts and cross-parcel key collisions, recovered a lost reply after reload, and confirmed one receipt per parcel in both the browser and the exported Node program.',
    );
    const mobile = await b.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: 'reduce',
      }),
      m = await mobile.newPage();
    watch(m);
    await m.goto(new URL('maker.html#sorter', base).href);
    for (const [port, dest] of Object.entries({
      ordinary: 'wrap',
      fragile: 'ask',
      unknown: 'hold',
    })) {
      await m.locator(sel('data-port', port)).tap();
      await m.locator(sel('data-target', dest)).tap();
    }
    await snap(m, 'maker-mobile');
    await m.locator(sel('data-act', 'suite')).tap();
    await wait(m, '.test-summary', 'badge earned');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await m.goto(new URL('field-note-09.html', base).href);
    await m.locator('town-flow [data-step="2"]').tap();
    await wait(m, '.flow-detail', 'ink-1');
    await mobile.close();
    assert.deepEqual(errors, []);
    pass(
      'Touch patching and a complete case suite fit the phone. Three earned badges feed the town trail, and letter 09 links the replay diagram to the game.',
    );
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'maker-verification.txt'), reports.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
