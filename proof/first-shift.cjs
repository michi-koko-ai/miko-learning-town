const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const course = require("../src/school/path.json");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 800 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(
                  path.join(os.tmpdir(), "miko-first-shift-"),
                ),
                size: { width: 1120, height: 800 },
              },
            }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.url() + " " + r.status());
      });
      const hit = (selector) =>
        phone ? p.locator(selector).tap() : p.locator(selector).click();
      const move = (action) => hit('[data-shift="' + action + '"]');
      const see = (selector, text) =>
        p.locator(selector).filter({ hasText: text }).first().waitFor();
      async function snap(name) {
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        if (!live)
          await p.screenshot({
            path: path.join(
              __dirname,
              "first-shift-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
        if (film) await p.waitForTimeout(1200);
      }
      const progress = async (action) => {
        await move(action);
        if (film) await p.waitForTimeout(370);
      };
      await p.goto(base);
      await see("#street-name", "Bakery Lane");
      await see("#first-shift-start", "Play my first shift");
      assert.ok(
        (await p.locator("#street-frame").boundingBox()).y + 80 <
          p.viewportSize().height,
      );
      await snap("town");
      if (phone) await hit("#first-shift-start");
      else {
        await p.locator("#first-shift-start").focus();
        await p.keyboard.press("Enter");
      }
      await see("#shift-title", "What can a model do");
      await snap("model");
      for (const [index, portion, keeper, other] of [
        [0, "three", "bookshop", "ferry"],
        [1, "five", "ferry", "bookshop"],
      ]) {
        await progress("write");
        await see(".shift-receipt", "Lantern Park · Noon");
        await progress("counter");
        await move("two");
        await see(".shift-message", "guest");
        await progress(portion);
        await see(".shift-receipt", index ? "5 rice balls" : "3 rice balls");
        await progress("missing");
        await move("guess");
        await see(".shift-message", "no current observation");
        await progress("propose");
        await move("all");
        await see(".shift-message", "blocked");
        await progress("allow");
        await see(".shift-receipt", keeper);
        if (!index) await snap("tool");
        await progress("checkpoint");
        if (!index) {
          if (phone) await hit("#first-shift form button");
          else await p.keyboard.press("Escape");
          await p.waitForURL((url) => !url.searchParams.has("lesson"));
          await p.locator("#first-shift").waitFor({ state: "hidden" });
          await see("#first-shift-start", "Continue my first shift");
          await hit("#first-shift-start");
        }
        await p.reload();
        await see("#shift-title", "Who keeps the search running");
        await move("forget");
        await see(".shift-message", "empty ticket");
        await progress("resume");
        await see(".shift-receipt", keeper);
        await move(other);
        await see(".shift-message", "no matching box");
        if (!index) await snap("runtime");
        await progress(keeper);
        await move("again");
        await see(".shift-message", "goal is met");
        await progress("stop");
        await move("promise");
        await see(".shift-message", "scan records a handoff");
        await progress("desk");
        await see("#shift-title", "badge earned");
        await see(".shift-receipt", index + 1 + " of 2");
        if (!index) {
          await snap("badge");
          await progress("replay");
        }
      }
      await hit('#shift-stage a[href="field-note-91.html"]');
      await see("h1", "One picnic, three jobs");
      await p.goto(new URL("school.html#roadmap", base).href);
      assert.equal(await p.locator("#roadmap details").count(), 4);
      assert.equal(await p.locator("#roadmap .stage-syllabus a").count(), 13);
      for (const [i, tier] of course.tiers.entries()) {
        const chapter = p.locator("#roadmap details").nth(i);
        if (!(await chapter.evaluate((el) => el.open)))
          await chapter.locator("summary").click();
        const units = course.units.filter((u) => u.tier === i);
        assert.deepEqual(
          await chapter.locator(".stage-syllabus small").allTextContents(),
          units.map((u) => u.question),
        );
        assert.ok((await chapter.locator('a[href^="https:"]').count()) >= 2);
      }
      await snap("syllabus");
      await hit('#roadmap a[href="#unit/route-12"]');
      await see("#unit-route-12", "Coding-agent");
      await p.goto(new URL("school.html#resume", base).href);
      await see("#question", "What is an AI agent");
      await p.goto(new URL("walk.html?lesson=first-shift", base).href);
      await see("#shift-title", "badge earned");
      await hit('#shift-stage a[href="noren.html#stall"]');
      await see("h1", "Noren Lunchbox Carousel");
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
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "first-shift.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop keyboard") +
          " · town entrance, model sign, fixed packing counts, two different clues, permission check, close and resume, real browser reload, wrong lookups, stopping rule and parcel transfer, both badges, 13 syllabus questions, sources and next lesson.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
