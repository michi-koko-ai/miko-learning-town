const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  path = require("node:path"),
  os = require("node:os"),
  fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { plans } = require("./harbor-engine.cjs"),
  briefs = require("../src/school/briefs.json");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
const results = {
  bell: "17:00",
  satchel: "supported by T3",
  seal: "delivered to Blue Pier",
  baton: "returns seat 12",
  pi: "new pier’s observation",
  claude: "one print matched",
  codex: "retained result once",
  receipt: "one confirmed receipt",
};
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live,
        size = phone
          ? { width: 375, height: 812 }
          : { width: 1150, height: 750 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "harbor-examples-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const page = await ctx.newPage(),
        errors = [];
      page.setDefaultTimeout(12000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const hit = (s) =>
        phone ? page.locator(s).first().tap() : page.locator(s).first().click();
      for (const [id, observed] of Object.entries(results)) {
        const url = "harbor.html#sail/" + id,
          brief = briefs[url];
        await page.goto(new URL(url, base).href);
        await page
          .locator(".lesson-purpose .learn-goal strong")
          .filter({ hasText: brief.goal })
          .waitFor();
        await page
          .locator(".lesson-purpose")
          .getByText(brief.transfer, { exact: false })
          .first()
          .waitFor();
        const example = page.locator(".lesson-purpose details").first();
        if (!(await example.evaluate((d) => d.open)))
          await example.locator("summary").click();
        await example.getByText(brief.example, { exact: true }).waitFor();
        if (
          (film && ["bell", "pi", "claude", "codex"].includes(id)) ||
          (!live && phone && id === "pi")
        ) {
          await example.evaluate((el) =>
            el.scrollIntoView({ block: "center" }),
          );
          if (id === "pi")
            await page.screenshot({
              path: path.join(
                __dirname,
                "harbor-examples-" + (phone ? "phone" : "desktop") + ".png",
              ),
            });
          if (film) await page.waitForTimeout(1650);
        }
        if (id === "codex" || id === "receipt") {
          await hit("#launch");
          await page.locator(".radio-line.blocked").first().waitFor();
          const ix = id === "codex" ? 0 : 1;
          await hit("#replace-step");
          await hit('[data-remove="' + ix + '"]');
          await hit('[data-tool="' + plans[id][ix] + '"]');
        } else
          for (const op of plans[id]) await hit('[data-tool="' + op + '"]');
        await hit("#launch");
        await page.locator("#run-outcome .win").waitFor();
        await page
          .locator(".radio-line")
          .filter({ hasText: observed })
          .first()
          .waitFor();
        if (film && ["pi", "codex"].includes(id)) {
          await page.locator("#run-outcome").scrollIntoViewIfNeeded();
          await page.waitForTimeout(1200);
        }
      }
      assert.deepEqual(errors, []);
      const video = page.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "harbor-examples.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop") +
          " · eight harbor examples visible in their rooms and played to their promised outcomes, including both repaired programs.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
