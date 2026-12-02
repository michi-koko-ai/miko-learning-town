const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({
        viewport: { width: 320, height: 720 },
        isMobile: true,
        hasTouch: true,
      }),
      p = await ctx.newPage();
    await p.goto(base + "walk.html");
    await p.evaluate(() => {
      localStorage.setItem(
        "miko-komon/v1",
        JSON.stringify({
          ids: ["aki", "aki"],
          material: false,
          current: "unknown",
          draft: { minutes: -20, glass: true },
          match: {
            card: { minutes: 4, glass: false },
            history: ["sumi", "sumi"],
          },
        }),
      );
      localStorage.setItem(
        "miko-komon/v1/seal",
        JSON.stringify({ ids: ["ori"], material: false }),
      );
      localStorage.setItem(
        "miko-komon/v1/feather",
        '{"card":{"minutes":7,"glass":false},"history":[]}',
      );
    });
    let resume;
    const hold = new Promise((r) => {
      resume = r;
    });
    await p.route("**/examples/komon-dispatch.mjs", async (r) => {
      await hold;
      await r.continue();
    });
    const nav = p.goto(base + "komon.html#house");
    try {
      await p.locator("#manual").waitFor();
      assert(await p.locator('[data-send="regular"]').isDisabled());
      assert(await p.locator("#bench").evaluate((e) => e.disabled));
      assert(await p.locator("#run").isDisabled());
      assert(await p.locator("#audit").isDisabled());
      await p.locator("#rack details summary").first().tap();
      await p.locator("#rack .flow li").first().waitFor();
      resume();
      await nav;
      await p
        .locator("#budget")
        .filter({ hasText: "3 / 3 stamps left · 5" })
        .waitFor();
      assert(await p.locator("#seal").isHidden());
      assert(await p.locator("#heron-prize").isHidden());
      assert(await p.locator("#duel-play").isHidden());
      await p.locator('[data-send="specialist"]').tap();
      await p.locator("#dock-paws").filter({ hasText: "1 / 2" }).waitFor();
      await p.locator("#tickets [data-id=aki]").tap();
      await p.locator("#ask").tap();
      assert(await p.locator("#ask").isDisabled());
      await p
        .locator("#budget")
        .filter({ hasText: "2 / 3 stamps left · 2" })
        .waitFor();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    } finally {
      resume();
      await ctx.close();
    }
    const c = await b.newContext();
    await c.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("unavailable");
        },
      }),
    );
    const n = await c.newPage();
    await n.goto(base + "komon.html");
    await n.locator("#tickets [data-id=ori]").click();
    await n.locator("#ask").click();
    await n.locator("#run").click();
    await n
      .locator("#score")
      .filter({ hasText: "24 held for review" })
      .waitFor();
    await c.close();
    const plain = await b.newContext({ javaScriptEnabled: false }),
      a = await plain.newPage();
    await a.goto(base + "komon.html");
    await a.locator("#rack details summary").first().click();
    assert.equal(await a.locator("#rack .flow li:visible").count(), 3);
    await a
      .getByRole("link", { name: "Read the worked example and diagram" })
      .click();
    await a
      .locator("h1")
      .filter({ hasText: "glass crate nobody asked about" })
      .waitFor();
    await plain.close();
    console.log(
      "PASS 320px, delayed module, first enabled stamp, malformed notebook and prize receipts, budget persistence, memory-only dispatch and JavaScript-disabled worked example.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
