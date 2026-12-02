const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "orchard-cart-"));
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = capture && !phone,
        size = phone
          ? { width: 375, height: 812 }
          : { width: 1180, height: 850 };
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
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
        if (film) await p.waitForTimeout(240);
      };
      const play = (op, a, b) =>
        hit(
          '[data-cart="' +
            op +
            '"]' +
            (a !== undefined ? '[data-a="' + a + '"]' : "") +
            (b !== undefined ? '[data-b="' + b + '"]' : ""),
        );
      const snap = async (name, q) => {
        await p.locator(q).first().scrollIntoViewIfNeeded();
        if (film) await p.waitForTimeout(450);
        if (capture)
          await p.screenshot({
            path: path.join(__dirname, "cart-crew-" + name + ".jpg"),
            quality: 83,
          });
      };
      const street = "walk.html#at/orchard.html%23carts";
      if (phone) {
        await go("school.html#unit/route-13");
        await hit(
          '#unit-route-13 a[href*="orchard.html?study=route-13#carts"]',
        );
      } else {
        await go(street);
        await has("#door-name", "Twin-Bell");
        await hit("#door-enter");
      }
      await has(".learn-goal", "contribution");
      await has(".cart-festival h1", "Twin-Bell Cart Pull");
      await has("#cart-mission", "You’ll learn");
      await p.locator("#cart-scene").evaluate(async (el) => {
        const src = getComputedStyle(el).backgroundImage.slice(5, -2);
        const im = new Image();
        im.src = src;
        await im.decode();
      });
      await snap(phone ? "phone-yard" : "yard", "#cart-scene");
      const badge = () =>
        p.evaluate(() =>
          JSON.parse(localStorage.getItem("miko-orchard-v1/badge/carts")),
        );
      assert.equal(await badge(), null);
      await play("ring");
      await has("#cart-say", "earned 0 bells");
      const first = phone ? ["moon", "plum"] : ["plum", "moon"],
        credit = phone ? 6 : 4;
      await play("place", "Michi", first[0]);
      await play("select", "Koko");
      await play("place", "Koko", first[1]);
      await play("ring");
      await has("#cart-slips .actual", "10 bells");
      await play("try", "Koko", "rest");
      await play("predict", 10);
      await has("#cart-say", "Subtract the replay");
      await p.reload();
      await has("#cart-slips", "Rewind Koko");
      await play("predict", credit);
      await has("#cart-judge", "Plum pin earned");
      await play("next");
      await play("place", "Michi", "moon");
      await play("select", "Koko");
      await play("place", "Koko", "moon");
      await play("ring");
      await play("try", "Koko", "rest");
      assert.equal(await p.locator('[data-cart="predict"]').count(), 0);
      await play("select", "Michi");
      await play("try", "Michi", "rest");
      await play("predict", 12);
      await has("#cart-say", "each cat");
      await play("predict", 24);
      await has("#cart-judge", "24");
      await play("next");
      await has("#cart-mission", "echo tanuki");
      await play("place", "Michi", "plum");
      await play("select", "Koko");
      await play("place", "Koko", "plum");
      await play("ring");
      await play("try", "Koko", "rest");
      await play("try", "Koko", "moon");
      await has(".ribbon-bag", "10");
      await snap(phone ? "phone-bag" : "bag", "#cart-bag");
      await play("predict", 6);
      await has("#cart-say", "four ribbons");
      await play("predict", 8);
      await play("predict", -2);
      await play("swap");
      assert.equal(await p.locator(".ribbon-bag .r-moon").count(), 1);
      await p.reload();
      await play("predict", 7);
      assert.equal(await badge(), null);
      await play("predict", -1);
      assert.equal(await badge(), true);
      await play("next");
      await has(".cart-train", "Teach Koko");
      await has("#cart-average", "7.00");
      await play("train");
      await has("#cart-average", "7.23");
      await p.reload();
      await has("#cart-average", "Update 1 of 8");
      for (let i = 1; i < 8; i++) await play("train");
      await has("#cart-average", "9.29");
      assert.equal(await p.locator('[data-cart="train"]').isDisabled(), true);
      await hit(".cart-train summary");
      await has(".cart-train details", "12.99");
      await snap(phone ? "phone-trainer" : "trainer", ".cart-train");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await play("restart-training");
      await has("#cart-average", "7.00");
      await play("reset");
      await has("#cart-mission", "Two small carts");
      assert.equal(await badge(), true);
      await hit(".cart-how summary");
      await has(".cart-how", "10 − 6 = 4");
      await hit('.cart-festival footer a[href^="school.html"]');
      await p.waitForURL(
        phone ? "**/school.html#unit/route-13" : "**/school.html#unit/route-08",
      );
      await go(street);
      await has("#door-name", "Twin-Bell");
      const passport = await p.evaluate(() =>
        TownTrail.collect(
          JSON.parse(document.getElementById("trail-quests").textContent),
        )
          .find((e) => e.url === "orchard.html#carts")
          .done(),
      );
      assert.equal(passport, true);
      await hit("#door-enter");
      await has(".cart-festival h1", "Twin-Bell");
      await hit('a[href^="walk.html#at/"]');
      await has("#door-name", "Twin-Bell");
      await go("orchard.html#grove");
      await hit('.routes a[href="#carts"]');
      await has("#cart-mission", "Two small carts");
      await hit('.cart-festival footer a[href="field-note-126.html"]');
      await has("h1", "moved the moon");
      await has(".flow-detail", "Michi");
      assert.deepEqual(errors, []);
      if (!phone && capture) {
        // A failed optional module must leave the original street ticket intact on retry.
        const interrupted = await ctx.newPage();
        const route = "**/cart-festival.mjs";
        await interrupted.route(route, (r) => r.abort());
        await interrupted.goto(
          new URL("orchard.html?street=orchard.html%23carts#carts", base).href,
        );
        await interrupted.locator("#retry-carts").waitFor();
        await interrupted.unroute(route);
        await interrupted.locator("#retry-carts").click();
        await interrupted.locator("#cart-scene").waitFor();
        const url = new URL(interrupted.url());
        assert.equal(url.hash, "#carts");
        assert.equal(url.searchParams.get("street"), "orchard.html#carts");
        await interrupted.close();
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
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-crf",
          "24",
          "-movflags",
          "+faststart",
          path.join(__dirname, "cart-crew.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "1180px keyboard") +
          " town/unit entry, wrong answers, separate cat replays, two policy bags, saved pins, eight real updates, passport on replay, return street, source letter and no first-party errors.",
      );
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
