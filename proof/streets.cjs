const { chromium } = require('playwright'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict'),
  { execFileSync } = require('node:child_process');
const E = require('../dist/clue-engine.js'),
  verify = require('../examples/replay-clue-map.cjs');
(async () => {
  const live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    allDoors = process.argv.includes('--doors'),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    url = (s) => new URL(s, base).href;
  const browser = await chromium.launch(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-streets-')),
    logs = [],
    errors = [],
    size = { width: 1280, height: 900 };
  const sel = (a, v) => '[data-a="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]');
  function watch(p) {
    p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  function pass(t) {
    logs.push('PASS ' + t);
    console.log(logs.at(-1));
  }
  async function snap(p, k) {
    await p.evaluate(() => {
      scrollTo(0, 0);
      return document.fonts.ready;
    });
    await p.waitForTimeout(film ? 650 : 280);
    if (!film && !live) await p.screenshot({ path: path.join(__dirname, 'streets-' + k + '.png') });
  }
  async function grab(p, a, name) {
    const pending = p.waitForEvent('download');
    await p.locator(sel(a)).click();
    const f = path.join(tmp, name);
    await (await pending).saveAs(f);
    return f;
  }
  try {
    const ctx = await browser.newContext({
        viewport: size,
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    const hit = (a, v) => p.locator(sel(a, v)).click(),
      has = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor(),
      go = (s) => p.goto(url(s));
    await go('');
    await has('h1', 'Bakery Lane');
    await p.locator('#street-art').evaluate((i) => i.decode());
    const coverage = await p.evaluate(() => {
      const all = TownTrail.collect(
          JSON.parse(document.querySelector('#trail-quests').textContent),
        ),
        w = WalkTown.build(all),
        flat = w.scenes.flatMap((s) => s.entries);
      return {
        count: all.length,
        unique: new Set(flat.map((x) => x.url)).size,
        physical: flat.length,
        unlabeled: all.filter((x) => !WalkTown.focus[x.url]).map((x) => x.url),
        streets: w.scenes.filter((x) => x.kind === 'street').length,
        bridges: w.bridgeStops.length,
        paths: all.map((e) => e.url),
      };
    });
    assert.ok(coverage.count >= 217);
    assert.equal(coverage.physical, coverage.count);
    assert.equal(coverage.unique, coverage.count);
    assert.deepEqual(coverage.unlabeled, []);
    assert.equal(coverage.bridges, 3);
    if (allDoors) {
      for (const link of coverage.paths) {
        const [file, hash] = link.split('#');
        await go(file + '?street=' + encodeURIComponent(link) + '#' + hash);
        const back = p.getByRole('link', { name: 'Back to my street', exact: true });
        await back.waitFor();
        // Room ledgers load asynchronously after the return ticket appears.
        await p.waitForLoadState('networkidle');
        assert.equal(await back.getAttribute('href'), 'walk.html#at/' + encodeURIComponent(link));
        if(file==='school.html') await has('h1','Build your first AI agent');
        else {
          const expected=await p.evaluate(k=>window.SchoolGuides.lessons[k],link);
          const panel=p.locator('.lesson-purpose');
          await panel.locator('.learn-goal strong').filter({hasText:expected.goal}).waitFor();
          const text=await panel.innerText();
          for(const field of [expected.problem,expected.mechanism,'Real-world use'])assert.ok(text.includes(field),link+' missing '+field);
          await panel.locator('summary').click();
          const example=await panel.locator('details').innerText();assert.ok(example.includes(expected.example),link+' omitted its example');
        }
      }
      assert.deepEqual(errors, []);
      pass(
        'Opened all ' +
          coverage.count +
          ' town lesson URLs and checked each return ticket, the first-agent introduction, and the exact problem, learning mechanism, example and real-world use on every other destination.',
      );
      return;
    }
    await snap(p, 'bakery-lane');
    await p.locator('#street-frame').focus();
    await p.keyboard.press('e');
    await has('h1', 'Bell Bakery');
    for (const s of ['ticket', 'oven']) {
      await p.locator('[data-spot="' + s + '"]').click();
      if (s === 'ticket') await has('#talk', 'honey');
    }
    await p.locator('[data-act="fill"][data-value="Honey"]').click();
    for (let i = 0; i < 2; i++) await p.locator('[data-act="heat"]').click();
    await p.locator('[data-act="lift"]').click();
    await p.locator('[data-spot="guest"]').click();
    await p.waitForFunction(
      () => JSON.parse(localStorage.getItem('miko-playhouse-v1'))?.counts?.bakery >= 1,
    );
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await has('#door-place', 'Stamp earned');
    await p.locator('#east').click();
    await has('#block-sign', 'Street 2');
    await p.locator('#west').click();
    await has('#block-sign', 'Street 1');
    for (const [i, name] of [
      'Willow Footbridge',
      'Clockwork Bridge',
      'Starlight Viaduct',
    ].entries()) {
      await p.locator('#bridge-road').click();
      await has('#street-name', name);
      await p.locator('[data-slot="0"]').click();
      await has('#walk-talk', 'At ' + name);
      if (i === 0) {
        await snap(p, 'bridge');
        await p.locator('#door-enter').click();
        assert.match(p.url(), /#play\/q14$/);
        await p.getByRole('link', { name: 'Back to my street' }).click();
      }
      if (i === 1) {
        await p.locator('#street-frame').focus();
        await p.keyboard.down('ArrowRight');
        await p.waitForFunction(
          () => document.querySelector('#street-name').textContent === 'Canal Works',
        );
        await p.keyboard.up('ArrowRight');
      } else {
        await p.locator('#east').click();
        await has('#street-name', i === 0 ? 'Willow Quarter' : 'Lantern Heights');
      }
    }
    await p.locator('#open-map').click();
    await p.locator('[data-rank="Advanced"]').click();
    await p.locator('#street-search').fill('Codex');
    await p.locator('[data-door="harbor.html#sail/codex"]').click();
    await has('#door-focus', 'Codex reconnection');
    pass(
      'Started on Bakery Lane, baked and verified a honey bun, returned to its earned stamp, walked between blocks and crossed three playable bridges through all four learning districts. The map indexes ' +
        coverage.physical +
        ' exact lesson doors and bridge stops.',
    );
    await go('catacomb.html#vault');
    await has('h1', 'golden atlas');
    await has('.vault-lock', '0 of 6');
    await go('catacomb.html#chorus');
    await has('.floor-heading', 'Free practice');
    await go('catacomb.html');
    await snap(p, 'stair');
    await p.getByRole('link', { name: 'Enter the first floor' }).click();
    await hit('ward');
    await hit('thread', 'S');
    await has('.feedback', 'ward caught');
    await has('.party-status', '♥♥♥');
    await hit('thread', 'S');
    await hit('thread', 'S');
    await hit('thread', 'S');
    await has('h3', 'Campfire rest');
    await hit('retry');
    for (const k of ['B', 'S', 'B', 'K', 'Q']) await hit('thread', k);
    await has('.chest', 'Bronze bell');
    await p.reload();
    await has('.chest', 'Bronze bell');
    const next = () => p.locator('.battle-body .clue-primary').click();
    await next();
    await hit('leak');
    await has('.readout', '81.3%');
    await hit('catch');
    await hit('heal');
    await has('.party-status', '♥♥♥');
    for (let i = 0; i < 3; i++) await hit('split', '3');
    await hit('catch');
    await has('.feedback', '21, 18, 18 and 7');
    await hit('tick');
    await hit('settle');
    await snap(p, 'moth');
    await hit('rank', 'B');
    await has('.chest', 'Glow-dust vial');
    await next();
    await hit('page', 'P4');
    await hit('span', '1');
    await hit('answer', 'Moon Bell');
    await hit('cite');
    await has('.feedback', 'location fits');
    await hit('page', 'P1');
    await hit('span', '1');
    await hit('cite');
    await hit('page', 'P2');
    await hit('span', '1');
    await hit('answer', 'Bell Station');
    await hit('cite');
    await has('.chest', 'Evidence ribbon');
    await next();
    await hit('edit', 'removePage');
    await hit('audit');
    await hit('sign');
    await has('.feedback', 'check failed');
    await hit('edit', 'unlinkStation');
    await hit('audit');
    await has('table', '0.9231');
    await hit('sign');
    await has('.chest', 'Jade spindle');
    await next();
    for (const [w, k, src] of [
      [3, 3, 'E1'],
      [3, 4, 'E2'],
      [1, 4, 'E1'],
    ]) {
      await p.locator('[data-clock="world"]').selectOption(String(w));
      await p.locator('[data-clock="known"]').selectOption(String(k));
      await hit('timecite', src);
    }
    await has('.chest', 'Twin-clock charm');
    await next();
    await hit('local', 'report');
    await hit('localCast');
    await has('.feedback', 'broad summary');
    await hit('local', 'P1');
    await hit('localCast');
    for (let i = 0; i < 3; i++) await hit('map', i);
    await hit('theme', 'Rain damage');
    await hit('theme', 'Name confusion');
    await hit('reduce');
    await has('.chest', 'Golden atlas');
    await snap(p, 'dragon');
    await next();
    pass(
      'Cleared six ordered monster floors with real graph calculations, a blocked hit, campfire retry, relic healing, source and edit failures, two temporal cutoffs and a three-community final battle. All six relics survived reload and unlocked the atlas.',
    );
    for (const [i, v] of [1, 2, 1, 1].entries())
      await p.locator('[data-mapdial="' + i + '"]').selectOption(String(v));
    await hit('redraw');
    const invite = await p.locator('#clue-invite').inputValue();
    assert.match(invite, /#hunt\/m1-1211$/);
    const actionsFor = async (pg, useKeys = false) => {
      const act = (a, v) => pg.locator(sel(a, v)).click();
      if (useKeys) {
        await pg.locator('#vault-scene').focus();
        await pg.keyboard.press('ArrowUp');
        await pg.getByRole('status').filter({ hasText: 'Stone wall' }).waitFor();
      }
      await act('move', 'answer/Bell Station');
      await act('move', 'file');
      await pg.getByRole('status').filter({ hasText: 'dated deposit sentence' }).waitFor();
      await act('walkto', 2);
      await pg.locator('#position').filter({ hasText: 'East archive' }).waitFor();
      await act('move', 'read');
      await act('move', 'pin');
      await act('walkto', 'home');
      await pg.locator('#position').filter({ hasText: 'Central desk' }).waitFor();
      await act('move', 'file');
      await pg.getByRole('status').filter({ hasText: 'Case filed' }).waitFor();
    };
    await actionsFor(p, true);
    await snap(p, 'vault');
    const file = await grab(p, 'ledger', 'host.json'),
      png = await grab(p, 'mapprint', 'host.png'),
      data = verify(JSON.parse(fs.readFileSync(file)));
    assert.ok(data.state.delivered && data.state.pinned === 'V1');
    if (!film && !live) {
      fs.copyFileSync(file, path.join(__dirname, 'streets-sample.json'));
      fs.copyFileSync(png, path.join(__dirname, 'streets-atlas.png'));
    }
    const visiting = await browser.newContext({ viewport: size, reducedMotion: 'reduce' }),
      g = await visiting.newPage();
    watch(g);
    await g.goto(invite);
    await g.locator('#position').filter({ hasText: '0 steps' }).waitFor();
    await actionsFor(g);
    const other = await grab(g, 'ledger', 'guest.json'),
      pic = await grab(g, 'mapprint', 'guest.png');
    assert.deepEqual(fs.readFileSync(file), fs.readFileSync(other));
    assert.deepEqual(fs.readFileSync(png), fs.readFileSync(pic));
    await visiting.close();
    await go('journey.html#course-archivist');
    await has('.project-card .mini', '6 / 6');
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await go('field-note-31.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has('.flow-detail', 'totaling 64');
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(url(''));
    await m.locator('[data-walk="right"]').tap();
    await m.locator('#street-frame').evaluate(el => el.scrollIntoView({block: 'center'}));
    const bounds = await m.locator('#street-frame').boundingBox();
    await m.touchscreen.tap(bounds.x + bounds.width * 0.81, bounds.y + bounds.height * 0.39);
    await m.locator('#walk-talk').filter({ hasText: 'At The twin-bell bindery' }).waitFor();
    await snap(m, 'mobile');
    await m.locator('#door-enter').tap();
    await m.locator(sel('thread', 'B')).tap();
    await snap(m, 'phone-battle');
    await m.getByRole('link', { name: 'Back to my street' }).tap();
    await m.locator('#bridge-road').tap();
    await m.locator('#east').tap();
    await m.locator('h1').filter({ hasText: 'Willow Quarter' }).waitFor();
    for (const s of [
      'catacomb.html',
      'catacomb.html#moths',
      'catacomb.html#time',
      'catacomb.html#chorus',
      'catacomb.html#hunt/m1-1211',
      'walk.html',
    ]) {
      await m.goto(url(s));
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'mobile overflow ' + s,
      );
    }
    await phone.close();
    await go('journey.html#courses');
    const courses = await p.locator('.course-list a').count();
    assert.ok(courses >= 18);
    await go('letters.html');
    const letters = await p.locator('li a[href^="field-note-"]').count();
    assert.ok(letters >= 31);
    assert.deepEqual(errors, []);
    pass(
      'Reached the source via legal maze moves, rejected a graph-only answer, verified byte-identical guest and host map/ledger exports, touch walking and combat, the worked-example diagram, ' +
        courses +
        ' courses and ' +
        letters +
        ' letters without first-party browser errors.',
    );
    const video = p.video();
    await ctx.close();
    if (film)
      execFileSync('ffmpeg', [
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
        path.join(__dirname, 'streets.mp4'),
      ]);
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'streets-verification.txt'), logs.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
