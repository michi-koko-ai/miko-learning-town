const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "geta-play-")),
        film = capture && !phone;
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href),
        see = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const hit = async (s) => {
        const el = p.locator(s).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
      };
      const act = (k) => hit('[data-do="' + k + '"]');
      const steps = async (n) => {
        for (let i = 0; i < n; i++) await act("step");
      };
      const shot = async (name, s) => {
        if (!capture) return;
        await p.locator(s).first().scrollIntoViewIfNeeded();
        await p.screenshot({
          path: path.join(
            __dirname,
            "geta-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
        if (film) await p.waitForTimeout(950);
      };
      const download = async (s, n) => {
        const d = p.waitForEvent("download");
        await hit(s);
        const result = await d;
        assert.equal(result.suggestedFilename(), n);
        const fn = path.join(dir, n);
        await result.saveAs(fn);
        return fn;
      };
      await go("walk.html#at/geta.html%23gate");
      await see("#door-name", "Wind-up Geta Dungeon");
      await hit("#door-enter");
      await see(".learn-goal", "reusable skill");
      await see(".hero", "You’ll learn");
      const firstAction = await p.locator("#play").boundingBox();
      assert.ok(
        firstAction.y >= 0 && firstAction.y + firstAction.height <= size.height,
        "first play action fits without scrolling",
      );
      await shot("gate", ".hero");
      await hit("#play");
      await act("wind-straight");
      await see("#message", "entry pass first");
      await act("pass");
      await act("wind-straight");
      if (phone) await act("step");
      else {
        await p.locator("#board").focus();
        await p.keyboard.press("Space");
      }
      await steps(3);
      await see(".map-caption", "stone 4 of 4");
      await see("#message", "terminated naturally");
      assert.equal(
        await p.locator("#seals").textContent(),
        "0 / 4 crest petals",
      );
      await shot("return", "#board");
      await act("ring");
      await act("next");
      await act("pass");
      await act("wind-straight");
      await steps(5);
      await see("#board", "back to camp");
      await shot("splash", "#board");
      await act("retry");
      await act("pass");
      await act("wind-reactive");
      await steps(3);
      await see(".map-caption", "upper path");
      await p.reload();
      await see(".map-caption", "stone 2 of 5 · upper path");
      await steps(4);
      await act("ring");
      await act("next");
      await act("pass");
      await act("wind-bypass");
      await see("#message", "only at the fork");
      await act("wind-straight");
      await steps(2);
      await act("interrupt");
      await see("#message", "after 2 primitive steps");
      await act("wind-bypass");
      await steps(2);
      await see(".guardian", "1 / 2 knots");
      await shot("guardian", ".guardian");
      await p.reload();
      await see(".guardian", "1 / 2 knots");
      await steps(4);
      await see(".guardian", "shield is down");
      await act("ring");
      await act("next");
      await act("duration");
      await see("#message", "Nominate an eligible controller");
      for (const [strategy, label] of [
        ["commit", "4 / 8 bells · 8 skill selections · 42 primitive moves"],
        ["reader", "8 / 8 bells · 8 skill selections · 52 primitive moves"],
        ["switch", "8 / 8 bells · 12 skill selections · 52 primitive moves"],
      ]) {
        await p.locator("#strategy").selectOption(strategy);
        await act("race");
        await see("#results", label);
      }
      await act("nominate");
      await see("#message", "twelve selections");
      await p.locator("#strategy").selectOption("reader");
      await act("nominate");
      await act("whole");
      await see("#message", "Six primitive rewards");
      await shot("ledger", "#results");
      await act("duration");
      await see("#reward", "Wind-up courier crest");
      await p.reload();
      await see("#reward", "Wind-up courier crest");
      assert.equal(
        await p
          .locator("#reward img")
          .evaluate((im) => im.decode().then(() => im.naturalWidth)),
        1200,
      );
      await shot("crest", "#reward");
      await act("level-0");
      await act("retry");
      await act("pass");
      await p.reload();
      await see("#floor", "The paper gate");
      await act("level-3");
      await see("#reward", "Wind-up courier crest");
      const json = JSON.parse(
        fs.readFileSync(
          await download('[data-do="export"]', "moonbell-audit.json"),
          "utf8",
        ),
      );
      const program = await download(
        'a[download][href="examples/geta-options.mjs"]',
        "geta-options.mjs",
      );
      await download('#reward a[href$=".webp"]', "wind-up-geta-crest.webp");
      assert.deepEqual(
        json.floors.map((s) => s.status),
        ["delivered", "delivered", "delivered"],
      );
      assert.deepEqual(
        json.floors[2].segments.map((s) => [s.reason, s.k]),
        [
          ["interrupted", 2],
          ["at bell", 6],
        ],
      );
      for (const trial of json.trials) {
        assert.deepEqual(
          JSON.parse(
            execFileSync(process.execPath, [program, trial.strategy], {
              encoding: "utf8",
            }),
          ),
          trial,
        );
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-place", "Stamp earned");
      await go("walk.html#at/geta.html%23ledger");
      await see("#door-name", "Moonbell Duration Ledger");
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await see(".learn-goal", "duration budgets");
      await see("#reward", "Wind-up courier crest");
      await go("field-note-116.html");
      await hit('[data-step="2"]');
      assert.equal(
        await p.locator('[data-step="2"]').getAttribute("aria-pressed"),
        "true",
      );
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
          "-vf",
          "setpts=2*PTS",
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "geta.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px · gate, denied start, keyboard/touch primitive steps, natural termination, separate bell, rain defeat and camp retry, resumed option, early interruption, two-lantern shield, three matched controller runs, variable-duration backup, persistent reward, native simulator parity, both town stamps and field diagram.",
      );
    }
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    await p.goto(new URL("geta.html#ledger", base).href);
    assert.ok(await p.locator("#strategy").isVisible());
    for (const s of ["commit", "switch", "reader"]) {
      await p.locator("#strategy").selectOption(s);
      await p.locator("[data-do=race]").click();
    }
    await p.locator("[data-do=nominate]").click();
    await p.locator("[data-do=duration]").click();
    assert.match(
      await p.locator("#message").textContent(),
      /first three dungeon bells/,
    );
    assert.equal(await p.locator("#reward").count(), 0);
    await ctx.close();
    console.log(
      "PASS an expert-door visitor can run the ledger; the full crest requires three real floor clears.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
