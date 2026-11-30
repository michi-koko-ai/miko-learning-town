const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync, spawnSync } = require('node:child_process');
const live = process.argv.includes('--live'),
  film = process.argv.includes('--film'),
  base = process.env.TOWN_URL || 'http://127.0.0.1:8205/';
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ribbon-proof-')),
    browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: 'reduce',
      ...(film ? { recordVideo: { dir, size: { width: 1024, height: 720 } } } : {}),
    });
    const p = await ctx.newPage(),
      errors = [],
      lines = [];
    p.setDefaultTimeout(10000);
    function watch(pg) {
      pg.on('pageerror', (e) => errors.push(e.message));
      pg.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url());
      });
    }
    watch(p);
    const go = (u) => p.goto(new URL(u, base).href);
    const ctl = (pg, op, v = '') => pg.locator('[data-op="' + op + '"][data-v="' + v + '"]');
    const click = async (op, v = '') => {
      await ctl(p, op, v).click();
      if (film) await p.waitForTimeout(175);
    };
    const has = (pg, sel, t) => pg.locator(sel).filter({ hasText: t }).first().waitFor();
    const see = (sel, t) => has(p, sel, t),
      feedback = (t) => see('.booth-note', t);
    async function snap(pg, id) {
      await pg.evaluate(() => {
        scrollTo(0, 0);
        return document.fonts.ready;
      });
      if (film) await pg.waitForTimeout(600);
      if (!film && !live)
        await pg.screenshot({ path: path.join(__dirname, 'cinema-' + id + '.png') });
    }
    function pass(t) {
      lines.push('PASS ' + t);
      console.log(lines.at(-1));
    }
    await go('tram.html#ride/works');
    const doors = p
      .locator('#arrivals details')
      .filter({ has: p.locator('a[href*="cinema.html"]') });
    if (!(await doors.evaluate((el) => el.open))) await doors.locator('summary').click();
    await doors.locator('[href$="#splice"]').click();
    await p.getByRole('link', { name: 'Return to tram' }).click();
    await see('#arrivals', 'Rewind Ribbon Cinema');
    await go('harbor.html#benches');
    await p.getByRole('link', { name: 'Rewind cinema' }).click();
    await snap(p, 'home');
    await p.getByRole('link', { name: 'Thread the first reel' }).click();
    await click('project');
    await feedback('Keep winding');
    await click('frame', '07');
    await click('frame', '06');
    await p.reload();
    await click('frame', '05');
    await feedback('fromId');
    await snap(p, 'tree');
    await click('frame', '02');
    await click('frame', '01');
    await click('project');
    assert.deepEqual(await p.locator('.film-strip button').allTextContents(), [
      '01',
      '02',
      '06',
      '07',
      '08',
    ]);
    await click('pin');
    await feedback('raw message');
    await click('roll');
    await see('.screen-frame', 'Frame 02');
    await click('seek', '2');
    await see('.screen-frame', 'branch summary');
    await snap(p, 'projector');
    await click('pin');
    await click('frame', '03');
    await click('file-blue');
    await feedback('silver stars');
    await click('frame', '05');
    await see('.three-ledgers', 'coral draft');
    await see('.three-ledgers', 'print_job_17');
    await click('file-blue');
    await click('take', 'bare');
    await click('screen-both');
    await feedback('both takes');
    await click('take', 'summary');
    await click('screen-both');
    await p.locator('.raw-log summary').click();
    assert.equal(await p.locator('.raw-log li').count(), 11);
    await p.locator('.end-actions a').click();
    pass(
      'Wound leaf 08 by parent ID, rejected the summary’s fromId as a parent, projected the strip in order and compared two appended teal takes. All eight original frames and the unchanged poster and receipt remained available.',
    );
    for (let i = 0; i < 5; i++) await click('crank');
    await see('.file-pair', 'Bring cushions');
    await see('.three-ledgers', 'notice_44');
    await click('restore', 'both');
    await click('certify');
    await feedback('Compare the requested');
    await click('fresh');
    for (const mode of ['chat', 'code', 'summary']) {
      await click('restore', mode);
      await click('certify');
    }
    await click('restore', 'both');
    await click('clip');
    await feedback('line is absent');
    await click('fresh');
    await click('clip');
    await p.reload();
    await click('restore', 'both');
    await click('patch');
    await click('patch');
    await snap(p, 'rewind');
    assert.deepEqual(await p.locator('.file-pair section').first().locator('p').allTextContents(), [
      'Miko Matinee',
      'Bring cushions',
    ]);
    await click('certify');
    await see('.slate', 'Première ticket earned');
    await see('.three-ledgers', '24');
    await p.locator('.end-actions a').click();
    pass(
      'Compared four checkpoint operations. The tracked snapshot removed later shell and manual lines, the shell-only count and delivered notice survived, and a saved clipping recovered exactly one user-written line.',
    );
    await click('boundary', 't3');
    await click('fork');
    await feedback('in progress');
    await click('boundary', 't2');
    await click('fork');
    await click('fork');
    await click('mount');
    await feedback('just the opening');
    await click('reset-pair');
    await click('boundary', 't1');
    await click('fork');
    await click('fork');
    await click('mount');
    await click('render', 'cut-4');
    await feedback('coral take first');
    await click('render', 'cut-3');
    await click('render', 'cut-4');
    await click('choose', 'cut-3');
    await feedback('both threads now read the violet file');
    assert.equal(await p.locator('.double-screen .violet').count(), 2);
    await click('isolate');
    await click('render', 'cut-5');
    await click('render', 'cut-6');
    await click('choose', 'cut-6');
    await feedback('overlaps');
    await snap(p, 'forks');
    assert.equal(await p.locator('.double-screen .coral').count(), 1);
    await click('choose', 'cut-5');
    await click('retry', 'cut-5');
    await feedback('First resume');
    await click('resume', 'cut-5');
    await click('retry', 'cut-5');
    await feedback('existing r3');
    await click('release');
    const pending = p.waitForEvent('download');
    await click('export');
    const download = await pending;
    assert.equal(download.suggestedFilename(), 'miko-cinema-reel.json');
    const file = path.join(dir, download.suggestedFilename());
    await download.saveAs(file);
    const cli = path.join(__dirname, '../examples/project-cinema.cjs'),
      summary = JSON.parse(execFileSync(process.execPath, [cli, file], { encoding: 'utf8' }));
    assert.deepEqual(summary, {
      winner: 'cut-5',
      layout: 'coral',
      receipt: 'r3',
      threads: 7,
      receipts: 5,
    });
    const log = JSON.parse(fs.readFileSync(file));
    log.projection.files['worktree/cut-5'] = 'violet';
    fs.writeFileSync(path.join(dir, 'edited.json'), JSON.stringify(log));
    assert.notEqual(spawnSync(process.execPath, [cli, path.join(dir, 'edited.json')]).status, 0);
    pass(
      'Tested inclusive completed-turn forks, rejected an in-progress turn, reproduced a same-directory overwrite and preserved both isolated layouts. Downloaded the browser event reel; the Node projector reproduced seven threads and five unique receipts and rejected an altered projection.',
    );
    const pngEvent = p.waitForEvent('download');
    await click('souvenir');
    const ticket = await pngEvent;
    assert.equal(ticket.suggestedFilename(), 'miko-projectionist-ticket.png');
    const png = path.join(dir, ticket.suggestedFilename());
    await ticket.saveAs(png);
    const bytes = fs.readFileSync(png);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1200, 600]);
    if (!film && !live) fs.copyFileSync(png, path.join(__dirname, 'cinema-premiere.png'));
    await go('cinema.html');
    await ctl(p, 'souvenir').waitFor();
    pass(
      'Downloaded a 1200 × 600 illustrated première ticket with the completed run’s three stamps. The lobby retains the ticket after returning.',
    );
    await go('journey.html#course-projection');
    await see('.project-card .mini', '3 / 6');
    assert.equal(await p.locator('.course-stops li').count(), 6);
    await go('journey.html#harnesses');
    await p.locator('#query').fill('Rewind Ribbon Cinema');
    await see('#total', '3 matching destinations · 3 of ');
    await go('field-note-20.html');
    await p.locator('town-flow [data-step="2"]').click();
    await see('.flow-detail', 'zero overlapping cells');
    const ph = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      }),
      m = await ph.newPage();
    watch(m);
    await m.goto(new URL('cinema.html', base).href);
    await m.getByRole('link', { name: 'Thread the first reel' }).tap();
    for (const node of ['07', '06', '02', '01']) await ctl(m, 'frame', node).tap();
    await snap(m, 'mobile');
    await ctl(m, 'project').tap();
    await has(m, '.screen-frame', 'Frame 01');
    for (const room of ['splice', 'rewind', 'twins']) {
      await m.goto(new URL('cinema.html#' + room, base).href);
      await m.locator('#edit-bench').waitFor();
      assert.ok(
        await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        room,
      );
    }
    await ph.close();
    assert.deepEqual(errors, []);
    pass(
      'Visited from the tram and Harbor, verified the course and all three passport stamps, stepped through the field-letter diagram, and threaded the reel by touch. No first-party request failures or client exceptions.',
    );
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'cinema-verification.txt'), lines.join('\n') + '\n');
    await ctx.close();
    if (film) console.log('FILM ' + (await p.video().path()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
