const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 375, height: 812 },
    });
    await p.goto(base);
    await p.locator("#breakfast-start").tap();
    assert.equal(await p.locator("#satchel-invite").isVisible(), false);
    for (const label of [
      "Ask the model about breakfast",
      "Give the helper a way to look",
      "Attach the tray reader",
      "Run readTray(plum)",
      "Put the slip in the case",
      "File the order and tray slip",
      "Ring the shift bell",
      "Tell the guest it fits the purse",
    ]) {
      await p.getByRole("button", { name: label, exact: true }).tap();
    }
    await p.locator("#satchel-invite a").click();
    await p.locator("#moves button").first().waitFor();
    assert.equal(await p.locator("#lesson").inputValue(), "0");
    await p.evaluate(() =>
      localStorage.setItem("miko.study-satchel.v1/route-01/0", "true"),
    );
    await p.reload();
    assert.match(await p.locator("#tally").innerText(), /^0 of 26/);
    await p.goto(base + "pocket-map.html");
    const links = await p
      .locator(".units a[href^='satchel.html#route-']")
      .evaluateAll((rows) => rows.map((a) => a.getAttribute("href")));
    assert.equal(new Set(links).size, 13);
    for (const [i, link] of links.entries()) {
      await p.goto(base + link);
      assert.equal(await p.locator("#lesson").inputValue(), String(i));
      await p.locator("#lesson-links summary").click();
      const prefix = "route-" + String(i + 1).padStart(2, "0");
      assert.equal(
        await p.locator("#unit").getAttribute("href"),
        "school.html#unit/" + prefix,
      );
      assert.ok(
        (await p.locator("#game").getAttribute("href")).includes(
          "?study=" + prefix + "#",
        ),
      );
    }
    await p.close();
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const q = await ctx.newPage();
    await q.goto(base + "satchel.html");
    await q.locator("noscript p").waitFor();
    assert.match(
      await q.locator("noscript p").innerText(),
      /missing deliveries/,
    );
    assert.equal(await q.locator("#lesson").isDisabled(), true);
    await ctx.close();
    const privatePage = await browser.newPage();
    await privatePage.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("blocked");
        },
      }),
    );
    await privatePage.goto(base + "satchel.html");
    await privatePage.locator("#moves [data-choice='0']").click();
    await privatePage.locator("#witnesses [data-choice='0']").click();
    assert.match(await privatePage.locator("#tally").innerText(), /^1 of 26/);
    console.log(
      "PASS first bakery receipt to practice, 13 unit-specific course paths, correct return links, malformed saves, blocked storage and no-script lesson.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
