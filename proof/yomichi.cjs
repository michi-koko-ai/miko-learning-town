const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  py = process.env.YOMICHI_PYTHON || "python3",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-yomichi-"));
  const ctx = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(!phone && capture ? { recordVideo: { dir, size } } : {}),
  });
  try {
    const page = await ctx.newPage(),
      vid = page.video(),
      errors = [];
    page.setDefaultTimeout(13000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const q = (s) => page.locator(s),
      see = (s, t) => q(s).filter({ hasText: t }).first().waitFor();
    const press = async (l) => {
      if (phone) await l.tap();
      else await l.press("Enter");
      if (vid) await page.waitForTimeout(150);
    };
    const btn = (n) =>
      press(page.getByRole("button", { name: n, exact: true }));
    const set = async (i, t) => {
      await press(q('#pick-cat [data-cat="' + i + '"]'));
      await press(q('[data-tile="' + t + '"]'));
    };
    const pair = async (x, y) => {
      await set(0, x);
      await set(1, y);
      await press(q("#ring"));
    };
    const shot = async (id) => {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      if (capture)
        await page.screenshot({
          path: path.join(
            __dirname,
            "yomichi-" + (phone ? "phone-" : "") + id + ".jpg",
          ),
          quality: 82,
        });
      if (vid) await page.waitForTimeout(850);
    };
    const go = (url) => page.goto(new URL(url, base).href);
    async function download(locator, name) {
      const event = page.waitForEvent("download");
      await press(locator);
      const d = await event;
      const full = path.join(dir, name || d.suggestedFilename());
      await d.saveAs(full);
      return full;
    }
    await go("");
    await see("#street-name", "Bakery Lane");
    await press(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    const details = q("#advanced details").filter({
      has: q('a[href*="yomichi.html"]'),
    });
    await press(details.locator("summary"));
    await press(details.locator('a[href*="yomichi.html"]'));
    await see("h1", "Yomichi Lantern Cavern");
    await see("#lesson", "one cat");
    assert.ok(
      await q(".scene img").evaluate((i) => i.complete && i.naturalWidth > 0),
    );
    await press(q("#cat-k"));
    assert.equal(
      await q('#pick-cat [data-cat="1"]').getAttribute("aria-pressed"),
      "true",
    );
    await press(q("#cat-m"));
    for (const [selector, file] of [
      ["#cat-m", "michi-idle.webp"],
      ["#cat-k", "koko-idle.webp"],
    ])
      assert.ok(
        (
          await q(selector).evaluate(
            (el) => getComputedStyle(el).backgroundImage,
          )
        ).includes(file),
        "both sprites remain visible when picked",
      );
    await page.evaluate(() => scrollTo(0, 0));
    if (phone) {
      const map = await q("#scene").boundingBox(),
        ring = await q("#ring").boundingBox();
      assert.ok(
        ring.y + ring.height - map.y <= size.height,
        "the board and movement controls can be played together",
      );
    }
    await shot("lookout");
    await pair("B", "B");
    await see("#feedback", "Both cats would occupy B");
    assert.equal(await q("#clock tbody tr").count(), 1);
    await btn("Reserve Michi first");
    await see("#priority", "Koko can take");
    await btn("Reserve Koko first");
    await see("#priority", "no legal route");
    await set(1, "D");
    await press(q("#ring"));
    await pair("C", "B");
    await see("#win", "Little wick");
    await btn("Descend to floor 2");
    await set(0, "B");
    await press(q("#ring"));
    await pair("C", "B");
    await see("#feedback", "opposite directions");
    await shot("edge-swap");
    await set(0, "D");
    await press(q("#ring"));
    await see("#feedback", "accepted");
    await press(q("#undo"));
    await see("#bell-readout", "Bell 1");
    await pair("D", "B");
    await pair("B", "A");
    await pair("C", "A");
    await see("#score", "4 + 3 = 7");
    await see("#win", "Mirror shard");
    const game = await download(
      page.getByRole("link", {
        name: "Download the planner and route checker",
      }),
      "yomichi.mjs",
    );
    const check = await download(
      page.getByRole("link", { name: "Check a route with w9-pathfinding" }),
      "yomichi-check.py",
    );
    const solved = await download(q("#download"), "mirror.json");
    assert.equal(JSON.parse(execFileSync("node", [game, solved])).sum, 7);
    assert.equal(JSON.parse(execFileSync(py, [check, solved])).optimal, true);
    await btn("Descend to floor 3");
    await btn("Reserve Michi first");
    await see("#priority", "no legal route");
    await press(q("#open-tree"));
    await btn("Forbid each cat’s directed move at this bell");
    await see("#branch-note", "simultaneous occupancy");
    await btn("Forbid that tile at this bell");
    await see(".branch-list", "Koko avoids B");
    await q("#tree").scrollIntoViewIfNeeded();
    await shot("branches");
    await btn("Inspect the next lowest-cost plan");
    await see("#branch", "swap");
    await btn("Forbid that tile at this bell");
    await see("#branch-note", "opposing moves");
    await btn("Forbid each cat’s directed move at this bell");
    await btn("Finish the remaining search");
    await see("#branch", "Best arrival sum 9");
    await pair("A", "B");
    await pair("A", "D");
    await see("#feedback", "bay is closed");
    await pair("A", "B");
    await page.reload();
    await see("#bell-readout", "Bell 2");
    assert.equal(await q("#clock tbody tr").count(), 3);
    await press(q("#spirit"));
    await see("#feedback", "safe next bell");
    await pair("B", "D");
    await pair("C", "B");
    await pair("C", "A");
    await see("#win", "Twin lanterns");
    await see("#score", "4 + 5 = 9");
    await shot("lanterns");
    await page.reload();
    await see("#win", "Twin lanterns");
    await btn("Design my own crossing");
    await q("#closure").selectOption("2");
    await q("#limit").selectOption("4");
    await press(q("#experiment"));
    await see("#lab", "every candidate");
    const closed = await download(
      page.getByRole("button", { name: "Save this experiment" }),
      "no-route.json",
    );
    assert.equal(
      JSON.parse(execFileSync(py, [check, closed])).routeFits,
      false,
    );
    assert.equal(
      JSON.parse(execFileSync("node", [game, closed])).routeFits,
      false,
    );
    await q("#limit").selectOption("5");
    assert.equal(await q("#lab").innerText(), "");
    await press(q("#experiment"));
    await see("#lab", "last arrival at bell 5");
    for (let i = 0; i < 5; i++) await btn("Replay next bell");
    await see("#lab", "Bell 5 · Michi at");
    assert.equal(await q(".time-chart .mark-0").count(), 6);
    assert.equal(await q(".time-chart .mark-1").count(), 6);
    assert.equal(await q(".time-chart .shut").count(), 1);
    await shot("experiment");
    const yes = await download(
      page.getByRole("button", { name: "Save this experiment" }),
      "route.json",
    );
    assert.equal(JSON.parse(execFileSync(py, [check, yes])).sum, 9);
    await btn("Rewind replay");
    await see("#lab", "Bell 0 ·");
    const back = await q("[data-study-return]").getAttribute("href");
    assert.equal(back, "school.html#unit/route-08");
    await press(
      page.getByRole("link", {
        name: /Read the worked example, research papers/,
      }),
    );
    await see("h1", "met in the middle");
    assert.ok(await q("town-flow").count());
    await go("walk.html#at/yomichi.html%23cavern");
    await see("#door-name", "Yomichi");
    await press(q("#door-enter"));
    await see("#win", "Twin lanterns");
    await press(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await page.waitForURL("**/walk.html#at/yomichi.html%23cavern");
    assert.deepEqual(errors, []);
    if (vid) {
      await page.close();
      await ctx.close();
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
        "-i",
        await vid.path(),
        "-an",
        "-c:v",
        "libx264",
        "-crf",
        "25",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "yomichi.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "fresh town and curriculum entry, three floors, two collision types, reservations, CBS splits and optimum, separate shutter conflict, undo, reload, rewards and replay; three downloads checked by Node and independent Python solver, study link, field letter and street return.",
    );
  } finally {
    await ctx.close();
  }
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
