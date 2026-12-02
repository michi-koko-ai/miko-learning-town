const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 680 },
      isMobile: true,
      hasTouch: true,
    });
    try {
      const page = await ctx.newPage(),
        errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() => {
        try {
          localStorage.setItem(
            "miko-sensu-shift-v1",
            JSON.stringify({
              stage: 99,
              guestIndex: 99,
              fold: "bogus",
              wins: [{ gate: "fake" }],
              earned: [{}, {}, {}],
              level: 76,
              rule: { gate: ["asked"] },
            }),
          );
        } catch {}
      });
      let release, seen;
      const opened = new Promise((r) => (seen = r)),
        gate = new Promise((r) => (release = r));
      await page.route("**/sensu.mjs", async (route) => {
        seen();
        await gate;
        await route.continue();
      });
      await page.goto(base + "sensu.html#shop", { waitUntil: "commit" });
      await opened;
      await page.locator('a[href="#counter"]').click();
      assert(await page.locator("#step").isDisabled());
      release();
      await page.locator("#step:not(:disabled)").click();
      assert((await page.locator("#fan").innerText()).includes("Amber"));
      assert(await page.locator("#spirit-prize").isHidden());
      assert.equal(await page.locator("#rule-gate").inputValue(), "fan");
      assert.equal(
        await page.locator("#opponent").innerText(),
        "Lantern Mouse",
      );
      await page.locator("#lab:not(:disabled)").waitFor();
      await page.locator("#codex-drawer summary").click();
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= 320),
      );
      assert.deepEqual(errors, []);
    } finally {
      await ctx.close();
    }
    const blocked = await browser.newContext();
    try {
      await blocked.addInitScript(() =>
        Object.defineProperty(window, "localStorage", {
          get() {
            throw Error("storage unavailable");
          },
        }),
      );
      const p = await blocked.newPage();
      await p.goto(base + "sensu.html#shop");
      await p.selectOption("#begin-fold", "both");
      for (let i = 0; i < 3; i++)
        await p.locator("#step:not(:disabled)").click();
      assert(
        (await p.locator("#bench-result").innerText()).includes("Both readers"),
      );
      await p.locator("#run").click();
      assert(
        (await p.locator("#verdict").innerText()).includes("missed order"),
      );
    } finally {
      await blocked.close();
    }
    const fallback = await browser.newContext({ javaScriptEnabled: false });
    try {
      const p = await fallback.newPage();
      await p.goto(base + "sensu.html");
      assert(
        (await p.locator("#bench-result").innerText()).includes(
          "Ticket checked",
        ),
      );
      assert.equal(await p.locator(".flow li").count(), 3);
      await p.locator('a[href="field-note-177.html"]').click();
      assert((await p.locator("h1").innerText()).includes("gate"));
    } finally {
      await fallback.close();
    }
    console.log(
      "PASS 320px delayed entry, responsive drawer, invalid game save, unavailable storage, and no-JavaScript worked example and field letter.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
