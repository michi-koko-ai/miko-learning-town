const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  os = require('node:os'),
  fs = require('node:fs'),
  { execFileSync } = require('node:child_process');
const routes = require('./koi-battle.cjs');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    live = process.argv.includes('--live'),
    film = process.argv.includes('--film');
  const browser = await chromium.launch(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-kiln-')),
    errors = [];
  function watch(p) {
    p.setDefaultTimeout(13000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  const screen = async (p, n) => {
    if (!live && !film) await p.screenshot({ path: path.join(__dirname, 'koi-' + n + '.png') });
    if (film) await p.waitForTimeout(1300);
  };
  const goto = (p, s) => p.goto(new URL(s, base).href);
  const move = (p, code) => p.locator('[data-move="' + code + '"]').click();
  const has = async (p, where, needle) => {
    await p.locator(where).filter({ hasText: needle }).first().waitFor();
  };
  try {
    const desktop = await browser.newContext({
        viewport: { width: 1180, height: 850 },
        deviceScaleFactor: 1,
        ...(film ? { recordVideo: { dir: tmp, size: { width: 960, height: 690 } } } : {}),
      }),
      p = await desktop.newPage();
    watch(p);
    await goto(p, '');
    await p.waitForURL(/walk\.html/);
    await p.locator('[href="#at/koi.html%23ripple"]').click();
    await has(p, '#door-name', 'porcelain shallows');
    await p.locator('#door-enter').click();
    await has(p, 'h1', 'Crackle Slime');
    assert.ok(await p.getByRole('link', { name: 'Back to my street' }).isVisible());
    await p.getByRole('link', { name: 'Kiln stair', exact: true }).first().click();
    await has(p, 'h1', 'Kintsugi Koi Dungeon');
    await screen(p, 'stair');
    await p.getByRole('link', { name: 'Enter the shallows' }).click();
    await move(p, '89');
    await move(p, '89');
    await move(p, '89');
    await has(p, 'h2', 'Rest by Koko');
    await p.getByRole('button', { name: /Restore hearts/ }).click();
    for (const [k, route] of Object.entries(routes)) {
      if (k === 'tails') {
        await move(p, 'ward');
        await move(p, 'fc_9');
        await has(p, '.say', 'absorbed');
      }
      for (const [i, a] of route.entries()) {
        if (k === 'ripple' && i === 3) {
          await move(p, 'apart');
          await has(p, '.runic', '���');
          await screen(p, 'slime');
          await p.reload();
          await has(p, '.runic', '���');
        }
        if (k === 'tails' && i === 3) {
          await screen(p, 'wheels');
          await p.reload();
          await has(p, '.runic', 'am');
        }
        if (k === 'dragon' && i === 4) {
          await screen(p, 'dragon');
          await has(p, '.runic', 'Kiln slip 1 → echo_gold');
        }
        if (film) {
          await p.locator('[data-move="' + a + '"]').hover();
          await p.waitForTimeout(850);
        }
        await move(p, a);
        if (film) await p.waitForTimeout(480);
      }
      await has(p, '.reward', 'earned');
      if (k !== 'dragon') await p.getByRole('link', { name: /^Descend to / }).click();
    }
    await p.reload();
    await has(p, '#prize', 'festival bowl');
    const d = p.waitForEvent('download');
    await p.getByRole('button', { name: 'Save my festival postcard' }).click();
    const download = await d;
    const bytes = fs.readFileSync(await download.path());
    assert.equal(bytes.readUInt32BE(16), 1000);
    assert.equal(bytes.readUInt32BE(20), 700);
    if (!live && !film) fs.writeFileSync(path.join(__dirname, 'koi-postcard.png'), bytes);
    await screen(p, 'relics');
    await goto(p, 'journey.html#course-kilnguard');
    await has(p, '.project-card', '4 / 6');
    await p.locator('.course-stops a').first().click();
    await p.getByRole('link', { name: 'My course' }).click();
    await has(p, '.project-card', '4 / 6');
    await goto(p, 'field-note-41.html');
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', 'One lamp');
    const mobile = await browser.newContext({
        viewport: { width: 390, height: 820 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
      }),
      m = await mobile.newPage();
    watch(m);
    await goto(m, 'koi.html#tails');
    for (const x of routes.tails.slice(0, 3)) await m.locator('[data-move="' + x + '"]').tap();
    await screen(m, 'phone');
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await m.reload();
    await has(m, '.runic', 'am');
    await mobile.close();
    assert.deepEqual(errors, []);
    const video = film ? p.video() : null;
    await desktop.close();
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
        path.join(__dirname, 'koi.mp4'),
      ]);
    const log =
      'PASS Walked into the dungeon from Bakery Lane, completed all four monster battles, lost and recovered three hearts, used a relic shield, resumed interleaved tools, reused the dragon receipt and downloaded a 1000×700 festival postcard. Verified mobile play, four earned course stamps, the field letter flow and no first-party browser errors.';
    console.log(log);
    if (!live && !film) fs.writeFileSync(path.join(__dirname, 'koi-verification.txt'), log + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
