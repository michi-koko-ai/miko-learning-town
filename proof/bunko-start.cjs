const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 720 },
      hasTouch: true,
      isMobile: true,
    });
    await ctx.addInitScript(() =>
      localStorage.setItem(
        "miko-bunko-v1",
        JSON.stringify({
          room: 3,
          books: [[["read", {}]]],
          proofs: [[], [], []],
          crown: {},
          rule: {},
          raced: true,
        }),
      ),
    );
    const p = await ctx.newPage();
    let release, requested;
    const hold = new Promise((r) => (release = r)),
      blocked = new Promise((r) => (requested = r));
    await p.route("**/examples/bunko.mjs", async (r) => {
      requested();
      await hold;
      await r.continue();
    });
    await p.route("**/examples/bunko-graph.json", (r) => r.abort());
    await p.goto(base + "bunko.html#canal", { waitUntil: "commit" });
    await blocked;
    await p.locator('a[href="#play"]').tap();
    assert(await p.locator("#write").isDisabled());
    assert(await p.locator('[data-dock="west"]').isDisabled());
    assert.equal(await p.locator(".flow li:visible").count(), 4);
    release();
    await p.locator("#write:enabled").tap();
    await p.locator('[data-walk="west"]').tap();
    await p.locator("#read").tap();
    assert.match(await p.locator("#receipt").innerText(), /Willow/);
    assert(await p.locator('[data-room="3"]').isDisabled());
    assert(await p.locator("#souvenir").isHidden());
    await p.locator("#workshop > summary").tap();
    await p
      .locator("#native")
      .filter({ hasText: "recording could not load" })
      .waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await ctx.close();
    const temp = await browser.newContext();
    await temp.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("Unavailable");
        },
      }),
    );
    const t = await temp.newPage();
    await t.goto(base + "bunko.html");
    await t.locator("#write").click();
    await t.locator('[data-walk="west"]').click();
    await t.locator("#read").click();
    await t.locator("#own").check();
    await t.locator("#read").click();
    await t.locator("#copy").click();
    await t.locator("#read").click();
    await t.locator("#next").click();
    assert.match(await t.locator("#grade").innerText(), /Maple Tanuki/i);
    assert.match(await t.locator("#gifts").innerText(), /this visit/);
    await temp.close();
    const plain = await browser.newContext({ javaScriptEnabled: false }),
      n = await plain.newPage();
    await n.goto(base + "bunko.html");
    assert.match(await n.locator("noscript").innerText(), /Maple/);
    assert.equal(await n.locator(".flow li:visible").count(), 4);
    await n.goto(base + "breakfast-order.html");
    assert.match(await n.locator("#preview-turn").innerText(), /afford/);
    assert(await n.locator("#preview-tray").isDisabled());
    await plain.close();
    console.log(
      "PASS 320px, delayed game import, static worked lessons, unavailable recording and storage, malformed saved evidence and gated controls.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
