const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-tenbin-")),
    film = capture && !phone;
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
  const q = (selector) => page.locator(selector),
    go = (url) => page.goto(new URL(url, base).href);
  const press = async (locator) =>
    phone ? locator.tap() : locator.press("Enter");
  const see = (selector, t) =>
    q(selector).filter({ hasText: t }).first().waitFor();
  const shot = async (name) => {
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          "tenbin-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 83,
      });
    if (film) await page.waitForTimeout(2500);
  };
  const auto = async (n) => {
    for (let i = 0; i < n; i++) await press(q("#auto"));
  };
  try {
    await go("");
    await see("#learn-title", "What is an AI agent");
    await press(q("#turn-start"));
    await press(q("#cutaway summary"));
    const tool = q("#wire-tool"),
      save = q("#wire-save");
    await see("#wire-trace", "follows the ferry clue");
    await tool.uncheck();
    await see("#wire-trace", "no clue");
    await save.uncheck();
    await see("#wire-trace", "no saved ticket");
    await tool.check();
    await see("#wire-trace", "harness runs register");
    await see("#wire-trace", "no saved ticket");
    await save.check();
    await q("#cutaway").scrollIntoViewIfNeeded();
    await shot("cutaway");
    await press(q("#cutaway a"));
    await see("h1", "pocket curriculum");
    assert.deepEqual(
      await q(".tier").evaluateAll((els) => els.map((x) => x.id)),
      ["beginner", "intermediate", "advanced", "expert"],
    );
    assert.equal(await q(".units li").count(), 13);
    if (!phone) {
      const stops = await q(".units li > p:first-of-type a").evaluateAll(
        (links) => links.map((a) => a.href),
      );
      assert.equal(stops.length, 13);
      const lesson = await ctx.newPage();
      for (const [index, link] of stops.entries()) {
        const unit = "route-" + String(index + 1).padStart(2, "0");
        assert.equal(new URL(link).searchParams.get("study"), unit);
        const response = await lesson.goto(link);
        assert.equal(response.status(), 200);
        const back = lesson.locator(
          '.lesson-purpose a[href="school.html#unit/' + unit + '"]',
        );
        await back.first().waitFor({ state: "attached" });
      }
      await lesson.close();
    }
    await press(q("#beginner summary").first());
    assert.ok(
      (
        await q("#beginner details[open] a").first().getAttribute("href")
      ).startsWith("https://"),
    );
    await q("#beginner").scrollIntoViewIfNeeded();
    await shot("study");
    await press(q('a[href="tenbin.html?study=route-11#kitchens"]'));
    await see(".cover", "You’ll learn");
    await page.locator(".cover img").evaluate((im) => im.decode());
    await q(".cover").scrollIntoViewIfNeeded();
    await shot("kitchens");
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-11",
    );
    await press(q(".go"));
    await auto(4);
    await see("#result-title", "bell 4 · 6");
    await press(q("#advance"));
    await see("#clock", "Bell 1");
    assert.equal(await q(".bun").count(), 3);
    await press(q("#rewind"));
    assert.equal(await q(".bun").count(), 4);
    await press(q("#result button"));
    assert.equal(await q("#rule").inputValue(), "private");
    await auto(4);
    await see("#result-title", "bell 2 · 2");
    await press(q("#next"));
    await auto(1);
    await see("#ticket", "Ticket 2");
    await see("#slip", "Koko");
    await q(".dispatch").scrollIntoViewIfNeeded();
    await shot("dispatch");
    assert.ok(
      (await q("#picks button").first().innerText()).includes("0 tickets"),
    );
    await auto(4);
    await see("#result-title", "bell 3 · 3");
    await press(q("#result button"));
    await auto(1);
    assert.ok(
      (await q("#picks button").first().innerText()).includes("1 ticket"),
    );
    await auto(4);
    await see("#result-title", "bell 2 · 2");
    await press(q("#next"));
    await q("#rule").selectOption("shared");
    await press(q("#picks button").first());
    await auto(3);
    await see("#receipt", "Recheck");
    assert.ok(await q("#next").isHidden());
    await press(q("#again"));
    await q("#rule").selectOption("work");
    await press(
      page.getByRole("button", {
        name: "Send ticket 1 to Apricot",
        exact: true,
      }),
    );
    await auto(3);
    await see("#result-title", "bell 7 · 13");
    await q("#result").scrollIntoViewIfNeeded();
    await shot("boss");
    await press(q("#next"));
    await page.reload();
    await see("#level", "evening");
    await q("#rule").selectOption("work");
    await press(q("#picks button").filter({ hasText: "Mint" }));
    await auto(3);
    await see("#reward", "Brass kitchen bell earned");
    await press(q("#next"));
    await q("#costs").fill("0,2");
    await press(q("#workshop button"));
    await see("#form-error", "whole ticket sizes");
    await q("#costs").fill("2, 1, 7, 4");
    await q("#seed").fill("83");
    await press(q("#workshop button"));
    await q("#rule").selectOption("work");
    await auto(4);
    const download = page.waitForEvent("download");
    await press(q("#result a"));
    const file = path.join(temp, "festival.json");
    await (await download).saveAs(file);
    const rec = JSON.parse(fs.readFileSync(file, "utf8"));
    assert.deepEqual(
      rec.shift.jobs.map((j) => j.cost),
      [2, 1, 7, 4],
    );
    const response = await ctx.request.get(
      new URL("examples/tenbin.mjs", base).href,
    );
    assert.equal(response.status(), 200);
    const cli = path.join(temp, "tenbin.mjs");
    fs.writeFileSync(cli, await response.body());
    const actual = JSON.parse(
      execFileSync(process.execPath, [cli, "--replay", file], {
        encoding: "utf8",
      }),
    );
    assert.deepEqual(actual, rec.result);
    await page.reload();
    await see("#level", "My festival");
    await see("#reward", "earned");
    await go("walk.html#at/tenbin.html%23kitchens");
    await see("#door-name", "Tenbin Bell Kitchens");
    await press(q("#door-enter"));
    await see(".lesson-purpose", "queue information");
    const back = page.getByRole("link", {
      name: "Back to my street",
      exact: true,
    });
    await press(back);
    await see("#door-name", "Tenbin Bell Kitchens");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      size.width,
      "town arrival, four wiring combinations, 13-unit pocket map, two courtyard policies, private/shared couriers, service bells, failed boss, both successful seatings, persistent reward, custom export with downloaded Node replay, course and street return.",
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
      "28",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path.join(__dirname, "tenbin.mp4"),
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
