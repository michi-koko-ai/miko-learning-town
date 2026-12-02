const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const ctx = await browser.newContext({
        viewport: { width, height: 812 },
        hasTouch: width === 375,
        isMobile: width === 375,
      });
      const page = await ctx.newPage();
      let resume;
      const hold = new Promise((resolve) => {
        resume = resolve;
      });
      try {
        await page.route("**/awase.js", async (route) => {
          await hold;
          await route.continue();
        });
        const navigation = page.goto(base + "awase.html#lesson", {
          waitUntil: "load",
        });
        const ledger = page.locator("#ledger"),
          status = page.locator("#intro-msg");
        await ledger.waitFor();
        assert(await ledger.isDisabled());
        assert(await page.locator("#words").isDisabled());
        assert.match(await status.textContent(), /opening the shop ledgers/);
        assert.equal(await page.locator(".stops li").count(), 4);
        resume();
        await navigation;
        await status.filter({ hasText: "Choose the evidence" }).waitFor();
        if (width === 375) await ledger.tap();
        else await ledger.press("Enter");
        await page.locator("#intro-pair .ledger").first().waitFor();
        assert.equal(await page.locator("#intro-pair .ledger").count(), 2);
        console.log(
          "PASS",
          width,
          "shows the agent flow and loading state, then opens both native receipts on the first available activation.",
        );
      } finally {
        resume();
        await ctx.close();
      }
    }
    const ctx = await browser.newContext({ javaScriptEnabled: false }),
      page = await ctx.newPage();
    await page.goto(base + "awase.html#lesson");
    await page
      .getByRole("link", {
        name: "Read the worked booking example and its receipts.",
      })
      .click();
    await page
      .getByRole("heading", {
        name: "Two promises and one receipt",
        exact: true,
      })
      .waitFor();
    await ctx.close();
    console.log("PASS JavaScript-disabled route to the worked lesson.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
