const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-tsukimi-')),
    notes = [];
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone,
        ctx = await browser.newContext({
          viewport: phone ? { width: 390, height: 844 } : { width: 1220, height: 850 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: 'reduce',
          ...(record ? { recordVideo: { dir: tmp, size: { width: 1000, height: 698 } } } : {}),
        });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(10000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (u) => p.goto(new URL(u, base).href),
        has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = async (q) => {
        const b = p.locator(q).first();
        if (phone) await b.tap();
        else await b.click();
        if (record) await p.waitForTimeout(180);
      };
      const snap = async (name, q) => {
        await p.locator(q).first().scrollIntoViewIfNeeded();
        if (record) await p.waitForTimeout(1200);
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'tsukimi-' + (phone ? 'phone-' : '') + name + '.png'),
          });
      };
      const grab = async (q) => {
        const d = p.waitForEvent('download');
        await hit(q);
        return (await d).path();
      };
      await go('school.html#unit/route-05');
      await hit('a[href="tsukimi.html#counter"]');
      await has('h1', 'Tsukimi Lost-and-Found');
      await has('.lesson-purpose', 'scoped procedure');
      assert.ok(await p.locator('#dispatch').isDisabled());
      assert.ok(await p.locator('#fixes').isHidden());
      await snap('windows', '.counterroom');
      for (const [i, [ticket, cubby]] of [
        ['W-11', 'Maple'],
        ['W-22', 'Wren'],
        ['M-31', 'Plum'],
        ['M-42', 'Iris'],
      ].entries()) {
        await has('#claim', ticket);
        await hit('[data-tool=find]');
        await has('#feedback', cubby);
        if (i === 0) {
          await hit('[data-cubby=Iris]');
          await hit('[data-tool=return]');
          await has('#feedback', 'does not match');
          assert.equal(await p.locator('#record li').count(), 1);
        }
        await hit('[data-cubby="' + cubby + '"]');
        if (i === 2) {
          await hit('[data-tool=return]');
          await has('#feedback', 'requires a Moon seal');
          await p.reload();
          await has('#claim', 'cubby Plum');
          assert.equal(await p.locator('[data-cubby=Plum]').getAttribute('aria-pressed'), 'true');
        }
        if (i > 1) await hit('[data-tool=seal]');
        await hit('[data-tool=return]');
        await has('#claim', 'receipt ' + ticket);
        if (i < 3) await hit('#next-guest');
      }
      await has('#satchel', '4/4');
      await hit('#next-guest');
      await has('#recipes', 'M-31 + M-42');
      const choose = (name, value) =>
        p.locator('#settings [name="' + name + '"]').selectOption(value);
      if (phone) await choose('missing', 'refer');
      await hit('#dispatch');
      await has('#result', '0/4 known umbrellas returned');
      await has('#result', '4 known tool calls');
      await choose('ticket', 'request');
      await choose('cubby', 'reply');
      await hit('#dispatch');
      await has('#result', '2/4 known umbrellas returned');
      await hit('#result [data-run=star] summary');
      await has('#result [data-run=star]', 'requires a Moon seal');
      await snap('miss', '#result [data-run=star]');
      await choose('scope', 'desk');
      await choose('missing', 'refer');
      await hit('#dispatch');
      await has('#result', '4/4 known umbrellas returned');
      await has('#result', 'Mist referred (0 calls)');
      assert.equal(await p.locator('#ledger .ledger-row').count(), 3);
      assert.equal(await p.locator('#reward').textContent(), '');
      await hit('#inspect');
      await has('#sprite-trace', '0/2 sprite guests');
      await hit('[data-fix=sora]');
      await has('#sprite-trace', '1/2 sprite guests');
      await has('#sprite-trace [data-run=mimic2]', 'Clover');
      await hit('[data-fix=willow]');
      await has('#sprite-trace', '0/2 sprite guests');
      await has('#sprite-trace [data-run=mimic1]', 'requires a Moon seal');
      await hit('[data-fix=reply]');
      await has('#reward', 'Umbrella Keeper earned');
      await has('#sprite-trace', '2/2 sprite guests');
      await snap('sprite', '#reward');
      await p.reload();
      await has('#satchel', 'Umbrella Keeper');
      await has('#sprite-trace', '2/2 sprite guests');
      await p.locator('#custom [name=desk]').selectOption('moon');
      await p.locator('#custom [name=ticket]').fill('M<&55');
      await p.locator('#custom [name=cubby]').fill('Lotus "Pip"');
      await hit('#custom button');
      await has('#custom-result', 'Receipt M<&55 · Lotus "Pip"');
      const reportFile = await grab('#export');
      const evidence = JSON.parse(fs.readFileSync(reportFile));
      assert.equal(evidence.ownGuest.run.trace.at(-1).arg, 'Lotus "Pip"');
      assert.equal(evidence.sprite.returned, 2);
      assert.deepEqual(evidence.comparisons.map((r) => r.returned).sort(), [0, 2, 4]);
      if (!phone) {
        const file = await grab('a[download][href$=".cjs"]');
        const replay = execFileSync(process.execPath, [file, '--replay', reportFile], {
          encoding: 'utf8',
        });
        assert.match(
          replay,
          /four demonstration traces and 3 festival comparisons, the sprite trial, and your custom guest/,
        );
        const altered = JSON.parse(fs.readFileSync(reportFile));
        altered.ownGuest.run.trace.at(-1).output = 'Receipt for another umbrella';
        const changedFile = path.join(tmp, 'altered.json');
        fs.writeFileSync(changedFile, JSON.stringify(altered));
        assert.throws(
          () => execFileSync(process.execPath, [file, '--replay', changedFile], { stdio: 'pipe' }),
          /Custom guest receipt changed/,
        );
        const local = JSON.parse(
          execFileSync(process.execPath, [file, '--json'], { encoding: 'utf8' }),
        );
        for (const row of local)
          assert.deepEqual(
            row,
            evidence.comparisons.find(
              (x) => JSON.stringify(x.config) === JSON.stringify(row.config),
            ),
          );
      }
      await hit('town-flow [data-step="1"]');
      await has('.flow-detail', 'W-22');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await hit('a[href="field-note-62.html"]');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'ten tool calls');
      await go('walk.html#at/' + encodeURIComponent('tsukimi.html#counter'));
      await has('#door-name', 'Tsukimi Lost-and-Found');
      await has('#door-place', 'Stamp earned');
      await hit('#door-enter');
      await has('#satchel', 'Umbrella Keeper');
      assert.deepEqual(errors, []);
      const movie = p.video();
      await ctx.close();
      if (record)
        execFileSync('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-i',
          await movie.path(),
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          path.join(__dirname, 'tsukimi.mp4'),
        ]);
      const m =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' served four training guests, refused a wrong cubby and an unsealed return, resumed after reload, compared 0/4, 2/4 and 4/4, referred the unseen window, repaired the Moon Mimic for both visitors and exported an independently replayable investigation.';
      notes.push(m);
      console.log(m);
    }
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'tsukimi-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
