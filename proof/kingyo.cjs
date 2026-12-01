const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
const captions = {
  code: "Inspect the live inlet function. Only consecutive status snapshots on the bank can replace one another.",
  arrival:
    "An agent tool sends updates faster than Koko can read. The final fish carries the receipt.",
  rush: "Six eager enqueues enter a two-place pond. The native stream reports room of minus four.",
  pull: "The demand-driven source initially produces two events. Scooping one lets it produce the next.",
  packet:
    "One five-byte packet costs one chunk on the left scale and five bytes on the right.",
  ink: "With room for two, capacity is available while the first write remains unfinished.",
  loss: "Keeping only the latest waiting event saves space. The receipt arrives alongside an incomplete word.",
  boss: "Keep adjacent progress snapshots together. Preserve each text fragment and the final receipt.",
  prize:
    "Koko caught B, O, X and R7. The peak pond held two and the peak bank held four.",
};
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1140, height: 820 },
        film = !phone && !live,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kingyo-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (v) => p.goto(new URL(v, base).href);
      const press = async (sel) => {
        const e = p.locator(sel).first();
        if (phone) await e.tap();
        else {
          await e.focus();
          await p.keyboard.press("Enter");
        }
      };
      const see = (sel, txt) =>
        p.locator(sel).filter({ hasText: txt }).first().waitFor();
      const op = (k) => press('[data-op="' + k + '"]');
      const submit = async (type, values) => {
        const f = p.locator('[data-form="' + type + '"]');
        for (const [k, v] of Object.entries(values)) {
          const el = f.locator('[name="' + k + '"]');
          if (await el.evaluate((e) => e.tagName === "SELECT"))
            await el.selectOption(String(v));
          else await el.fill(String(v));
        }
        await press('[data-form="' + type + '"] button[type=submit]');
      };
      const release = async (mode, prediction) => {
        await submit("release", { mode, prediction });
        await p.locator(".fish").first().waitFor();
      };
      const scoop = async (id, drag = false) => {
        const sel = '[data-fish="' + id + '"]';
        if (drag) await p.locator(sel).dragTo(p.locator("#bowl"));
        else await press(sel);
        await p.locator(sel).waitFor({ state: "detached" });
      };
      const clear = async () => {
        for (let i = 0; i < 10; i++) {
          const first = p.locator(".fish").first();
          if (!(await first.count())) break;
          await scoop(await first.getAttribute("data-fish"));
        }
        await p.locator('[data-op^="answer-"]').first().waitFor();
      };
      const shot = async (name, sel) => {
        await p
          .locator(sel)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: "center" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " overflow",
        );
        if (live) return;
        await p.screenshot({
          path: path.join(
            __dirname,
            "kingyo-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
        if (film) {
          await p.evaluate((line) => {
            const e = document.createElement("div");
            e.id = "film-caption";
            e.textContent = line;
            e.style.cssText =
              "position:fixed;bottom:10px;left:4%;width:92%;z-index:99;background:#123d4c;color:#fff5d4;text-align:center;padding:10px;border-radius:8px;font:650 17px/1.4 system-ui;pointer-events:none";
            document.body.append(e);
          }, captions[name]);
          await p.waitForTimeout(2600);
          await p.locator("#film-caption").evaluate((e) => e.remove());
        }
      };
      const cold = await ctx.newPage();
      let unhold;
      const gate = new Promise((r) => (unhold = r));
      await cold.route("**/kingyo.mjs*", async (r) => {
        await gate;
        await r.continue();
      });
      try {
        await cold.goto(new URL("kingyo.html#pond", base).href, {
          waitUntil: "commit",
        });
        await cold.locator(".primer li").last().waitFor();
        assert.equal(await cold.locator(".primer li").count(), 4);
        assert.match(
          await cold.locator(".hero").innerText(),
          /Learn backpressure/,
        );
      } finally {
        unhold();
      }
      await cold.locator("[data-form=release]").waitFor();
      await cold.close();
      await go("");
      await see("#street-name", "Bakery Lane");
      await press("#open-map");
      await p.locator("#street-search").fill("Kingyo Stream Pavilion");
      await press('[data-door="kingyo.html#pond"]');
      await see("#door-name", "Kingyo Stream Pavilion");
      await press("#door-enter");
      await p.locator(".hero img").evaluate((i) => i.decode());
      await shot("arrival", ".hero");
      await press("#enter");
      await release("burst", 2);
      await see("#feedback", "opening count is 6");
      assert.equal(await p.locator(".fish").count(), 6);
      await see(".gauges", "-4");
      await see(".waterline", "4 above target");
      assert.equal(
        await p.locator('.waterline [data-state="over"]').count(),
        4,
      );
      await shot("rush", ".tank");
      await press('[data-fish="6"]');
      await see("#feedback", "oldest waiting");
      assert.equal(await p.locator(".fish").count(), 6);
      if (!phone) await p.emulateMedia({ reducedMotion: "no-preference" });
      await scoop(1, !phone);
      if (!phone) {
        await p.locator(".fish-flight").waitFor({ state: "attached" });
        await p.locator(".fish-flight").waitFor({ state: "detached" });
        await p.emulateMedia({ reducedMotion: "reduce" });
      }
      await p.reload();
      await see("#bowl", "Ticket opened");
      await clear();
      await op("answer-gone");
      await see("#feedback", "Six events arrived");
      await op("answer-queue");
      await see("#passport", "1 / 6");
      await op("next");
      await release("burst", 6);
      await clear();
      await op("answer-source");
      await see("#play", "beyond the target");
      await op("reset");
      await release("pull", 2);
      await see(".gauges", "2 / 6");
      await shot("pull", ".flow");
      await press(".source summary");
      await see(".source pre", "pull()");
      await see(".source pre", "new CountQueuingStrategy");
      await scoop(1);
      await see(".gauges", "3 / 6");
      assert.equal(await p.locator(".fish").count(), 2);
      await clear();
      await op("answer-source");
      await see("#passport", "2 / 6");
      await op("next");
      await submit("weigh", { count: 1, bytes: 1 });
      await see(".scales", "4 − 1 = 3");
      await submit("balance", { count: 1, bytes: 1 });
      await see("#feedback", "One packet counts as one chunk");
      await submit("balance", { count: 3, bytes: 1 });
      await submit("weigh", { count: 3, bytes: -1 });
      await see(".scales", "4 − 5 = -1");
      await shot("packet", ".scales");
      await press(".source summary");
      await see(".source pre", "new ByteLengthQueuingStrategy");
      await p.reload();
      await see(".scales", "4 − 5 = -1");
      await submit("balance", { count: 3, bytes: -1 });
      await see("#passport", "3 / 6");
      for (const [i, pred] of ["no", "yes"].entries()) {
        await op("next");
        await submit("write", { ready: pred, complete: "no" });
        await see(".lamp:first-child", i ? "Fulfilled" : "Pending");
        await see(".lamp:last-child", "Pending");
        if (i) {
          await shot("ink", ".gates");
          await p.reload();
          await see(".lamp:first-child", "Fulfilled");
        }
        await op("judge-done");
        await see("#feedback", "Capacity alone");
        await op("judge-wait");
        await op("stamp");
        await see(".prize", "After the sink acknowledged");
        await see("#passport", 4 + i + " / 6");
      }
      await op("next");
      await release("spill", 6);
      await clear();
      await op("answer-status");
      await see("#play", "more than four spaces");
      await op("reset");
      await release("latest", 1);
      await clear();
      await see(".outcome", "Answer text B.");
      await see(".outcome", "Receipt R7");
      await shot("loss", ".outcome");
      await op("answer-status");
      await see("#play", "letters are missing");
      await op("reset");
      await release("snapshots", 4);
      await see(".guardian", "Peak bank 4");
      await shot("boss", ".guardian");
      await press(".source summary");
      await see(".source pre", "bank.pop()");
      await shot("code", ".source pre");
      await clear();
      await see(".outcome", "Answer text BOX.");
      await see(".guardian", "R7 · caught");
      await op("answer-text");
      await see("#feedback", "Replacing a letter");
      await op("answer-status");
      await see(".prize", "Goldfish lantern keeper");
      await see("#passport", "6 / 6");
      await shot("prize", ".prize");
      const imagePromise = p.waitForEvent("download");
      await press(".prize a[download]");
      const img = await imagePromise;
      await img.saveAs(path.join(tmp, "print.webp"));
      assert.equal(
        fs.readFileSync(path.join(tmp, "print.webp")).toString("ascii", 0, 4),
        "RIFF",
      );
      const scriptPromise = p.waitForEvent("download");
      await press("footer a[download]");
      const script = await scriptPromise;
      const f = path.join(tmp, script.suggestedFilename());
      await script.saveAs(f);
      const native = JSON.parse(
          execFileSync(process.execPath, [f], { encoding: "utf8" }),
        ),
        browsed = await p.evaluate(async () => {
          const { runLab } = await import("./examples/kingyo_streams.mjs");
          return runLab();
        });
      assert.deepEqual(browsed, native);
      assert.deepEqual(
        native.rows.map((r) => [r.initialRoom, r.peakPond, r.peakBank, r.word]),
        [
          [-4, 6, 0, ""],
          [0, 2, 0, ""],
          [0, 2, 6, "BOX"],
          [0, 2, 4, "BOX"],
          [0, 2, 1, "B"],
        ],
      );
      assert.deepEqual(native.packets, [
        { length: 3, count: 3, bytes: 1 },
        { length: 5, count: 3, bytes: -1 },
      ]);
      assert.deepEqual(native.gates[1].before, {
        limit: 2,
        room: 1,
        ready: true,
        complete: false,
      });
      await go("walk.html#at/kingyo.html%23lanterns");
      await see("#door-name", "Kingyo Night Lanterns");
      await press("#door-enter");
      await see(".prize", "Goldfish lantern keeper");
      await see(
        ".lesson-purpose .learn-goal",
        "Distinguish flow-control credit",
      );
      await press('footer a[href="field-note-104.html"]');
      await see("h1", "The pond with two painted spaces");
      await go("kingyo.html#pond");
      await p.locator("#chapter").selectOption("rush");
      await op("reset");
      await release("burst", 6);
      await clear();
      await op("answer-queue");
      await see("#passport", "6 / 6");
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "kingyo.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px " +
          (phone ? "touch" : "keyboard and drag") +
          " · cold primer, both street doors, six chapters, FIFO rejection, push/pull comparison, scales, both native write promises, three bank policies, refresh, reward and downloaded Node lab matching Chromium.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
