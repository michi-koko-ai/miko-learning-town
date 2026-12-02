const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 680 },
      hasTouch: true,
      isMobile: true,
    });
    try {
      const p = await ctx.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(() => {
        localStorage.setItem(
          "miko-mizufusen-v1",
          JSON.stringify({
            pondSeed: -5,
            casts: [null],
            wins: [[1], [1]],
            earned: [{}, null, 8],
            plan: [42],
            level: 42,
            count: 125,
            policy: "toString",
            seed: 999999,
          }),
        );
        localStorage.setItem("miko-mizufusen-moon-v1", "true");
      });
      let unblock, seen;
      const hold = new Promise((r) => (unblock = r)),
        waiting = new Promise((r) => (seen = r));
      await p.route("**/mizufusen.mjs", async (route) => {
        if (route.request().url().includes("/examples/")) {
          await route.continue();
          return;
        }
        seen();
        await hold;
        await route.continue();
      });
      await p.goto(base + "mizufusen.html#stall", { waitUntil: "commit" });
      await waiting;
      await p.locator('a[href="#pond"]').tap();
      assert(await p.locator('#net [data-bob="0"]').isDisabled());
      unblock();
      await p.locator('#net:not(:disabled) [data-bob="1"]').tap();
      assert(
        (await p.locator("#pool-count").textContent()).includes("Pool 17 · 1"),
      );
      assert(await p.locator("#moon").isHidden());
      assert(await p.locator('[data-room="2"]').isDisabled());
      assert.equal(await p.locator("#policy").inputValue(), "greedy");
      await p.locator("#race").tap();
      await p.locator("#ranking table").waitFor();
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= 320),
      );
      assert.deepEqual(errors, []);
    } finally {
      await ctx.close();
    }
    const restricted = await browser.newContext();
    try {
      await restricted.addInitScript(() =>
        Object.defineProperty(window, "localStorage", {
          get() {
            throw Error("unavailable");
          },
        }),
      );
      const p = await restricted.newPage();
      await p.goto(base + "mizufusen.html");
      await p.locator("#test-tree:not(:disabled)").click();
      await p.locator("#deeper").click();
      assert(
        (await p.locator("#floor-title").innerText()).includes("Ribbon Newt"),
      );
    } finally {
      await restricted.close();
    }
    const plain = await browser.newContext({ javaScriptEnabled: false });
    try {
      const p = await plain.newPage();
      await p.goto(base + "mizufusen.html");
      await p.locator("#math summary").click();
      assert((await p.locator("#math").innerText()).includes("133/120"));
      await p.locator('a[href="field-note-178.html"]').click();
      assert((await p.locator("h1").innerText()).includes("hook"));
    } finally {
      await plain.close();
    }
    console.log(
      "PASS at 320px with delayed startup, corrupt or unavailable saves, responsive race table, and no-JavaScript worked example and field letter.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
