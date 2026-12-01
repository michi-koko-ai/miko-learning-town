const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process');
const recordings = require('../src/parcels/traces.json');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'parcel-yard-')),
    browser = await chromium.launch(),
    errors = [],
    notes = [];
  const cases = [
    ['morning', 'board', ['openai'], 'Maple'],
    ['afternoon', 'board', ['adk'], 'Cedar'],
    ['rain', 'board', ['openai'], 'Hold'],
    ['afternoon', 'postcard', ['adk'], 'Cedar'],
    ['rain', 'postcard', ['openai', 'adk'], 'Hold'],
  ];
  try {
    for (const phone of [false, true]) {
      const film = !live && !phone,
        ctx = await browser.newContext({
          viewport: phone ? { width: 390, height: 850 } : { width: 1220, height: 830 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: 'reduce',
          ...(film ? { recordVideo: { dir: temp, size: { width: 1000, height: 680 } } } : {}),
        });
      const p = await ctx.newPage();
      p.setDefaultTimeout(10500);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const go = (dest) => p.goto(new URL(dest, base).href);
      const hit = async (sel) => {
        const b = p.locator(sel).first();
        if (phone) await b.tap();
        else await b.click();
        if (film) await p.waitForTimeout(135);
      };
      const act = (a) => hit('[data-action="' + a + '"]');
      const lane = (d) => hit('[data-lane="' + d + '"]');
      const has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor();
      const snap = async (n) => {
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'parcels-' + (phone ? 'phone-' : '') + n + '.png'),
          });
      };
      await go('walk.html#at/' + encodeURIComponent('parcels.html#yard'));
      await has('#door-name', 'Moonbell Parcel Switchyard');
      await hit('#door-enter');
      await has('.lesson-purpose', 'tool request');
      await p.locator('.parcel-floor').scrollIntoViewIfNeeded();
      await snap('switches');
      for (const [i, [shift, policy, sdks, correct]] of cases.entries()) {
        await has('#shift-number', 'Delivery ' + (i + 1));
        for (const sdk of sdks) {
          if (sdks.length === 2) await hit('[data-counter="' + sdk + '"]');
          const t = recordings.traces.find(
            (x) => x.shift === shift && x.policy === policy && x.sdk === sdk,
          );
          await act('unfold');
          await has('#slips', t.records[0].kind);
          if (i === 0) {
            await act('stamp-0');
            await act('dispatch');
            await has('#feedback', 'sealed slip');
          }
          await act('unfold');
          await has('#slips', t.records[1].kind);
          if (i === 1) {
            await p.reload();
            assert.equal(await p.locator('.parcel-slip').count(), 2);
          }
          await act('unfold');
          await has('#slips', t.records[2].kind);
          if (i === 0) {
            await act('dispatch');
            await has('#feedback', 'only the day');
            await act('stamp-2');
            await act('dispatch');
            await has('#feedback', 'model’s reply');
          }
          await act('stamp-1');
          if (i === 4 && sdk === 'openai') {
            await act('dispatch');
            await has('#feedback', 'Google ADK');
          }
        }
        if (i === 0) {
          await lane('Cedar');
          await act('dispatch');
          await has('#feedback', 'change the switch');
        }
        if (i === 2) {
          await lane('Maple');
          await act('dispatch');
          await has('#feedback', 'closed collection');
        }
        if (i >= 3) {
          await act('match');
          await lane(correct);
          await act('dispatch');
          await has('#feedback', 'Does its proposed lane fit');
          await act('differ');
        }
        if (i === 3) {
          await hit('details:has(#inside) > summary');
          await has('#inside pre', 'Cedar');
          await has('#slips', '“Maple”');
          await snap('postcard');
          await hit('details:has(#inside) > summary');
        }
        await lane(correct);
        await act('dispatch');
        await has('#clock', i + 1 + ' / 5 delivered');
        if (i < 4) await act('next');
      }
      await p.reload();
      await has('#shift-title', 'Moonbell postmark earned');
      const wait = p.waitForEvent('download');
      await act('export');
      const book = JSON.parse(fs.readFileSync(await (await wait).path()));
      assert.deepEqual(book.versions, recordings.versions);
      assert.equal(book.deliveries.length, 5);
      for (const [i, d] of book.deliveries.entries()) {
        const [shift, policy, sdks, track] = cases[i];
        assert.equal(d.counters.length, sdks.length);
        for (const [idx, c] of d.counters.entries()) {
          const t = recordings.traces.find(
            (x) => x.sdk === sdks[idx] && x.shift === shift && x.policy === policy,
          );
          assert.deepEqual(c.stamped, t.records[1]);
          assert.equal(c.dispatched, track);
          assert.equal(c.model_answer, t.records[2].answer);
        }
      }
      await hit('#lab > summary');
      for (const shift of ['morning', 'afternoon', 'rain'])
        for (const policy of ['board', 'postcard']) {
          await p.locator('#lab-shift').selectOption(shift);
          await p.locator('#lab-policy').selectOption(policy);
          const texts = await p.locator('.lab-row pre').allTextContents();
          assert.deepEqual(
            texts.map(JSON.parse),
            recordings.traces.filter((x) => x.shift === shift && x.policy === policy),
          );
        }
      await has('#lab-result', 'Contradicts this board');
      await snap('ledger');
      await hit('#parcel-flow [data-step="2"]');
      await has('#parcel-flow .flow-detail', 'faulty scripted policy');
      const file = p.waitForEvent('download');
      await hit('[download]');
      assert.deepEqual(
        fs.readFileSync(await (await file).path()),
        fs.readFileSync(path.join(__dirname, '../examples/run_parcel_counters.py')),
      );
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await act('replay');
      await has('#shift-title', 'The maple morning');
      assert.equal(
        await p.evaluate(() => localStorage.getItem('miko-parcel-yard-v1/stamp/yard')),
        'true',
      );
      await go('field-note-55.html');
      await hit('[data-step="3"]');
      await has('.flow-detail', 'hold the parcel');
      await go('school.html#unit/route-02');
      await p.getByRole('link', { name: /Inspect two real agent runners/ }).click();
      await has('h1', 'Moonbell Parcel Switchyard');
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
          path.join(__dirname, 'parcels.mp4'),
        ]);
      const note =
        'PASS ' +
        (phone ? 'Touch' : 'Desktop') +
        ' switched five parcels, rejected requests and unsupported replies, restored an open tool result, audited both desks, matched twelve traces and all exported receipts, and retained the postmark on replay.';
      console.log(note);
      notes.push(note);
    }
    assert.deepEqual(errors, []);
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'parcels-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
