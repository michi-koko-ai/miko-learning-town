const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
const capture = !process.argv.includes('--live');
const shifts = [
  [
    'register',
    [
      [0, 1],
      [1, 0],
    ],
    'Plum paw',
    'route-01',
  ],
  [
    'pocket',
    [
      [0, 0],
      [1, 2],
    ],
    'Pocket bell',
    'route-05',
  ],
  [
    'receipt',
    [
      [0, 0],
      [1, 1],
    ],
    'Lantern moon',
    'route-10',
  ],
  [
    'ink',
    [
      [1, 1],
      [0, 0],
    ],
    'Ink fox',
    'route-12',
  ],
];
async function play(browser, phone) {
  const size = phone
    ? { width: 375, height: 812 }
    : { width: 1100, height: 850 };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-twin-'));
  const film = capture && !phone;
  const context = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: 'reduce',
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + ' ' + r.url());
  });
  page.setDefaultTimeout(8500);
  const click = async (loc) => {
    if (phone) await loc.tap();
    else {
      await loc.focus();
      await page.keyboard.press('Enter');
    }
  };
  const mark = async (n) => {
    const loc = page.locator('[name="post-count"][value="' + n + '"]');
    if (phone) await loc.tap();
    else {
      await loc.focus();
      await page.keyboard.press('Space');
    }
    assert.equal(await loc.isChecked(), true);
  };
  const linger = async (ms) => {
    if (film) await page.waitForTimeout(ms);
  };
  const snapshot = async (name) => {
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          'postmark-' + (phone ? 'phone-' : '') + name + '.jpg',
        ),
        quality: 75,
      });
  };
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('miko-postcards-v1')));
  const open = (url) => page.goto(new URL(url, base).href);
  await open('journey.html#passport');
  await click(page.getByRole('button', { name: 'Pick up a mailbag' }));
  await click(page.getByRole('button', { name: 'Calculator', exact: true }));
  await page.locator('#mail-value').fill('25');
  const previous = (await data()).bag;
  await open('walk.html');
  await linger(1200);
  await click(
    page.getByRole('link', {
      name: 'Try two lunchbox tickets with Michi and Koko',
    }),
  );
  await page.locator('#mail-desk .post-goal').waitFor();
  assert.equal(await page.locator('.pair-menu nav a').count(), 4);
  for (const [si, [id, answers, seal, unit]] of shifts.entries()) {
    assert.equal(new URL(page.url()).hash, '#passport/' + id);
    for (const [i, [choice, count]] of answers.entries()) {
      const choose = (n) => click(page.locator('[data-choice="' + n + '"]'));
      const stamp = () =>
        click(page.getByRole('button', { name: 'Stamp my answer' }));
      assert.ok(
        (await page.locator('#mail-desk .post-example').innerText()).includes(
          'For example',
        ),
      );
      assert.ok(
        (await page.locator('.ticket-slip .mini').textContent()).includes(
          i ? 'Koko' : 'Michi',
        ),
      );
      const goal = page.locator('#mail-desk h2');
      await goal.scrollIntoViewIfNeeded();
      if (si === 0 && i === 0) await snapshot('ticket');
      await linger(1500);
      if (i === 0) {
        await choose(1 - choice);
        await mark(count);
        await stamp();
        await page.getByText('Open correction', { exact: true }).waitFor();
        assert.equal(await page.locator('.stamp-trace li').count(), 3);
        if (id === 'receipt')
          assert.match(
            await page.locator('.stamp-trace').innerText(),
            /1 → 2 reservations/,
          );
        if (id === 'ink')
          assert.match(
            await page.locator('.stamp-trace').innerText(),
            /Sora · 2 booked/,
          );
      }
      await choose(choice);
      await mark(count);
      if (si === 0 && i === 1) {
        await page.reload();
        assert.equal(
          await page
            .locator('[data-choice="' + choice + '"]')
            .getAttribute('aria-pressed'),
          'true',
        );
        assert.equal(
          await page.locator('[name="post-count"]:checked').inputValue(),
          String(count),
        );
      }
      await linger(650);
      await stamp();
      await page.getByText('Stamped answer', { exact: true }).waitFor();
      const diagram = page.locator('town-flow');
      assert.equal(await diagram.locator('svg [role=button]').count(), 3);
      await diagram.locator('svg [role=button]').last().click();
      assert.ok(
        (await diagram.locator('.flow-detail').textContent()).length > 14,
      );
      if (si === 2 && i === 1) {
        await diagram.scrollIntoViewIfNeeded();
        await snapshot('flow');
      }
      await linger(1100);
      await click(page.locator('[data-mail="next"]'));
    }
    await page.getByRole('heading', { name: seal + ' seal earned' }).waitFor();
    assert.equal(await page.locator('.ticket-pair div').count(), 2);
    assert.equal(Object.keys((await data()).seals).length, si + 1);
    assert.deepEqual((await data()).bag, previous);
    assert.deepEqual((await data()).stats, {});
    assert.equal(
      await page
        .getByRole('link', { name: 'Study this concept' })
        .getAttribute('href'),
      'school.html#unit/' + unit,
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    if (si === 3) {
      await page.locator('.seal-reward').scrollIntoViewIfNeeded();
      await snapshot('seals');
      const lab = page.locator('#fox-lab');
      for (const policy of ['fresh', 'original']) {
        await lab.locator('[name=policy]').selectOption(policy);
        for (const loss of ['none', 'Yuki', 'Sora', 'both']) {
          await lab.locator('[name=loss]').selectOption(loss);
          await click(lab.locator('button'));
          const output = await page.locator('#fox-result').innerText();
          const duplicates = policy === 'fresh' && loss !== 'none';
          assert.ok(
            output.includes('One each · ' + (duplicates ? 'fail' : 'pass')),
          );
          assert.ok(
            output.includes(
              'Same count · ' +
                (!duplicates || loss === 'both' ? 'pass' : 'fail'),
            ),
          );
          if (policy === 'fresh' && loss === 'both') {
            assert.ok(output.includes('False pass caught'));
            await page.locator('#fox-result').scrollIntoViewIfNeeded();
            await snapshot('fox');
            await linger(2200);
          }
        }
      }
      const downloadPromise = page.waitForEvent('download');
      await page
        .getByRole('link', { name: 'Download the runnable experiment' })
        .click();
      const download = await downloadPromise;
      assert.equal(download.suggestedFilename(), 'twin-postmarks.js');
      const downloaded = await download.path();
      assert.deepEqual(
        fs.readFileSync(downloaded),
        fs.readFileSync(path.join(__dirname, '../dist/twin-postmarks.js')),
      );
      const native = execFileSync(
        process.execPath,
        [path.join(__dirname, '../dist/twin-postmarks.js')],
        { encoding: 'utf8' },
      );
      assert.ok(
        native.includes('Retry with fresh key') &&
          native.includes('Retry with original key'),
      );
    }
    await linger(1200);
    if (si < 3) await click(page.locator('.pair-actions a'));
  }
  await page.reload();
  await page.getByRole('heading', { name: 'Ink fox seal earned' }).waitFor();
  await click(page.getByRole('button', { name: 'Play this pair again' }));
  assert.equal(Object.keys((await data()).seals).length, 4);
  await click(page.getByRole('link', { name: 'Daily mailbag' }));
  assert.equal(await page.locator('#mail-value').inputValue(), '25');
  await click(page.getByRole('button', { name: 'Stamp my answer' }));
  assert.equal((await data()).stats.tools.count, 1);
  for (const [id, , , unit] of shifts) {
    await open('school.html#unit/' + unit);
    const link = page.locator(
      '#unit-' + unit + ' a[href="journey.html#passport/' + id + '"]',
    );
    assert.equal(await link.count(), 1);
    await link.click();
    await page.locator('#mail-desk').waitFor();
  }
  await open('field-note-133.html');
  assert.equal(await page.locator('town-flow svg [role=button]').count(), 4);
  assert.equal(await page.locator('a[href*="aclanthology.org"]').count(), 1);
  // Model a returning device that has seen the other topics and is due its second lunchbox card.
  await open('journey.html#passport');
  await page.evaluate(() => {
    const today = PostcardClock.day(),
      stats = {};
    for (const c of [...MailCards, ...TwinPostmarks.cards])
      stats[c.id] = {
        grade: 0,
        last: today - 1,
        due: c.id === 'register' ? today : today + 3,
        count: 1,
        clean: 1,
      };
    localStorage.setItem(
      'miko-postcards-v1',
      JSON.stringify({ stats, bag: null }),
    );
  });
  await page.reload();
  await click(page.getByRole('button', { name: 'Pick up a mailbag' }));
  assert.equal((await data()).bag.cards[0].variant, 1);
  await click(page.locator('[data-choice="0"]'));
  await mark(1);
  await click(page.getByRole('button', { name: 'Stamp my answer' }));
  await click(page.locator('[data-choice="1"]'));
  await mark(0);
  await click(page.getByRole('button', { name: 'Stamp my answer' }));
  const stats = (await data()).stats.register;
  assert.equal(stats.clean, 1);
  assert.equal(stats.count, 2);
  assert.equal(stats.grade, 0);
  assert.equal(stats.due, stats.last + 1);
  await click(page.locator('[data-mail="next"]'));
  await page.getByText(/Every topic has had a turn/).waitFor();
  assert.deepEqual(errors, []);
  const video = film && page.video();
  await context.close();
  if (film)
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-i',
      await video.path(),
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '28',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      path.join(__dirname, 'twin-postmarks.mp4'),
    ]);
  console.log(
    'PASS',
    size.width,
    'Bakery entry, four pairs, eight decisions, wrong stamps, observable ledger, diagrams, four seals, reload, unchanged daily bag, schedule correction four curriculum paths and eight grading experiments',
  );
}
(async () => {
  const b = await chromium.launch();
  try {
    await play(b, false);
    await play(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
