const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 860 };
  const film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "bell-counter-"));
  const context = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const page = await context.newPage(),
    errors = [];
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (ref) => page.goto(new URL(ref, base).href);
  const see = (sel, t) =>
    page.locator(sel).filter({ hasText: t }).first().waitFor();
  const tap = async (locator) => {
    if (phone) await locator.tap();
    else {
      await locator.focus();
      await page.keyboard.press("Enter");
    }
  };
  const cmd = async (id) =>
    tap(page.locator('[data-cmd="' + id + '"]:visible').last());
  const linger = async (ms) => {
    if (film) await page.waitForTimeout(ms);
  };
  const shot = async (name, locator) => {
    if (locator) await page.locator(locator).scrollIntoViewIfNeeded();
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          "suzune-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 81,
      });
    await linger(2100);
  };
  const street = "walk.html#at/suzune.html%23counter";
  if (phone) {
    await go("school.html#unit/route-07");
    await tap(
      page.locator(
        '#unit-route-07 a[href*="suzune.html?study=route-07#counter"]',
      ),
    );
  } else {
    await go(street);
    await see("#door-name", "Suzune Bell Counter");
    await tap(page.locator("#door-enter"));
  }
  await page.locator("#mission").waitFor();
  await see(".learn-goal", "Calibrate".toLowerCase());
  await page.evaluate(() => {
    scrollTo(0, 0);
    return document.fonts.ready;
  });
  assert.ok(
    await page
      .locator(".scene img")
      .evaluate((im) => im.complete && im.naturalWidth > 700),
  );
  await shot("arrival");
  assert.equal(
    await page.locator("[data-study-return]").getAttribute("href"),
    "school.html#unit/" + (phone ? "route-07" : "route-06"),
  );
  await tap(page.locator("#start"));
  assert.equal(new URL(page.url()).hash, "#counter");
  assert.equal(await page.locator("[data-cmd=night]").isDisabled(), true);
  await cmd("ring");
  await see("#feedback", "Plum scores 73");
  if (phone) await cmd("mark-0");
  else
    await page.locator(".bell-token").dragTo(page.locator("[data-cmd=mark-0]"));
  await cmd("ring");
  await cmd("ask");
  await see("#feedback", "One shelf");
  await cmd("send");
  await cmd("file");
  await cmd("mark-0");
  await cmd("ring");
  await see("#feedback", "Moon scores 45");
  await cmd("mark-1");
  await linger(900);
  await page.reload();
  assert.equal(
    await page.locator("[data-cmd=mark-1]").getAttribute("aria-pressed"),
    "true",
  );
  const sibling = await context.newPage();
  await sibling.goto(page.url());
  await sibling.locator("[data-cmd=mark-2]").click();
  await page.waitForFunction(
    () =>
      document
        .querySelector("[data-cmd=mark-2]")
        .getAttribute("aria-pressed") === "true",
  );
  await cmd("mark-2");
  await sibling.waitForFunction(
    () =>
      document
        .querySelector("[data-cmd=mark-2]")
        .getAttribute("aria-pressed") === "false",
  );
  await sibling.close();
  await shot("bells", ".shelves");
  await cmd("ring");
  await cmd("send");
  await see("#feedback", "Two shelves");
  await cmd("ask");
  await linger(900);
  await cmd("hand-0");
  await see("#feedback", "Read the emblem");
  await cmd("hand-1");
  await shot("receipt", "#board .receipt");
  await cmd("file");
  await cmd("mark-1");
  await cmd("ring");
  await see("#feedback", "below 45");
  await cmd("mark-1");
  await cmd("ring");
  await cmd("clerk");
  await linger(900);
  await cmd("file");
  await see(".reward", "Plum bell");
  await cmd("ribbon");
  await cmd("pin-7");
  await cmd("tie");
  await see("#feedback", "Count from one");
  for (const [rank, cutoff] of [
    [8, 45],
    [9, 35],
    [10, 0],
  ]) {
    await cmd("pin-" + rank);
    await linger(900);
    await cmd("tie");
    if (rank === 8) {
      await cmd("cut-55");
      await see("#feedback", "Subtract");
      await shot("rack", ".rack");
    }
    await cmd("cut-" + cutoff);
  }
  await see(".reward", "Silver measuring ribbon");
  for (let i = 0; i < 10; i++) await cmd("draw-" + i);
  await see(".drawer .receipt", "Covered 8 of 10");
  await cmd("draw-2");
  await see(".drawer .receipt", "recalibrated cutoff 50");
  await shot("envelopes", ".drawer");
  await cmd("night");
  await see("#board .rule", "8 of 10");
  await cmd("Day");
  await cmd("inspect");
  await see("#feedback", "Day covers five of five");
  await cmd("Night");
  await linger(900);
  await cmd("inspect");
  await cmd("row-4");
  await see("#feedback", "manual review");
  await cmd("row-3");
  await see("#feedback", "Wave alone");
  await shot("night", ".ledger");
  await cmd("target-90");
  await cmd("offer");
  await see("#feedback", "spare hook");
  await cmd("target-95");
  await linger(900);
  await cmd("offer");
  await cmd("every-solo");
  await see("#feedback", "All three shelves");
  await cmd("every-ask");
  await linger(900);
  await see(".reward", "Moon keeper");
  await shot("seal", "#next");
  await page.reload();
  await see(".reward", "Moon keeper");
  await cmd("target-70");
  await see("#board .rule", "5 of 10");
  await cmd("target-80");
  await see("#board .rule", "8 of 10");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await page
    .getByText("Research and runnable example", { exact: true })
    .click();
  const pending = page.waitForEvent("download");
  await page
    .getByRole("link", { name: "Download the score experiment" })
    .click();
  const download = await pending;
  assert.deepEqual(
    fs.readFileSync(await download.path()),
    fs.readFileSync(path.join(__dirname, "../dist/examples/suzune.mjs")),
  );
  if (!phone)
    await page.route("**/suzune-reader.json", (route) => route.abort(), {
      times: 1,
    });
  await page.locator("[data-open-reader]").click();
  if (!phone)
    await page.getByRole("button", { name: "Reopen the ticket tray" }).click();
  await page.locator("#digit-grid i").first().waitFor();
  const model = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../dist/suzune-reader.json"), "utf8"),
  );
  for (const [i, sample] of model.samples.entries()) {
    await page.locator("#digit-choice").selectOption(String(i));
    const slider = page.locator("#shutter");
    await slider.focus();
    await page.keyboard.press("Home");
    for (const [j, w] of [0, 2, 4, 6].entries()) {
      if (j) await page.keyboard.press("ArrowRight");
      assert.equal(await slider.inputValue(), String(w));
      assert.deepEqual(
        await page
          .locator("#digit-scores [data-score]")
          .evaluateAll((xs) => xs.map((x) => Number(x.dataset.score))),
        sample.scores[j],
      );
      assert.equal(await page.locator("#digit-grid .paper").count(), 8 * w);
      await see("#reader-result", model.totals[j].covered + " of 229 covered");
      if (i === 1 && (w === 0 || w === 4))
        await shot("reader-" + w, ".ink-bench");
    }
  }
  const readerFile = page.waitForEvent("download");
  await page
    .getByRole("link", { name: "Download the Python experiment" })
    .click();
  assert.deepEqual(
    fs.readFileSync(await (await readerFile).path()),
    fs.readFileSync(path.join(__dirname, "../dist/examples/suzune_reader.py")),
  );
  await go(street);
  await see("#door-name", "Suzune Bell Counter");
  assert.equal(
    await page.evaluate(() =>
      TownTrail.collect(
        JSON.parse(document.getElementById("trail-quests").textContent),
      )
        .find((e) => e.url === "suzune.html#counter")
        .done(),
    ),
    true,
  );
  await go("field-note-134.html");
  await see("h1", "bell between");
  assert.equal(await page.locator("town-flow svg [role=button]").count(), 4);
  await go("umbrella.html#stand");
  await tap(page.getByRole("link", { name: "Walk to Suzune Bell Counter" }));
  await see("#door-name", "Suzune");
  assert.deepEqual(errors, []);
  const video = film && page.video();
  await context.close();
  if (film)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      await video.path(),
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "27",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path.join(__dirname, "suzune.mp4"),
    ]);
  console.log(
    "PASS",
    size.width,
    "street/course entry, all three policies, equality boundary, nine-ticket calibration, three finite ranks, ten hidden-ticket experiments, night error, help queue, all charms, reload, two runnable files, twelve trained-reader score comparisons and town return",
  );
}
(async () => {
  const b = await chromium.launch();
  try {
    await play(b, false);
    await play(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
