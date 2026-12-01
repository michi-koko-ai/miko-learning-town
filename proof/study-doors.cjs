const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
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
          : { width: 1140, height: 820 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "miko-doors-")),
                size: { width: 1140, height: 820 },
              },
            }
          : {}),
      });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
      });
      const hit = (locator) => (phone ? locator.tap() : locator.click());
      const snap = async (name) => {
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        if (!live)
          await page.screenshot({
            path: path.join(
              __dirname,
              "study-doors-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
        if (film) await page.waitForTimeout(1100);
      };
      await page.goto(
        new URL("walk.html#at/harbor.html%23sail%2Fpi", base).href,
      );
      const preview = page.locator("#door-lesson details"),
        unitLink = preview.locator("a");
      await hit(preview.locator("summary"));
      await page.locator("#door-lesson").scrollIntoViewIfNeeded();
      assert.equal(
        await unitLink.getAttribute("href"),
        "school.html#unit/route-04",
      );
      await snap("harbor");
      await hit(unitLink);
      await page.locator("#unit-route-04[open]").waitFor();
      const optional = course.units.reduce((n, u) => n + u.electives.length, 0);
      assert.equal(await page.locator(".unit-electives a").count(), optional);
      assert.equal(await page.locator(".unit-electives li b").count(), optional);
      const extra = page.locator("#unit-route-04 .unit-electives");
      await hit(extra.locator("summary"));
      const game = extra.locator(
        'a[href="harbor.html?study=route-04#sail/pi"]',
      );
      await game.scrollIntoViewIfNeeded();
      await snap("electives");
      await hit(game);
      await page
        .locator(
          '.lesson-purpose .brief-nav a[href="school.html#unit/route-04"]',
        )
        .waitFor();
      await page.locator(".lesson-purpose").scrollIntoViewIfNeeded();
      await snap("game");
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
          path.join(__dirname, "study-doors.mp4"),
        ]);
      assert.deepEqual(errors, []);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop") +
          " · Pi harbor door, worked example, harness unit, optional game and the same unit on return.",
      );
    }
    const page = await browser.newPage();
    await page.goto(new URL("walk.html", base).href);
    const count = await page.evaluate(async () => {
      const data = window.SchoolGuides,
        keys = Object.keys(data.lessons);
      for (const key of keys) {
        const hash = "#at/" + encodeURIComponent(key);
        if (location.hash !== hash) {
          const changed = new Promise((resolve) =>
            window.addEventListener("hashchange", resolve, { once: true }),
          );
          location.hash = hash;
          await changed;
        }
        const el = document.querySelector("#door-lesson"),
          details = el.querySelector("details");
        if (el.dataset.lesson !== key || !details)
          throw Error("Wrong door for " + key);
        details.open = true;
        const expected = data.lessons[key],
          route = data.routes[data.units[key]];
        for (const t of [
          expected.example,
          expected.transfer || data.pages[key.split("#")[0]].transfer,
          route.question,
        ])
          if (!details.innerText.includes(t))
            throw Error("Missing door evidence for " + key);
        if (
          details.querySelector("a").getAttribute("href") !==
          "school.html#unit/" + data.units[key]
        )
          throw Error("Wrong unit for " + key);
      }
      return keys.length;
    });
    assert.equal(count, Object.keys(require("../src/school/briefs.json")).length);
    await page.goto(new URL("school.html#path", base).href);
    for (const u of course.units) {
      const links = await page
        .locator("#unit-" + u.id + " .unit-electives a")
        .evaluateAll((els) => els.map((el) => el.getAttribute("href")));
      assert.deepEqual(
        links,
        u.electives.map((url) => url.replace("#", "?study=" + u.id + "#")),
      );
    }
    console.log(
      "PASS " +
        count +
        " physical door arrivals, examples, real-world uses and exact unit questions. Verified every elective link across the curriculum.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
