const { chromium } = require("playwright");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1160, height: 840 },
        film = capture && !phone;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-kamen-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(13000);
      p.on("pageerror", (e) => errors.push(String(e)));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (x) => p.goto(new URL(x, base).href),
        see = (x, t) => p.locator(x).filter({ hasText: t }).first().waitFor();
      const hit = async (sel) => {
        const n = p.locator(sel).first();
        if (phone) await n.tap();
        else {
          await n.focus();
          await p.keyboard.press("Enter");
        }
        if (film) await p.waitForTimeout(310);
      };
      const act = (x) => hit('[data-act="' + x + '"]');
      const snap = async (key, target) => {
        await p.locator(target).scrollIntoViewIfNeeded();
        if (film) await p.waitForTimeout(720);
        if (capture)
          await p.screenshot({
            path: path.join(
              __dirname,
              "mask-exchange-" + (phone ? "phone-" : "") + key + ".jpg",
            ),
            quality: 85,
          });
      };
      const street = "walk.html#at/kamen.html%23exchange",
        route = phone ? "route-07" : "route-08";
      if (phone) {
        await go("school.html#unit/" + route);
        await hit(
          '#unit-route-07 a[href*="kamen.html?study=route-07#exchange"]',
        );
      } else {
        await go(street);
        await see("#door-name", "Kitsune Mask Exchange");
        await see("#door-lesson", "requeue");
        await hit("#door-enter");
      }
      await see("h1", "Kitsune Mask Exchange");
      await see(".learn-goal", "outbid worker");
      await p.locator(".shop img").evaluate((x) => x.decode());
      assert.equal(
        await p.locator("#unit").getAttribute("href"),
        "school.html#unit/" + route,
      );
      await snap("arrival", ".shop");
      await hit(".go");
      await act("bid1");
      await see("#feedback", "fewer points");
      await see("#bell", "0 bids");
      await act("bid0");
      await see("#turn", "Koko");
      await act("bid0");
      await see("#feedback", "Michi drops");
      await see("#board", "8.25");
      await snap("bid", "#board");
      await p.reload();
      await see("#turn", "Michi");
      await see("#bell", "2 bids");
      await act("bid1");
      await see("#result", "17 crew points in 3");
      await see("#pouch", "Fox fan");
      await act("echo");
      await act("bid1");
      await see("#feedback", "tie");
      await act("bid0");
      await act("finish");
      await see("#result", "bids 1 and 4");
      await snap("echo", "#result");
      await act("quarter");
      await act("bid0");
      await act("finish");
      await see("#result", "2 crew points in 7");
      await see("#pouch", "Echo bell");
      await act("moon");
      await act("bid1");
      await act("finish");
      await see("#result", "15 crew points in 3");
      await hit("#result summary");
      await see("#result table", "19");
      assert.equal(await p.locator("#result tbody tr").count(), 6);
      await act("switch");
      await act("bid1");
      await act("finish");
      await see("#result", "19 crew points in 5");
      await act("judgeB");
      await see("#feedback", "deadline");
      await act("judgeA");
      await see("#pouch", "Moon seal");
      await snap("seal", "#result");
      await p.reload();
      await see("#pouch", "Moon seal");
      await p.selectOption("#stage", "free");
      await p.selectOption("#order", "5");
      await p.selectOption("#increment", "4");
      await see("#queue", "Pip → Koko → Michi");
      await act("bid2");
      await act("finish");
      await see("#result", "crew points");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      const download = p.waitForEvent("download");
      await hit("a[download]");
      assert.deepEqual(
        fs.readFileSync(await (await download).path()),
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/mask-exchange.mjs"),
        ),
      );
      await hit("#unit");
      await p.waitForURL("**/school.html#unit/" + route);
      await go(street);
      await see("#door-name", "Kitsune Mask Exchange");
      assert.equal(
        await p.evaluate(() =>
          TownTrail.collect(
            JSON.parse(document.getElementById("trail-quests").textContent),
          )
            .find((x) => x.url === "kamen.html#exchange")
            .done(),
        ),
        true,
      );
      await go("mikoshi.html");
      await hit('footer a[href="kamen.html#exchange"]');
      await hit('footer a[href="field-note-131.html"]');
      await see("h1", "gave back");
      await p.locator("town-flow").waitFor();
      assert.deepEqual(errors, []);
      const video = p.video();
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
          path.join(__dirname, "mask-exchange.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        "entrance and return, arithmetic, wrong bids, displacement, cycle, rewards, reloading, both tradeoffs, free play, download, field letter and town passport.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
