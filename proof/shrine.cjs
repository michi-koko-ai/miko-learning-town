const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live'),
    notes = [],
    errors = [];
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-shrine-'));
  const ref = JSON.parse(
    execFileSync('python3', [path.join(__dirname, 'shrine-oracle.py')], {
      encoding: 'utf8',
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    }),
  );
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
      const go = (url) => p.goto(new URL(url, base).href),
        see = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const tap = async (q) => {
        if (phone) await p.locator(q).tap();
        else await p.locator(q).click();
        if (film) await p.waitForTimeout(290);
      };
      const act = (k, v) => tap('[data-cmd="' + k + '"]' + (v ? '[data-v="' + v + '"]' : ''));
      const walk = (k) => tap('[data-walk="' + k + '"]');
      const query = async (guest, term, channel) => {
        await p.locator('[name=guest]').selectOption(guest);
        await p.locator('[name=term]').fill(term);
        await p.locator('[name=channel]').selectOption(channel);
        await tap('#probe button');
      };
      const snap = async (name, q) => {
        if (!live) {
          await p.locator(q).scrollIntoViewIfNeeded();
          await p.screenshot({
            path: path.join(__dirname, 'shrine-' + (phone ? 'phone-' : '') + name + '.png'),
          });
        }
      };
      await go('school.html#unit/route-05');
      await p.getByRole('link', { name: /Trace a forgotten nickname/ }).click();
      await see('.lesson-purpose', 'Remove a guest memory');
      await see('#task', 'Choose Koko’s source slip');
      await see('#sqlite-version', 'SQLite 3.51.0');
      await snap('grounds', '#map');
      if (!phone) {
        await p.locator('[data-walk=desk]').focus();
        await p.keyboard.press('ArrowRight');
        await see('#chapter', 'Search garden');
        await p.keyboard.press('ArrowLeft');
        await see('#chapter', 'Guestbook');
      }
      await act('retire', 'F-1');
      await see('#feedback', 'Fig owns');
      await act('retire', 'K-2');
      await see('#feedback', 'tea preference');
      await act('retire', 'K-1');
      await see('#feedback', 'revision 2');
      await walk('garden');
      await query('Koko', 'Bean', 'index');
      await see('#feedback', 'Nickname: Bean');
      await query('Koko', 'Bean', 'recall');
      await see('#feedback', 'no hits');
      await query('Koko', 'plum', 'recall');
      await see('#feedback', 'Favorite tea: plum');
      await query('Fig', 'Bean', 'recall');
      await see('#feedback', 'rabbit is named Bean');
      await p.reload();
      await see('#stamps', 'Fig · separate rabbit');
      await walk('desk');
      await act('summary', 'Koko');
      await see('#feedback', 'withheld');
      await see('#feedback', 'K-1@1');
      await see('#task', 'What can you tell Koko');
      await act('explain', 'erased');
      await see('#feedback', 'index-only search still found');
      await act('explain', 'withheld');
      const orders = phone
        ? [
            ['worker', 'sweep'],
            ['sweep', 'worker'],
          ]
        : [
            ['sweep', 'worker'],
            ['worker', 'sweep'],
          ];
      for (const [i, order] of orders.entries()) {
        for (const step of order) {
          await walk(step === 'sweep' ? 'garden' : 'bridge');
          if (step === 'worker') {
            await act('preview');
            await see('#feedback', 'guarded agent found 0 hits');
            if (order[0] === 'sweep') {
              await snap('preview', '#task');
              await walk('garden');
              await query('Koko', 'Bean', 'index');
              await see('#feedback', 'no hits');
              await walk('bridge');
            }
          }
          await act('job', step);
          await see('#feedback', step === 'sweep' ? 'Removed 1 stale' : 'discarded stale revision');
        }
        if (i === 0) {
          await act('rewind');
          await see('#ledgers', 'queued r1');
          await p.reload();
          await see('#chapter', 'Timeline 2');
        }
      }
      await act('audit', 'weights');
      await see('#feedback', 'separate investigation');
      await act('audit', 'live');
      await see('#task', 'Paper-crane charm earned');
      await snap('charm', '#map');
      const dl = p.waitForEvent('download');
      await act('export');
      const data = JSON.parse(fs.readFileSync(await (await dl).path(), 'utf8'));
      assert.equal(data.sqlite, '3.51.0');
      assert.deepEqual(
        data.trials.map((t) => t.order),
        orders,
      );
      for (const t of data.trials) {
        assert.deepEqual(t.end, ref.final);
        assert.deepEqual(t.koko, []);
        assert.deepEqual(t.fig, ['Her rabbit is named Bean.']);
        assert.equal(t.tea, 'Favorite tea: plum.');
      }
      // Compare actual wasm intermediate tables, including rows and queue payloads, with native SQLite.
      const independent = await ctx.newPage();
      await independent.goto(new URL('vendor/sqlite-3510000/README.txt',base).href);
      for (const script of ['vendor/sqlite-3510000/sqlite3.js','shrine-store.js'])
        await independent.addScriptTag({url:new URL(script,base).href});
      const checkpoints = await independent.evaluate(async () => {
        const sql = await sqlite3InitModule(),
          out = {};
        for (const first of ['worker', 'sweep']) {
          const db = openShrineStore(sql);
          out.before = db.snapshot();
          db.retire('Koko', 'K-1');
          out.retired = db.snapshot();
          if (first === 'worker') db.worker();
          else db.sweep('Koko');
          out[first] = db.snapshot();
          if (first === 'worker') db.sweep('Koko');
          else db.worker();
          out.final = db.snapshot();
          db.close();
        }
        return out;
      });
      assert.deepEqual(checkpoints, ref);
      await independent.close();
      await tap('details.panel summary');
      await tap('#shrine-flow [data-step="2"]');
      await see('#shrine-flow .flow-detail', 'remaining plum-tea note');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      const example = p.waitForEvent('download');
      await tap('[download]');
      assert.deepEqual(
        fs.readFileSync(await (await example).path()),
        fs.readFileSync(path.join(__dirname, '../examples/forget_me_not.py')),
      );
      await act('restart');
      await see('#task', 'Choose Koko’s source slip');
      assert.equal(
        await p.evaluate(() => JSON.parse(localStorage.getItem('miko-shrine-v1/stamp/shrine'))),
        true,
      );
      await go('field-note-52.html');
      await tap('[data-step="1"]');
      await see('.flow-detail', 'excludes the stale revision');
      await go('walk.html#at/' + encodeURIComponent('shrine.html#shrine'));
      await see('#door-name', 'Forget-Me-Not Paper Shrine');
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
          path.join(__dirname, 'shrine.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' retired Koko’s nickname, inspected real FTS5 reads, preserved Fig and the tea, rolled back an unchecked delivery, resumed timeline two, and exported both cleanup orders. Five WASM database checkpoints matched Python SQLite.';
      notes.push(note);
      console.log(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'shrine-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
