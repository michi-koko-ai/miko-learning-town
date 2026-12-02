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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "compass-trail-")),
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
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href),
        see = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const hit = async (s) => {
        const b = p.locator(s).first();
        if (phone) await b.tap();
        else {
          await b.focus();
          await p.keyboard.press("Enter");
        }
      };
      const shot = async (n, s) => {
        if (!capture) return;
        await p.locator(s).first().scrollIntoViewIfNeeded();
        await p.screenshot({
          path: path.join(
            __dirname,
            "study-compass-" + (phone ? "phone-" : "") + n + ".jpg",
          ),
          quality: 83,
        });
        if (film) await p.waitForTimeout(1450);
      };
      await go("walk.html");
      await hit("#road-guide");
      await see("#compass-title", "Script or scout?");
      await see(".compass-progress", "0 / 18");
      await p.getByText("Show me a worked example", { exact: true }).click();
      await see("#study-compass", "worked example");
      await shot("first", "#study-compass");
      assert.equal(
        new URL(
          await p.locator("#compass-enter").getAttribute("href"),
          base,
        ).searchParams.get("study"),
        "route-01",
      );
      await hit("#compass-enter");
      await p.locator('[data-option="1"]').waitFor();
      await hit('[data-option="1"]');
      await see("#feedback", "Try again");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#compass-title", "Script or scout?");
      await see(".compass-progress", "0 / 18");
      await hit("#compass-enter");
      await hit('[data-option="0"]');
      await hit("#next-round");
      for (const i of [0, 1, 2, 3]) await hit('[data-piece="' + i + '"]');
      await hit("#check");
      await see("#feedback", "✓");
      await shot("scout", "#dialog-body");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#compass-title", "The missing ferry bell");
      await see(".compass-progress", "1 / 18");
      await see(".compass-earned", "Script or scout?");
      await shot("stamp", "#study-compass");
      await hit('[data-compass="travel"]');
      await see("#door-name", "The missing ferry bell");
      await p.reload();
      await see("#compass-title", "The missing ferry bell");
      await see("#door-name", "The missing ferry bell");
      await hit('[data-stage="2"]');
      await see(".compass-progress", "Advanced");
      await see("#study-compass", "Multi-agent orchestration");
      assert.equal(
        new URL(
          await p.locator("#compass-enter").getAttribute("href"),
          base,
        ).searchParams.get("study"),
        "route-08",
      );
      await shot("crew", "#study-compass");
      await hit('[data-stage="3"]');
      await see(".compass-progress", "Expert");
      await see("#study-compass", "Serving and observability");
      await hit('[data-compass="close"]');
      assert.ok(!(await p.locator("#study-compass").isVisible()));
      assert.equal(
        await p.locator("#road-guide").getAttribute("aria-expanded"),
        "false",
      );
      await go("school.html#roadmap");
      await p.locator("#roadmap details summary").nth(1).click();
      await p.locator('#roadmap a[href*="rank=1"]').click();
      await see(".compass-progress", "Intermediate");
      await see("#study-compass", "Harness engineer");
      await hit("#study-compass .compass-flow summary");
      await see(".compass-flow", "↗");
      await shot("reading", "#study-compass");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await go("field-note-117.html");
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
          path.join(__dirname, "study-compass.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px · real first quest, wrong answer without stamp, correct order and saved stamp, return to same street, next syllabus door, reload, rank switching, roadmap entry, source link and field diagram.",
      );
    }
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    let called = 0;
    await p.route("**/compass-roadbook.json*", (r) =>
      ++called === 1
        ? r.fulfill({ status: 503, body: "offline" })
        : r.continue(),
    );
    await p.goto(new URL("walk.html?lesson=compass", base).href);
    await p
      .getByText("The study path could not load.", { exact: false })
      .waitFor();
    await p.locator("#road-guide").click();
    await p
      .locator("#compass-title")
      .filter({ hasText: "Script or scout?" })
      .waitFor();
    await p.goto(new URL("walk.html?lesson=bun-run", base).href);
    await p.locator("#bun-map-act").click();
    await p.locator("#bun-slip").filter({ hasText: "B01" }).waitFor();
    await p.locator("#road-guide").click();
    await p.locator("#compass-title").waitFor();
    assert.ok(!(await p.locator("#bun-errand").isVisible()));
    await p.goto(new URL("walk.html?lesson=bun-run", base).href);
    await p.locator("#bun-slip").filter({ hasText: "B01" }).waitFor();
    await ctx.close();
    console.log(
      "PASS recoverable roadbook download reopens without losing the street.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
