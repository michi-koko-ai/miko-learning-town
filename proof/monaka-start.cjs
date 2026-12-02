const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 700 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    try {
      await ctx.addInitScript(() =>
        localStorage.setItem(
          "miko-monaka-v1",
          JSON.stringify({
            guest: "constructor",
            orders: {
              koko: {
                start: "original",
                moves: ["press"],
                receipts: ["Waiting"],
              },
            },
            wins: [{ action: "press", evidence: "valid" }],
            permanent: [1, 2, 3],
            level: 8,
            chart: {},
            probeWord: ["boil"],
            trial: { before: null },
            recall: "yes",
            budget: -1,
          }),
        ),
      );
      const p = await ctx.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      let seen, go;
      const reached = new Promise((r) => (seen = r)),
        wait = new Promise((r) => (go = r));
      await p.route("**/examples/monaka.mjs", async (route) => {
        seen();
        await wait;
        await route.continue();
      });
      await p.goto(base + "monaka.html#kitchen", { waitUntil: "commit" });
      await reached;
      await p.locator('a[href="#counter"]').tap();
      assert(await p.locator('[data-action="press"]').isDisabled());
      assert.equal(await p.locator(".recipe li:visible").count(), 4);
      go();
      await p.locator('[data-step="2"]:not(:disabled)').tap();
      await p
        .locator("#demo")
        .filter({ hasText: "Filled shell · Waiting" })
        .waitFor();
      assert(await p.locator('[data-room="1"]').isDisabled());
      assert(await p.locator("#trophy").isHidden());
      assert.equal(await p.locator("#guest").inputValue(), "koko");
      assert.equal(await p.locator("#budget").inputValue(), "2");
      await p.locator('[data-action="press"]').tap();
      await p.locator("#lamp").filter({ hasText: "Ready" }).waitFor();
      await p.locator("#check").tap();
      await p.locator("#trace").tap();
      assert.equal(await p.locator("#witness li").count(), 3);
      await p.locator("#deploy").tap();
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
            throw Error("blocked");
          },
        }),
      );
      const p = await restricted.newPage();
      await p.goto(base + "monaka.html");
      await p.locator('[data-action="press"]').click();
      await p.locator("#lamp").filter({ hasText: "Ready" }).waitFor();
      await p.locator("#guest").selectOption("michi");
      await p.locator('[data-action="fill"]').click();
      await p.locator('[data-action="press"]').click();
      await p
        .locator("#counter-status")
        .filter({ hasText: "serve Michi" })
        .waitFor();
    } finally {
      await restricted.close();
    }
    const plain = await browser.newContext({ javaScriptEnabled: false });
    try {
      const p = await plain.newPage();
      await p.goto(base + "monaka.html");
      assert.equal(await p.locator(".recipe li:visible").count(), 4);
      assert(
        (await p.locator("#counter").innerText()).includes("Only the last"),
      );
      await p.locator("#blueprint details summary").click();
      await p
        .locator("#blueprint details")
        .getByText(/Pressing an open shell crushes it/)
        .waitFor();
      await p
        .getByRole("link", { name: /read the worked kitchen story/i })
        .click();
      await p
        .locator("h1")
        .filter({ hasText: "Two trays, one lamp" })
        .waitFor();
    } finally {
      await plain.close();
    }
    console.log(
      "PASS 320px delayed module, corrupt receipt, rejected unearned seals, responsive editor, restricted storage and no-JavaScript illustrated recipe and field letter.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
