const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
  film = process.argv.includes('--film'),
  live = process.argv.includes('--live');
(async () => {
  const browser = await chromium.launch(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tram-proof-'));
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: film ? 'no-preference' : 'reduce',
      ...(film ? { recordVideo: { dir: tmp, size: { width: 1024, height: 720 } } } : {}),
    });
    const p = await ctx.newPage(),
      errors = [],
      lines = [];
    p.setDefaultTimeout(9000);
    const watch = (pg) => {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
    };
    watch(p);
    const go = (url) => p.goto(new URL(url, base).href),
      has = (pg, sel, t) => pg.locator(sel).filter({ hasText: t }).first().waitFor();
    const el = (pg, op, v = '') => pg.locator('[data-op="' + op + '"][data-val="' + v + '"]');
    const click = async (op, v = '') => {
      await el(p, op, v).click();
      if (film) await p.waitForTimeout(190);
    };
    const pass = (t) => {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    };
    const snap = async (pg, name) => {
      if (film) await pg.waitForTimeout(640);
      if (!live && !film) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, name + '.png') });
      }
    };
    await go('journey.html');
    const trail = await p
      .locator('#games li a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    assert.ok(trail.length >= 217);
    await go('index.html');
    await p.getByRole('link', { name: 'Town tram', exact: true }).click();
    const fromMap = [],
      doors = new Map();
    for (const stop of ['plaza', 'library', 'works', 'fair']) {
      await p.locator('[data-stop="' + stop + '"]').click();
      await p.locator('[data-stop="' + stop + '"][aria-current=location]').waitFor();
      if (stop === 'library') await snap(p, 'tram-map');
      const links = await p
        .locator('#arrivals .game-door')
        .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      for (const link of links) {
        const u = new URL(link, base);
        assert.equal(u.searchParams.get('tram'), stop);
        fromMap.push(u.pathname.split('/').at(-1) + u.hash);
        if (!doors.has(u.pathname)) doors.set(u.pathname, { link, stop });
      }
    }
    assert.equal(new Set(fromMap).size, fromMap.length);
    assert.deepEqual(fromMap.sort(), trail.sort());
    await has(p, '#tram-status', '4 of 4');
    if (!film) {
      for (const { link, stop } of doors.values()) {
        await go(link);
        const back = p.getByRole('link', { name: 'Return to tram', exact: true });
        assert.equal(await back.getAttribute('href'), 'tram.html#ride/' + stop);
        // Let the destination finish reading its lesson data before returning.
        await p.waitForLoadState('networkidle');
        await back.click();
        await p.locator('[data-stop="' + stop + '"][aria-current=location]').waitFor();
      }
    }
    pass(
      'Rode four stations and matched every Game Trail URL to exactly one platform. All ' +
        doors.size +
        ' game pages kept a clickable return ticket, including the modal island quests.',
    );
    await p.locator('.shift-cards [href="#switch"]').click();
    await has(p, '.paper-job', 'P1');
    assert.equal(await p.locator('.routed-slip').count(), 0);
    await click('choose', 'express');
    await click('dispatch');
    await has(p, '.driver-note', 'Check the 0.70 rule');
    for (const [i, route] of ['local', 'express', 'express', 'local'].entries()) {
      await click('choose', route);
      await click('dispatch');
      if (i === 2) await has(p, '.routed-slip', 'Elm · miss');
      await click('next');
    }
    await has(p, '.rail-stamp', 'Conductor stamp');
    await has(p, '.readouts', '124');
    await p.locator('.next-shift').click();
    for (const passNum of [0, 1]) {
      for (const [i, choice] of [
        'keep',
        'upgrade',
        'keep',
        passNum ? 'upgrade' : 'keep',
      ].entries()) {
        await click('local-run');
        await has(p, '.routed-slip', 'already paid');
        if (passNum === 1 && i === 1) {
          await p.reload();
          await has(p, '.routed-slip', '21 crates');
          await snap(p, 'tram-relay');
        }
        await click(choice);
        if (choice === 'upgrade') await has(p, '.routed-slip', '62 bells');
        await click('next');
      }
      if (passNum === 0) {
        await has(p, '.driver-note', 'Replay the shift');
        await click('reset');
      }
    }
    await has(p, '.readouts', '148');
    await has(p, '.rail-stamp', 'Conductor stamp');
    await p.locator('.next-shift').click();
    pass(
      'A pre-generation departure hid the answer until dispatch. The cascade paid its sunk costs, carried a half-finished trip through reload, exposed an express miss and a confident local error, and served four correct answers for 148 bells on replay.',
    );
    assert.equal(await p.locator('.comparison').count(), 0);
    await click('lock');
    await has(p, '.driver-note', 'exactly two');
    const threshold = async (v) => p.locator('#threshold').fill(String(v));
    await threshold(70);
    await click('lock');
    await has(p, '.comparison article', '124');
    await has(p, '.comparison article', '98');
    await click('file');
    await has(p, '.driver-note', 'plot all four');
    await click('inspect', 'H4');
    await has(p, '.routed-slip', '0.92');
    await click('admit', 'H1');
    await has(p, '.driver-note', 'smallest');
    for (const id of ['H4', 'H3', 'H2', 'H1']) await click('admit', id);
    await has(p, '.risk-board', '33.3%');
    await click('file');
    await has(p, '.rail-stamp', 'Conductor stamp');
    await snap(p, 'tram-depot');
    if (!film && !live)
      await p
        .locator('.risk-board')
        .screenshot({ path: path.join(__dirname, 'tram-risk-curve.png') });
    const download = async () => {
      const event = p.waitForEvent('download');
      await click('export');
      const name = path.join(tmp, 'routing.json');
      await (await event).saveAs(name);
      return JSON.parse(fs.readFileSync(name));
    };
    const first = await download();
    assert.deepEqual(
      [first.evaluation, first.routed.cost, first.routed.weakErrors, first.cascaded.cost],
      ['first reveal', 124, 1, 98],
    );
    assert.deepEqual(
      first.curve.map((x) => x.risk),
      [null, 1, 0.5, 1 / 3, 0.5],
    );
    await click('recalibrate');
    await threshold(60);
    await click('lock');
    await has(p, '.paper-job', 'Exploratory replay');
    await click('inspect', 'H4');
    for (const id of ['H4', 'H3', 'H2', 'H1']) await click('admit', id);
    await click('file');
    const replay = await download();
    assert.deepEqual(
      [replay.threshold, replay.firstPolicy.threshold, replay.routed.express],
      [60, 70, 3],
    );
    await go('journey.html#serving');
    await p.locator('#query').fill('Catmint Tram');
    await has(p, '#total', '3 matching destinations · 3 of ');
    await go('field-note-17.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', 'sixty-two');
    pass(
      'Froze a policy before revealing test answers, audited the confident seat-count mistake and all four risk denominators. An exploratory replay changed the strong-call fraction while preserving the first policy in the exported JSON. The trail and letter registered the results.',
    );
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(new URL('tram.html', base).href);
    await m.locator('[data-stop=works]').tap();
    await has(m, '.arrival', 'Bluebell Works');
    await snap(m, 'tram-mobile');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await m.locator('.shift-cards [href="#switch"]').tap();
    await el(m, 'choose', 'local').tap();
    await el(m, 'dispatch').tap();
    await has(m, '.routed-slip', '6 bells · correct');
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'Rode by touch and dispatched the first passenger on a phone. The map and controls fit within the viewport and produced no browser or first-party request errors.',
    );
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'tram-verification.txt'), lines.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
