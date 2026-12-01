(async function () {
  const assert = require('node:assert/strict'),
    fs = require('node:fs'),
    path = require('node:path'),
    os = require('node:os'),
    { execFileSync } = require('node:child_process'),
    { chromium } = require('playwright');
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    film = process.argv.includes('--film'),
    live = process.argv.includes('--live'),
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'garden-test-')),
    browser = await chromium.launch(),
    lines = [],
    errors = [];
  function pass(text) {
    lines.push('PASS ' + text);
    console.log(lines.at(-1));
  }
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
  async function snap(page, name) {
    await page.evaluate(() => {
      scrollTo(0, 0);
      return document.fonts.ready;
    });
    if (film) await page.waitForTimeout(670);
    if (!film && !live)
      await page.screenshot({ path: path.join(__dirname, 'reward-' + name + '.png') });
  }
  try {
    const c = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir, size: { width: 1024, height: 720 } } } : {}),
      }),
      p = await c.newPage();
    watch(p);
    p.setDefaultTimeout(11000);
    const url = (k) => new URL(k, base).href,
      go = (k) => p.goto(url(k)),
      el = (pg, op, v = '') => pg.locator(`[data-op="${op}"][data-v="${v}"]`);
    async function click(op, v = '') {
      await el(p, op, v).click();
      if (film) await p.waitForTimeout(85);
    }
    const has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor(),
      msg = (t) => has('#garden-note', t),
      stamp = () => has('.pressed-flower', 'Garden stamp earned');
    await go('');
    await p.getByRole('link', { name: 'Plant a trial in Reward Garden' }).click();
    await snap(p, 'gate');
    assert.equal(await p.locator('.garden-door').count(), 4);
    await p.locator('.seed-shelf summary').click();
    assert.equal(await p.locator('.seed-shelf a').count(), 7);
    await p.getByRole('link', { name: /Pick up the trowel/ }).click();
    await click('plant', 'A');
    await click('finish');
    await msg('A = 0');
    await click('reset');
    await click('plant', 'B');
    await p.reload();
    await has('[data-op="plant"][data-v="B"]', '1 seed');
    await click('plant', 'B');
    await click('finish');
    for (let i = 0; i < 4; i++) await click('advance');
    await click('pot', 2);
    await has('.garden-slip', 'Plant in A');
    await has('.grade-strip', '1, 1, 1, 0');
    await click('verify');
    await msg('Poppy');
    await click('rule', 'exact');
    await click('flag', 2);
    await has('.grade-strip', '1, 1, 0, 0');
    await snap(p, 'basil');
    await click('verify');
    for (const [i, n] of [1, 1, -1, -1].entries()) await click('weight', i + '/' + n);
    await click('weigh');
    await click('constant', 4);
    await click('constant', 0);
    await stamp();
    pass(
      'Planted and resumed a pot, inspected the offending action, compared both verifiers, balanced four advantages and recorded the two zero-spread groups separately.',
    );
    await p.getByRole('link', { name: /Visit Koko/ }).click();
    await click('tool', 'read');
    await click('tool', 20);
    await click('harvest');
    await msg('24–26');
    await click('reset');
    await click('tool', 5);
    await click('harvest');
    await click('balance');
    await msg('Lift');
    for (let i = 0; i < 3; i++) {
      for (const j of [0, 1, 2].filter((j) => j !== i)) await click('peer', j);
      await click('adv', i === 2 ? -1 : 0.5);
      if (i === 1) await snap(p, 'mint');
      await click('balance');
    }
    await click('pay', 0);
    await msg('active reward');
    await click('pay', 1);
    await click('pay', 0);
    await stamp();
    pass(
      'Flooded and replanted the mint, computed three peer baselines and paid different pots when the reward changed.',
    );
    await p.getByRole('link', { name: /Visit The firefly/ }).click();
    await click('answer', 'blue');
    await msg('blue moisture');
    await click('query', 'blue.temp');
    await click('query', 'blue.moisture');
    await click('answer', 'blue');
    await click('mask', 0);
    await click('checkmask');
    await msg('query');
    await click('mask', 0);
    await click('mask', 1);
    await click('mask', 3);
    await snap(p, 'almanac');
    await click('checkmask');
    await has('.garden-slip', '2 / 2');
    await click('metric', 'all');
    await has('.garden-slip', '5 / 3');
    await click('cost');
    await has('.trial-lines', '-0.1');
    await click('ledger');
    await stamp();
    pass(
      'Read a local index, distinguished agent queries from two tool observations, charged all five calls, and kept the failed lookup in the three-attempt denominator.',
    );
    await p.getByRole('link', { name: /Visit The policy/ }).click();
    for (const [i, [rubric, cohort]] of [
      ['reads', 'familiar'],
      ['harvest', 'familiar'],
      ['harvest', 'mixed'],
    ].entries()) {
      await click('rubric', rubric);
      await click('cohort', cohort);
      await click('freeze');
      await msg('collect one');
      await click('roll');
      await has('.garden-slip', 'zero parameter');
      await click('freeze');
      await click('test');
      await msg('four updates');
      for (let k = 0; k < 4; k++) await click('train');
      if (i === 0) {
        await p.reload();
        await has('.update-count', '4 / 4');
        await snap(p, 'greenhouse');
      }
      await click('test');
      await has('.test-patch', ['15.4%', '42.8%', '57.8%'][i]);
      await click('record');
    }
    await stamp();
    await has('.practice-bed output', 'Double read');
    await p.locator('[data-practice="arm"]').selectOption('2');
    await has('.practice-bed output', 'read 18 → pour 7');
    await p.locator('[data-practice="soil"]').selectOption('23');
    await has('.practice-bed output', 'read 23 → pour 2');
    await snap(p, 'harvest');
    const pending = p.waitForEvent('download');
    await click('download');
    const receipt = await pending;
    const ledger = path.join(dir, 'gardener.json');
    await receipt.saveAs(ledger);
    assert.match(
      execFileSync(
        process.execPath,
        [path.resolve(__dirname, '../examples/replay-garden.cjs'), ledger],
        { encoding: 'utf8' },
      ),
      /57.8%/,
    );
    pass(
      'Trained three policies from uniform odds, reproduced 15.4%, 42.8% and 57.8% on identical held-out soil, switched a paired rollout from two reads to a healthy pour, and replayed the browser download in Node.',
    );
    await go('journey.html#course-gardener');
    await has('.project-card .mini', '4 / 6');
    await p.locator('.course-stops a[href*="reward.html"]').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('tram.html#ride/fair');
    const doors = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="reward.html"]') });
    if (!(await doors.evaluate((e) => e.open))) await doors.locator('summary').click();
    await doors.locator('a[href$="#almanac"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await has('#arrivals', 'Reward Garden');
    await go('field-note-24.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has('.flow-detail', '15.4%');
    await go('journey.html');
    assert.equal(
      new Set(await p.locator('#games li a').evaluateAll((es) => es.map((e) => e.href))).size,
      117,
    );
    await go('journey.html#courses');
    assert.equal(await p.locator('.course-list a').count(), 11);
    await go('letters.html');
    assert.equal(await p.locator('li a[href^="field-note-"]').count(), 24);
    pass(
      'Reached the garden from the plaza, course and tram, returned with both travel tickets, checked the clickable letter diagram and counted 117 destinations, 11 courses and 24 letters.',
    );
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
      }),
      m = await phone.newPage();
    watch(m);
    for (const room of ['', 'basil', 'mint', 'almanac', 'greenhouse']) {
      await m.goto(url('reward.html#' + room));
      await m.locator(room ? '.potting-book' : '.garden-picture').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        room + ' overflow',
      );
    }
    await m.goto(url('reward.html#basil'));
    await el(m, 'plant', 'B').tap();
    await el(m, 'plant', 'B').tap();
    await el(m, 'finish').tap();
    await el(m, 'advance').tap();
    await snap(m, 'mobile');
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'All five garden views fit a 390-pixel phone. Touch planted seeds and advanced the batch. No first-party errors or uncaught exceptions.',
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
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        path.join(__dirname, 'reward.mp4'),
      ]);
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'reward-verification.txt'), lines.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
