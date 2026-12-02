const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const phone = width < 500,
        viewport = { width, height: phone ? 812 : 820 },
        film = capture && width === 1120;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-pocket-"));
      const ctx = await browser.newContext({
        viewport,
        hasTouch: phone,
        isMobile: phone,
        ...(film ? { recordVideo: { dir, size: viewport } } : {}),
      });
      try {
        const p = await ctx.newPage(),
          video = p.video(),
          errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        await p.route("**/pocket-map.css", (r) => r.abort("failed"));
        const enter = async (locator) => {
          if (phone) await locator.tap();
          else await locator.press("Enter");
        };
        await p.goto(base);
        await enter(p.locator("#breakfast-start"));
        await p.locator("#teach").waitFor();
        if (film) await p.waitForTimeout(1200);
        await enter(p.getByRole("link", { name: "Course map", exact: true }));
        const opening = p.locator(".opening");
        await opening.waitFor();
        const measure = () =>
          p.evaluate(() => ({
            viewport: innerWidth,
            document: document.documentElement.scrollWidth,
            hero: document.querySelector(".opening img").getBoundingClientRect()
              .right,
            layout: getComputedStyle(document.querySelector(".opening"))
              .display,
          }));
        const first = await measure();
        assert.equal(first.layout, "grid");
        assert.ok(
          first.document <= first.viewport + 1 &&
            first.hero <= first.viewport + 1,
          JSON.stringify(first),
        );
        assert.equal(await p.locator(".units>li").count(), 13);
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(
              __dirname,
              "pocket-opening-" + (phone ? "phone" : "desktop") + ".jpg",
            ),
            quality: 82,
          });
        if (film) await p.waitForTimeout(2200);
        await enter(p.locator('.study-sequence a[href="#expert"]'));
        await p.locator("#expert .course-task").waitFor();
        const last = await measure();
        assert.ok(last.document <= last.viewport + 1);
        assert.match(p.url(), /#expert$/);
        assert.deepEqual(errors, []);
        if (film) {
          await p.waitForTimeout(1800);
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
            "26",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path.join(__dirname, "pocket-opening.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "town → bakery → pocket guide → expert; responsive course and illustration with external course CSS unavailable.",
        );
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
