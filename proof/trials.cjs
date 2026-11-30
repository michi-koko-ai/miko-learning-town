const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const E = require('../dist/trials-engine.js');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/';
const film = process.argv.includes('--film'),
  live = process.argv.includes('--live'),
  results = [];
const pass = (line) => {
  results.push('PASS ' + line);
  console.log(results.at(-1));
};
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({
      viewport: { width: 1300, height: 930 },
      reducedMotion: 'reduce',
      ...(film
        ? {
            recordVideo: {
              dir: fs.mkdtempSync(path.join(os.tmpdir(), 'trials-film-')),
              size: { width: 1040, height: 744 },
            },
          }
        : {}),
    });
    const p = await ctx.newPage(),
      errors = [];
    p.setDefaultTimeout(8000);
    const watch = (pg) => {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
    };
    watch(p);
    const go = (ref) => p.goto(new URL(ref, base).href);
    const button = (pg, a, v) =>
      pg.locator('[data-a="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]'));
    const has = (pg, sel, t) => pg.locator(sel).filter({ hasText: t }).first().waitFor();
    const tap = async (a, v) => {
      await button(p, a, v).click();
      if (film) await p.waitForTimeout(250);
    };
    const snap = async (pg, file) => {
      if (!film && !live) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, file + '.png') });
      }
    };
    const step = async (i, j, op) => {
      await tap('stone', i);
      await tap('stone', j);
      await tap('op', op);
      await tap('combine');
    };
    await go('journey.html#planning');
    await has(p, '#total', '4 matching');
    await p.locator('#games a').first().click();
    await p.locator('a[href="#camp"]').click();
    await has(p, 'h1', 'Lantern Trials');
    await snap(p, 'trials-camp');
    await p.locator('.bigbutton').click();
    await has(p, 'h1', 'Willow Search Garden');
    await p.locator('town-flow [data-step="1"]').click();
    await has(p, '.flow-detail', 'remaining stones');
    await tap('submit');
    await has(p, '#feedback', 'four stones');
    await step(0, 1, '+');
    await tap('mark');
    await tap('back');
    await step(0, 1, '−');
    await tap('restore');
    await p.reload();
    await has(p, '.clues', '2 distinct opening states');
    await tap('root');
    await tap('hint');
    for (const args of E.solve(E.make('search', 1).values, E.make('search', 1).target))
      await step(...args);
    await tap('submit');
    await has(p, '.work-area', 'Board 1 cleared');
    await p.getByRole('link', { name: 'Try a different board' }).click();
    await has(p, '.boardfoot', 'Board 2');
    await go('trials.html#search/1');
    await has(p, '.work-area', 'Board 1 cleared');
    pass(
      'Game Trail opens the four planning games. Branch exploration, undo, bookmark, reload, clue, exact target, replayable seed and interactive diagram work through visible controls.',
    );
    for (const seed of [1, 2]) {
      const c = E.make('chorus', seed),
        mode = c.samples.find((v) => c.samples.filter((x) => x === v).length === 3);
      await go('trials.html#chorus/' + seed);
      await tap('mode', mode);
      await has(p, '#feedback', 'all five');
      await tap('slip', 0);
      await tap(
        'bin',
        c.bins.find((v) => v !== c.samples[0]),
      );
      await has(p, '#feedback', 'different answer');
      await button(p, 'slip', 0).dragTo(p.locator('[data-bin="' + c.samples[0] + '"]'));
      await has(p, '#feedback', 'One slip');
      for (let i = 1; i < 5; i++) {
        await tap('slip', i);
        await tap('bin', c.samples[i]);
      }
      if (seed === 1) await snap(p, 'trials-board');
      await tap('mode', mode);
      await p.locator('#audit').fill('-1');
      await p.locator('#audit').press('Enter');
      await has(p, '#feedback', 'Multiply');
      await p.locator('#audit').fill(String(c.boxes * c.each - c.away));
      await p.locator('#audit').press('Enter');
      await has(p, '.work-area', seed === 1 ? 'repeated a mistake' : 'agrees');
    }
    pass(
      'Sorted scout slips with drag and click, rejected wrong placements, audited both a wrong majority and a correct majority, and submitted the independent count by keyboard.',
    );
    const r = E.make('reflect', 1),
      h = E.hazards[r.incident],
      n = E.hazards[r.next];
    await go('trials.html#reflect/1');
    await tap('baseline');
    await tap('seal');
    await has(p, '#feedback', 'log supports');
    await tap('cue', h.cue);
    await tap('tool', h.tool);
    await tap('seal');
    await p.reload();
    await has(p, '.work-area', 'Retrieved note');
    await tap('cross', h.tool);
    await has(p, '#feedback', 'did not fit');
    await tap('cross', n.tool);
    await has(p, '.work-area', 'Board 1 cleared');
    await go('trials.html#verify/1');
    await tap('choose', 0);
    await has(p, '#feedback', 'four equations');
    const scrolls = p.locator('.scroll');
    let good;
    for (let j = 0; j < 2; j++) {
      const equations = (await scrolls.nth(j).locator('p').allTextContents()).slice(0, 2);
      let all = true;
      for (const [i, exp] of equations.entries()) {
        const [a, op, b, , z] = exp.split(' '),
          valid = (op === '×' ? a * b : a - b) === Number(z);
        all = all && valid;
        await tap('label', j * 2 + i + '/' + (valid ? 'valid' : 'invalid'));
      }
      if (all) good = j;
    }
    await tap('choose', 1 - good);
    await has(p, '#feedback', 'same result');
    await tap('choose', good);
    await has(p, '.work-area', 'Board 1 cleared');
    await go('journey.html#planning');
    await has(p, '#total', '4 of ');
    await p.locator('#todo').check();
    await has(p, '#next', 'No games');
    pass(
      'Recovered an interrupted reflection, transferred the rule to a changed crossing, graded four equations independently and saw four durable planning seals in Game Trail.',
    );
    const phone = await b.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(new URL('trials.html#reflect/2', base).href);
    const mt = (a, v) => button(m, a, v).tap(),
      rr = E.make('reflect', 2),
      gear = E.hazards[rr.incident];
    await mt('baseline');
    await mt('cue', gear.cue);
    await mt('tool', gear.tool);
    await snap(m, 'trials-mobile');
    await mt('seal');
    await mt('cross', gear.tool);
    await has(m, '.work-area', 'Board 2 cleared');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await m.goto(new URL('field-note-08.html', base).href);
    await m.locator('town-flow [data-step="1"]').tap();
    await m.locator('.flow-detail').waitFor();
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'A phone player completed a same-condition transfer by touch. The eighth field letter opens an interactive flow. No first-party HTTP or page errors.',
    );
    if (!film && !live)
      fs.writeFileSync(path.join(__dirname, 'trials-verification.txt'), results.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
