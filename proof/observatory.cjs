const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/';
const film = process.argv.includes('--film'),
  live = process.argv.includes('--live');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'observatory-'));
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: 'reduce',
      ...(film ? { recordVideo: { dir, size: { width: 1024, height: 720 } } } : {}),
    });
    const p = await ctx.newPage(),
      errors = [],
      lines = [];
    function monitor(page) {
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
    }
    monitor(p);
    const go = (route) => p.goto(new URL(route, base).href);
    const has = (pg, selector, needle) =>
      pg.locator(selector).filter({ hasText: needle }).first().waitFor();
    const control = (pg, op, val = '') =>
      pg.locator('[data-op="' + op + '"][data-val="' + val + '"]');
    async function click(op, val = '') {
      await control(p, op, val).click();
      if (film) await p.waitForTimeout(240);
    }
    async function snap(pg, name) {
      await pg.evaluate(() => {
        window.scrollTo(0, 0);
        return document.fonts.ready;
      });
      if (film) await pg.waitForTimeout(850);
      if (!live && !film)
        await pg.screenshot({ path: path.join(__dirname, 'observatory-' + name + '.png') });
    }
    function pass(msg) {
      lines.push('PASS ' + msg);
      console.log(lines.at(-1));
    }
    await go('tram.html#ride/fair');
    const directory = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="observatory.html"]') });
    assert.equal(await directory.count(), 1);
    if (!(await directory.evaluate((el) => el.open))) await directory.locator('summary').click();
    await directory.locator('a[href$="#stars"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await has(p, '#arrivals', 'Firefly Trace Observatory');
    await go('observatory.html');
    await snap(p, 'home');
    await p.getByRole('link', { name: 'Open the telescope' }).click();
    await click('star', 'neighbor');
    await click('develop');
    await has(p, '.keeper', 'Check the trace ID');
    await p.locator('.manifest summary').click();
    assert.match(await p.locator('.manifest').innerText(), /4bf92f3577b34da6a3ce929d0e0e4702/);
    await p.locator('.manifest summary').click();
    await click('star', 'neighbor');
    await click('star', 'plan');
    await click('star', 'fail');
    await p.reload();
    assert.equal(await control(p, 'star', 'plan').getAttribute('aria-pressed'), 'true');
    await click('star', 'weather');
    assert.equal(await p.locator('.glass-sky line').count(), 3);
    await snap(p, 'stars');
    await click('develop');
    await click('star', 'backoff');
    await click('develop');
    await has(p, '.keeper', 'parentSpanId');
    await click('star', 'root');
    await click('develop');
    await click('star', 'catalog');
    await click('star', 'weather');
    await click('evidence', 'parent');
    await click('develop');
    await has(p, '.keeper', 'Shared parentage');
    await click('evidence', 'wait');
    await click('develop');
    await has(p, '.paper-note', 'Star chart earned');
    pass(
      'Connected one request despite a reused span ID, recovered a half-built plate after reload, distinguished parentage from links, and justified the blocking join with its recorded attributes.',
    );
    await p.locator('.end-links a').click();
    await click('expose-clock');
    await has(p, '.keeper', 'Compare the ends');
    await p.locator('#time-cursor').fill('20');
    await has(p, '#live-spans', 'catalog.attempt_1, weather.read, wait.all');
    await snap(p, 'clock');
    await p.locator('#time-cursor').fill('90');
    await has(p, '#live-spans', 'synthesize');
    await click('expose-clock');
    await click('tune', 'weather');
    await click('expose-clock');
    await has(p, '.keeper', '124 ms');
    await click('tune', 'catalog');
    await has(p, '.clock-readings', '104 ms');
    await click('expose-clock');
    await click('branch', 'weather');
    await p.locator('#time-cursor').fill('139');
    await click('expose-clock');
    await has(p, '.paper-note', '139 ms');
    pass(
      'Scrubbed overlapping spans, measured the 90 ms join, shortened the blocking branch to deliver in 104 ms, and identified why the storm delivered in 139 ms.',
    );
    await p.locator('.end-links a').click();
    await click('pick-head', 'T1');
    await click('pick-head', 'T2');
    await click('seal-head');
    await has(p, '.keeper', 'Check the final byte');
    await click('pick-head', 'T1');
    await click('pick-head', 'T0');
    await click('seal-head');
    await click('capture');
    await click('audit');
    await has(p, '.keeper', 'Overflow');
    await click('slots', '5');
    await click('capture');
    await has(p, '.arrival-cards button', 'Partial · 9/10');
    await click('audit');
    await has(p, '.keeper', '230 ms');
    await click('deadline', '240');
    await click('capture');
    await click('pick-tail', 'T0');
    await click('pick-tail', 'T3');
    await click('audit');
    await has(p, '.keeper', 'longest remaining');
    await click('pick-tail', 'T0');
    await click('pick-tail', 'T1');
    await snap(p, 'sampling');
    await click('audit');
    await has(p, '.paper-note', 'Star chart earned');
    await p.reload();
    const pending = p.waitForEvent('download');
    await click('download');
    const download = await pending;
    assert.equal(download.suggestedFilename(), 'firefly-traces.otlp.json');
    const file = path.join(dir, download.suggestedFilename());
    await download.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file)),
      spans = data.resourceSpans[0].scopeSpans[0].spans;
    assert.deepEqual([...new Set(spans.map((s) => s.traceId.slice(-2)))], ['01', '03']);
    assert.equal(spans.length, 12);
    assert.equal(spans.filter((s) => s.status.code === 2).length, 1);
    assert.equal(spans.flatMap((s) => s.links || []).length, 5);
    pass(
      'Compared an ID-based head sample with a tail sample, observed overflow and a successful root with a missing child, and downloaded the complete T1 and T3 traces.',
    );
    if (process.env.TRACE_VALIDATOR) {
      const decoded = execFileSync(process.env.TRACE_VALIDATOR, [file], { encoding: 'utf8' }).trim();
      assert.match(decoded, /Traces 2, spans 12, roots 2, errors 1, links 5/);
      pass(decoded);
    }
    await p.locator('.end-links a').click();
    await has(p, '.project-card .mini', '3 / 6');
    assert.equal(await p.locator('.course-stops a').count(), 6);
    await go('journey.html#evaluation');
    await p.locator('#query').fill('Firefly Trace Observatory');
    await has(p, '#total', '3 matching destinations · 3 of ');
    await go('field-note-18.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', '230 ms');
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const m = await phone.newPage();
    monitor(m);
    await m.goto(new URL('observatory.html', base).href);
    await m.locator('.dome-doors a[href="#stars"]').tap();
    await control(m, 'star', 'plan').tap();
    await control(m, 'star', 'fail').tap();
    assert.ok(
      await m.locator('.glass-sky').evaluate((sky) => {
        const rect = sky.getBoundingClientRect();
        return [...sky.querySelectorAll('button')].every((button) => {
          const r = button.getBoundingClientRect();
          return (
            r.left >= rect.left &&
            r.top >= rect.top &&
            r.right <= rect.right &&
            r.bottom <= rect.bottom
          );
        });
      }),
      'All constellation stars fit inside the plate on a phone',
    );
    await snap(m, 'mobile');
    for (const mode of ['stars', 'clock', 'shutter']) {
      await m.goto(new URL('observatory.html#' + mode, base).href);
      await m.locator('#night-desk').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'phone width at ' + mode,
      );
    }
    await control(m, 'pick-head', 'T0').tap();
    await control(m, 'pick-head', 'T2').tap();
    await control(m, 'seal-head').tap();
    await has(m, '.head-result', 'T0 + T2');
    await phone.close();
    assert.deepEqual(errors, []);
    pass(
      'Verified all three passport entries, the six-stop course, field letter diagram, touch input and viewport fit on a phone. No browser exceptions or failed first-party responses.',
    );
    if (!live && !film)
      fs.writeFileSync(
        path.join(__dirname, 'observatory-verification.txt'),
        lines.join('\n') + '\n',
      );
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
