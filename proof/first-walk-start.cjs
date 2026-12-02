const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 720 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    await page.goto(base + "walk.html");
    await page.evaluate(() => {
      localStorage.setItem(
        "miko-breakfast-order-v1",
        JSON.stringify({ orders: ["sesame"] }),
      );
      localStorage.setItem("nashi-school-v1", JSON.stringify({ passed: true }));
      localStorage.setItem("awase-mask-v1", JSON.stringify({ lesson: true }));
    });
    let release;
    const hold = new Promise((resolve) => {
      release = resolve;
    });
    await page.route("**/examples/first-walk-ferry.mjs", async (r) => {
      await hold;
      await r.continue();
    });
    const navigation = page.goto(base + "first-walk.html#route");
    try {
      await page
        .locator("#route-count")
        .filter({ hasText: "3 of 3" })
        .waitFor();
      assert.equal(
        await page.locator('[data-route-card][data-earned="true"]').count(),
        3,
      );
      assert(await page.locator('[data-move="locate"]').isDisabled());
      assert(await page.locator('#wiring button[type="submit"]').isDisabled());
      assert(await page.locator("#race").isDisabled());
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      release();
      await navigation;
      await page.locator('[data-move="locate"]').tap();
      await page
        .locator("#route-slip")
        .filter({ hasText: "Plum → East" })
        .waitFor();
    } finally {
      release();
      await ctx.close();
    }
    const bad = await browser.newContext();
    const p = await bad.newPage();
    await p.goto(base + "walk.html");
    await p.evaluate(() => {
      localStorage.setItem("miko-breakfast-order-v1", "oops");
      localStorage.setItem("nashi-school-v1", '{"marks":"no"}');
      localStorage.setItem("awase-mask-v1", '{"lesson":"yes"}');
      localStorage.setItem("miko-first-ferry/v1/seal/morning", '["ride"]');
    });
    await p.goto(base + "first-walk.html");
    await p.locator("#route-count").filter({ hasText: "0 of 3" }).waitFor();
    await p.locator("#ferry-marks").filter({ hasText: "0 / 4" }).waitFor();
    await bad.close();
    const limited = await browser.newContext();
    await limited.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("Unavailable");
        },
      });
    });
    const l = await limited.newPage();
    await l.goto(base + "awase.html?walk=first#counter");
    await l.locator("#ledger").click();
    await l.locator('[data-shop="0"]').click();
    await l.locator("[data-first-stop] a").click();
    await l.locator("#route-count").filter({ hasText: "1 of 3" }).waitFor();
    await l.locator('[data-id="morning"]').click();
    for (const m of ["locate", "East", "ride"])
      await l.locator('[data-move="' + m + '"]').click();
    await l.locator("#ferry-marks").filter({ hasText: "1 / 4" }).waitFor();
    await limited.close();
    const plain = await browser.newContext({ javaScriptEnabled: false });
    const n = await plain.newPage();
    await n.goto(base + "first-walk.html#route");
    assert(await n.locator("#bag").evaluate((el) => el.open));
    assert.equal(await n.locator("#bag .flow li:visible").count(), 4);
    await n
      .locator("#bag")
      .getByRole("link", { name: "parcel desk" })
      .waitFor();
    assert.equal(await n.locator("[data-route-card] a").count(), 3);
    await n
      .getByRole("link", { name: "Read Koko’s ferry example and diagram." })
      .click();
    await n.locator("h1").filter({ hasText: "The ferry that moved" }).waitFor();
    await plain.close();
    console.log(
      "PASS old receipts, 320px layout, delayed module, first available move, malformed saves, session fallback, memory-only ferry play, and a no-JavaScript reading route.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
