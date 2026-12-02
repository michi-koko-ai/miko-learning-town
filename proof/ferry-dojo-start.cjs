const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({
      viewport: { width: 320, height: 720 },
      hasTouch: true,
      isMobile: true,
    });
    const p = await ctx.newPage();
    await p.goto(base + "walk.html");
    await p.evaluate(() => {
      localStorage.setItem(
        "miko-first-ferry/v1/seal/moved",
        JSON.stringify(["locate", "West", "save"]),
      );
      localStorage.setItem("miko-first-ferry/v1/seal/morning", '["ride"]');
      localStorage.setItem(
        "miko-ferry-dojo/v1",
        JSON.stringify({
          trips: { morning: ["clerk"] },
          focus: "weird",
          award: { morning: ["locate"] },
          floor: 1,
          patches: [{ "-1": "save" }],
        }),
      );
    });
    let release;
    const hold = new Promise((r) => {
      release = r;
    });
    await p.route("**/examples/ferry-dojo.mjs", async (r) => {
      await hold;
      await r.continue();
    });
    const nav = p.goto(base + "ferry-dojo.html#school");
    try {
      await p.locator("#studio").waitFor();
      assert(await p.locator("#studio").evaluate((n) => n.disabled));
      assert(await p.locator("#launch").isDisabled());
      await p.locator("#teacher details summary").first().tap();
      await p.locator(".flow li").first().waitFor();
      release();
      await nav;
      assert.equal(
        await p.locator("#file-count").textContent(),
        "0 / 3 trips filed · 0 example pairs",
      );
      assert(await p.locator("#import").isHidden());
      assert(await p.locator("#pin").isHidden());
      await p.locator('[data-id="moved"]').tap();
      await p.locator("#import").tap();
      await p.locator("#file").tap();
      await p.locator("#file-count").filter({ hasText: "1 / 3" }).waitFor();
      await p.locator("#next-lesson").filter({ hasText: "Teach Miso" }).tap();
      await p.locator("#teacher-order").filter({ hasText: "Miso" }).waitFor();
      await p.locator('[data-move="locate"]').tap();
      await p
        .locator("#teacher-view")
        .filter({ hasText: "directory says East" })
        .waitFor();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    } finally {
      release();
      await ctx.close();
    }
    const transient = await b.newContext();
    await transient.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("unavailable");
        },
      }),
    );
    const t = await transient.newPage();
    await t.goto(base + "ferry-dojo.html");
    for (const m of ["locate", "East", "ride"])
      await t.locator('[data-move="' + m + '"]').click();
    await t.locator("#file").click();
    await t.locator("#file-count").filter({ hasText: "1 / 3" }).waitFor();
    await transient.close();
    const plain = await b.newContext({ javaScriptEnabled: false }),
      n = await plain.newPage();
    await n.goto(base + "ferry-dojo.html");
    await n.locator("#teacher details summary").first().click();
    assert.equal(await n.locator("#teacher .flow li:visible").count(), 3);
    await n
      .getByRole("link", { name: "Read the worked example and diagram" })
      .click();
    await n
      .locator("h1")
      .filter({ hasText: "kitten who had never met Hana" })
      .waitFor();
    await plain.close();
    console.log(
      "PASS 320px, delayed module, first enabled tap, existing ferry-school imports, malformed saves, early Koko route, blocked storage and the JavaScript-disabled worked example.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
