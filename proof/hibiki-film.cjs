// Record the game surface and its Web Audio output during one uninterrupted visit.
// The browser sends its actual rendered frames and audio samples to the captures.
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hibiki-film-")),
    browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1120, height: 820 },
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(new URL("hibiki.html#loft", base).href);
    await page.locator("#mission").waitFor();
    const stage = page.locator(".scene");
    await stage.scrollIntoViewIfNeeded();
    const initial = path.join(tmp, "start.jpg");
    await page.screenshot({ path: initial, quality: 82 });
    await page.evaluate(async () => {
      const ctx = new AudioContext();
      await ctx.resume();
      const processor = `
        class FestivalRecorder extends AudioWorkletProcessor {
          constructor() {
            super();
            this.blocks = null;
            this.port.onmessage = ({ data }) => {
              if (data === "start") {
                this.blocks = [];
                this.port.postMessage("ready");
              } else {
                const samples = new Float32Array(this.blocks.length * 128);
                let offset = 0;
                for (const block of this.blocks) {
                  samples.set(block, offset);
                  offset += block.length;
                }
                this.blocks = null;
                this.port.postMessage(samples.buffer, [samples.buffer]);
              }
            };
          }
          process(inputs, outputs) {
            if (this.blocks) this.blocks.push((inputs[0][0] || outputs[0][0]).slice());
            return true;
          }
        }
        registerProcessor("festival-recorder", FestivalRecorder);`;
      const url = URL.createObjectURL(
        new Blob([processor], { type: "application/javascript" }),
      );
      await ctx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      const output = new AudioWorkletNode(ctx, "festival-recorder", {
        outputChannelCount: [1],
      });
      output.connect(ctx.destination);
      const original = ctx.createBufferSource.bind(ctx);
      ctx.createBufferSource = () => {
        const source = original();
        source.connect(output);
        return source;
      };
      window.AudioContext = function () {
        return ctx;
      };
      const command = (name) =>
        new Promise((resolve) => {
          output.port.onmessage = ({ data }) => resolve(data);
          output.port.postMessage(name);
        });
      window.startSoundCapture = async () => {
        await command("start");
        return Date.now();
      };
      window.stopSoundCapture = async () => {
        const end = Date.now();
        const samples = new Float32Array(await command("stop"));
        const pcm = new Int16Array(samples.length);
        for (let i = 0; i < samples.length; i++)
          pcm[i] = Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767);
        const packet = new Uint8Array(pcm.buffer);
        let chars = "";
        for (let i = 0; i < packet.length; i += 16384)
          chars += String.fromCharCode(...packet.subarray(i, i + 16384));
        return {
          end,
          sampleRate: ctx.sampleRate,
          samples: samples.length,
          data: btoa(chars),
        };
      };
    });
    const cdp = await page.context().newCDPSession(page),
      frames = [];
    cdp.on("Page.screencastFrame", (event) => {
      const file = path.join(
          tmp,
          "frame-" + String(frames.length).padStart(6, "0") + ".jpg",
        ),
        stamp = event.metadata.timestamp * 1000;
      fs.writeFileSync(file, Buffer.from(event.data, "base64"));
      frames.push({ file, stamp });
      cdp
        .send("Page.screencastFrameAck", { sessionId: event.sessionId })
        .catch(() => {});
    });
    await cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 80,
      maxWidth: 1120,
      maxHeight: 820,
      everyNthFrame: 1,
    });
    const start = await page.evaluate(() => window.startSoundCapture());
    const beat = (ms) => page.waitForTimeout(ms),
      tap = async (s, ms = 260) => {
        await page.locator(s).click();
        await beat(ms);
      },
      pad = (n, ms) => tap('[data-pad="' + n + '"]', ms),
      act = (n, ms) => tap('[data-act="' + n + '"]', ms);
    await beat(950);
    await pad("don", 550);
    await pad("ka", 550);
    await pad("echo", 850);
    await act("encore");
    await pad("don", 500);
    await pad("ka", 500);
    await act("judge", 600);
    await act("next-set");
    await pad("don");
    await pad("ka");
    await pad("don");
    await act("encore");
    await pad("don");
    await pad("ka");
    await pad("don");
    await act("judge");
    await act("floor-1", 550);
    await act("rule-batch");
    await act("cut-0");
    await act("pull", 500);
    await page.locator("#diagram").scrollIntoViewIfNeeded();
    await act("hear-staged", 1400);
    await act("hear-joined", 1000);
    await act("bind");
    await act("next-spool");
    await act("pull");
    await act("bind");
    await act("next-spool");
    await act("rule-seen");
    await act("cut-1");
    await act("pull");
    await act("bind");
    await act("floor-2", 600);
    for (const [field, value] of [
      ["live", "3"],
      ["morning", "2"],
      ["tool", "play_encore"],
    ])
      await page.locator('[data-field="' + field + '"]').selectOption(value);
    await act("start");
    for (let i = 0; i < 3; i++) await act("tick", 450);
    await act("restart", 400);
    await act("file");
    await page.locator("#diagram").scrollIntoViewIfNeeded();
    await act("hear-live", 1450);
    await act("hear-restored", 1200);
    assert.deepEqual(errors, []);
    const capture = await page.evaluate(() => window.stopSoundCapture());
    await cdp.send("Page.stopScreencast");
    const sequence = [
      { file: initial, stamp: start },
      ...frames.filter((f) => f.stamp > start && f.stamp < capture.end),
    ];
    assert.ok(sequence.length > 40);
    const last = sequence.at(-1),
      duration = (capture.end - start) / 1000;
    const track = sequence.flatMap((f, i) => [
      "file '" + f.file + "'",
      "duration " +
        (
          Math.max(1, (sequence[i + 1]?.stamp || capture.end) - f.stamp) / 1000
        ).toFixed(4),
    ]);
    track.push("file '" + last.file + "'");
    const list = path.join(tmp, "frames.txt"),
      audio = path.join(tmp, "band.pcm"),
      movie = path.join(__dirname, "hibiki.mp4");
    fs.writeFileSync(list, track.join("\n"));
    assert.ok(
      Math.abs(capture.samples / capture.sampleRate - duration) < 0.35,
      "audio and screen clocks agree",
    );
    fs.writeFileSync(audio, Buffer.from(capture.data, "base64"));
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      list,
      "-f",
      "s16le",
      "-ar",
      String(capture.sampleRate),
      "-ac",
      "1",
      "-i",
      audio,
      "-map",
      "0:v",
      "-map",
      "1:a",
      "-t",
      String(duration),
      "-vf",
      "tpad=stop_mode=clone:stop_duration=2,fps=25",
      "-af",
      "apad",
      "-c:v",
      "libx264",
      "-crf",
      "25",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "96k",
      "-movflags",
      "+faststart",
      movie,
    ]);
    console.log(
      "PASS",
      sequence.length,
      "timestamped game frames and live browser audio,",
      duration.toFixed(2),
      "seconds.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
