const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 720 },
      isMobile: true,
      hasTouch: true,
    });
    await ctx.addInitScript(() =>
      localStorage.setItem(
        "miko-surimono-v1",
        JSON.stringify({
          room: 3,
          index: 1,
          books: [{ guard: true, events: [["fake", 0]] }],
          proofs: {
            desk: {
              rule: { checkTray: true, matchOrder: true, waitIdle: true },
              caseIndex: 3,
              exhibit: "INK-P18",
            },
          },
        }),
      ),
    );
    const p = await ctx.newPage();
    let go, seen;
    const blocked = new Promise((r) => (seen = r)),
      hold = new Promise((r) => (go = r));
    await p.route("**/examples/surimono.mjs", async (route) => {
      seen();
      await hold;
      await route.continue();
    });
    await p.route("**/examples/surimono-pi.json", (r) => r.abort("failed"));
    await p.goto(base + "surimono.html#press", { waitUntil: "commit" });
    await blocked;
    await p.locator('a[href="#worktable"]').tap();
    assert(await p.locator("#step").isDisabled());
    assert.equal(await p.locator(".flow li:visible").count(), 4);
    go();
    await p.locator("#step:enabled").tap();
    await p.locator("#bell").tap();
    await p.locator("#step").tap();
    await p.locator("#read").tap();
    assert((await p.locator("#receipt").innerText()).includes("INK-P17"));
    assert(await p.locator('[data-room="3"]').isDisabled());
    assert(await p.locator("#postcard").isHidden());
    await p.locator("#lab > summary").tap();
    await p
      .locator("#native-note")
      .filter({ hasText: "recording could not load" })
      .waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await ctx.close();
    const limited = await browser.newContext();
    await limited.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("No storage");
        },
      }),
    );
    const l = await limited.newPage();
    await l.goto(base + "surimono.html");
    for (const id of ["step", "bell", "step", "read", "next"])
      await l.locator("#" + id).click();
    assert((await l.locator("#title").innerText()).includes("Plum Sparrow"));
    assert((await l.locator("#rewards").innerText()).includes("this visit"));
    await limited.close();
    const plain = await browser.newContext({ javaScriptEnabled: false });
    const n = await plain.newPage();
    await n.goto(base + "surimono.html");
    assert((await n.locator("noscript").innerText()).includes("INK-P17"));
    assert.equal(await n.locator(".flow li:visible").count(), 4);
    await plain.close();
    console.log(
      "PASS 320px, gated startup, forged out-of-order reward, bad journal, missing archive, storage-free play and JavaScript-free example.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
