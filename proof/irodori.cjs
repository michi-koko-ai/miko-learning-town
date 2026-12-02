const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const out = process.env.PRESS_PROOF;
(async () => {
  if (out) fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 };
      const film = width === 1120 && out;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: width !== 1120,
        isMobile: width !== 1120,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: out, size: viewport } } : {}),
      });
      const tab = await ctx.newPage(),
        video = tab.video();
      const errors = [];
      tab.on("pageerror", (err) => errors.push(err.message));
      tab.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const click = (id) => tab.locator("#" + id).click();
      const has = async (id, text) =>
        tab
          .locator("#" + id)
          .filter({ hasText: text })
          .waitFor();
      const shot = async (id) => {
        if (out && width !== 320) {
          await tab.screenshot({
            path: path.join(out, "irodori-" + width + "-" + id + ".jpg"),
            quality: 82,
          });
          if (film) await tab.waitForTimeout(1900);
        }
      };
      await tab.goto(base);
      await tab
        .locator("#learn-title", { hasText: "What is an AI agent" })
        .waitFor();
      await tab.locator("#first-walk-start").click();
      await tab.locator('a[href="ehon.html#desk"]').click();
      await tab.locator('a[href="irodori.html#orders"]').click();
      await tab.locator("#press-controls:enabled").waitFor();
      await tab.locator("h1").scrollIntoViewIfNeeded();
      await tab.locator(".welcome img").evaluate((i) => i.decode());
      await shot("shop");
      await tab.locator('.welcome a[href="#orders"]').click();
      await click("print");
      assert.ok(await tab.locator("#read-cart").isDisabled());
      await click("load");
      await click("read-cart");
      await click("deliver");
      await has("status", "Pier 2");
      await has("book", "1 / 3");
      await tab.locator("#floor").selectOption("archive");
      await click("print");
      await click("load");
      await click("read-cart");
      await click("deliver");
      await has("status", "still on the shelf");
      await click("load");
      assert.ok(await tab.locator("#result").isHidden());
      await click("read-cart");
      await click("deliver");
      await has("status", "withdrawn");
      await has("book", "2 / 3");
      await tab.locator("#floor").selectOption("bloom");
      await click("print");
      for (let i = 0; i < 3; i++) await click("load");
      await click("read-cart");
      await click("deliver");
      await has("status", "still on the shelf");
      await tab.locator("#moth-note img").evaluate((i) => i.decode());
      await tab.locator("#moth-note").scrollIntoViewIfNeeded();
      await shot("miss");
      await click("load");
      await click("load");
      await click("read-cart");
      await click("deliver");
      await has("status", "trailing pages");
      await click("unload");
      await click("read-cart");
      await click("deliver");
      await has("status", "4 pages");
      await has("book", "2 / 3");
      await tab.locator("#plate").selectOption("1");
      assert.ok(await tab.locator("#sorting").isHidden());
      await click("print");
      await click("load");
      await click("read-cart");
      await tab.locator("#page-art").evaluate((i) => i.decode());
      await click("deliver");
      await has("book", "Master of the book cart");
      await has("status", "19:10");
      await has("expense", "4096 numbers");
      await shot("seal");
      assert.equal(
        await tab.evaluate(() =>
          localStorage.getItem("miko-irodori-complete-v1"),
        ),
        "true",
      );
      await tab.locator(".welcome a[href='#night']").click();
      const serveAll = async () => {
        for (let i = 0; i < 5; i++) await click("serve");
        assert.ok(await tab.locator("#serve").isDisabled());
      };
      await serveAll();
      await has("verdict", "Repair the shortlist");
      await tab.locator("#capacity").selectOption("4");
      await serveAll();
      await has("verdict", "Repair page selection");
      await tab.locator("#ranker").selectOption("exact");
      await serveAll();
      await has("verdict", "Repair the answer rule");
      await tab.locator("#reader").selectOption("row");
      await serveAll();
      await has("commissions", "1 / 2");
      await has(
        "meter",
        "5 requested sheets on cart → 5 selected → 5 supported",
      );
      await tab
        .locator("#night-log li")
        .filter({ hasText: "Heron has no entry" })
        .waitFor();
      await tab.locator("#verdict").scrollIntoViewIfNeeded();
      await shot("night");
      await tab.locator("#contract").selectOption("express");
      await tab.locator("#night-plate").selectOption("1");
      await tab.locator("#ranker").selectOption("proxy");
      await tab.locator("#capacity").selectOption("1");
      await serveAll();
      await has("commissions", "Lantern Archivist");
      await has("meter", "5 supported replies");
      await tab.reload();
      await has("commissions", "2 / 2");
      await has("book", "3 / 3");
      assert.ok(
        await tab.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.deepEqual(errors, []);
      await ctx.close();
      if (video && film) {
        await video.saveAs(path.join(out, "irodori.webm"));
        await video.delete();
      }
      console.log(
        "PASS",
        width,
        "three deliveries, changed shortlist, empty/wrong/oversized cart, both plates, three failure diagnoses, two evening commissions and persisted seals.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
