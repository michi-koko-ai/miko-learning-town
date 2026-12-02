const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process"),
  { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const b = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 },
        film = capture && width === 1120;
      const ctx = await b.newContext({
        viewport,
        reducedMotion: "reduce",
        hasTouch: width < 500,
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "yume-")),
                size: viewport,
              },
            }
          : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.url() + " " + r.status());
      });
      const tap = async (sel) => {
        const n = p.locator(sel);
        if (width < 500) await n.tap();
        else await n.press("Enter");
      };
      const see = (sel, txt) =>
        p.locator(sel).filter({ hasText: txt }).waitFor();
      const shot = async (label, sel) => {
        if (sel) await p.locator(sel).scrollIntoViewIfNeeded();
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(__dirname, "yume-" + width + "-" + label + ".jpg"),
            quality: 81,
          });
        if (film) await p.waitForTimeout(1100);
      };
      const fit = async () =>
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "page fits at " + width,
        );
      const board = async (id) => {
        await tap('[data-board="' + id + '"]');
        await tap("#bell");
      };
      const issue = async (id, stop, method) => {
        await tap('[data-line="' + id + '"][data-stop="' + stop + '"]');
        await tap('[data-method="' + method + '"]');
      };
      await p.goto(base);
      await tap("#breakfast-start");
      await p.getByRole("link", { name: "When do I need an agent?" }).click();
      for (const [i, answer] of ["model", "workflow", "agent"].entries()) {
        await see("#job-count", "Order " + (i + 1) + " of 3");
        await tap(
          '[data-fit="' + (answer === "model" ? "agent" : "model") + '"]',
        );
        await see("#job-result", ["ingredient card", "steps printed", "several next steps"][i]);
        assert.equal(await p.locator("#job-next").isVisible(), false);
        await tap('[data-fit="' + answer + '"]');
        assert.ok((await p.locator("#job-flow li").count()) >= 3);
        await p.locator("#job-ticket").selectOption("1");
        await see(
          "#job-flow",
          ["peach center", "west pickup slip", "courier log"][i],
        );
        if (i === 2) {
          await p.locator("#job-ticket").selectOption("2");
          await see("#job-flow", "Stop the search");
        }
        if (i === 2) await shot("jobs", "#jobs");
        await tap("#job-next");
      }
      await fit();
      await p.goto(base + "walk.html#at/yume.html%23station");
      await see("#door-name", "Yume Night Station");
      await tap("#door-enter");
      await see(".learn-goal", "prepare reusable context");
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-05",
      );
      await p.goto(base + "yume.html");
      await p.locator(".opening img").evaluate((img) => img.decode());
      await shot("night");
      await fit();
      await p.getByRole("link", { name: "Take the night shift" }).click();
      assert.equal(await p.locator("#bell").isDisabled(), true);
      await board("plum");
      await issue("reed", 1, "walk");
      await see("#feedback", "Hana is waiting for Moon Pier");
      assert.equal(await p.locator("#day-work").innerText(), "1");
      for (const n of [4, 3, 2]) await issue("plum", n, "paper");
      await see("#prize", "another shift");
      await tap("#retry");
      await board("plum");
      for (const n of [4, 3, 2]) await issue("plum", n, "paper");
      await see("#prize", "Blossom Lantern stamp earned");
      await see("#comparison", "4 at night and 0 during service");
      await tap("#next");
      await board("none");
      await issue("reed", 1, "paper");
      await see("#feedback", "no saved time");
      await issue("reed", 1, "walk");
      await see("#prize", "Silver Reed stamp earned");
      await tap("#next");
      await board("plum");
      await issue("plum", 2, "check");
      await see("#feedback", "08:10");
      await issue("plum", 4, "paper");
      await see("#feedback", "08:18 ticket");
      await shot("moth", "#feedback");
      await issue("plum", 4, "check");
      await see("#feedback", "08:24");
      await issue("plum", 3, "check");
      await see("#prize", "Clock Moth stamp earned");
      await see("#comparison", "4 at night and 2 during service");
      await see("#album", "Silver Reed");
      await fit();
      await p.reload();
      await see("#album", "Clock Moth");
      assert.equal(
        await p.evaluate(() =>
          JSON.parse(localStorage.getItem("miko.yume.v1.complete")),
        ),
        true,
      );
      const rows = await p
        .locator("#station-data")
        .evaluate((n) => JSON.parse(n.textContent).readings);
      for (const [idx, row] of rows.entries()) {
        await p.locator("#guest").selectOption(String(idx));
        for (const [mode, r] of Object.entries(row.readings)) {
          await p.locator("#mode").selectOption(mode);
          await see("#span", r.span);
          await tap('[data-vote="' + (r.supportedTime ? "no" : "yes") + '"]');
          await see("#verdict", "Try again.");
          await tap('[data-vote="' + (r.supportedTime ? "yes" : "no") + '"]');
          await see("#verdict", "Correct.");
          if (idx === 5 && mode === "overnight")
            await shot("reader", "#reader");
        }
      }
      await p.goto(base + "school.html#unit/route-13");
      const lab = p
        .locator('a[href="yume.html?study=route-13#station"]')
        .first();
      await lab.click();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-13",
      );
      assert.equal(
        (await p.request.get(base + "examples/yume-workshop.zip")).status(),
        200,
      );
      assert.deepEqual(errors, []);
      const movie = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await movie.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "yume.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "town door, three first-lesson jobs, three different shifts, stale and wrong tickets, honest work score, persistent rewards, all 21 reader cases, course returns and download",
      );
    }
    const noJS = await b.newContext({ javaScriptEnabled: false });
    const page = await noJS.newPage();
    await page.goto(base + "yume.html");
    assert.ok(
      await page
        .locator(".flow")
        .innerText()
        .then((t) => t.includes("08:06")),
    );
    assert.equal(await page.locator("#shift").isDisabled(), true);
    await noJS.close();
    const blocked = await b.newContext();
    await blocked.addInitScript(() => {
      Storage.prototype.setItem = function () {
        throw new Error("Disabled");
      };
    });
    const pp = await blocked.newPage();
    await pp.goto(base + "yume.html");
    await pp.locator("#shift").selectOption("fog");
    for (const sel of [
      '[data-board="none"]',
      "#bell",
      '[data-line="reed"][data-stop="1"]',
      '[data-method="walk"]',
    ])
      await pp.locator(sel).click();
    assert.match(
      await pp.locator("#comparison").innerText(),
      /lasts for this visit/,
    );
    assert.match(await pp.locator("#album").innerText(), /Silver Reed/);
    await blocked.close();
    console.log(
      "PASS static worked example, disabled controls without JS, playable rewards with storage unavailable.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
