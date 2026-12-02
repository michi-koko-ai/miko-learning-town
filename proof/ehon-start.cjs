const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 740 },
    });
    const a = await ctx.newPage();
    await a.goto(base + "walk.html#at/ehon.html%23desk");
    await a
      .locator("#door-name")
      .filter({ hasText: "Ehon Picture Library" })
      .waitFor();
    await a.locator("#door-enter").click();
    await a.locator("#search:enabled").waitFor();
    const unit = a.locator(".lesson-purpose .brief-nav a").first();
    assert.equal(await unit.getAttribute("href"), "school.html#unit/route-03");
    await a
      .getByRole("link", { name: "Back to my street", exact: true })
      .click();
    await a
      .locator("#door-name")
      .filter({ hasText: "Ehon Picture Library" })
      .waitFor();
    await a.goto(base + "pocket-map.html#beginner");
    await a.locator("details").filter({ has: a.locator('a[href*="ehon.html?study=route-03"]') }).locator("summary").click();
    await a.locator('a[href*="ehon.html?study=route-03"]').first().click();
    await a.locator("#search:enabled").waitFor();
    assert.equal(new URL(a.url()).searchParams.get("study"), "route-03");
    await a.evaluate(() => {
      localStorage.setItem("miko-ehon-evidence-v1/moon", "{broken");
      localStorage.setItem(
        "miko-ehon-evidence-v1/absent",
        JSON.stringify({ page: "moon-night", names: "Fox", cell: null }),
      );
    });
    await a.reload();
    await a.locator("#collection").filter({ hasText: "0 of 5" }).waitFor();
    const b = await ctx.newPage();
    await b.goto(base + "ehon.html");
    async function stamp(tab, id, page, cell) {
      await tab.locator("#ask").selectOption(id);
      await tab.locator("#search").click();
      await tab.locator('[data-page="' + page + '"]').click();
      await tab.locator("#cells [data-cell='" + cell + "']").press("Enter");
      await tab.locator("#stamp").press("Enter");
      await tab.locator("#receipt").waitFor();
    }
    await Promise.all([
      stamp(a, "first", "tea", 5),
      stamp(b, "moon", "moon-night", 2),
    ]);
    for (const tab of [a, b])
      await tab.locator("#collection").filter({ hasText: "2 of 5" }).waitFor();
    assert.ok(
      await a.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await ctx.close();
    const privateTab = await browser.newPage();
    await privateTab.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("blocked");
        },
      }),
    );
    await privateTab.goto(base + "ehon.html#desk");
    await stamp(privateTab, "first", "tea", 5);
    await privateTab
      .locator("#collection")
      .filter({ hasText: "1 of 5 requests · progress lasts for this visit" })
      .waitFor();
    await privateTab.close();
    const nojs = await browser.newContext({ javaScriptEnabled: false });
    const staticPage = await nojs.newPage();
    await staticPage.goto(base + "walk.html");
    await staticPage.locator(".arrival-order-card summary").click();
    await staticPage.locator("label[for=today-three]").click();
    assert.ok(await staticPage.locator(".three-out").isVisible());
    assert.ok(await staticPage.locator(".two-out").isHidden());
    await staticPage.goto(base + "ehon.html");
    assert.ok(await staticPage.locator("#search").isDisabled());
    assert.ok(
      await staticPage
        .locator("#request")
        .textContent()
        .then((s) => s.includes("Plum delivery")),
    );
    await staticPage.locator(".primer summary").click();
    assert.ok(
      (await staticPage.locator(".primer details").innerText()).includes(
        "10:00",
      ),
    );
    await nojs.close();
    console.log(
      "PASS street arrival and return, unit 3 course ticket, 320px, keyboard cell stamps, two concurrent desks, damaged stamps, memory-only play and no-script instruction.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
