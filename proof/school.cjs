const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  { execFileSync } = require('node:child_process');
const course = require('../src/school/path.json'),
  B = require('../dist/school-engine.js');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    live = process.argv.includes('--live'),
    film = process.argv.includes('--film'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-school-')),
    browser = await chromium.launch();
  const logs = [],
    errors = [];
  function pass(t) {
    logs.push('PASS ' + t);
    console.log(logs.at(-1));
  }
  const go = (p, s) => p.goto(new URL(s, base).href),
    has = (p, q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
  function watch(p) {
    p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  async function snap(p, k, q) {
    if (q) await p.locator(q).first().scrollIntoViewIfNeeded();
    if (!live && !film) await p.screenshot({ path: path.join(__dirname, 'school-' + k + '.png') });
    if (film) await p.waitForTimeout(1200);
  }
  async function hit(p, a) {
    await p.locator('[data-action="' + a + '"]').click();
    if (film) await p.waitForTimeout(650);
  }
  try {
    const ctx = await browser.newContext({
        viewport: { width: 1240, height: 860 },
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1000, height: 694 } } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    await go(p, '');
    await has(p, 'h1', 'Bakery Lane');
    await has(p, '.school-arrival', 'An AI agent uses a model to choose its next action');
    await p.getByRole('button', { name: 'Harness', exact: true }).click();
    await has(p, '#role-demo-text', 'code around');
    await snap(p, 'arrival', '.school-arrival');
    await p.locator('.first-cta').click();
    await has(p, 'h1', 'Build your first AI agent');
    await snap(p, 'bakery', '.hero');
    await p.locator('[data-case=coding]').click();
    await has(p, '#case-text', 'failing case');
    await p.locator('[data-flow="5"]').click();
    await has(p, '#flow-text', 'reconciles');
    assert.equal(await p.locator('.rolegrid article').count(), 4);
    await snap(p, 'diagram', '.flowstrip');
    await p.getByRole('link', { name: /Go to the bakery workbench/ }).click();
    await hit(p, 'agent');
    await has(p, '#workbench .feedback', 'time and steps are fixed');
    for (const j of B.jobs) await hit(p, j.best);
    for (const role of B.roles) await hit(p, role.key);
    await hit(p, 'available');
    await hit(p, 'guess');
    await has(p, '#workbench .feedback', 'zero receipts');
    for (const a of ['model', 'tool', 'model', 'tool']) await hit(p, a);
    await has(p, '#workbench', 'Recover the interrupted order');
    await p.reload();
    await has(p, '.chips', 'Receipt BUN-7');
    await hit(p, 'new-order');
    await has(p, '#workbench .feedback', 'new order ID');
    await snap(p, 'runtime', '#workbench');
    for (const a of ['recover', 'model', 'verify', 'empty', 'model', 'tool', 'model', 'verify'])
      await hit(p, a);
    await has(p, '#workbench', 'First-agent badge earned');
    await p.reload();
    await has(p, '#workbench', 'sold-out answer');
    const d = p.waitForEvent('download');
    await p.getByRole('link', { name: 'Download the runnable agent' }).click();
    assert.deepEqual(
      fs.readFileSync(await (await d).path()),
      fs.readFileSync(path.join(__dirname, '../examples/bakery_agent.py')),
    );
    pass(
      'A fresh player learned the model, harness, tool and runtime on Bakery Lane, chose three task types, wired four roles, recovered one confirmed reservation after reload, and passed the empty-tray case.',
    );
    await p.getByRole('link', { name: /Continue to the curriculum/ }).click();
    await has(p, 'h1', 'Learn to build AI agents');
    assert.equal(await p.locator('.tier').count(), 4);
    assert.equal(await p.locator('.unit').count(), 13);
    assert.deepEqual(
      await p.locator('.unit-reader a').evaluateAll((links) => links.map((a) => a.href)),
      course.units.map((u) => new URL(course.sources[u.reading.source].url).href),
    );
    for (const unit of course.units)
      assert.ok(
        (await p.locator('#unit-' + unit.id + ' .unit-reader').textContent()).includes(
          unit.reading.question,
        ),
      );
    const targets = await p.locator('.stops a').evaluateAll((xs) => xs.map((x) => x.href));
    assert.equal(targets.length, 78);
    const expected = course.units.flatMap((u) =>
      u.stops.map((s) => new URL(s.url.replace('#', '?study=' + u.id + '#'), base).href),
    );
    assert.deepEqual(targets, expected);
    for (const unit of course.units) {
      const buttons = await p.locator('#unit-' + unit.id + ' .assessment a').evaluateAll(links =>
        Object.fromEntries(links.map(a => [a.textContent.trim(), a.href])));
      for (const lab of unit.labs || []) {
        const dest = new URL(lab.url, base);
        dest.searchParams.set('study', unit.id);
        assert.equal(buttons[lab.title + ' →'], dest.href, unit.id + ' ' + lab.title);
      }
    }
    await p.locator('#unit-route-01 > summary').click();
    await snap(p, 'path', '#unit-route-01');
    const firstUnit = p.locator('#unit-route-01');
    await firstUnit.locator('.extra-reading > summary').click();
    assert.equal(
      await firstUnit.locator('.extra-reading[open] a').count(),
      course.units[0].sources.length - 1,
    );
    await snap(p, 'reading', '#unit-route-01 .unit-reader');
    await firstUnit.locator('.extra-reading > summary').click();
    await p.locator('#unit-route-01 .stops a').first().click();
    await has(p, 'dialog[open] .lesson-purpose', 'Learning goal');
    await has(p, '.learn-facts', 'How it helps');
    await p.locator('.lesson-purpose summary').click();
    await has(p, '.lesson-purpose details', 'fixed workflow');
    await snap(p, 'brief', 'dialog[open]');
    await p.locator('.brief-nav a').first().click();
    await p.locator('#unit-route-01[open]').waitFor();
    await p.getByRole('link', { name: 'Courses & sources', exact: true }).click();
    await has(p, 'h1', 'Courses and original sources');
    assert.equal(await p.locator('.books article').count(), Object.keys(course.sources).length);
    const sources = await p.locator('.books h3 a').evaluateAll((xs) => xs.map((a) => a.href));
    for (const source of Object.values(course.sources))
      assert.ok(sources.includes(new URL(source.url).href));
    await go(p, 'walk.html');
    await has(p, '.school-resume', 'First-agent badge earned');
    await p.getByRole('link', {name:'Continue your study path'}).click();
    await p.locator('#unit-route-01[open]').waitFor();
    pass(
      'Verified four tiers, thirteen first readings and practice questions, all 78 core stops and the unit on each optional lab link, additional readings, the full source shelf, modal lesson explanations, and a return link to the learner’s active unit.',
    );
    const phone = await browser.newContext({
        viewport: { width: 390, height: 830 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await go(m, '');
    await m.locator('[data-role-demo=runtime]').tap();
    await has(m, '#role-demo-text', 'same case');
    await snap(m, 'phone', '.school-arrival');
    await m.locator('.first-cta').tap();
    await m.locator('[data-flow="2"]').tap();
    await has(m, '#flow-text', 'checks');
    await m.getByRole('link', { name: 'Study path', exact: true }).tap();
    await m.locator('#unit-route-10 > summary').tap();
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await go(m, 'field-note-43.html');
    await m.locator('town-flow [data-step="2"]').tap();
    await has(m, '.flow-detail', 'same order');
    await phone.close();
    const firstVisit = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    const slow = await firstVisit.newPage();
    let resumeGuide;
    const gate = new Promise(resolve => { resumeGuide = resolve; });
    await slow.route('**/school-guides.js*', async route => {
      await gate;
      await route.continue();
    });
    const requested = slow.waitForRequest('**/school-guides.js*');
    const navigation = go(slow, 'walk.html');
    try {
      await requested;
      await slow.locator('#street-art').evaluate(image => image.decode());
      assert.ok(await slow.locator('#street-art').evaluate(image => image.naturalWidth > 0));
      for (const cat of ['#michi', '#koko']) {
        assert.ok(await slow.locator(cat).evaluate(el => {
          const pet = el.getBoundingClientRect(), street = el.parentElement.getBoundingClientRect();
          return pet.left >= street.left && pet.right <= street.right && pet.top >= street.top && pet.bottom <= street.bottom;
        }));
      }
      for (const [role, meaning] of [['harness','code around'],['tool','function'],['model','predicts'],['runtime','same case']]) {
        await slow.locator('[data-role-demo="'+role+'"]').tap();
        await has(slow,'#role-demo-text',meaning);
        assert.equal(await slow.locator('[data-role-link]:visible').count(),1);
        await slow.locator('[data-role-link="'+role+'"]:visible').waitFor();
      }
      await slow.locator('#find-components').tap();
      assert.equal(await slow.evaluate(() => document.activeElement?.dataset.roleDemo), 'runtime');
      resumeGuide();
      await navigation;
      await has(slow, '#role-demo-text', 'same case');
      await slow.locator('#mobile-workbench [data-role-demo="runtime"][aria-pressed="true"]').waitFor();
    } finally {
      resumeGuide();
      await navigation.catch(() => {});
      await firstVisit.close();
    }
    pass('Bakery Lane, both cats, all four first-visit definitions and their game links were available before the course guide loaded. The chosen role survived mobile workbench setup.');
    assert.deepEqual(errors, []);
    pass(
      'Verified the published-style Python download, touch controls, saved progress, field-letter flow and no first-party browser errors.',
    );
    const video = film ? p.video() : null;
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
        path.join(__dirname, 'school.mp4'),
      ]);
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'school-verification.txt'), logs.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
