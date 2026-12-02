const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process"),
  { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "recipe-rail-"));
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = capture && !phone,
        size = phone
          ? { width: 375, height: 812 }
          : { width: 1160, height: 840 };
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: temp, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (route) => p.goto(new URL(route, base).href);
      const has = (q, t) =>
        p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = async (q) => {
        const el = p.locator(q).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
        if (film) await p.waitForTimeout(210);
      };
      const play = (a, v) =>
        hit(
          '[data-recipe="' +
            a +
            '"]' +
            (v === undefined ? "" : '[data-value="' + v + '"]'),
        );
      const snap = async (name, q) => {
        await p.locator(q).first().scrollIntoViewIfNeeded();
        if (film) await p.waitForTimeout(450);
        if (capture)
          await p.screenshot({
            path: path.join(__dirname, "recipe-shelf-" + name + ".jpg"),
            quality: 82,
          });
      };
      const badge = () =>
        p.evaluate(() =>
          JSON.parse(localStorage.getItem("miko-cafe-v1/badge/shelf")),
        );
      const street = "walk.html#at/cafe.html%23shelf";
      if (phone) {
        await go("school.html#unit/route-11");
        await hit('#unit-route-11 a[href*="cafe.html?study=route-11#shelf"]');
      } else {
        await go(street);
        await has("#door-name", "Two-Clip");
        await hit("#door-enter");
      }
      await has(".learn-goal", "cached tool result");
      await has("h1", "Two-Clip");
      const checkCourse = async (unit) => {
        for (const link of [
          ".lesson-purpose .brief-nav a",
          '.recipe-counter footer a[href^="school.html"]',
        ])
          assert.equal(
            await p.locator(link).first().getAttribute("href"),
            "school.html#unit/" + unit,
          );
      };
      await checkCourse(phone ? "route-11" : "route-05");
      await p.locator("img[src*=recipe-shelf]").evaluate((im) => im.decode());
      await snap(phone ? "phone-counter" : "counter", ".recipe-welcome");
      await play("shelf");
      await has("#shelf-news", "shelf is empty");
      await play("ledger");
      await has(".recipe-card", "2 scoops");
      await play("shelf");
      await has("#shelf-game", "Plum · 2");
      await play("shelf");
      await has("#shelf-news", "guest needs edition 2");
      await play("ledger");
      await play("clear");
      assert.equal(await p.locator(".recipe-card.vacant").count(), 2);
      await p.reload();
      await play("ledger");
      await play("portion", "2");
      await has("#shelf-news", "older edition");
      await play("portion", "4");
      await play("next");
      assert.equal(await badge(), null);
      for (let i = 0; i < 8; i++) await play("order", "clip");
      await play("stamp");
      await has("#shelf-news", "8 ledger reads");
      await play("replay");
      for (let i = 0; i < 4; i++) await play("order", "pass");
      await snap(phone ? "phone-rail" : "rail", ".brass-rail");
      await p.reload();
      await has("#shelf-game", "Guest 11 of 14");
      for (let i = 0; i < 4; i++) await play("order", "clip");
      await play("stamp");
      await play("next");
      await has("#shelf-goal", "Dusk");
      await play("race", "frequency");
      await play("race", "lru");
      await play("race", "aging");
      assert.deepEqual(
        await p
          .locator("#shelf-game tbody tr td:first-of-type")
          .allTextContents(),
        ["4", "18", "6"],
      );
      const range = p.locator("#receipt-step");
      await range.focus();
      await p.keyboard.press("ArrowRight");
      await p.keyboard.press("ArrowRight");
      await has("#guest-detail", "Guest 19");
      await has("#guest-detail", "Koi took");
      await has("#guest-detail", "2 and 1");
      await snap(phone ? "phone-trace" : "trace", ".shelf-trace");
      await play("best", "frequency");
      await has("#shelf-news", "Compare ledger reads");
      await play("best", "lru");
      assert.equal(await p.locator('[data-recipe="explain"]').count(), 0);
      await play("race", "lru");
      const guest19 = async () => {
        await range.focus();
        await p.keyboard.press("ArrowRight");
        await p.keyboard.press("ArrowRight");
        await has("#guest-detail", "Guest 19");
      };
      await play("pin");
      await has("#shelf-news", "Find guest 19");
      await guest19();
      await play("pin");
      await has("#shelf-news", "Use the lifetime and fading");
      await play("race", "frequency");
      await guest19();
      await play("pin");
      await play("pin");
      await has("#shelf-news", "already pinned");
      await p.reload();
      await has(".shelf-receipts", "did not beat Plum at 8");
      await play("race", "aging");
      await guest19();
      await play("pin");
      await has(".shelf-receipts", "2 and 1");
      assert.equal(await p.locator(".shelf-receipts li").count(), 2);
      await play("explain", "clips");
      await has("#shelf-news", "yesterday");
      assert.equal(await badge(), null);
      await play("explain", "aging");
      assert.equal(await badge(), true);
      await play("next");
      await has("#shelf-goal", "Brass Recipe Clip");
      await play("clear-queue");
      for (const j of ["P", "T", "P", "Y"]) await play("append", j);
      await has(".shelf-lab", "minimum · 3 ledger reads");
      await p.reload();
      assert.equal(await p.locator(".shelf-lab .order-chip").count(), 4);
      await play("set-queue", "season");
      assert.equal(
        await p.locator('[data-recipe="append"]:enabled').count(),
        0,
      );
      assert.deepEqual(
        await p
          .locator(".shelf-lab tbody tr td:first-of-type")
          .allTextContents(),
        ["4", "18", "6"],
      );
      await hit(".shelf-flow summary");
      await has(".shelf-flow", "model proposes");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await hit('.recipe-counter footer a[href="#kitchen"]');
      await has('.cafe-doors a[href="#shelf"]', "Clip earned");
      await hit('.cafe-doors a[href="#shelf"]');
      await play("restart");
      await has("#shelf-goal", "Morning ledger");
      assert.equal(await badge(), true);
      await hit('.recipe-counter footer a[href^="school.html"]');
      await p.waitForURL(
        phone ? "**/school.html#unit/route-11" : "**/school.html#unit/route-05",
      );
      await go(street);
      await has("#door-name", "Two-Clip");
      assert.ok(
        await p.evaluate(() =>
          TownTrail.collect(
            JSON.parse(document.getElementById("trail-quests").textContent),
          )
            .find((e) => e.url === "cafe.html#shelf")
            .done(),
        ),
      );
      await hit("#door-enter");
      await has("h1", "Two-Clip");
      await hit('a[href^="walk.html#at/"]');
      await has("#door-name", "Two-Clip");
      await go("cafe.html?study=route-05#shelf");
      await has("h1", "Two-Clip");
      await checkCourse("route-05");
      await go("cafe.html?study=route-02#shelf");
      await has("h1", "Two-Clip");
      assert.equal(
        await p
          .locator('.recipe-counter footer a[href^="school.html"]')
          .getAttribute("href"),
        "school.html#unit/route-02",
      );
      await checkCourse("route-02");
      await hit('.recipe-counter footer a[href="field-note-127.html"]');
      await has("h1", "crane that wanted");
      await has(".flow-detail", "Koi");
      assert.deepEqual(errors, []);
      if (capture && !phone) {
        const retry = await ctx.newPage(),
          pattern = "**/recipe-counter.mjs";
        await retry.route(pattern, (r) => r.abort());
        await retry.goto(new URL("cafe.html?study=route-05#shelf", base).href);
        await retry.locator("#retry-shelf").waitFor();
        await retry.unroute(pattern);
        await retry.locator("#retry-shelf").click();
        await retry.locator(".recipe-counter").waitFor();
        assert.equal(
          new URL(retry.url()).searchParams.get("study"),
          "route-05",
        );
        await retry.close();
      }
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-v",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-c:v",
          "libx264",
          "-an",
          "-crf",
          "24",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "recipe-shelf.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "1160px keyboard") +
          " street/course entry, stale recipe, empty clips after restart, parade retry, three policies, per-guest receipt, custom queue, saved charm, replay and return to street.",
      );
    }
  } finally {
    await browser.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
