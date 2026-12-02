const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [game, room, course, start] of [
      ["asagao", "nursery", "route-07", "Plant"],
      ["hoshipost", "office", "route-04", "peek"],
    ]) {
      const slow = await browser.newPage();
      let release;
      const hold = new Promise((resolve) => {
        release = resolve;
      });
      await slow.route("**/" + game + ".mjs*", async (route) => {
        await hold;
        await route.continue();
      });
      try {
        const url = game + ".html?study=" + course + "#" + room;
        await slow.goto(new URL(url, base).href, { waitUntil: "commit" });
        await slow.locator(".learn-goal").waitFor();
        assert.equal(await slow.locator("#task").textContent(), "");
        assert.equal(
          await slow.locator("#unit").getAttribute("href"),
          "school.html#unit/" + course,
        );
        release();
        await slow.locator("#task").filter({ hasText: start }).waitFor();
        console.log(
          "PASS",
          game,
          "return ticket matches the requested course before the game module loads.",
        );
      } finally {
        release();
        await slow.close();
      }
    }
    for (const phone of [false, true]) {
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1160, height: 840 };
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-asagao-"));
      const film = capture && !phone;
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const page = await ctx.newPage(),
        errors = [];
      page.setDefaultTimeout(13000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (p) => page.goto(new URL(p, base).href);
      const see = (s, t) =>
        page.locator(s).filter({ hasText: t }).first().waitFor();
      const hit = async (sel) => {
        const node = page.locator(sel).first();
        if (phone) await node.tap();
        else {
          await node.focus();
          await page.keyboard.press("Enter");
        }
        if (film) await page.waitForTimeout(260);
      };
      const move = (m, v) =>
        hit('[data-move="' + m + '"]' + (v ? '[data-value="' + v + '"]' : ""));
      const snap = async (slug, target) => {
        await page.locator(target).scrollIntoViewIfNeeded();
        if (film) await page.waitForTimeout(650);
        if (capture)
          await page.screenshot({
            path: path.join(
              __dirname,
              "asagao-" + (phone ? "phone-" : "") + slug + ".jpg",
            ),
            quality: 85,
          });
      };
      const stored = (suffix) =>
        page.evaluate(
          (k) => localStorage.getItem("miko-asagao-v1/" + k),
          suffix,
        );
      const street = "walk.html#at/asagao.html%23nursery",
        route = phone ? "route-07" : "route-05";
      if (phone) {
        await go("school.html#unit/" + route);
        await hit(
          '#unit-route-07 a[href*="asagao.html?study=route-07#nursery"]',
        );
      } else {
        await go(street);
        await see("#door-name", "Asagao");
        await see("#door-lesson", "retain");
        await hit("#door-enter");
      }
      await see(".learn-goal", "Predict which notes");
      assert.equal(
        await page.locator("#unit").getAttribute("href"),
        "school.html#unit/" + route,
      );
      await page.locator(".spread img").evaluate((img) => img.decode());
      await snap("nursery", ".spread");
      await move("plant");
      await move("skip");
      await move("shake");
      await see("#task", "faded");
      await see("#record", "5.0%");
      await move("rewind");
      await move("recall");
      await page.reload();
      await see("#record", "36.8%");
      await move("shake");
      await move("west");
      await see("#message", "day zero");
      await move("open");
      await see("#message", "East awning");
      await move("west");
      await see("#message", "newer signed");
      await see("#record", "East awning, behind");
      await see("#record", "West awning");
      await move("east");
      await see("#lab-title", "mirror");
      assert.equal(await stored("courier"), "true");
      await move("predict", "reverse");
      await see("#result", "Inspect the four");
      await move("predict", "same");
      await see("#result", "prediction matches");
      assert.equal(await stored("mirror"), null);
      const age = page.locator("#age");
      if (phone) {
        await age.scrollIntoViewIfNeeded();
        const box = await age.boundingBox();
        await page.touchscreen.tap(
          box.x + 8 + (box.width - 16) / 3,
          box.y + box.height / 2,
        );
      } else {
        await age.focus();
        await page.keyboard.press("Home");
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("ArrowRight");
      }
      assert.equal(await age.inputValue(), "2");
      await see("#beds", "51.3%");
      await see("#beds", "30.1%");
      await move("predict", "neither");
      await see("#result", "Inspect");
      await move("predict", "reverse");
      await see("#result", "Mirror Blossom earned");
      assert.equal(await stored("mirror"), "true");
      await snap("twins", "#beds");
      const mothX = async () =>
        (await page.locator(".traveller").boundingBox()).x;
      const atGate = await mothX();
      await move("moth-night");
      assert.ok((await mothX()) > atGate + 15);
      await move("moth-night");
      await page.reload();
      await see("#flight", "Night 2");
      await move("moth-night");
      await see("#moth-path [aria-current]", "Market");
      await see("#flight", "already empty");
      await move("moth-judge", "both");
      await see("#moth-news", "second night");
      assert.equal(await stored("moth"), null);
      await move("moth-judge", "final-only");
      await see("#moth-news", "Moon Moth Seal");
      assert.equal(await stored("moth"), "true");
      await snap("moth", "#moth");
      await hit(".reading summary");
      await see(".flow", "reset its age");
      await hit(".reading:nth-last-of-type(1) summary");
      const download = page.waitForEvent("download");
      await hit("a[download]");
      assert.deepEqual(
        fs.readFileSync(await (await download).path()),
        fs.readFileSync(path.join(__dirname, "../dist/examples/asagao.py")),
      );
      const native = await (
        await page.request.get(new URL("asagao-runs.json", base).href)
      ).json();
      assert.deepEqual(
        native,
        JSON.parse(
          fs.readFileSync(path.join(__dirname, "../dist/asagao-runs.json")),
        ),
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await move("replant");
      await see("#task", "Plant");
      assert.equal(await stored("mirror"), "true");
      await hit("#unit");
      await page.waitForURL("**/school.html#unit/" + route);
      await go(street);
      await see("#door-name", "Asagao");
      assert.equal(
        await page.evaluate(() =>
          TownTrail.collect(
            JSON.parse(document.getElementById("trail-quests").textContent),
          )
            .find((e) => e.url === "asagao.html#nursery")
            .done(),
        ),
        true,
      );
      await go("dream.html");
      await hit('a[href="asagao.html#nursery"]');
      await hit('footer a[href="field-note-130.html"]');
      await see("h1", "wrong awning");
      await page.locator("town-flow").waitFor();
      assert.deepEqual(errors, []);
      const video = page.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-y",
          "-loglevel",
          "error",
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
          path.join(__dirname, "asagao.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        "nursery entrance, wilt and recovery, amendment, fixed-draw comparison, three moth nights, all rewards, saved progress, field letter, download and unit return.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
