const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone,
    temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-kogin-"));
  const ctx = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir: temp, size } } : {}),
  });
  const page = await ctx.newPage(),
    video = page.video(),
    errors = [];
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const q = (s) => page.locator(s),
    go = (u) => page.goto(new URL(u, base).href),
    press = async (l) => (phone ? l.tap() : l.press("Enter")),
    tap = (id) => press(q("#" + id));
  const see = (s, t) => q(s).filter({ hasText: t }).first().waitFor();
  const tile = (i) => q('[data-tile="' + i + '"]'),
    bits = () =>
      q("#board button").evaluateAll((els) =>
        els.map((e) => (e.classList.contains("ink") ? "1" : "0")).join(""),
      );
  const frame = async (name, sel) => {
    if (sel) await q(sel).scrollIntoViewIfNeeded();
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          "kogin-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 83,
      });
    if (film) await page.waitForTimeout(2300);
  };
  try {
    await go("");
    await see("#learn-title", "What is an AI agent");
    await press(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    await see("h1", "pocket curriculum");
    const unit = q("#intermediate .units li").filter({
      hasText: "Can a summary tell you",
    });
    await press(unit.locator("summary"));
    await press(unit.locator('a[href*="kogin.html"]'));
    await see(".cover", "You’ll learn");
    await q(".cover img").evaluate((im) => im.decode());
    await frame("shop", ".cover");
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-05",
    );
    await press(q(".go"));
    await see("#title", "torn bridge");
    await tap("hint");
    await see("#feedback", "row 1, column 1");
    if (!phone) {
      await tile(0).focus();
      await page.keyboard.press("ArrowRight");
      assert.ok(await tile(1).evaluate((el) => el === document.activeElement));
    }
    await press(tile(0));
    await see("#vote", "14 for linen");
    await see("#meter", "-5.625");
    await press(tile(15));
    await see("#meter", "-7.5");
    await press(q("#after button").filter({ hasText: "Rain" }));
    await see("#feedback", "one Bridge");
    await tap("file");
    await frame("repair", ".benches");
    await tap("next");
    await tap("pull");
    assert.equal(await bits(), "0110");
    await tap("pull");
    assert.equal(await bits(), "1001");
    await press(tile(0));
    await tap("settle");
    await see("#finish", "unwritten ribbon");
    await frame("ribbon", ".benches");
    await tap("rewind");
    await press(tile(1));
    await tap("settle");
    await see("#finish", "stored ribbon");
    await tap("next");
    for (const [i, o] of ["K17", "K21", "K31"].entries()) {
      await see("#title", o);
      for (let j = 0; j < 4 && (await q("#shuttle").count()); j++)
        await tap("shuttle");
      await tap(i === 1 ? "known" : "unknown");
      await see("#feedback", "Compare every row");
      await tap(i === 1 ? "unknown" : "known");
      await tap("lookup");
      await see("#receipt", o);
      if (i === 1) {
        await see("#feedback", "No stored pattern");
        await press(q("#distances summary"));
        assert.deepEqual(await q("#distances-list li").allTextContents(), [
          "Bridge · 4 differing stitches",
          "River · 4 differing stitches",
          "Rain · 4 differing stitches",
        ]);
        assert.ok(
          (await q("#receipt").boundingBox()).y <
            (await q("#glaze-sesame").boundingBox()).y,
        );
        await frame("moth", ".benches");
      }
      if (i === 2) {
        await see("#moves", "revision 2");
        await see("#receipt", "revision 3");
      }
      await tap("glaze-" + (i === 0 ? "ginger" : i === 1 ? "plum" : "yuzu"));
      await see("#feedback", "press holds");
      await tap("glaze-" + ["plum", "sesame", "ginger"][i]);
      await see("#feedback", "Receipt");
      if (!i) {
        await page.reload();
        await see("#title", "K21");
      } else await tap("next");
    }
    await see("#title", "My quilt frame");
    await see("#reward", "Indigo moth charm earned");
    await press(q("#moves summary"));
    await q("#tears").selectOption("3");
    await tap("audit");
    await see("#audit-score", "1560 original, 54 other stored, 66 unwritten");
    await frame("trial", "#moves details");
    await tap("copy-0");
    await press(tile(0));
    const custom = await bits();
    await tap("store-crest");
    await see("#book", "My crest");
    await page.reload();
    assert.equal(await bits(), custom);
    await see("#book", "My crest");
    await press(tile(3));
    const cue = await bits();
    await q("#schedule").selectOption("parallel");
    await tap("run");
    for (let i = 0; i < 100 && (await q("#advance").count()); i++)
      await tap("advance");
    const save = q("#finish a[download]");
    await save.waitFor();
    const downloaded = page.waitForEvent("download");
    await press(save);
    const file = path.join(temp, "quilt.json");
    await (await downloaded).saveAs(file);
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    assert.equal(data.cue, cue);
    assert.equal(data.mode, "parallel");
    assert.equal(data.patterns.at(-1), custom);
    const response = await ctx.request.get(
      new URL("examples/kogin.mjs", base).href,
    );
    assert.equal(response.status(), 200);
    const cli = path.join(temp, "kogin.mjs");
    fs.writeFileSync(cli, await response.body());
    assert.deepEqual(
      JSON.parse(
        execFileSync(process.execPath, [cli, "--replay", file], {
          encoding: "utf8",
        }),
      ),
      data.result,
    );
    await go("walk.html#at/kogin.html%23shop");
    await see("#door-name", "Kogin Star Quilt");
    await press(q("#door-enter"));
    await see(".lesson-purpose", "damaged cue");
    const back = page.getByRole("link", {
      name: "Back to my street",
      exact: true,
    });
    await press(back);
    await see("#door-name", "Kogin");
    await go("school.html#unit/route-13");
    await press(q('#unit-route-13 a[href*="kogin.html?study=route-13#shop"]'));
    await see("[data-study-return]", "Search and optimization");
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-13",
    );
    await go("field-note-153.html");
    await see("h1", "quilt with no recipe");
    await see("main", "1,680");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      size.width,
      "town → pocket curriculum → loom; hand repair, signed votes, ribbon cycle and both basins, all three checked orders, wrong-label recovery, refreshed game and fourth crest, 1,680-case trial, independent downloaded replay, street and both study units.",
    );
  } finally {
    await ctx.close();
  }
  if (film)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      await video.path(),
      "-c:v",
      "libx264",
      "-crf",
      "27",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path.join(__dirname, "kogin.mp4"),
    ]);
}
(async () => {
  const browser = await chromium.launch();
  try {
    await play(browser, false);
    await play(browser, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
