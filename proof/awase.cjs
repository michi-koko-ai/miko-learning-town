const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process"),
  os = require("node:os");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const size = { width, height: 812 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-awase-")),
        film = capture && width === 1120,
        ctx = await browser.newContext({
          ...(film ? { recordVideo: { dir, size } } : {}),
          viewport: size,
          hasTouch: width === 375,
          isMobile: width === 375,
        }),
        p = await ctx.newPage(),
        q = (s) => p.locator(s),
        errors = [];
      const video = p.video();
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const tap = async (s) =>
          width === 375 ? q(s).tap() : q(s).press("Enter"),
        see = async (s, t) => q(s).filter({ hasText: t }).first().waitFor(),
        shot = async (n, s) => {
          if (capture) {
            await q(s).evaluate((e) => e.scrollIntoView({ block: "start" }));
            await p.screenshot({
              path: path.join(
                __dirname,
                "awase-" + (width === 375 ? "phone-" : "") + n + ".jpg",
              ),
              quality: 83,
            });
            if (film) await p.waitForTimeout(1900);
          }
        };
      await p.goto(base);
      await see("#learn-title", "What is an AI agent");
      await tap("#breakfast-start");
      await see("#first-recipe", "How will my agent find out?");
      const drawer = q("details").filter({ has: q("#mask-street") });
      await drawer.locator("summary").click();
      await tap("#mask-street");
      await see("#door-enter", "Enter");
      await tap("#door-enter");
      await see("h1", "Awase Mask Counter");
      await see(".lesson-purpose", "Both festival clerks");
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        tap('a[download][href="examples/awase-mask-counter.py"]'),
      ]);
      const workshop = path.join(dir, "shop.py");
      await file.saveAs(workshop);
      assert(
        fs
          .readFileSync(workshop)
          .equals(
            fs.readFileSync(
              path.join(__dirname, "../dist/examples/awase-mask-counter.py"),
            ),
          ),
      );
      const native = JSON.parse(
        execFileSync(process.env.AWASE_PYTHON || "python3", [workshop], {
          maxBuffer: 2_000_000,
        }),
      );
      assert.equal(native.length, 192);
      assert.deepEqual(JSON.parse(await q("#book").textContent()), native);
      await shot("entry", "main");
      await tap("#words");
      await see("#intro-msg", "word for word");
      await tap("#ledger");
      await see("#intro-pair", "no write");
      await tap('[data-shop="4"]');
      await see("#intro-msg", "no receipt");
      await tap('[data-shop="0"]');
      await see("#intro-msg", "found her receipt");
      await shot("receipt", "#lesson");
      async function test(mask, money, lens, k, pred, msg) {
        await q("#model").selectOption(String(mask));
        await tap('[data-check="' + k + '"]');
        if (k !== "purse") await q("#cash").selectOption(String(money));
        await q("#lens").selectOption(lens);
        await tap("#" + (pred ? "pass" : "fail"));
        await see("#outcome", msg);
      }
      await test(0, 2, "exact", "basic", false, "grade was different");
      await see("#concept", "Minimum functionality");
      await test(4, 2, "words", "basic", true, "You predicted");
      await see("#explain", "matching promise");
      await test(4, 2, "relation", "ribbon", true, "You predicted");
      await see("#explain", "but the expected");
      await test(4, 2, "exact", "basic", false, "Lantern lit");
      await test(1, 1, "relation", "ribbon", true, "You predicted");
      await test(1, 3, "relation", "ribbon", false, "Lantern lit");
      await test(2, 2, "relation", "purse", false, "Lantern lit");
      assert(await q("#cash").isDisabled());
      await test(8, 3, "words", "retry", true, "You predicted");
      await test(8, 3, "relation", "retry", false, "Lantern lit");
      await see("#records", "4 coin(s) charged");
      await see("#records", "#2 / K17 / 2 coins");
      await see("#concept", "Idempotency on retry");
      await shot("echo", "#records");
      await see("#badge", "4 / 4");
      await q("#booth").selectOption("2");
      await tap('[data-mask="0"]');
      await see("#secret-msg", "Several clerks");
      for (const i of [0, 2, 1]) await tap('[data-probe="' + i + '"]');
      await see("#secret-msg", "several clerks");
      assert.equal(await q("#scouts button:disabled").count(), 6);
      await tap("#restart");
      for (const [booth, mask, indices] of [
        [0, 8, [5]],
        [1, 4, [1]],
        [2, 0, [1, 3, 5]],
        [3, 1, [3]],
        [4, 2, [1]],
      ]) {
        await q("#booth").selectOption(String(booth));
        for (const i of indices) await tap('[data-probe="' + i + '"]');
        assert.equal(await q("#guesses button:enabled").count(), 1);
        await tap('[data-mask="' + mask + '"]');
        await see("#secret-msg", "Mask earned");
      }
      await shot("masks", "#mystery");
      await p.reload();
      await see("#badge", "5 / 5");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.equal(await q('.mask-wall [data-earned="true"]').count(), 5);
      await tap('footer a[href="field-note-173.html"]');
      await see("h1", "Two promises and one receipt");
      await q("town-flow").waitFor();
      await p.goto(base + "pocket-map.html#intermediate");
      const study = q("details").filter({
        has: q('a[href="awase.html?study=route-07#counter"]'),
      });
      await study.locator("summary").click();
      await tap('a[href="awase.html?study=route-07#counter"]');
      await see("h1", "Awase Mask Counter");
      await tap('footer a[href*="walk"]');
      await see("#door-enter", "Enter");
      await p.goto(base + "nashi.html#orchard");
      await tap("#next-eval");
      await see("#door-enter", "Enter");
      await tap("#door-enter");
      await see("h1", "Awase Mask Counter");
      assert.deepEqual(errors, []);
      if (film) {
        await p.close();
        await ctx.close();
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
          "27",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "awase.mp4"),
        ]);
      }
      await ctx.close();
      console.log(
        "PASS",
        width,
        "192 native runs, missing receipt tutorial, nine grading decisions, four lanterns, low-information tests, exhausted evidence, five unique clerk identifications and reload",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
