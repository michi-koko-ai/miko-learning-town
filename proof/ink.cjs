const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright'),
  D = require('../dist/ink-rules.js');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'inkcap-dungeon-')),
    errors = [],
    report = [];
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const viewport = phone ? { width: 390, height: 844 } : { width: 1240, height: 850 },
        film = !live && !phone;
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        deviceScaleFactor: 1,
        ...(film ? { recordVideo: { dir: temp, size: viewport } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
      const go = (url) => p.goto(new URL(url, base).href);
      const see = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const press = async (q) => {
        if (phone) await p.locator(q).tap();
        else await p.locator(q).click();
        if (film) await p.waitForTimeout(330);
      };
      const act = (k, v) => press('[data-cmd="' + k + '"]' + (v ? '[data-v="' + v + '"]' : ''));
      const snap = async (name, q) => {
        if (!live) {
          await p.locator(q).scrollIntoViewIfNeeded();
          await p.screenshot({
            path: path.join(__dirname, 'ink-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('walk.html');
      await p
        .locator('.field-cards')
        .getByRole('link', { name: /Inkcap Spellbook Dungeon/ })
        .click();
      await see('#door-name', 'Inkcap Spellbook Dungeon');
      await press('#door-enter');
      await see('.lesson-purpose', 'Filter tool-use training examples');
      await snap('arrival', '#maze');
      for (const [i, room] of D.rooms.entries()) {
        const c = D.book.cards.find((x) => x.id === room.id),
          r = D.compare(c);
        await see('#task', room.name);
        await see('#story', 'Known ending');
        assert.equal(await p.locator('#meter b').filter({ hasText: 'unread' }).count(), 3);
        const order = phone ? ['result', 'call', 'plain'] : ['plain', 'call', 'result'];
        for (const lens of order) {
          await press('[data-lens="' + lens + '"]');
          await see('#response', D.loss(c.scores[lens]).toFixed(3));
          assert.equal(await p.locator('#strip [data-token]').count(), 5);
          await press('[data-token="2"]');
          await see('#token-info', '3/15');
        }
        await see('#task', 'Choose the stronger baseline');
        await act('baseline', r.best === 'call' ? 'plain' : 'call');
        await see('#response', 'lower loss');
        if (i === 1) {
          await p.reload();
          await see('#depth', 'Paper Echo');
          await see('#meter', '2.289');
          await snap('echo', '#measurement');
        }
        await act('baseline', r.best);
        const judgment = r.gain >= room.threshold ? 'keep' : 'skip';
        await act('judge', judgment === 'keep' ? 'skip' : 'keep');
        await see('#response', r.gain.toFixed(3));
        await act('judge', judgment);
        await see('#map-seal', 'Floor seal earned');
        await act('descend');
      }
      await see('#shelf-rule', '4 of 7');
      await act('bind');
      await see('#response', 'Exactly three');
      await act('dial', '2');
      await see('#shelf-rule', '1 of 7');
      await act('dial', '1');
      await see('#shelf-rule', '3 of 7');
      await snap('shelf', '#dragon-shelf');
      await act('bind');
      await act('trust', 'always');
      await see('#response', 'current status');
      await act('trust', 'verify');
      await see('#task', 'Ink Dragon’s Spellbook earned');
      assert.equal(await p.locator('#floor-seals span').count(), 3);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await snap('dragon', '#maze');
      const dl = p.waitForEvent('download');
      await act('export');
      const record = JSON.parse(fs.readFileSync(await (await dl).path(), 'utf8'));
      const state = D.replay(record.moves);
      assert.equal(state.stage, 'won');
      assert.deepEqual(state.decisions, record.decisions);
      assert.equal(record.revision, D.book.revision);
      assert.equal(record.threshold, 1);
      assert.deepEqual(
        record.accepted.map((c) => c.id),
        ['seal', 'keeper', 'password'],
      );
      for (const c of record.accepted)
        assert.deepEqual(
          c,
          D.book.cards.find((x) => x.id === c.id),
        );
      await press('details.ink-panel summary');
      await press('#ink-flow [data-step="1"]');
      await see('#ink-flow .flow-detail', 'argument already contains');
      const file = p.waitForEvent('download');
      await press('[download]');
      assert.deepEqual(
        fs.readFileSync(await (await file).path()),
        fs.readFileSync(path.join(__dirname, '../examples/score_ink_runes.py')),
      );
      await act('restart');
      await see('#task', D.rooms[0].name);
      assert.equal(
        await p.evaluate(() => JSON.parse(localStorage.getItem('miko-ink-dungeon-v1/stamp/book'))),
        true,
      );
      await go('field-note-51.html');
      await press('[data-step="2"]');
      await see('.flow-detail', 'minus 0.087');
      await go('school.html#unit/route-13');
      await p.getByRole('link', { name: /Filter training examples inside/ }).click();
      await see('#task', D.rooms[0].name);
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync('ffmpeg', [
          '-v',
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
          path.join(__dirname, 'ink.mp4'),
        ]);
      const line =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' walked from town to three floors, read all nine lens measurements, inspected token contributions, resumed the echo room, swept three thresholds, challenged a forged source and exported the three accepted model-scored annotations.';
      report.push(line);
      console.log(line);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'ink-verification.txt'), report.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
