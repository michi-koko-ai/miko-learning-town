(function () {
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
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'picnic-proof-')),
      browser = await chromium.launch(),
      lines = [],
      errors = [];
    const url = (s) => new URL(s, base).href;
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
    function check(t) {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    }
    try {
      const c = await browser.newContext({
          viewport: { width: 1280, height: 900 },
          reducedMotion: film ? 'no-preference' : 'reduce',
          ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 720 } } } : {}),
        }),
        p = await c.newPage();
      watch(p);
      p.setDefaultTimeout(8500);
      const el = (pg, op, v = '') => pg.locator(`[data-op="${op}"][data-v="${v}"]`);
      const click = async (op, v = '') => {
        await el(p, op, v).click();
        if (film) await p.waitForTimeout(160);
      };
      const has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor();
      const msg = (t) => has('#picnic-status', t);
      async function snapshot(pg, n) {
        await pg.evaluate(() => {
          scrollTo(0, 0);
          return document.fonts.ready;
        });
        if (film) await pg.waitForTimeout(500);
        if (!live && !film)
          await pg.screenshot({ path: path.join(__dirname, 'picnic-' + n + '.png') });
      }
      await p.goto(url('tram.html#ride/library'));
      const doors = p
        .locator('#arrivals details')
        .filter({ has: p.locator('a[href*="picnic.html"]') });
      if (!(await doors.evaluate((d) => d.open))) await doors.locator('summary').click();
      await doors.locator('a[href$="#basket"]').click();
      await p.getByRole('link', { name: 'Return to tram' }).click();
      await has('#arrivals', 'Lantern Picnic');
      await p.goto(url('archive.html'));
      await p.getByRole('link', { name: 'Enter Lantern Picnic' }).click();
      await snapshot(p, 'gate');
      await p.getByRole('link', { name: 'Open the picnic gate' }).click();
      await click('weight', 0);
      await click('weigh');
      await msg('Light all three');
      await click('weight', 0);
      await click('pack', 'A');
      await click('pack', 'B');
      await click('weigh');
      await msg('two highest');
      await click('pack', 'B');
      await click('pack', 'C');
      await p.reload();
      await has('.timebar', 'Basket 2 / 2');
      await p.locator('.math summary').click();
      await has('.math li', '2.559');
      await snapshot(p, 'basket');
      await click('weigh');
      await click('cite', 'C');
      await msg('Read its wording');
      await click('cite', 'A');
      await click('pack', 'B');
      await click('pack', 'A');
      await click('weigh');
      await click('cite', 'B');
      await click('pack', 'C');
      await click('pack', 'B');
      await click('weigh');
      await click('cite', 'B');
      await has('.souvenir', 'stamp earned');
      check(
        'Changed the query and recency independently, reproduced all three baskets, rejected a high-ranking non-answer and restored a two-card selection after reload.',
      );
      await p.getByRole('link', { name: 'Visit Koko’s rain bell' }).click();
      await click('observe');
      await click('ring');
      await msg('above 150');
      await click('observe');
      await has('.bell-counter', '152');
      await click('ring');
      await click('idea', 'shop');
      for (const k of ['E07', 'E19', 'E22']) await click('pin', k);
      await click('reflect');
      await msg('ownership');
      await click('idea', 'help');
      await click('reflect');
      await click('continue');
      await msg('needs dry');
      await click('react');
      await click('task', 'walk');
      await click('plan');
      await msg('Pack the blankets');
      await click('lift');
      for (const t of ['pack', 'walk', 'set']) await click('task', t);
      await has('.schedule', '16:40–17:00');
      await snapshot(p, 'rain');
      await click('plan');
      await has('.souvenir', 'stamp earned');
      check(
        'Observed the 145 and 152 bell totals, stitched a three-source reflection, detected an out-of-order walk and scheduled 40 minutes of work after the rain.',
      );
      await p.getByRole('link', { name: 'Visit The invitation relay' }).click();
      await p.locator('.town-square [data-cat="Yuzu"]').focus();
      await p.keyboard.press('Enter');
      await has('.private-log', 'No picnic observations');
      await click('berries');
      await click('say');
      await msg('no invitation to pass');
      await click('back');
      await click('back');
      await click('say');
      await click('say');
      await click('cat', 'Nori');
      assert.equal(await p.locator('.private-log li').filter({ hasText: 'invitation' }).count(), 2);
      await p.reload();
      await has('.town-clock', '11:00');
      await snapshot(p, 'square');
      await click('say');
      await click('say');
      await click('berries');
      await click('calendar');
      await click('gate');
      await has('.private-log', '16:50 veterinary');
      await click('audit');
      await msg('Count each resident');
      for (const [i, v] of [6, 4, 3].entries())
        await p.locator(`[data-count="${i}"]`).selectOption(String(v));
      await click('audit');
      await click('thread', 'D3');
      await click('prove');
      await msg('Taro’s sender');
      await click('unthread');
      for (const k of ['D1', 'D2', 'D4']) await click('thread', k);
      await click('prove');
      await click('fork');
      await has('.souvenir', 'seventh');
      await has('.private-log', 'Meet at the gazebo');
      await click('baseline');
      await has('.private-log', 'berries');
      assert.equal(await p.locator('.r-edge').count(), 6);
      await click('alternate');
      assert.equal(await p.locator('.r-edge').count(), 7);
      assert.equal(await p.locator('.r-edge.repeat').count(), 1);
      await snapshot(p, 'replay');
      const dl = p.waitForEvent('download');
      await click('download');
      const journal = JSON.parse(fs.readFileSync(await (await dl).path(), 'utf8'));
      assert.deepEqual(journal.baseline.heard, ['Michi', 'Koko', 'Nori', 'Sora', 'Pippa', 'Taro']);
      assert.equal(journal.changedD5.heard.length, 7);
      assert.deepEqual(journal.changedD5.arrived, journal.baseline.arrived);
      assert.deepEqual(
        journal.sourceChain.map((e) => e.id),
        ['D1', 'D2', 'D4'],
      );
      assert.equal(journal.basket.length, 3);
      assert.equal(journal.reflection.timeline.at(-1).end, 60);
      check(
        'Played and rewound an uninformed speaker, traced the repeated dialogue and private streams, verified 6/4/3, changed one encounter and exported two town journals with unchanged attendance.',
      );
      await p.goto(url('journey.html#course-keeper'));
      await has('.project-card .mini', '3 / 6');
      assert.equal(await p.locator('.course-stops li').count(), 6);
      await p.goto(url('field-note-22.html'));
      await p.locator('town-flow [data-step="2"]').click();
      await has('.flow-detail', 'original host');
      const ph = await browser.newContext({
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
          deviceScaleFactor: 1,
          reducedMotion: 'reduce',
        }),
        m = await ph.newPage();
      watch(m);
      for (const k of ['basket', 'bell', 'ribbons']) {
        await m.goto(url('picnic.html#' + k));
        assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      }
      await el(m, 'say').tap();
      await m.locator('.town-square [data-cat="Koko"]').tap();
      await m.locator('.private-log li').filter({ hasText: 'gazebo' }).waitFor();
      await snapshot(m, 'mobile');
      await ph.close();
      check(
        'Touched a cat on the projected square, opened its private memory, checked all station widths on a phone and verified three stamps on the six-stop course.',
      );
      assert.deepEqual(errors, []);
      check(
        'No first-party network failures or uncaught browser exceptions during the complete walkthrough.',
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
          path.join(__dirname, 'picnic.mp4'),
        ]);
      if (!film && !live)
        fs.writeFileSync(path.join(__dirname, 'picnic-verification.txt'), lines.join('\n') + '\n');
    } finally {
      await browser.close();
    }
  })().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
})();
