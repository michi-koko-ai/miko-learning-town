const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 740 },
      isMobile: true,
      hasTouch: true,
    });
    await ctx.addInitScript(() => {
      localStorage.setItem(
        "miko-hoshizora-tickets-v1",
        JSON.stringify([
          null,
          { id: "echo", commands: ["bogus", "ring"] },
          { id: "first", commands: ["ring"] },
        ]),
      );
      localStorage.setItem("miko-hoshizora-paper-v1", "{");
      localStorage.setItem("miko-hoshizora-complete-v1", "true");
    });
    const p = await ctx.newPage(),
      q = (s) => p.locator(s);
    let go, seen;
    const ready = new Promise((r) => (seen = r)),
      release = new Promise((r) => (go = r));
    await p.route("**/hoshizora.mjs", async (r) => {
      seen();
      await release;
      await r.continue();
    });
    await p.goto(base + "hoshizora.html#depot", { waitUntil: "commit" });
    await ready;
    await q('a[href="#cabinet"]').tap();
    assert(await q("#ride").isDisabled());
    assert.match(await q("#cabinet").innerText(), /A model proposes a move/);
    go();
    await q("#rail-controls:enabled").waitFor();
    await q("#paper-controls:enabled").waitFor();
    assert.match(await q("#book").innerText(), /0 \/ 3/);
    assert.match(await q("#paper-stamps").innerText(), /0 \/ 3/);
    assert.equal(
      await p.evaluate(() =>
        localStorage.getItem("miko-hoshizora-complete-v1"),
      ),
      null,
    );
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await ctx.close();
    const priv = await browser.newContext();
    await priv.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("blocked");
        },
      }),
    );
    const n = await priv.newPage();
    await n.goto(base + "hoshizora.html#route-lab");
    assert(await n.locator("#trial-goal").isVisible());
    for (const id of ["read", "ask", "late", "approve", "send"])
      await n.locator('[data-paper="' + id + '"]').click();
    assert.match(await n.locator("#paper-stamps").innerText(), /1 \/ 3/);
    await n.locator("#delegate").click();
    for (let i = 0; i < 4; i++) {
      await n.locator("#propose").click();
      await n.locator("#dispatch").click();
    }
    await n.locator("#ring").click();
    assert.match(await n.locator("#book").innerText(), /1 \/ 3/);
    await priv.close();
    const staticCtx = await browser.newContext({ javaScriptEnabled: false });
    const s = await staticCtx.newPage();
    await s.goto(base + "hoshizora.html");
    assert.match(
      await s.locator("#cabinet").innerText(),
      /Two destinations share/,
    );
    assert.match(
      await s.locator("#paper-desk").innerText(),
      /Hana chooses ten/,
    );
    assert.equal(await s.locator("#paper-desk .flow li").count(), 4);
    await staticCtx.close();
    console.log(
      "PASS first move before and after module readiness, 320px, old stamp, invalid records, unavailable storage, native details deep link and static worked examples.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
