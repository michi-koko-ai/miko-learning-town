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
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
        viewport: { width: 1280, height: 935 },
        reducedMotion: film ? 'no-preference' : 'reduce',
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), 'orchard-film-')),
                size: { width: 1024, height: 748 },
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
    p.setDefaultTimeout(8000);
    const towns = {
        gate: 'Welcome gate',
        grove: 'Pear grove',
        desk: 'Notice tree',
        glass: 'Greenhouse',
        bridge: 'Creek bridge',
      },
      go = (u) => p.goto(new URL(u, base).href);
    const wait = (pg, sel, txt) => pg.locator(sel).filter({ hasText: txt }).first().waitFor();
    const move = async (pg, k, touch = false) => {
      const b = pg.locator('[data-walk="' + k + '"]');
      if (touch) await b.tap();
      else await b.click();
      await wait(pg, '#controls h2', towns[k]);
    };
    const sel = (a, v) =>
      '[data-act="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]');
    const act = async (a, v) => {
      await p.locator(sel(a, v)).click();
      if (film) await p.waitForTimeout(350);
    };
    async function snap(pg, n) {
      if (!film && !live) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, n + '.png') });
      }
    }
    await go('playhouse.html#post');
    await p.getByRole('link', { name: 'Walk to Swarm Orchard' }).click();
    await wait(p, 'h1', 'Swarm Orchard');
    await snap(p, 'orchard-gate');
    await p.locator('a.bigbutton').click();
    await wait(p, '#controls h2', 'Welcome gate');
    const meadow = p.locator('#meadow');
    await meadow.focus();
    await p.keyboard.press('Enter');
    await wait(p, '#message', 'Pack the context');
    const before = await p.locator('#orch-lead').evaluate((el) => parseFloat(el.style.left));
    await meadow.focus();
    await p.keyboard.press('ArrowRight');
    await p.waitForFunction(
      (start) => parseFloat(document.querySelector('#orch-lead').style.left) > start + 3,
      before,
    );
    await move(p, 'gate');
    await act('pack', 'tree');
    await act('pack', 'errand');
    await move(p, 'grove');
    await act('handoff', 'Michi');
    await wait(p, '#message', 'continue directly');
    await act('handoff', 'Koko');
    await wait(p, '#message', 'unrelated apple');
    await move(p, 'gate');
    await act('pack', 'errand');
    await act('pack', 'symptom');
    await move(p, 'grove');
    await act('handoff', 'Koko');
    await wait(p, '#ownership', 'Koko holds');
    await p.reload();
    await wait(p, '#ownership', 'Koko holds');
    await move(p, 'glass');
    await act('inspect');
    await move(p, 'gate');
    await act('deliver', 'water');
    await wait(p, '#controls', 'Outing complete');
    pass(
      'Walked from the postal playroom, used the keyboard, filtered the handoff context, transferred the speaking bell and resumed with Koko still owning the guest reply.',
    );
    await go('orchard.html#crew');
    await act('inspect');
    await move(p, 'desk');
    await act('job', 'Koko/glass');
    await act('job', 'Pip/glass');
    await act('dispatch');
    await wait(p, '#message', 'uncovered');
    await act('job', 'Pip/bridge');
    await act('dispatch');
    await act('tick');
    await act('tick');
    await wait(p, '#receipts', 'G-12');
    assert.ok(!(await p.locator('#receipts').innerText()).includes('B-4'));
    await act('join');
    await wait(p, '#message', 'cannot confirm');
    await act('tick');
    await wait(p, '#receipts', 'B-4');
    for (const cat of await p.locator('.orchard-cat').all()) {
      const box = await cat.boundingBox();
      assert.ok(box && box.width > 25 && Math.abs(box.width - box.height) < 2, 'Cat sprite frame stays square');
    }
    await snap(p, 'orchard-scouts');
    await act('join');
    await move(p, 'gate');
    await act('deliver', 'open');
    await wait(p, '#message', '4 ticks');
    pass(
      'Two visible scouts advanced in parallel and produced separate receipts at ticks two and three. A premature join failed, then the manager completed the picnic in four ticks.',
    );
    await go('orchard.html#board');
    await act('inspect');
    await move(p, 'desk');
    await act('inspect');
    await act('pin', 'COPY');
    await act('pin', 'ECHO');
    await act('submit', 'clear');
    await wait(p, '#message', 'independent');
    await act('pin', 'COPY');
    await act('pin', 'ECHO');
    await move(p, 'grove');
    await act('inspect');
    await move(p, 'bridge');
    await act('inspect');
    await move(p, 'desk');
    await act('pin', 'F3');
    await act('pin', 'S7');
    await act('submit', 'clear');
    await wait(p, '#message', 'blockage');
    await act('submit', 'blocked');
    await wait(p, '#controls', 'Outing complete');
    await go('journey.html#harnesses');
    await p.locator('#query').fill('Swarm Orchard');
    for (const outing of ['handoff', 'crew', 'board']) {
      await wait(p, '#games a[href="orchard.html#' + outing + '"] strong', '★');
    }
    const newOuting = p.locator('#games a[href="orchard.html#carts"] strong');
    assert.equal(await newOuting.textContent(), 'The Twin-Bell Cart Pull');
    await wait(p, '#total', '3 of ');
    await go('field-note-12.html');
    await p.locator('town-flow [data-step="2"]').click();
    await wait(p, '.flow-detail', 'three ticks');
    pass(
      'Rejected copied claims with the same old root, collected independent records, published a supported result, verified three passport badges and opened the parallel-branch letter diagram.',
    );
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(new URL('orchard.html#handoff', base).href);
    const touch = (a, v) => m.locator(sel(a, v)).tap();
    await touch('inspect');
    await touch('pack', 'tree');
    await touch('pack', 'symptom');
    await move(m, 'grove', true);
    await touch('handoff', 'Koko');
    await move(m, 'glass', true);
    await touch('inspect');
    await snap(m, 'orchard-mobile');
    await move(m, 'gate', true);
    await touch('deliver', 'water');
    await wait(m, '#controls', 'Outing complete');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'Entire handoff outing works by touch at phone width. No uncaught errors or failed first-party assets.',
    );
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'orchard-verification.txt'), reports.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
