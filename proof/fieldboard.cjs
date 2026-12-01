const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process"),
  { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 812 },
        film = capture && !phone,
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-fieldboard-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(15000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      await p.goto(base);
      await p
        .locator("#learn-title")
        .filter({ hasText: "What is an AI agent?" })
        .waitFor();
      await p.waitForLoadState("networkidle");
      const start = await p.evaluate(() => {
        const imgs = [...document.querySelectorAll(".field-cards img")];
        const res = performance.getEntriesByType("resource");
        return {
          sources: imgs.map((i) => i.getAttribute("src")),
          links: imgs.map((i) => i.closest("a").getAttribute("href")),
          nextY: imgs[0].getBoundingClientRect().y,
          cta: document.querySelector("#bench-start").getBoundingClientRect()
            .bottom,
          bytes: res
            .filter((r) => imgs.some((i) => i.src === r.name))
            .reduce((n, r) => n + r.encodedBodySize, 0),
        };
      });
      assert.equal(start.links.length, 15);
      assert.equal(new Set(start.sources).size, 15);
      assert.ok(start.cta < size.height);
      assert.ok(start.nextY > size.height);
      const full = start.sources.reduce(
        (n, s) =>
          n +
          fs.statSync(
            path.join(__dirname, "../dist", s.replace("fieldboard/", "")),
          ).size,
        0,
      );
      const small = start.sources.reduce(
        (n, s) => n + fs.statSync(path.join(__dirname, "../dist", s)).size,
        0,
      );
      assert.ok(small < full / 10);
      assert.ok(start.bytes <= small);
      const shot = async (name) => {
        if (!capture) return;
        await p.screenshot({
          path: path.join(
            __dirname,
            "fieldboard-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
        if (film) await p.waitForTimeout(1400);
      };
      await shot("arrival");
      const board = p.locator(".field-cards");
      await board.locator("img").first().scrollIntoViewIfNeeded();
      for (let i = 0; i < 15; i++) {
        const img = board.locator("img").nth(i);
        await img.scrollIntoViewIfNeeded();
        await img.evaluate(async (el) => {
          await el.decode();
          if (el.naturalWidth !== 384 || el.getBoundingClientRect().width < 1)
            throw Error("thumbnail did not render");
        });
      }
      await board
        .locator("img")
        .first()
        .evaluate((el) => el.closest(".fieldboard").scrollIntoView());
      await shot("cards");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      for (let i = 0; i < 15; i++) {
        const link = p.locator(".field-cards a").nth(i);
        const target = await link.evaluate((el) => el.href);
        const choose = async () => {
          if (phone) await link.tap();
          else {
            await link.focus();
            await p.keyboard.press("Enter");
          }
        };
        await Promise.all([p.waitForURL(target), choose()]);
        if (start.links[i].startsWith("#at/")) {
          await p.locator("#door-enter").waitFor();
          const expected = decodeURIComponent(start.links[i].slice(4));
          await p.waitForFunction((key) => {
            const button = document.querySelector("#door-enter");
            const door = new URL(button.href),
              box = button.getBoundingClientRect();
            return (
              door.pathname.split("/").pop() + door.hash === key &&
              document.activeElement === button &&
              box.top >= 0 &&
              box.bottom <= innerHeight
            );
          }, expected);
          if (i === 0) {
            await shot("door");
            const length = await p.evaluate(() => history.length);
            await choose();
            assert.equal(await p.evaluate(() => history.length), length);
            assert.equal(
              await p.evaluate(() => document.activeElement.id),
              "door-enter",
            );
            await p.locator("#door-enter").click();
            await p
              .locator(".lesson-purpose")
              .filter({ hasText: "Learning goal" })
              .waitFor();
          }
        } else {
          assert.ok(await p.title());
        }
        await p.goto(new URL("walk.html", base).href);
        await p.locator(".field-cards").waitFor();
      }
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
          "26",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "fieldboard.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        "all 15 illustrations decoded, all 15 links worked, first lesson visible; full artwork",
        full,
        "thumbnail set",
        small,
        "initial observed encoded bytes",
        start.bytes,
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
