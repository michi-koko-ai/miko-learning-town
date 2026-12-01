const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tengu-play-')),
    notes = [];
  const b = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone,
        ctx = await b.newContext({
          viewport: phone ? { width: 390, height: 844 } : { width: 1200, height: 860 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: 'reduce',
          ...(record ? { recordVideo: { dir: tmp, size: { width: 960, height: 688 } } } : {}),
        });
      const p = await ctx.newPage(),
        errors = [],
        workers = [];
      p.setDefaultTimeout(15000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('worker', (w) => workers.push(w.url()));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (u) => p.goto(new URL(u, base).href),
        has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = async (q) => {
        const el = p.locator(q).first();
        if (phone) await el.tap();
        else await el.click();
        if (record) await p.waitForTimeout(275);
      };
      const send = async () => {
        await hit('#send');
        await p.locator('#offer').waitFor();
      };
      const shot = async (name, sel) => {
        await p.locator(sel).first().scrollIntoViewIfNeeded();
        if (record) await p.waitForTimeout(1100);
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'tengu-' + (phone ? 'phone-' : '') + name + '.png'),
          });
      };
      await go('school.html#unit/route-09');
      await hit('a[href="tengu.html?study=route-09#gate"]');
      await has('.lesson-purpose', 'model context');
      assert.equal(
        await p.locator('.brief-nav a').first().getAttribute('href'),
        'school.html#unit/route-09',
      );
      await has('#title', 'Tanuki');
      assert.ok(await p.locator('[data-floor="2"]').isDisabled());
      await shot('drawers', '.mural');
      await send();
      await has('#tally', '66 fox fans');
      await hit('#offer');
      await has('#judgment', '6 decisions');
      await hit('#adjust');
      await hit('input[value=batch]');
      await send();
      await has('#stats', '10,068');
      await hit('#offer');
      await hit('[data-seal="call/1"]');
      await has('#seal-hint', 'no stall names');
      await hit('[data-seal="reply/1"]');
      await has('#reward', 'Copper Drawer Key');
      await hit('#next');
      await has('#title', 'Ink Moths');
      await shot('bridge', '.mural');
      await send();
      await hit('#offer');
      await has('#judgment', '10,068');
      await hit('input[value=program]');
      await p.selectOption('#evidence', 'total');
      await send();
      await has('#stats', '45');
      await hit('#offer');
      await has('#judgment', 'Attach each stall');
      await p.selectOption('#evidence', 'slips');
      await send();
      await has('#stats', '542');
      await hit('#slips summary');
      await has('#hall-results', 'plum-2');
      await hit('#inspect');
      const folded = await p
        .locator('#events option')
        .filter({ hasText: 'Folded program result' })
        .getAttribute('value');
      await p.selectOption('#events', folded);
      await has('#event', '542 bytes to the clerk');
      await hit('#packet summary');
      await has('#payload', 'plum-2');
      await shot('messages', '#event');
      await hit('#offer');
      await hit('[data-seal="reply/2"]');
      await has('#seal-hint', 'one stall');
      await hit('[data-seal="fold/report"]');
      await has('#reward', 'Glass Ink Wing');
      await hit('#next');
      await has('#title', 'Crow Tengu');
      await send();
      await has('#tally', '75 cat fans');
      await hit('#offer');
      await has('#judgment', 'partial tally');
      await p.selectOption('#retry', 'all');
      await send();
      await has('#stats', '9');
      await hit('#offer');
      await has('#judgment', '9 calls');
      await p.selectOption('#retry', 'missing');
      await send();
      await has('#tally', '96 cat fans');
      await p.reload();
      await has('#tally', '96 cat fans');
      await hit('#offer');
      await hit('[data-seal="reply/4"]');
      await has('#seal-hint', 'failed reply');
      await shot('seals', '#seal-cards');
      await hit('[data-seal="reply/6"]');
      await has('#reward', 'Golden Tengu Fan');
      await shot('boss', '#judgment');
      await has('#attempts', 'retry missing');
      await hit('summary:has-text("Compare OpenAI")');
      await hit('[data-provider=claude]');
      await has('#provider-note', 'caller.tool_id');
      await hit('[data-provider=cloudflare]');
      await has('#provider-note', 'RPC');
      await hit('[data-provider=openai]');
      await has('#provider-note', 'caller.caller_id');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', '21 cat fans');
      await hit('summary:has-text("Read and replay")');
      const download = async (q) => {
        const wait = p.waitForEvent('download');
        await hit(q);
        return (await wait).path();
      };
      const notebook = await download('#download'),
        saved = JSON.parse(fs.readFileSync(notebook));
      assert.deepEqual(
        saved.stamps.map((s) => s.report.total),
        [66, 66, 96],
      );
      if (!phone) {
        const zip = await download('a[href$="tengu-kit.zip"]'),
          kit = fs.mkdtempSync(path.join(tmp, 'kit-'));
        execFileSync('unzip', ['-q', zip, '-d', kit]);
        assert.deepEqual(fs.readdirSync(kit).sort(), [
          'check-tengu.py',
          'play-tengu.mjs',
          'tengu-dispatch.mjs',
          'tengu-market.mjs',
        ]);
        assert.match(
          execFileSync(process.execPath, [path.join(kit, 'play-tengu.mjs'), notebook], {
            encoding: 'utf8',
          }),
          /PASS replayed 3/,
        );
        assert.match(
          execFileSync('python3', [path.join(kit, 'check-tengu.py'), notebook], {
            encoding: 'utf8',
          }),
          /PASS SQLite/,
        );
      }
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.ok(workers.length >= 9);
      await hit('a[href="field-note-65.html"]');
      await hit('town-flow [data-step="2"]');
      await has('.flow-detail', '542');
      await go('walk.html#at/' + encodeURIComponent('tengu.html#gate'));
      await has('#door-place', 'Stamp earned');
      await hit('#door-enter');
      await has('#reward', 'Golden Tengu Fan');
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (record)
        execFileSync('ffmpeg', [
          '-y',
          '-v',
          'error',
          '-i',
          await video.path(),
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          path.join(__dirname, 'tengu.mp4'),
        ]);
      notes.push(
        'PASS ' +
          (phone ? 'Touch' : 'Desktop') +
          ' ran all three tool routes, found the unsupported total, read a program result, recovered the missing stall, matched three seal cards to actual messages, survived reload and earned all three dungeon seals. Confirmed the school, street and letter entrances and all three provider comparisons.' +
          (!phone
            ? ' The actual downloaded kit replayed the notebook and independently checked every slip in SQLite.'
            : ''),
      );
      console.log(notes.at(-1));
    }
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'tengu-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
