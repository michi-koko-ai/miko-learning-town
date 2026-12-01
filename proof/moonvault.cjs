const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'moonseal-')),
    notes = [],
    errors = [];
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone,
        ctx = await browser.newContext({
          viewport: phone ? { width: 390, height: 844 } : { width: 1220, height: 850 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: 'reduce',
          ...(record ? { recordVideo: { dir: tmp, size: { width: 1000, height: 696 } } } : {}),
        });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (u) => p.goto(new URL(u, base).href),
        has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = async (q) => {
        if (phone) await p.locator(q).first().tap();
        else await p.locator(q).first().click();
        if (record) await p.waitForTimeout(230);
      };
      const snap = async (n) => {
        if (record) await p.waitForTimeout(1400);
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'moonvault-' + (phone ? 'phone-' : '') + n + '.png'),
          });
      };
      const grab = async (q) => {
        const next = p.waitForEvent('download');
        await hit(q);
        return (await next).path();
      };
      const test = async (label) => {
        await hit('#test');
        await has('#receipt .slip', label);
      };
      await go('school.html#tier/3');
      await p.getByRole('link', { name: 'Repair the Moonseal Memory Vault' }).click();
      await has('.lesson-purpose', 'exact revision');
      await has('#revision', 'e3e3ccf85b');
      assert.ok(await p.locator('[data-floor=shelves]').isDisabled());
      await p.locator('.scene').scrollIntoViewIfNeeded();
      await snap('gate');
      await test('2/2');
      await hit('[data-next=shelves]');
      await test('3/5');
      await has('.case.bad', 'The erased plum');
      await has('.case.bad', 'plum');
      await p.locator('.case.bad').first().scrollIntoViewIfNeeded();
      await snap('ghost');
      await hit('#suggest');
      await has('#suggestion', 'late cart');
      await hit('#apply');
      await has('#revision', 'shelf-skip-sequence');
      await test('4/5');
      await hit('#suggest');
      await has('#suggestion', 'erased plum');
      await hit('#apply');
      await has('#revision', '0069e6b3bf');
      await test('5/5');
      await hit('[data-next=seal]');
      await test('5/5');
      await hit('[data-floor=gate]');
      await test('2/2');
      const select = (k, v) => p.locator('#bundle [name="' + k + '"]').selectOption(v);
      await select('gate', '0');
      await select('shelves', '3');
      await select('seal', '4');
      await select('failure', '1/erased');
      await select('cause', 'erase');
      const note =
        'The first patch discarded revision two and returned plum. The repaired reader kept the deletion and all five independent cases passed.';
      await p.locator('[name=note]').fill(note);
      await hit('#bundle button');
      await has('#judgment', 'exact selected revision');
      await p.reload();
      await has('#revision', '0069e6b3bf');
      assert.equal(await p.locator('[name=note]').inputValue(), note);
      await select('gate', '5');
      await hit('#bundle button');
      await has('#judgment', 'accepts the repair');
      await has('#dragon', 'Moonseal Keeper earned');
      await p.locator('#judgment').scrollIntoViewIfNeeded();
      await snap('seal');
      assert.equal(
        await p.evaluate(() => localStorage.getItem('miko-moonvault-v1/stamp/door')),
        'true',
      );
      const reader = await grab('#save-patch');
      const report = JSON.parse(fs.readFileSync(await grab('#save-report')));
      assert.equal(report.publication.note, note);
      assert.equal(report.publication.receipts.length, 3);
      assert.equal(report.publication.metrics.testCases, 24);
      assert.equal(report.publication.metrics.scriptedProposals, 2);
      assert.equal(report.publication.counterexample.actual, 'plum');
      assert.ok(
        report.publication.receipts.every(
          (r) =>
            r.revision === report.publication.revision && r.suiteSha.length === 64 && r.wallMs >= 0,
        ),
      );
      assert.equal(report.publication.metrics.modelApiCalls, 0);
      if (!phone) {
        const parity = await p.evaluate(async () => {
          let n = 0;
          for (const c of Object.values(MoonVaultBook.candidates))
            for (const suite of Object.keys(MoonVaultBook.suites)) {
              const r = await MoonVault.test(MoonVaultBook, c.id, suite);
              if (JSON.stringify(r.results) !== JSON.stringify(c.receipts[suite].results))
                throw Error('native/browser mismatch');
              n++;
            }
          return n;
        });
        assert.equal(parity, 36);
        const lab = await grab('a[download][href$="moonseal_lab.py"]'),
          fixture = await grab('a[download][href$="moonseal-native.json"]');
        const out = execFileSync('python3', [lab, '--check', fixture], { encoding: 'utf8' });
        assert.match(out, /PASS reproduced all Git identities/);
        const custom = path.join(tmp, 'custom.json');
        execFileSync('python3', [lab, '--patch', reader, '--record', custom], { stdio: 'ignore' });
        const user = JSON.parse(fs.readFileSync(custom)).candidates['my-patch'];
        assert.equal(user.sourceSha, report.publication.sourceSha);
        assert.notEqual(user.revision, report.publication.revision);
        assert.equal(user.receipts.seal.results.filter((x) => x.pass).length, 5);
      }
      await p.locator('[name=scope]').selectOption('guest');
      const changed = JSON.parse(fs.readFileSync(await grab('#save-report')));
      assert.notEqual(changed.selected, changed.publication.id);
      assert.deepEqual(changed.publication, report.publication);
      await hit('#flow [data-step="2"]');
      await has('.flow-detail', 'delayed page');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await go('catacomb.html');
      await p.getByRole('link', { name: 'Moonseal Memory Vault' }).click();
      await has('#depth', 'Moonseal Keeper');
      await go('field-note-60.html');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', '0069e6b3bf');
      await go('school.html#path');
      await has('.course-count', '1/4 capstone rewards');
      assert.equal(await p.locator('.pathhead .cta').getAttribute('href'), '#first-agent');
      // These are the existing save formats of the beginner practice rooms.
      await p.evaluate(() => {
        const stamps = {
          'miko-agent-school-v1/graduated': true,
          'miko.learning-town.v1': { done: ['q01', 'q02', 'q03', 'q04', 'q05', 'q07', 'q08', 'q10', 'q11'] },
          'miko-playhouse-v1': { counts: { bakery: 1 } },
          'miko.harbor.passport.v1': { stamps: ['bell'] },
          'miko-midway-1': { tickets: ['theater/1', 'pond/3'] },
          'miko-ticket-v1/badge/counter': true,
          'miko-jelly-v1/badge/press': true,
          'miko-stacks-v1/done/find/1': true,
          'miko-stacks-v1/done/find/2': true,
          'miko-archive-v1/badge/pack': true,
        };
        for (const [name, data] of Object.entries(stamps)) localStorage.setItem(name, JSON.stringify(data));
      });
      await p.reload();
      await has('.course-count', '3/13 units');
      assert.equal(await p.locator('.pathhead .cta').getAttribute('href'), 'wisteria.html#window');
      await go('walk.html');
      await hit('.school-resume a');
      await p.waitForURL('**/wisteria.html#window');
      await p.evaluate(() => localStorage.setItem('miko-wisteria-apprentice-v1/stamp/window', 'true'));
      await go('school.html#path');
      await has('.course-count', '2/4 capstone rewards');
      assert.equal(await p.locator('.pathhead .cta').getAttribute('href'), '#unit/route-04');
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
          path.join(__dirname, 'moonvault.mp4'),
        ]);
      const msg =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' diagnosed deletion and delayed arrival, used two evidence-driven edits, refused a stale green receipt, restored a field note after reload and froze the verified revision and metrics.' +
        (phone
          ? ''
          : ' All 36 browser suites matched native Git/Node results. The two downloaded native artifacts reproduced every fingerprint, and the saved patch passed from a separately committed worktree.');
      notes.push(msg);
      console.log(msg);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'moonvault-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
