const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const shift = require('../dist/tea-shift.js');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8214/';
  const live = process.argv.includes('--live');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-teahouse-'));
  const browser = await chromium.launch();
  const errors = [],
    report = [];
  const pass = (s) => {
    console.log('PASS ' + s);
    report.push('PASS ' + s);
  };
  try {
    for (const phone of [false, true]) {
      const size = phone ? { width: 390, height: 844 } : { width: 1280, height: 860 };
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        deviceScaleFactor: 1,
        ...(!phone && !live ? { recordVideo: { dir: tmp, size } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(14000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href);
      const see = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor();
      const press = async (sel) => {
        const b = p.locator(sel);
        if (phone) await b.tap();
        else await b.click();
      };
      const move = async (type, value) => {
        await press(
          '[data-move="' + type + '"]' + (value == null ? '' : '[data-value="' + value + '"]'),
        );
        if (!live && !phone) await p.waitForTimeout(215);
      };
      const snap = async (n, sel) => {
        if (!live) {
          await p.locator(sel).scrollIntoViewIfNeeded();
          await p.screenshot({
            path: path.join(__dirname, 'tea-' + (phone ? 'phone-' : '') + n + '.png'),
          });
        }
      };
      await go(phone ? 'school.html#unit/route-01' : 'school.html#first-agent');
      await p
        .getByRole('link', {
          name: phone ? /Train a tiny language model at/ : /Train a tiny model in the teahouse/,
        })
        .click();
      await see('.lesson-purpose', 'Explain how a language model predicts');
      await press('[data-spot=book]');
      await see('#speech', 'Old tickets');
      await press('[data-spot=window]');
      await see('#speech', 'one word per token');
      await see('.tea-bar', '4/6');
      await press('#tickets summary');
      assert.equal(await p.locator('#tickets li').count(), 6);
      await snap('mill', '.tea-layout');
      await move('predict', 'empty');
      await see('#status', 'larger count');
      await move('predict', 'ready');
      await see('.tea-bar', '2/3');
      await press('#tickets summary');
      assert.equal(await p.locator('#tickets li').count(), 3);
      await move('predict', 'empty');
      await move('add', 1);
      await move('add', 3);
      await move('train');
      await see('#status', 'did not give ready a lead');
      await move('erase');
      await move('add', 0);
      await p.reload();
      await see('#controls', 'Ticket 1');
      assert.equal(
        await p.locator('[data-value="0"][data-move="add"]').getAttribute('aria-pressed'),
        'true',
      );
      await move('add', 2);
      await see('.tea-bar', '3/5');
      await snap('book', '.tea-desk');
      await move('train');
      await see('#lesson', 'Morning bell');
      await move('promise');
      await see('#status', 'old tickets');
      await move('pour');
      await see('#status', 'current observation');
      await move('read');
      await see('.receipt', '→ 0');
      await move('pour');
      await see('#status', 'kettle is empty');
      await move('empty');
      await see('#lesson', 'Afternoon bell');
      await see('.tea-bar', '3/5');
      await move('read');
      await see('.receipt', '→ 1');
      await p.reload();
      await see('.receipt', '→ 1');
      await move('empty');
      await see('#status', 'has one cup');
      await move('pour');
      await see('#lesson', 'Lantern bell');
      await see('#controls', 'No matching training tickets');
      await move('read');
      await move('pour');
      await see('#lesson', 'Camellia Cup badge earned');
      await see('.stamp', 'TEA-02');
      await see('.stamp', 'TEA-03');
      await snap('cup', '.stamp');
      const moves = await p.evaluate(() => JSON.parse(localStorage.getItem('miko-tea-v1/moves')));
      const s = shift.replay(moves);
      assert.deepEqual(
        s.served.map((g) => [g.flavor, g.prediction, g.seen, g.result.order ?? null]),
        [
          ['plum', 'ready', 0, null],
          ['plum', 'ready', 1, 'TEA-02'],
          ['yuzu', null, 1, 'TEA-03'],
        ],
      );
      await p.getByText('Follow the prediction and the agent in a diagram').click();
      await press('#tea-flow [data-step="3"]');
      await see('.flow-detail', 'TEA-02');
      await move('replay');
      assert.equal(
        await p.evaluate(() => JSON.parse(localStorage.getItem('miko-tea-v1/stamp/counter'))),
        true,
      );
      await go('field-note-45.html');
      await press('[data-step="2"]');
      await see('.flow-detail', 'TEA-02');
      await go('walk.html#at/' + encodeURIComponent('teahouse.html#counter'));
      await see('body', 'Koko’s Token Teahouse');
      if (phone)
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      const video = p.video();
      await ctx.close();
      if (!phone && !live)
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
          path.join(__dirname, 'teahouse.mp4'),
        ]);
      pass(
        (phone ? 'Touch' : 'Desktop') +
          ' visited the stations, inspected six and three matching tickets, retrained after a failed choice, resumed an interrupted shift, verified two receipts and kept the badge on replay.',
      );
    }
    assert.deepEqual(errors, []);
    pass(
      'Verified both learner entrances, the three-guest ledger, the worked flow, field letter, and the town address with no first-party browser errors.',
    );
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'tea-verification.txt'), report.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
