const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const ctx = await browser.newContext({
        viewport: { width, height: 812 },
        reducedMotion: "reduce",
      });
      const p = await ctx.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(base);
      await p
        .locator(".arrival-parts li")
        .filter({ hasText: "Checks the call" })
        .waitFor();
      for (const id of width >= 375
        ? [".arrival-parts", "#breakfast-start"]
        : ["#breakfast-start"]) {
        const rect = await p.locator(id).boundingBox();
        assert.ok(rect.y >= 0 && rect.y + rect.height <= 812);
      }
      if (capture && width !== 320)
        await p.screenshot({
          path: path.join(__dirname, "kakehashi-" + width + "-start.jpg"),
          quality: 83,
        });
      await p.locator("#breakfast-start").press("Enter");
      assert.match(
        await p.locator(".heading").innerText(),
        /two coins and yesterday’s menu/,
      );
      assert.ok(
        await p
          .locator("#order-counter")
          .evaluate((node) =>
            Boolean(
              node.compareDocumentPosition(
                document.querySelector(".counter-intro"),
              ) & Node.DOCUMENT_POSITION_FOLLOWING,
            ),
          ),
      );
      await p.getByRole("link", { name: "Take Koko’s first order" }).click();
      await p
        .getByRole("button", { name: "Ask the model about breakfast" })
        .click();
      await p
        .getByRole("button", { name: "Ask for a more confident answer" })
        .click();
      await p
        .locator("#feedback")
        .filter({ hasText: "stock and price are still unknown" })
        .waitFor();
      await p.getByRole("link", { name: "Course map", exact: true }).click();
      await p
        .locator("details")
        .filter({
          has: p.getByText("Which course should I study alongside the games?"),
        })
        .locator("summary")
        .click();
      assert.equal(
        await p.locator('.inside a[href*="2210.03629"]').isVisible(),
        true,
      );
      await p
        .getByRole("link", { name: "Match two tickets", exact: true })
        .click();
      await p.locator("#receiver:enabled").waitFor();
      await p.goto(base + "walk.html#at/kakehashi.html%23pair");
      await p
        .locator("#door-name")
        .filter({ hasText: "Kakehashi Ticket Bridge" })
        .waitFor();
      await p.locator("#door-enter").click();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-04",
      );
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await p
        .locator("#door-name")
        .filter({ hasText: "Kakehashi Ticket Bridge" })
        .waitFor();
      await p.goto(base + "kakehashi.html?study=route-10#pair");
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-10",
      );
      await p.evaluate(() =>
        localStorage.setItem("miko.kakehashi.v1.ledger-issued", "corrupt"),
      );
      await p.reload();
      await p.locator("#seals").filter({ hasText: "0 of 6" }).waitFor();
      const peer = await ctx.newPage();
      await peer.goto(base + "kakehashi.html#ledger");
      await peer.locator("#same").click();
      await p.locator("#seals").filter({ hasText: "1 of 6" }).waitFor();
      await peer.evaluate(() =>
        localStorage.removeItem("miko.kakehashi.v1.ledger-issued"),
      );
      await p.locator("#seals").filter({ hasText: "0 of 6" }).waitFor();
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log(
        "PASS",
        width,
        "town opening, first order, course readings, physical bridge door, study return and cross-tab receipts.",
      );
    }
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const q = await ctx.newPage();
    await q.goto(base + "kakehashi.html");
    const example = q.locator("noscript p");
    await example.waitFor();
    assert.match(await example.innerText(), /Koko’s matching ticket carries Gate 4/);
    assert.equal(await q.locator("#same").isDisabled(), true);
    await ctx.close();
    const priv = await browser.newPage();
    await priv.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("Storage unavailable");
        },
      }),
    );
    await priv.goto(base + "kakehashi.html");
    await priv.locator("#same").click();
    await priv.locator("#seals").filter({ hasText: "1 of 6" }).waitFor();
    await priv.close();
    console.log("PASS no-JS worked crossing and storage-blocked shift.");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
