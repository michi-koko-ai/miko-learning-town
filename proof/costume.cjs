const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { execFileSync, spawnSync } = require('node:child_process');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
  live = process.argv.includes('--live'),
  film = process.argv.includes('--film');
(async () => {
  const browser = await chromium.launch(),
    temp = fs.mkdtempSync(path.join(os.tmpdir(), 'costume-proof-'));
  try {
    const ctx = await browser.newContext({
        viewport: { width: 1280, height: 920 },
        reducedMotion: 'reduce',
        ...(film ? { recordVideo: { dir: temp, size: { width: 1024, height: 736 } } } : {}),
      }),
      p = await ctx.newPage(),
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
    const el = (pg, op, val = '') => pg.locator('[data-op="' + op + '"][data-val="' + val + '"]');
    const click = async (op, val = '') => {
      await el(p, op, val).click();
      if (film) await p.waitForTimeout(220);
    };
    const pass = (t) => {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    };
    async function snap(pg, name) {
      if (film) await pg.waitForTimeout(690);
      if (!live && !film) {
        await pg.evaluate(() => {
          window.scrollTo(0, 0);
          return document.fonts.ready;
        });
        await pg.screenshot({ path: path.join(__dirname, name + '.png') });
      }
    }
    await go('playhouse.html');
    await p.getByRole('link', { name: 'Fit a cloak in the Costume Workshop' }).click();
    await has(p, 'h1', 'Costume Workshop');
    await snap(p, 'costume-home');
    await p.locator('.studio-hero a').click();
    await click('select', 'fit');
    await click('open');
    await click('select', 'hue');
    await click('open');
    await has(p, '.reply', 'overfill');
    await click('restart');
    await click('select', 'hue');
    await click('open');
    await click('pick', 'Mint and lilac');
    await click('sew');
    await has(p, '.reply', 'needs evidence');
    await click('use', 'spring/read');
    await click('pick', 'Plum and amber');
    await click('sew');
    await has(p, '.reply', 'does not match');
    await click('pick', 'Mint and lilac');
    await snap(p, 'costume-fitting');
    await click('sew');
    await has(p, '.reply', 'Fitting complete');
    await click('order', 1);
    await click('select', 'fit');
    await click('open');
    await click('use', 'tape/source');
    await has(p, '.reply', 'overfill');
    await click('use', 'tape/run');
    await has(p, '.receipt', '"size":"M"');
    await p.reload();
    await has(p, '.spool', '364 / 500');
    await click('pick', 'M · 40–46 cm');
    await click('sew');
    await click('order', 2);
    await click('select', 'crest');
    await click('open');
    await click('use', 'badge/copy');
    await has(p, '.spool', '352 / 500');
    await click('pick', 'Star');
    await click('sew');
    await p.locator('.rosette a').click();
    pass(
      'Finished three garments from an actual reference, helper result and copied stencil. Wrong skill, missing evidence, wrong trim and context overflow gave recoverable feedback. A partial fitting survived reload.',
    );
    await click('test');
    await has(p, '.swatch-test', 'Name must match');
    await click('sample', 'name');
    await click('sample', 'broad');
    await click('test');
    await has(p, '.swatch-test', 'Train ticket · matched');
    const custom = 'Measure a cape for Michi’s “moonlit” parade fitting.';
    await p.locator('#skill-desc').fill(custom);
    const pockets = {
      method: 'SKILL.md',
      helper: 'scripts/check-fit.cjs',
      notes: 'references/measure.md',
      card: 'assets/order-card.md',
    };
    for (const [key, place] of Object.entries(pockets)) {
      await click('piece', key);
      await click('place', place);
    }
    await click('test');
    await has(p, '.swatch-test', '42 cm as M');
    await p.reload();
    assert.equal(await p.locator('#skill-desc').inputValue(), custom);
    await snap(p, 'costume-pattern');
    const event = p.waitForEvent('download');
    await click('download');
    const archive = path.join(temp, 'cape-fit.zip');
    await (await event).saveAs(archive);
    const names = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' })
      .trim()
      .split('\n')
      .sort();
    assert.deepEqual(
      names,
      Object.values(pockets)
        .map((v) => 'cape-fit/' + v)
        .sort(),
    );
    execFileSync('unzip', ['-q', archive, '-d', temp]);
    const folder = path.join(temp, 'cape-fit'),
      skill = fs.readFileSync(path.join(folder, 'SKILL.md'), 'utf8');
    assert.equal(JSON.parse(skill.match(/^description: (.*)$/m)[1]), custom);
    assert.ok(
      skill.includes('scripts/check-fit.cjs') &&
        skill.includes('references/measure.md') &&
        skill.includes('assets/order-card.md'),
    );
    const checker = path.join(folder, 'scripts/check-fit.cjs');
    for (const [n, size] of [
      [30, 'S'],
      [42, 'M'],
      [47, 'L'],
      [55, 'L'],
    ])
      assert.equal(JSON.parse(execFileSync(process.execPath, [checker, String(n)])).size, size);
    assert.equal(spawnSync(process.execPath, [checker, '56']).status, 2);
    pass(
      'Exported a four-file ZIP with the player’s Unicode catalog description, unpacked it, checked every referenced file and executed its Node helper on four sizes and an unsupported length.',
    );
    await p.locator('.rosette a').click();
    const set = (key, val) => p.locator('[data-field="' + key + '"]').selectOption(val);
    for (const [host, dir, control, cmd] of [
      ['claude', '.claude/skills', 'disable-model-invocation: true', '/cape-fit'],
      ['codex', '.agents/skills', 'allow_implicit_invocation: false', '$cape-fit'],
      ['pi', '.agents/skills', 'disable-model-invocation: true', '/skill:cape-fit'],
    ]) {
      await click('host', host);
      if (host === 'claude') {
        await click('audit');
        await has(p, '.reply', 'both requests');
        await click('run', 'auto');
        await click('run', 'explicit');
        await click('audit');
        await has(p, '.reply', 'ordinary request opened');
      }
      if (host === 'codex') {
        await set('control', control);
        await click('run', 'auto');
        await click('run', 'explicit');
        await click('audit');
        await has(p, '.reply', 'default search paths');
      }
      await set('path', dir);
      await set('control', control);
      await set('invoke', cmd);
      await click('run', 'auto');
      await click('run', 'explicit');
      await click('audit');
      await has(p, '.reply', 'stamped');
    }
    await has(p, '.rosette', 'Rosette earned');
    await go('journey.html#harnesses');
    await p.locator('#query').fill('Costume Workshop');
    await has(p, '#total', '3 matching destinations · 3 of ');
    await go('field-note-16.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', '24-token result');
    pass(
      'Traced implicit and explicit requests in all three host simulations. Directory and invocation failures stayed visible, the three rosettes registered in the trail, and the illustrated field letter loaded.',
    );
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    await m.goto(new URL('costume.html#fitting', base).href);
    for (const [op, val] of [
      ['select', 'hue'],
      ['open', ''],
      ['use', 'spring/read'],
      ['pick', 'Mint and lilac'],
      ['sew', ''],
    ])
      await el(m, op, val).tap();
    await has(m, '.reply', 'Fitting complete');
    await snap(m, 'costume-mobile');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'A phone player fitted the parade cloak by touch without horizontal overflow. No first-party request or page errors were observed.',
    );
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'costume-verification.txt'), lines.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
