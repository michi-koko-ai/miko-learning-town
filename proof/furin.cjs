const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const E = require('../examples/furin-choir.cjs'),
  book = require('../src/furin/model.json');
const native = E.audit(book);
assert.deepEqual(native.counts, { initial: 77, learned: 240 });
assert.equal(native.cases, 240);
const maps = new Set(
  book.cases.map((c) =>
    E.songs
      .map((s) => c.examples.find((e) => e.song[0] === s[0] && e.song[1] === s[1]).bell)
      .join(''),
  ),
);
assert.equal(maps.size, 6);
assert.equal(E.predict(E.shows[0].query, [], book.weights), null);
for (const c of book.cases) {
  const shifted = c.examples.map((e) => ({ ...e, bell: (e.bell + 1) % 4 }));
  assert.equal(E.predict(c.query, shifted, book.weights).best, (c.target + 1) % 4);
}
assert.throws(() => E.replay(['finish'], book.weights));
function captureAudio() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (destination, ...args) {
    if (destination instanceof AudioDestinationNode) {
      if (!window.concertRecorder) {
        // Copy the actual output waveform into the demo soundtrack. The capture node outputs silence.
        const ctx = this.context,
          stream = ctx.createScriptProcessor(2048, 1, 1),
          chunks = [];
        stream.onaudioprocess = (e) => {
          const input = e.inputBuffer.getChannelData(0),
            chunk = new Int16Array(input.length);
          for (let i = 0; i < input.length; i++)
            chunk[i] = Math.round(Math.max(-1, Math.min(1, input[i])) * 32767);
          chunks.push(chunk);
        };
        connect.call(stream, ctx.destination);
        const started = Date.now();
        window.concertRecorder = {
          stream,
          finish: () =>
            new Promise((resolve) => {
              stream.disconnect();
              stream.onaudioprocess = null;
              const reader = new FileReader();
              reader.onload = () => resolve({ started, rate: ctx.sampleRate, url: reader.result });
              reader.readAsDataURL(new Blob(chunks));
            }),
        };
      }
      connect.call(this, window.concertRecorder.stream);
    }
    return connect.call(this, destination, ...args);
  };
}
(async () => {
  const browser = await chromium.launch(),
    base = process.env.TOWN_URL || 'http://127.0.0.1:8214/',
    live = process.argv.includes('--live');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'furin-proof-')),
    notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !live && !phone,
        ctx = await browser.newContext({
          viewport: phone ? { width: 390, height: 844 } : { width: 1200, height: 860 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: 'reduce',
          ...(record ? { recordVideo: { dir: tmp, size: { width: 960, height: 688 } } } : {}),
        });
      if (record) await ctx.addInitScript(captureAudio);
      const started = Date.now(),
        p = await ctx.newPage(),
        errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      p.setDefaultTimeout(15000);
      const go = (u) => p.goto(new URL(u, base).href);
      const hit = async (sel) => {
        const el = p.locator(sel).first();
        if (phone) await el.tap();
        else await el.click();
        if (record) await p.waitForTimeout(320);
      };
      const act = (a) => hit('[data-action="' + a + '"]');
      const has = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor();
      const snap = async (id, sel) => {
        await p.locator(sel).first().scrollIntoViewIfNeeded();
        if (record) await p.waitForTimeout(900);
        if (!live)
          await p.screenshot({
            path: path.join(__dirname, 'furin-' + (phone ? 'phone-' : '') + id + '.png'),
          });
      };
      await go('school.html#unit/route-05');
      await hit('a[href="furin.html?study=route-05#stand"]');
      assert.equal(
        await p.locator('.brief-nav a').first().getAttribute('href'),
        'school.html#unit/route-05',
      );
      await has('.lesson-purpose', 'trained model weights');
      await has('#proposal', 'no examples');
      await snap('arrival', '.scene');
      await hit('#hear');
      await has('#audio-status', 'Playing three notes');
      if (record) await p.waitForTimeout(1400);
      await act('ring/0');
      await has('#feedback', 'needs a labeled page');
      await act('rehearse');
      await has('#proposal', 'proposes Leaf');
      await hit('[data-sample="0"]');
      await has('#audio-status', '100 beats/min');
      await snap('rehearsal', '#page');
      await act('ring/1');
      await has('#feedback', 'fox stayed');
      await act('ring/0');
      await has('#award', '1 / 3');
      assert.ok(await p.locator('[data-action=next]').isHidden());
      await act('save');
      await act('next');
      await has('#scope', 'Empty stand');
      await act('recall/brook');
      await has('#proposal', 'proposes Leaf');
      await act('ring/0');
      await has('#feedback', 'harness blocked');
      await snap('stale', '#feedback');
      await act('rehearse');
      await has('#proposal', 'proposes Koi');
      await act('save');
      await act('clear');
      await has('#proposal', 'no examples');
      await act('recall/lantern');
      await act('ring/1');
      await act('next');
      await has('#scope', 'Empty stand');
      assert.ok(await p.locator('[data-action=rehearse]').isHidden());
      await act('recall/lantern');
      await has('#proposal', 'Your turn');
      await hit('#hear');
      await has('#audio-status', 'up 4, then down 2');
      await act('ring/0');
      await has('#proposal', 'proposes Leaf');
      await hit('#stamps summary');
      assert.equal(await p.locator('#stamp-list li').count(), 3);
      await act('finish');
      await has('#award', 'Glass Fox Charm earned');
      await hit('#mixer summary');
      await has('#lab-result', 'Leaf');
      await p.locator('#lab-page').selectOption('lantern');
      await has('#lab-result', 'Koi');
      await p.locator('#lab-model').selectOption('initial');
      await has('#lab-result', 'Star');
      await p.locator('#lab-page').selectOption('none');
      await has('#lab-result', 'No proposal');
      await p.locator('#lab-page').selectOption('brook');
      await p.locator('#lab-model').selectOption('learned');
      await p.locator('#tempo').fill('120');
      await has('#tempo-out', '120 beats/min');
      await hit('#lab-hear');
      await has('#lab-audio', '120 beats/min');
      await snap('soundbooth', '#probabilities');
      const audio = record ? await p.evaluate(() => window.concertRecorder.finish()) : null;
      await p.reload();
      await has('#award', 'Glass Fox Charm earned');
      await hit('town-flow [data-step="2"]');
      await has('.flow-detail', 'empty stand');
      await hit('details.bench:last-of-type summary');
      const download = async (sel) => {
        const d = p.waitForEvent('download');
        await hit(sel);
        return (await d).path();
      };
      const notebook = await download('#download'),
        saved = JSON.parse(fs.readFileSync(notebook));
      assert.deepEqual(
        saved.state.receipts.map((r) => E.bells[r.bell]),
        ['Leaf', 'Koi', 'Leaf'],
      );
      if (!phone) {
        const engine = await download('a[download][href$=".cjs"]'),
          weights = await download('a[download][href$=".json"]');
        assert.match(
          execFileSync(process.execPath, [engine, weights, notebook], { encoding: 'utf8' }),
          /PASS replayed/,
        );
        saved.state.receipts[2].bell = 3;
        const changed = path.join(tmp, 'changed.json');
        fs.writeFileSync(changed, JSON.stringify(saved));
        assert.throws(() =>
          execFileSync(process.execPath, [engine, weights, changed], { stdio: 'pipe' }),
        );
        assert.match(
          fs.readFileSync(await download('a[download][href$=".py"]'), 'utf8'),
          /torch\.optim\.Adam/,
        );
      }
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await hit('a[href="field-note-64.html"]');
      await hit('town-flow [data-step="3"]');
      await has('.flow-detail', 'festival stamp');
      await go('walk.html#at/' + encodeURIComponent('furin.html#stand'));
      await has('#door-place', 'Stamp earned');
      await hit('#door-enter');
      await has('#award', 'Glass Fox Charm earned');
      await go('school.html#sources');
      await has('h1', 'Courses and original sources');
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (record) {
        const audioPath = path.join(tmp, 'concert.pcm');
        const pcm = Buffer.from(audio.url.split(',')[1], 'base64');
        fs.writeFileSync(audioPath, pcm);
        let loud = 0;
        for (let i = 0; i < pcm.length - 1; i += 2) if (Math.abs(pcm.readInt16LE(i)) > 200) loud++;
        assert.ok(loud > audio.rate / 2, 'recorded at least half a second of audible chimes');
        execFileSync('ffmpeg', [
          '-y',
          '-v',
          'error',
          '-i',
          await video.path(),
          '-f',
          's16le',
          '-ar',
          String(audio.rate),
          '-ac',
          '1',
          '-i',
          audioPath,
          '-filter_complex',
          '[1:a]adelay=' + Math.max(0, audio.started - started) + ':all=1,apad[a]',
          '-map',
          '0:v:0',
          '-map',
          '[a]',
          '-shortest',
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'aac',
          '-movflags',
          '+faststart',
          path.join(__dirname, 'furin.mp4'),
        ]);
      }
      notes.push(
        'PASS ' +
          (phone ? 'Touch' : 'Desktop') +
          ' played three concerts with sound and visual notation, changed a label without changing weights, blocked a stale page, recalled a saved page in a new session and earned the charm. Saved progress, sources, field letter, study route and street worked.' +
          (!phone ? ' Downloaded lab replayed the notebook and rejected a changed receipt.' : ''),
      );
      console.log(notes.at(-1));
    }
    notes.push(
      'PASS 1,920 native score comparisons, maximum absolute error ' +
        native.maxError.toExponential(3) +
        '. Six held-out assignments and 240 paired label rotations checked.',
    );
    console.log(notes.at(-1));
    if (!live)
      fs.writeFileSync(path.join(__dirname, 'furin-verification.txt'), notes.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
