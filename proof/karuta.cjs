const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-karuta-')),
    notes = [];
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const record = !phone && !live,
        ctx = await browser.newContext({
          viewport: phone ? { width: 390, height: 844 } : { width: 1220, height: 850 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: 'reduce',
          ...(record ? { recordVideo: { dir: tmp, size: { width: 1000, height: 698 } } } : {}),
        });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(12000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (url) => p.goto(new URL(url, base).href),
        has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = async (q) => {
        const el = p.locator(q).first();
        if (phone) await el.tap();
        else await el.click();
        if (record) await p.waitForTimeout(260);
      };
      const snap = async (k, sel) => {
        await p.locator(sel).first().scrollIntoViewIfNeeded();
        if (record) await p.waitForTimeout(1400);
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'karuta-' + (phone ? 'phone-' : '') + k + '.png'),
          });
      };
      const grab = async (q) => {
        const d = p.waitForEvent('download');
        await hit(q);
        return (await d).path();
      };
      await go('school.html#unit/route-07');
      await hit('a[href="karuta.html?study=route-07#mat"]');
      await has('.lesson-purpose', 'next-token prediction');
      assert.equal(
        await p.locator('.brief-nav a').first().getAttribute('href'),
        'school.html#unit/route-07',
      );
      await hit('.brief-nav a');
      await p.locator('#unit-route-07[open]').waitFor();
      await go('school.html#first-agent');
      await hit('a[href="karuta.html#mat"]');
      await has('#hand-title', 'dawn bell');
      await has('#proposal', 'Inspect');
      await has('#live', 'Unread');
      assert.ok(await p.locator('[data-hand="2"]').isDisabled());
      await snap('pavilion', '.pavilion');
      await hit('[data-card=cross]');
      await has('#feedback', 'needs a current');
      await has('#live', 'Unread');
      await hit('#follow');
      await has('#live', 'Open');
      await has('#proposal', 'Cross');
      await snap('mat', '#cards');
      await hit('[data-card=cross]');
      await has('#pins', '1/3');
      await hit('#next');
      await hit('[data-card=inspect]');
      await has('#live', 'Shut');
      await p.reload();
      await has('#hand-title', 'Rain at the bridge');
      await has('#live', 'Shut');
      await hit('#follow');
      await has('#pins', '2/3');
      await hit('#next');
      await hit('#follow');
      await has('#live', 'Shut');
      await has('#proposal', 'Inspect');
      await hit('#follow');
      await has('#feedback', 'blocks a repeated read');
      await snap('echo', '#cards');
      await hit('#take');
      await has('#pair article', 'Inspect');
      await p.locator('#edit').selectOption('open');
      await has('#delta', 'changes to Cross');
      await hit('[data-token="0"]');
      assert.equal(await p.locator('.attention .masked').count(), 8);
      await hit('[data-token="8"]');
      assert.equal(await p.locator('.attention .masked').count(), 0);
      await hit('.training summary');
      await has('#training', 'Wait');
      assert.equal(await p.locator('#training meter').count(), 3);
      await snap('reader', '#pair');
      assert.equal(await p.locator('#scores [data-run]').count(), 10);
      await has('[data-run=mixed-1]', '8/12');
      await hit('[data-run=matching-2]');
      assert.equal(await p.locator('#seed').inputValue(), '2');
      await hit('[data-card=wait]');
      await has('#pins', 'Firefly Reader earned');
      await p.reload();
      await has('#pins', 'Firefly Reader earned');
      await has('#proposal', 'verified action was Wait');
      const report = await grab('#download'),
        saved = JSON.parse(fs.readFileSync(report));
      assert.match(saved.modelSetSha256, /^[0-9a-f]{64}$/);
      assert.equal(saved.hands.echo.run.reads, 1);
      assert.equal(saved.hands.echo.run.trace[1].accepted, false);
      assert.equal(saved.comparison[0].model, 'matching-2');
      if (!phone) {
        const engine = await grab('a[download][href$=".cjs"]'),
          weights = await grab('a[download][href$=".json"]');
        assert.equal(
          require('node:crypto')
            .createHash('sha256')
            .update(fs.readFileSync(weights))
            .digest('hex'),
          saved.modelSetSha256,
        );
        assert.match(
          execFileSync(process.execPath, [engine, weights, report], { encoding: 'utf8' }),
          /PASS replayed three hands/,
        );
        const altered = JSON.parse(fs.readFileSync(report));
        altered.hands.echo.run.reads = 99;
        const changedFile = path.join(tmp, 'changed.json');
        fs.writeFileSync(changedFile, JSON.stringify(altered));
        assert.throws(() =>
          execFileSync(process.execPath, [engine, weights, changedFile], { stdio: 'pipe' }),
        );
        fs.writeFileSync(changedFile, JSON.stringify({ ...saved, modelSetSha256: '0'.repeat(64) }));
        assert.throws(
          () => execFileSync(process.execPath, [engine, weights, changedFile], { stdio: 'pipe' }),
          /Wrong weight file/,
        );
        const nativeTrainer = await grab('a[download][href$=".py"]');
        assert.ok(fs.readFileSync(nativeTrainer, 'utf8').includes('class Signal(nn.Module)'));
      }
      await hit('town-flow [data-step="2"]');
      await has('.flow-detail', 'still proposes');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await hit('a[href="field-note-63.html"]');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'Tap Wait');
      await go('walk.html#at/' + encodeURIComponent('karuta.html#mat'));
      await has('#door-name', 'Firefly Karuta');
      await has('#door-place', 'Stamp earned');
      await hit('#door-enter');
      await has('#pins', 'Firefly Reader earned');
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (record)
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
          path.join(__dirname, 'karuta.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' entered from the beginner and evaluation units, played three illustrated hands, refused two unsupported actions, restored an observation on reload, measured a one-token intervention, inspected causal masks and training checkpoints, earned Firefly Reader, and returned through the street and field letter.' +
        (!phone
          ? ' The downloaded Node lab replayed the exported notebook and rejected an altered tool count and a mismatched weights digest.'
          : '');
      notes.push(note);
      console.log(note);
    }
    const retryPage = await browser.newPage();
    const asset = '**/examples/karuta-models.json';
    await retryPage.route(asset, (route) => route.abort());
    await retryPage.goto(new URL('karuta.html', base).href);
    await retryPage.getByRole('button', { name: 'Try opening the decks again' }).waitFor();
    await retryPage.unroute(asset);
    await retryPage.locator('#retry').click();
    await retryPage.locator('#game').waitFor();
    await retryPage.close();
    notes.push('PASS a failed weights download can be retried from the pavilion.');
    console.log(notes.at(-1));
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'karuta-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
