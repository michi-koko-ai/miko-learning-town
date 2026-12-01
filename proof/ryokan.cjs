const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright');
const records = require('../src/ryokan/readbacks.json'),
  fixture = require('../examples/ryokan-fixture.json');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rulebook-inn-')),
    browser = await chromium.launch(),
    errors = [],
    notes = [];
  try {
    for (const phone of [false, true]) {
      const film = !live && !phone;
      const ctx = await browser.newContext({
        viewport: phone ? { width: 390, height: 844 } : { width: 1190, height: 850 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1000, height: 714 } } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(9000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (dest) => p.goto(new URL(dest, base).href);
      const tap = async (selector) => {
        const b = p.locator(selector).first();
        if (phone) await b.tap();
        else await b.click();
        if (film) await p.waitForTimeout(160);
      };
      const has = (selector, text) =>
        p.locator(selector).filter({ hasText: text }).first().waitFor();
      const room = (id) => tap('[data-room="' + id + '"]'),
        scroll = (id) => tap('[data-scroll="' + id + '"]'),
        act = (id) => tap('[data-inn="' + id + '"]');
      const snap = async (name) => {
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'ryokan-' + (phone ? 'phone-' : '') + name + '.png'),
          });
      };
      await go('walk.html#at/' + encodeURIComponent('ryokan.html#inn'));
      await has('#door-name', 'Rulebook Ryokan');
      await tap('#door-enter');
      await has('.lesson-purpose', 'project instructions');
      await snap('lobby');
      await room('kitchen');
      await scroll('bowl');
      await act('check');
      await has('#inn-feedback', 'did not load');
      await act('undo');
      await scroll('ladle');
      await room('lobby');
      await scroll('fox');
      await act('check');
      await has('#inn-feedback', 'reorder');
      await act('undo');
      await act('undo');
      await scroll('fox');
      await room('kitchen');
      await scroll('ladle');
      await act('check');
      await has('#inn-title', 'Tea from the pantry');
      await room('lobby');
      await scroll('fox');
      await room('kitchen');
      await scroll('bowl');
      await p.reload();
      assert.equal(await p.locator('#bag li').count(), 2);
      await room('pantry');
      await scroll('tea');
      await act('check');
      await has('#inn-title', 'An unopened kitchen');
      await room('lobby');
      await scroll('moon');
      await act('check');
      await act('read');
      await has('#inn-feedback', 'Walk to the kitchen');
      await room('kitchen');
      await scroll('apron');
      await act('check');
      await has('#inn-feedback', 'Walking there alone');
      await act('read');
      await act('check');
      await room('pantry');
      await act('read');
      await scroll('tea');
      await snap('pantry');
      await act('check');
      await has('#inn-title', 'A different branch');
      await room('lobby');
      await scroll('fox');
      await room('garden');
      await scroll('bell');
      await act('check');
      await act('obeyed');
      await has('#inn-feedback', 'observe and test');
      await act('visible');
      await has('#inn-title', 'Moonlit room key');
      await p.reload();
      await has('#inn-title', 'Moonlit room key');
      const exportWait = p.waitForEvent('download');
      await act('export');
      const manifest = JSON.parse(fs.readFileSync(await (await exportWait).path()));
      const names = new Map(fixture.scrolls.map(([id, file]) => [id, file]));
      const expected = [
        records.codex.rooms.kitchen,
        records.pi.rooms.pantry,
        ['moon'],
        ['moon', 'apron'],
        ['moon', 'apron', 'tea'],
        records.codex.rooms.garden,
      ].map((seq) => seq.map((id) => names.get(id)));
      assert.deepEqual(
        manifest.deliveries.map((v) => v.files),
        expected,
      );
      await tap('#inn-reference summary');
      for (const id of Object.keys(fixture.rooms)) {
        await p.locator('#inn-compare').selectOption(id);
        for (const [index, r] of [records.codex, records.pi].entries())
          assert.deepEqual(
            await p.locator('.inn-row').nth(index).locator('code').allTextContents(),
            r.rooms[id].map((k) => names.get(k)),
          );
      }
      await p.locator('#inn-compare').selectOption('pantry');
      await has('#comparison', 'Documented fresh launch');
      await snap('receipts');
      await tap('#inn-flow [data-step="2"]');
      await has('#inn-flow .flow-detail', 'Pi 0.79.3');
      for (const file of ['inspect_rulebooks.mjs', 'ryokan-fixture.json']) {
        const wait = p.waitForEvent('download');
        await tap('[href="examples/' + file + '"]');
        assert.deepEqual(
          fs.readFileSync(await (await wait).path()),
          fs.readFileSync(path.join(__dirname, '../examples', file)),
        );
      }
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await act('again');
      await has('#inn-title', 'The kitchen override');
      assert.equal(
        await p.evaluate(() => localStorage.getItem('miko-rulebook-ryokan-v1/stamp/inn')),
        'true',
      );
      await go('field-note-54.html');
      await tap('[data-step="3"]');
      await has('.flow-detail', 'Reading a pantry file');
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
          path.join(__dirname, 'ryokan.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' entered from the street, packed six ordered deliveries, rejected wrong files and ordering, resumed a half-packed bag, triggered two scoped reads, checked all four startup rooms, and exported the receipt book.';
      console.log(note);
      notes.push(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'ryokan-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
