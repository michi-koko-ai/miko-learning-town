const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
const live = process.argv.includes('--live');
const archive = require('../dist/examples/kagura-runs.json');
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kagura-'));
  const browser = await chromium.launch();
  const results = [];
  try {
    for (const phone of [false, true]) {
      const film = !live && !phone;
      const context = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1280, height: 860 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: 'reduce',
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1080, height: 720 } } }
          : {}),
      });
      const p = await context.newPage();
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + ' ' + r.url());
      });
      const go = (u) => p.goto(new URL(u, base).href);
      const hit = async (s) => {
        const el = p.locator(s).first();
        if (phone) await el.tap();
        else await el.click();
      };
      const has = (s, t) =>
        p.locator(s).filter({ hasText: t }).first().waitFor();
      const act = (id) => hit('[data-act="' + id + '"]');
      const light = async (name) => {
        await hit('[data-light="' + name + '"]');
        if (film) await p.waitForTimeout(650);
      };
      const snap = async (label) => {
        if (live) return;
        await p.evaluate(() => document.fonts.ready);
        await p.screenshot({
          path: path.join(
            __dirname,
            'kagura-' + (phone ? 'phone-' : '') + label + '.png',
          ),
        });
        if (film) await p.waitForTimeout(1500);
      };
      const through = async () => {
        while (await p.locator('#lights').isVisible()) await light('Koko');
        await act('advance');
      };
      await go('');
      await has('#learn-title', 'What is an AI agent?');
      await hit('.town-syllabus summary');
      await hit('.town-syllabus a[href*="kagura"]');
      await has('#door-name', 'Kagura Mask Stage');
      await hit('#door-enter');
      await has('#cue-title', 'A note behind the curtain');
      await snap('stage');
      await act('mic');
      await through();
      await has('#cue-title', 'changed the ending');
      await act('card');
      assert.ok((await p.locator('#flow').innerText()).includes('?'));
      await act('aim');
      assert.equal(
        await p
          .locator('[data-light=Michi]')
          .evaluate((e) => e === document.activeElement),
        true,
      );
      if (phone) await light('Michi');
      else await p.keyboard.press('Enter');
      await has('#feedback', 'You aimed at Michi');
      await has('#speaker', 'Koko');
      await hit('.evidence summary');
      await has('.evidence p', 'Read the indigo mask.');
      assert.ok(
        !(await p.locator('.evidence p').innerText()).includes('Pine 8'),
      );
      await snap('card');
      await p.reload();
      await has('#cue-title', 'Cue 2 of 3');
      await light('Michi');
      await has('#spoken', 'Koko read the label for me');
      await act('advance');
      await act('answer-seat');
      await has('#feedback', 'Koko’s beat');
      await act('answer-brief');
      await has('#prompt small', '1/4');
      await act('next');
      await act('card');
      await through();
      await has('#cue-title', 'changed the ending');
      await act('mic');
      await light('Koko');
      await light('Koko');
      await has('#spoken', 'Meet me at the mirror');
      await snap('mic');
      await act('advance');
      await act('answer-Koko');
      await act('next');
      for (const [sdk, wrong, right] of [
        ['openai', 'neither', 'seat'],
        ['adk', 'seat', 'blank'],
      ]) {
        assert.ok((await p.locator('[data-act=keep]').count()) === 0);
        await act('restart');
        await light('Koko');
        await has('#speaker', 'Michi');
        await act('advance');
        await has('#cue-title', 'echo moth');
        await hit('.evidence summary');
        const raw = await p.locator('.evidence').innerText();
        assert.ok(raw.includes('Who will help me try it on?'));
        assert.equal(raw.includes('Pine 8'), sdk === 'openai');
        await snap(sdk + '-repair');
        await p.reload();
        await has('#cue-title', 'echo moth');
        await act('keep');
        await light('Koko');
        await has('#speaker', 'Koko');
        await act('advance');
        await act('answer-' + wrong);
        await has('#feedback', 'broken-run evidence');
        await act('answer-' + right);
        if (sdk === 'openai') await act('next');
      }
      await has('#cue-title', 'Silver Rabbit Mask');
      await act('desk');
      assert.ok(
        await p
          .locator('#desk-title')
          .evaluate((e) => e === document.activeElement),
      );
      for (const show of archive.plays) {
        for (const [id, v] of [
          ['runner', show.sdk],
          ['prop-mode', show.mode],
          ['resume-mode', show.continuation],
        ])
          await p.locator('#' + id).selectOption(v);
        for (const [id, pass] of [
          [
            'advice',
            show.mode === 'card' &&
              !(show.sdk === 'adk' && show.continuation === 'restart'),
          ],
          ['fitting', show.mode === 'mic' && show.continuation === 'keep'],
          [
            'return',
            show.sdk === 'openai' &&
              show.mode === 'mic' &&
              show.continuation === 'restart',
          ],
        ]) {
          await p.locator('#contract').selectOption(id);
          await hit('#grade');
          assert.equal(
            (await p.locator('#grade-report').innerText()).startsWith(
              'Seal earned.',
            ),
            pass,
          );
        }
        for (const [i, turn] of show.turns.entries()) {
          const section = p.locator('#record section').nth(i);
          assert.ok(
            (await section.locator('h3').innerText()).includes(
              turn.speaker + ' answers',
            ),
          );
          assert.equal(
            await section.locator('details').count(),
            turn.calls.length,
          );
          for (const [j, call] of turn.calls.entries()) {
            const row = section.locator('details').nth(j);
            await row.locator('summary').click();
            assert.equal(
              (await row.locator('p').innerText()).includes('Pine 8'),
              call.saw_seat,
            );
            assert.ok(
              (await row.locator('summary').innerText()).includes(
                call.tool || call.line,
              ),
            );
          }
        }
      }
      await has('#seals', '3/3 directing seals');
      await p.locator('#runner').selectOption('openai');
      await hit('#grade');
      await has('#grade-report','Seal earned');
      await p.locator('#desk-title').evaluate(el => el.scrollIntoView({block:'start'}));
      await snap('desk');
      await hit('.sourcebook summary');
      for (const f of ['kagura_stage.py', 'kagura-runs.json']) {
        const promise = p.waitForEvent('download');
        await hit('a[download][href="examples/' + f + '"]');
        assert.deepEqual(
          fs.readFileSync(await (await promise).path()),
          fs.readFileSync(path.join(__dirname, '../dist/examples', f)),
        );
      }
      await hit('[data-rehearse="0"]');
      await has('#cue-title', 'A note behind the curtain');
      await p.reload();
      await has('#prompt small', '4/4');
      await has('#seals', '3/3 directing seals');
      await p
        .getByRole('link', { name: 'Back to my street', exact: true })
        .click();
      await has('#door-place', 'Stamp earned');
      await go('school.html#unit/route-08');
      await hit('#unit-route-08 a[href*="kagura"]');
      await has('.brief-nav', 'Multi-agent orchestration');
      await hit('.brief-nav a');
      await p.locator('#unit-route-08[open]').waitFor();
      await go('field-note-78.html');
      await hit('town-flow [data-step="4"]');
      await has('.flow-detail', 'fresh session');
      if (phone) {
        await p.setViewportSize({ width: 320, height: 690 });
        await go('kagura.html#stage');
        await has('#cue-title', 'A note behind the curtain');
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      }
      assert.deepEqual(errors, []);
      const movie = film && p.video();
      await context.close();
      if (movie)
        execFileSync('ffmpeg', [
          '-loglevel',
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
          path.join(__dirname, 'kagura.mp4'),
        ]);
      const line =
        'PASS ' +
        (phone ? 'Phone touch' : 'Desktop keyboard and mouse') +
        ' walked to the stage, tried both props, aimed at both actors, resumed a cue, repaired both SDK continuations, graded twenty-four contract arrangements, inspected eight shows and sixteen guest turns, downloaded the exact experiment, kept the reward on replay and returned to the street, unit and letter.';
      console.log(line);
      results.push(line);
    }
    if (!live) {
      const recovery = await browser.newContext();
      const page = await recovery.newPage();
      const url = new URL('kagura.html#stage', base).href;
      await page.route(
        '**/kagura-runs.json',
        (route) => route.fulfill({ status: 503, body: 'backstage' }),
        { times: 1 },
      );
      await page.goto(url);
      await page
        .getByRole('button', { name: 'Fetch the call sheets again' })
        .click();
      await page
        .locator('#cue-title')
        .filter({ hasText: 'A note behind the curtain' })
        .waitFor();
      assert.ok(await page.locator('#encore').isHidden());
      await page.evaluate(() =>
        localStorage.setItem('miko-kagura-stage-v1', 'not a save'),
      );
      await page.reload();
      await page.locator('#prompt small').filter({ hasText: '0/4' }).waitFor();
      await recovery.close();
      results.push(
        'PASS Recovered from a failed rehearsal download and an unreadable save.',
      );
    }
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, 'kagura-verification.txt'),
        results.join('\n') + '\n',
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
