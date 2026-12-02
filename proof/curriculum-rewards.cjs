const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
const syllabus = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../src/school/path.json")),
);
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const viewport = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        film = capture && !phone,
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "curriculum-rewards-"));
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href),
        see = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const tap = async (s) => {
        const b = p.locator(s).first();
        if (phone) await b.tap();
        else {
          await b.focus();
          await p.keyboard.press("Enter");
        }
      };
      const snap = async (n) => {
        if (!capture) return;
        await p.locator("#continue-study").scrollIntoViewIfNeeded();
        await p.screenshot({
          path: path.join(
            __dirname,
            "curriculum-reward-" + (phone ? "phone-" : "") + n + ".jpg",
          ),
          quality: 83,
        });
        if (film) await p.waitForTimeout(2200);
      };
      const complete02 = async () => {
        await tap('[data-option="0"]');
        await tap("#next-round");
        for (let i = 0; i < 4; i++) await tap('[data-piece="' + i + '"]');
        await tap("#check");
        await tap("#next-round");
      };
      const complete01 = async () => {
        for (const correct of [1, 2, 0]) {
          await tap('[data-option="' + correct + '"]');
          await tap("#next-round");
        }
      };
      await go("walk.html?lesson=compass");
      await see("#compass-title", "Script or scout?");
      await tap("#compass-enter");
      await complete02();
      await see("#continue-study", "The missing ferry bell");
      await snap("ferry");
      await tap("#continue-study");
      await see("#dialog-title", "The missing ferry bell");
      assert.equal(
        new URL(p.url()).searchParams.get("street"),
        "index.html#play/q01",
      );
      await complete01();
      await see("#continue-study", "Bell Bakery");
      await snap("bakery");
      await tap("#continue-study");
      await see(".learn-goal", "");
      assert.ok(p.url().includes("playhouse.html?"));
      assert.equal(new URL(p.url()).hash, "#bakery");
      assert.equal(new URL(p.url()).searchParams.get("study"), "route-01");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Bell Bakery");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await go("index.html#play/q02");
      await complete02();
      assert.equal(await p.locator("#continue-study").count(), 0);
      await p.getByRole("button", { name: "Play next quest" }).waitFor();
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
          "-vf",
          "setpts=2*PTS",
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "curriculum-rewards.mp4"),
        ]);
      console.log(
        "PASS " +
          viewport.width +
          "px · fresh compass, two real quest rewards in order, named bakery handoff, correct street return and independent island quest progression.",
      );
    }
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    let count = 0;
    for (const unit of syllabus.units) {
      await p.goto(new URL("index.html?study=" + unit.id + "#map", base).href);
      await p.waitForFunction(
        () => typeof window.SchoolBrief?.courseStep === "function",
      );
      const routes = await p.evaluate(
        (stops) => stops.map((s) => window.SchoolBrief.courseStep(s.url)),
        unit.stops,
      );
      for (let i = 0; i < routes.length; i++) {
        const value = routes[i],
          next = unit.stops[i + 1];
        if (next) {
          const u = new URL(value.href, base);
          assert.equal(u.pathname.split("/").pop() + u.hash, next.url);
          assert.equal(u.searchParams.get("study"), unit.id);
          assert.equal(u.searchParams.has("street"), false);
        } else {
          assert.ok(value.review);
          assert.equal(value.href, "school.html#unit/" + unit.id);
        }
        count++;
      }
    }
    await p.goto(new URL("index.html?study=toString#map", base).href);
    assert.equal(
      await p.evaluate(() =>
        window.SchoolBrief.courseStep("index.html#play/q01"),
      ),
      null,
    );
    await ctx.close();
    console.log(
      "PASS " +
        count +
        " canonical handoffs across all 13 units, including unit-end reviews and unrelated request values.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
