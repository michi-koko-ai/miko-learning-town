const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 740 },
      hasTouch: true,
    });
    await ctx.addInitScript(() => {
      localStorage.setItem("miko-katanuki-receipts-v1", "{");
      localStorage.setItem(
        "miko-katanuki-ferry-v1",
        JSON.stringify([{ id: "moon", verdict: "neither", findings: {} }]),
      );
    });
    const page = await ctx.newPage();
    let ready, go;
    const waiting = new Promise((r) => (ready = r)),
      held = new Promise((r) => (go = r));
    await page.route("**/katanuki.mjs", async (r) => {
      ready();
      await held;
      await r.continue();
    });
    await page.goto(base + "katanuki.html#counter", { waitUntil: "commit" });
    await waiting;
    await page.locator(".hero a").tap();
    assert(await page.locator("#cases").isDisabled());
    assert(await page.locator("#ferry-board").isHidden());
    assert.equal(await page.locator(".flow li").count(), 4);
    go();
    await page.locator("#cases:enabled").waitFor();
    await page.locator('[data-guest="Koko"]').tap();
    assert.match(await page.locator("#rail").innerText(), /Koko/);
    assert.match(await page.locator("#ferry-stamps").innerText(), /0 \/ 3/);
    assert(await page.locator('[data-floor="2"]').isDisabled());
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await ctx.close();
    const priv = await browser.newContext();
    await priv.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("Storage disabled");
        },
      });
    });
    const pp = await priv.newPage();
    await pp.goto(base + "katanuki.html#counter");
    await pp.locator('[data-guest="Koko"]').click();
    await pp.locator('[data-guest="Clerk"]').click();
    await pp.locator("#approve").click();
    assert.match(await pp.locator("#stars").innerText(), /1 \/ 12/);
    await pp.locator("#ferry-search").click();
    await pp.locator("#ferry-file").click();
    assert.match(await pp.locator("#ferry-filed").innerText(), /seat/);
    await priv.close();
    const nojs = await browser.newContext({ javaScriptEnabled: false });
    const n = await nojs.newPage();
    await n.goto(base + "katanuki.html");
    assert.match(await n.locator("#play").innerText(), /Koko must come first/);
    assert.match(await n.locator("#ferry").innerText(), /Every call finished/);
    await nojs.close();
    console.log(
      "PASS 320px, delayed module, corrupt saves, unavailable storage, static worked example and agent diagram.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
