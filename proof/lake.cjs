const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  { execFileSync } = require('node:child_process');
const G = require('../dist/lake-game.js'),
  B = require('../dist/lake-book.js'),
  { route } = require('./lake-game.cjs'),
  inspect = require('../examples/read-mirror-stream.cjs'),
  replay = require('../examples/replay-mirror-lake.cjs');
(async () => {
  const base = process.env.TOWN_URL || 'http://127.0.0.1:8205/',
    film = process.argv.includes('--film'),
    live = process.argv.includes('--live'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miko-lake-'));
  const browser = await chromium.launch(),
    errors = [],
    logs = [];
  const url = (s) => new URL(s, base).href;
  function watch(p) {
    p.setDefaultTimeout(14000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
  }
  function pass(s) {
    logs.push('PASS ' + s);
    console.log(logs.at(-1));
  }
  async function has(p, selector, text) {
    await p.locator(selector).filter({ hasText: text }).first().waitFor();
  }
  async function snap(p, k, el) {
    if (el) await p.locator(el).first().scrollIntoViewIfNeeded();
    if (!live && !film) await p.screenshot({ path: path.join(__dirname, 'lake-' + k + '.png') });
    if (film) await p.waitForTimeout(750);
  }
  async function download(p, b) {
    const d = p.waitForEvent('download');
    await b.click();
    const file = await d;
    return fs.readFileSync(await file.path());
  }
  async function threeTap(p, x, y) {
    const canvas = p.locator('#water canvas');
    await canvas.scrollIntoViewIfNeeded();
    const pos = await canvas.evaluate(
      (el, [x, y]) => {
        const rect = el.getBoundingClientRect(),
          aspect = rect.width / rect.height,
          half = Math.max(3.65, 4.26 / aspect);
        const cam = new THREE.OrthographicCamera(
          -half * aspect,
          half * aspect,
          half,
          -half,
          0.1,
          80,
        );
        cam.position.set(0, 8.6, 8.3);
        cam.lookAt(0, 0.18, -0.3);
        cam.updateMatrixWorld();
        const v = new THREE.Vector3((x - 1) * 2.45, 0.177, (1.5 - y) * 1.55).project(cam);
        return { x: ((v.x + 1) * rect.width) / 2, y: ((1 - v.y) * rect.height) / 2 };
      },
      [x, y],
    );
    await canvas.click({ position: pos });
  }
  async function drive(p, s, a, method) {
    const start = [s.x, s.y],
      d = G.moves[a];
    if (method === 'canvas' && d) {
      await threeTap(p, s.x + d[0], s.y + d[1]);
    } else if (method === 'paper' && d && a !== 'wait') {
      await p.locator('[data-tile="' + (s.x + d[0]) + ',' + (s.y + d[1]) + '"]').tap();
    } else if (method === 'keys' && d && a !== 'wait') {
      await p.keyboard.press(
        { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[a],
      );
    } else await p.locator('[data-act="' + a + '"]').click();
    assert.ok(G.act(s, a), 'Model accepted ' + a + ' at ' + start);
    if (s.phase !== 'won') await has(p, '#boatloc', 'ABC'[s.x] + (s.y + 1) + ' ·');
    if (film && method !== 'paper') await p.waitForTimeout(d ? 95 : 310);
  }
  async function moveTo(p, s, lane, m) {
    for (const a of route(s, lane)) await drive(p, s, a, m);
  }
  async function run(p, room, phone = false) {
    const s = G.init(room, 14);
    await has(p, 'h1', B[room].name);
    if (room === 'reeds') {
      await p.locator('#tools summary').click();
      for (const provider of ['anthropic', 'pi']) {
        await p.locator('[data-view="' + provider + '"]').click();
        const t = JSON.parse(await download(p, p.locator('[data-job=events]')));
        assert.equal(t.provider, provider);
        assert.equal(inspect(t).status, 'open');
        assert.equal(inspect(t).validatedCalls.length, 0);
      }
      await p.locator('[data-view="' + G.provider(s) + '"]').click();
      await p.locator('#tools summary').click();
      await p.locator('#native summary').click();
      await has(p, '.scroll', 'color');
      await snap(p, 'journal', '#event-status');
      await p.locator('#native summary').click();
      await p.locator('#worked summary').click();
      await p.locator('town-flow [data-step="2"]').click();
      await has(p, '.flow-detail', 'Match'.toLowerCase()).catch(async () => {
        await has(p, '.flow-detail', 'successful');
      });
      await p.locator('#worked summary').click();
      await drive(p, s, 'right', 'canvas');
      await drive(p, s, 'up', 'keys');
      await p.reload();
      await has(p, '#boatloc', 'C2 ·');
      await moveTo(p, s, 'fire', 'keys');
      while (s.hearts) await drive(p, s, 'cast');
      await has(p, '#race h2', 'Rest at the pier');
      await drive(p, s, 'rest');
      assert.equal(s.retries, 1);
    }
    while (s.phase !== 'won') {
      const v = G.sample(s);
      if (room === 'twins' && s.wave === 0) {
        await p.locator('[data-view="pi"]').click();
        await has(p, '#journal', 'Wheel');
        await snap(p, 'twins', '#wave');
      }
      if (room === 'bells' && v.kind === 'sealed') await has(p, '#journal', 'block closed');
      if (room === 'eclipse' && v.kind === 'late') await has(p, '#journal', 'late tile');
      if (phone && s.wave === 0) await snap(p, 'phone', '#wave');
      await moveTo(p, s, v.lane, phone ? 'paper' : s.wave % 2 ? 'keys' : 'buttons');
      await drive(p, s, 'cast');
      if (s.phase === 'address') {
        if (room === 'eclipse' && v.kind === 'retry') {
          const wrong = G.links(v).find((c) => c.field !== v.field);
          await drive(p, s, 'reply/' + wrong.field + '/' + wrong.value);
          await has(p, '#advice', 'missed its caller');
          await p.reload();
          await has(p, '#race', 'Return the lamp slip');
        }
        if (room === 'eclipse' && v.kind === 'echo' && !phone) await snap(p, 'address', '#wave');
        await drive(p, s, 'reply/' + v.field + '/' + v.chosen);
        if (s.phase === 'effect') {
          if (v.kind === 'echo') {
            await drive(p, s, 'provider-key');
            await has(p, '#advice', 'could light another lamp');
          }
          await drive(p, s, s.ledger.has(v.job) ? 'reuse' : 'apply');
        }
      }
    }
    await has(p, '.reward h2', B[room].reward);
    const bytes = await download(p, p.locator('[data-job=ribbon]'));
    assert.deepEqual(replay(JSON.parse(bytes)), G.ribbon(s));
    return bytes;
  }
  try {
    const size = { width: 1280, height: 880 },
      ctx = await browser.newContext({
        viewport: size,
        reducedMotion: film ? 'no-preference' : 'reduce',
        ...(film ? { recordVideo: { dir: tmp, size: { width: 1000, height: 688 } } } : {}),
      }),
      p = await ctx.newPage();
    watch(p);
    await p.goto(url(''));
    await has(p, 'h1', 'Bakery Lane');
    await p.locator('[href="#at/lake.html%23reeds"]').click();
    await has(p, '#door-name', 'Reed Lantern');
    await p.locator('#door-enter').click();
    await p.getByRole('link', { name: 'Back to my street' }).click();
    await has(p, '#door-name', 'Reed Lantern');
    await p.goto(url('lake.html'));
    await snap(p, 'pier', '.hero');
    await p.locator('#tiden').fill('14');
    await p.getByRole('button', { name: 'Launch this tide' }).click();
    await p.waitForURL(/tide=14#reeds/);
    let ribbon;
    for (const [i, room] of G.rooms.entries()) {
      ribbon = await run(p, room);
      if (i === 0)
        pass(
          'Walked from Bakery Lane, inspected and downloaded both native event formats, steered via a raycast lily and arrow keys, reloaded the boat at C2 and recovered three hearts.',
        );
      if (i < G.rooms.length - 1) await p.locator('#race a.btn').first().click();
    }
    const image = await download(p, p.locator('[data-job=bookmark]'));
    assert.equal(image.readUInt32BE(16), 540);
    assert.equal(image.readUInt32BE(20), 1000);
    if (!live && !film) {
      fs.writeFileSync(path.join(__dirname, 'lake-bookmark.png'), image);
      fs.writeFileSync(path.join(__dirname, 'lake-ribbon.json'), ribbon);
    }
    await snap(p, 'reward', '#wave');
    await p.reload();
    await has(p, '#journal', '1 applied festival effect');
    const invite = await p
      .getByRole('link', { name: 'Share this tide and room' })
      .getAttribute('href');
    const phone = await browser.newContext({
        viewport: { width: 390, height: 830 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      }),
      m = await phone.newPage();
    watch(m);
    const u = new URL(invite, base);
    u.searchParams.set('paper', '1');
    await m.goto(u.href);
    assert.deepEqual(await run(m, 'eclipse', true), ribbon);
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await phone.close();
    pass(
      'Sealed all twelve crossings. Returned two native envelopes for one festival lamp, earned the four-seal illustrated bookmark, and reproduced a byte-identical Eclipse ribbon by touch in a separate session.',
    );
    await p.goto(url('journey.html#course-mirrorpilot'));
    await has(p, '.project-card', '4 / 6');
    await p.locator('.course-stops a').nth(1).click();
    await p.getByRole('link', { name: 'My course' }).click();
    await has(p, '.project-card', '4 / 6');
    await p.goto(url('field-note-42.html'));
    await p.locator('town-flow [data-step="2"]').click();
    await has(p, '.flow-detail', 'festival receipt');
    assert.deepEqual(errors, []);
    pass(
      'Verified the six-stop ferry course, persisted lake stamps, clickable field-letter flow and zero first-party browser errors.',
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
        path.join(__dirname, 'lake.mp4'),
      ]);
    if (!live && !film)
      fs.writeFileSync(path.join(__dirname, 'lake-verification.txt'), logs.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
