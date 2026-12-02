const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const b = await chromium.launch(),
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "moonclock-play-"));
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 840 },
        film = capture && !phone;
      const c = await b.newContext({
        viewport: size,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await c.newPage();
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (url) => p.goto(new URL(url, base).href);
      const has = (sel, str) =>
        p.locator(sel).filter({ hasText: str }).first().waitFor();
      const hit = async (selector) => {
        const el = p.locator(selector).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
        if (film) await p.waitForTimeout(185);
      };
      const btn = (a, v) =>
        hit(
          `[data-post="${a}"]` + (v === undefined ? "" : `[data-value="${v}"]`),
        );
      const select = (a, v) =>
        p.locator(`[data-post-select="${a}"]`).selectOption(String(v));
      const snap = async (n, sel) => {
        await p.locator(sel).first().scrollIntoViewIfNeeded();
        if (film) await p.waitForTimeout(500);
        if (capture)
          await p.screenshot({
            path: path.join(
              __dirname,
              "moonclock-" + (phone ? "phone-" : "") + n + ".jpg",
            ),
            quality: 84,
          });
      };
      const badge = () =>
        p.evaluate(() => localStorage.getItem("miko-moonclock-v1/watch"));
      if (phone) {
        await go("school.html#unit/route-07");
        await hit(
          '#unit-route-07 a[href*="midway.html?study=route-07#moonclock"]',
        );
      } else {
        await go("walk.html#at/midway.html%23moonclock");
        await has("#door-name", "Moonclock");
        await hit("#door-enter");
      }
      const unit = phone ? "route-07" : "route-11";
      await has(".learn-goal", "waiting load generator");
      await has("#post-title", "Take the night");
      for (const sel of [
        ".brief-nav a",
        ".moon-post footer a[href^='school.html']",
      ])
        assert.equal(
          await p.locator(sel).first().getAttribute("href"),
          "school.html#unit/" + unit,
        );
      for (const action of [
        "ring",
        "ring",
        "ring",
        "hold",
        "hold",
        "ring",
        "ring",
      ])
        await btn(action);
      await btn("file");
      await has("#post-status", "Missing arrivals: 4");
      await has("#post-status", "Tickets on quiet beats: 1");
      await btn("reset");
      for (const action of ["ring", "hold", "ring", "ring", "hold"])
        await btn(action);
      await p.reload();
      await has(".post-clock", "Beat 6");
      await has(".post-queue", "✉ 4");
      await snap("platform", ".post-scene");
      await btn("ring");
      await btn("ring");
      await btn("file");
      await btn("pin", "7");
      await has("#post-status", "Find beat eight");
      await btn("ticket", "bell/8");
      await has(".post-flow", "14");
      await has(".post-flow", "15");
      await btn("pin", "1");
      await has("#post-status", "including time");
      await btn("pin", "7");
      await btn("pin", "7");
      await has("#post-status", "receipt is pinned");
      await p.reload();
      await has("#post-game", "7 beats");
      await btn("ticket", "reply/8");
      await has(".post-slip", "issued no ticket");
      await snap("clocks", ".post-board");
      await btn("pin", "7");
      await has("#post-status", "Was a request");
      await btn("pin", "absent");
      await has("#post-game", "Coordinated omission");
      await btn("purpose", "bell");
      await has("#post-status", "previous keeper");
      await btn("purpose", "reply");
      await btn("measure");
      assert.deepEqual(
        await p.locator(".post-tally>strong").allTextContents(),
        ["7 beats", "1 beat"],
      );
      await hit(".post-tally details summary");
      assert.equal(
        await p
          .locator(".post-tally")
          .first()
          .locator('li[aria-current="true"]')
          .textContent(),
        "7",
      );
      await btn("award");
      await has("#post-status", "exceeds three");
      await select("rest", 2);
      await btn("award");
      await has("#post-status", "rest longer");
      await select("rest", 4);
      await btn("measure");
      await btn("award");
      await has("#post-status", "neighbor");
      assert.equal(await badge(), null);
      await select("rest", 5);
      await btn("measure");
      await select("rest", 4);
      await snap("repair", ".post-tallies");
      await btn("award");
      await has("#post-title", "clockmaker");
      assert.equal(await badge(), "true");
      await select("interval", 3);
      await select("rest", 0);
      await has("#post-game", "2 beats after each delivery");
      await p.reload();
      assert.equal(
        await p.locator('[data-post-select="interval"]').inputValue(),
        "3",
      );
      assert.deepEqual(
        await p.locator(".post-tally>strong").allTextContents(),
        ["1 beat", "1 beat"],
      );
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await hit(".post-how summary");
      await has(".post-how", "oldest waiting request");
      await btn("replay");
      await has("#post-title", "Take the night");
      assert.equal(await badge(), "true");
      await hit('.moon-post footer a[href="#midway"]');
      await hit('a.garden-ticket[href="#moonclock"]');
      await hit('.moon-post footer a[href="field-note-128.html"]');
      await has("h1", "clock that missed");
      await hit('town-flow [data-step="2"]');
      await has(".flow-detail", "Six beats");
      await go("walk.html#at/midway.html%23moonclock");
      await has("#door-name", "Moonclock");
      assert.ok(
        await p.evaluate(() =>
          TownTrail.collect(
            JSON.parse(document.querySelector("#trail-quests").textContent),
          )
            .find((e) => e.url === "midway.html#moonclock")
            .done(),
        ),
      );
      await hit("#door-enter");
      await has("#post-title", "Take the night");
      await hit('a[href^="walk.html#at/"]');
      await has("#door-name", "Moonclock");
      assert.deepEqual(errors, []);
      if (capture && !phone) {
        const r = await c.newPage();
        const pattern = "**/moonclock.mjs";
        await r.route(pattern, (route) => route.abort());
        await r.goto(
          new URL("midway.html?study=route-07#moonclock", base).href,
        );
        await r.locator("#retry-post").waitFor();
        await r.unroute(pattern);
        await r.locator("#retry-post").click();
        await r.locator(".moon-post").waitFor();
        assert.equal(new URL(r.url()).searchParams.get("study"), "route-07");
        await r.close();
      }
      const video = p.video();
      await c.close();
      if (film)
        execFileSync("ffmpeg", [
          "-y",
          "-v",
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
          path.join(__dirname, "moonclock.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px " +
          (phone ? "touch" : "keyboard") +
          " · street or course entry, missed guest and replay, saved tickets, both clocks, missing sample, p90 boundary, adjustable schedules, watch, field diagram and street return.",
      );
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
