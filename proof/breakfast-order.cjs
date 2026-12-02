const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const videoDir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-breakfast-"));
  const ctx = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(!phone && capture ? { recordVideo: { dir: videoDir, size } } : {}),
  });
  try {
    const page = await ctx.newPage(),
      video = page.video(),
      errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const click = async (locator) => {
      if (phone) await locator.tap();
      else await locator.press("Enter");
      if (video) await page.waitForTimeout(380);
    };
    const btn = (name) =>
      click(page.getByRole("button", { name, exact: true }));
    const text = (sel, needle) =>
      page.locator(sel).filter({ hasText: needle }).first().waitFor();
    const shot = async (name) => {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      if (capture)
        await page.screenshot({
          path: path.join(
            __dirname,
            "breakfast-order-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 82,
        });
      if (capture && !phone) await page.waitForTimeout(900);
    };
    await page.goto(base);
    await text("#street-name", "Bakery Lane");
    const main = page.locator("#breakfast-start"),
      bounds = await main.boundingBox();
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= size.height);
    await text(".welcome-copy", "Koko has two coins");
    await shot("street");
    await click(main);
    await text("h1", "Koko’s breakfast order");
    await text("#teach", "tray changes");
    await text("#order-goal", "Can Koko buy a plum bun with 2 coins?");
    await text('[data-role="tool"]', "unknown");
    assert.equal(await page.locator(".flow li").count(), 5);
    await page.locator(".illustration img").evaluate((img) => img.decode());
    assert.ok(
      await page
        .locator(".illustration img")
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    );
    await shot("first-job");
    await btn("Ask the model about breakfast");
    await btn("Ask for a more confident answer");
    await text("#feedback", "stock and price are still unknown");
    await btn("Give the helper a way to look");
    await btn("Attach the tray reader");
    await btn("Try buyBun(plum)");
    await text("#feedback", "No purchase");
    await text('[data-role="model"]', "Proposed readTray(plum)");
    await text('[data-role="tool"]', "unknown");
    await shot("harness");
    await btn("Run readTray(plum)");
    await text("#slip-text", "2 left · 2 coins");
    await text('[data-role="tool"]', "2 plum left · 2 coins each");
    assert.equal(await page.locator("#bun-count i").count(), 2);
    await btn("Put the slip in the case");
    await btn("Hand over a name only");
    await text('[data-role="runtime"]', "Filed the name only");
    await btn("Ring the shift bell");
    await text("#feedback", "no tray slip");
    await btn("File the order and tray slip");
    await page.reload();
    await text("#feedback", "survived the page reload");
    await text('[data-role="runtime"]', "Filed the goal and slip");
    await btn("Ring the shift bell");
    await btn("Ask before changing the budget");
    await text("#feedback", "price fits");
    await btn("Tell the guest it fits the purse");
    await text("#prompt", "Tray stamp earned");
    await text('[data-role="reply"]', "Tell the guest it fits the purse");
    await text('[data-role="runtime"]', "Order closed");
    await shot("receipt");
    await page.locator(".runtime-frame").scrollIntoViewIfNeeded();
    await shot("order-diagram");
    await btn("Take the sesame order");
    await btn("Run the helper I built");
    await text("#slip-text", "0 left");
    await text("#order-goal", "Can Michi buy a sesame bun with 3 coins?");
    await text('[data-role="tool"]', "0 sesame left");
    await btn("Tell the guest it fits the purse");
    await text("#feedback", "zero buns");
    await btn("Ask whether to try another shop");
    await btn("Take the peach order");
    await btn("Run the helper I built");
    await text("#slip-text", "3 left · 4 coins");
    await text('[data-role="tool"]', "3 peach left · 4 coins each");
    await btn("Tell the guest it fits the purse");
    await text("#feedback", "exceeds");
    await btn("Ask before changing the budget");
    await btn("Help at the town job board");
    for (const [wrong, right] of [
      ["Agent with tools", "One model reply"],
      ["One model reply", "Fixed workflow"],
      ["Fixed workflow", "Agent with tools"],
    ]) {
      await btn(wrong);
      await text("#feedback", "Try the design");
      await btn(right);
      await btn(
        right === "Agent with tools"
          ? "Collect the bakery bell"
          : "Take the next town job",
      );
    }
    await text("#prompt", "Bakery bell earned");
    await page.reload();
    await text("#feedback", "saved on this device");
    await shot("reward");
    await click(page.locator(".blueprint summary"));
    const event = page.waitForEvent("download");
    await click(
      page.getByRole("link", { name: "Download the runnable agent example" }),
    );
    const download = await event;
    const local = path.join(videoDir, "agent.mjs");
    await download.saveAs(local);
    const { orders, runOrder, dispatch, resume } = await import(
      pathToFileURL(local).href
    );
    assert.deepEqual(
      orders.map((o) => runOrder(o, orders).final.answer),
      ["offer", "sold-out", "over-budget"],
    );
    assert.equal(
      dispatch({ tool: "readTray", bun: "peach" }, orders[0], orders).allowed,
      false,
    );
    assert.equal(resume(orders[1], runOrder(orders[0], orders).record), null);
    await click(page.getByRole("link", { name: "Course map", exact: true }));
    await text("h1", "Koko’s pocket curriculum");
    assert.equal(await page.locator(".study-sequence a").count(), 4);
    assert.equal(await page.locator(".units>li").count(), 13);
    for (const unit of await page.locator(".units>li").all()) {
      await unit.getByText("You’ll learn", { exact: true }).waitFor();
      await unit.getByText("Can you do it?", { exact: true }).waitFor();
    }
    await click(page.locator('.study-sequence a[href="#expert"]'));
    await text("#expert .course-task", "Study assignment");
    await shot("course");
    await page.goto(new URL("field-note-157.html", base).href);
    await text("h1", "Two coins");
    assert.ok(await page.locator("town-flow").count());
    assert.ok(await page.locator('main a[href*="stanford.edu"]').count());
    await page.goto(
      new URL("walk.html#at/breakfast-order.html%23counter", base).href,
    );
    await click(page.locator("#door-enter"));
    await text("#prompt", "Bakery bell earned");
    await click(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await page.waitForURL("**/walk.html#at/breakfast-order.html%23counter");
    assert.equal(
      new URL(page.url()).hash,
      "#at/breakfast-order.html%23counter",
    );
    assert.deepEqual(errors, []);
    if (video) {
      await page.close();
      await ctx.close();
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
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
        path.join(__dirname, "breakfast-order.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "fresh town entry, three trays, blocked purchase, missing and restored case, reload, design transfer, saved bell, downloadable implementation, 13 study units, field letter and street return.",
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
