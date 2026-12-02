const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const page = await browser.newPage({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        hasTouch: phone,
        isMobile: phone,
      });
      let resume;
      const moduleReady = new Promise((resolve) => {
        resume = resolve;
      });
      const requested = page.waitForRequest("**/examples/tegami.mjs");
      await page.route("**/examples/tegami.mjs", async (route) => {
        await moduleReady;
        await route.continue();
      });
      await page.goto(new URL("tegami.html?study=route-04#post", base).href, {
        waitUntil: "commit",
      });
      await requested;
      await page.locator(".cover .go").click();
      const hint = page.getByRole("button", { name: "Talk to Koko" });
      assert.equal(
        await hint.count(),
        0,
        "the game advertised a hint before it could respond",
      );
      resume();
      await (phone ? hint.tap() : hint.press("Enter"));
      await page.locator("#hint-text", { hasText: "model window" }).waitFor();
      console.log(
        "PASS",
        phone ? "touch" : "keyboard",
        "counter opens during a delayed load and the first available Koko hint answers.",
      );
      let openBox;
      const boxReady = new Promise((resolve) => {
        openBox = resolve;
      });
      const scheduleRequested = page.waitForRequest(
        "**/examples/night-watch.mjs",
      );
      await page.route("**/examples/night-watch.mjs", async (route) => {
        await boxReady;
        await route.continue();
      });
      await page.goto(new URL("night-watch.html#shift", base).href, {
        waitUntil: "commit",
      });
      await scheduleRequested;
      await page.locator("#opening").waitFor();
      const bell = page.getByRole("button", { name: "Ring to the next event" });
      assert.equal(
        await bell.count(),
        0,
        "the signal box offered a disconnected bell",
      );
      openBox();
      await (phone ? bell.tap() : bell.press("Enter"));
      await page.locator("#bell-readout", { hasText: "Bell 1" }).waitFor();
      console.log(
        "PASS",
        phone ? "touch" : "keyboard",
        "the first available signal-box bell advances the shift.",
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
