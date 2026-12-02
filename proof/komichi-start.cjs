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
    });
    await ctx.addInitScript(() =>
      localStorage.setItem(
        "miko-komichi-v1",
        '{"room":3,"induction":[],"seals":[42,true,{}],"history":[[[42,0]]]}',
      ),
    );
    const p = await ctx.newPage();
    let unblock, reached;
    const entered = new Promise((r) => (reached = r)),
      hold = new Promise((r) => (unblock = r));
    await p.route("**/examples/komichi.mjs", async (route) => {
      reached();
      await hold;
      await route.continue();
    });
    await p.goto(base + "komichi.html#crossing", { waitUntil: "commit" });
    await entered;
    assert(await p.locator('[data-dir="1"]').isDisabled());
    assert(await p.locator(".hero").isVisible());
    await p.locator('a[href="#play"]').tap();
    unblock();
    await p.locator('[data-dir="1"]:enabled').tap();
    assert(await p.locator('[data-room="3"]').isDisabled());
    assert(
      (await p.locator("#positions").innerText()).includes("Real deliveries 0"),
    );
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
          throw Error("Unavailable");
        },
      }),
    );
    const q = await limited.newPage();
    await q.goto(base + "komichi.html");
    await q.locator('[data-dir="1"]').click();
    await q.locator("#real").click();
    await q.locator('[data-dir="1"]').click();
    await q.locator("#next").click();
    assert((await q.locator("#room-title").innerText()).includes("Sparrow"));
    assert((await q.locator("#badges").innerText()).includes("this visit"));
    await limited.close();
    const fail = await browser.newContext();
    await fail.addInitScript(() => {
      window.Worker = class {
        constructor() {
          throw Error("worker unavailable");
        }
      };
    });
    const f = await fail.newPage();
    await f.goto(base + "komichi.html");
    await f.locator("#workshop summary").click();
    await f.locator("#lab button").click();
    assert((await f.locator("#lab-note").innerText()).includes("Retry"));
    assert(await f.locator("#download").isHidden());
    await fail.close();
    const plain = await browser.newContext({ javaScriptEnabled: false });
    const n = await plain.newPage();
    await n.goto(base + "komichi.html");
    assert((await n.locator("noscript").innerText()).includes("F1"));
    assert.equal(await n.locator(".flow li:visible").count(), 4);
    await plain.close();
    console.log(
      "PASS delayed startup, 320px touchscreen, invalid journal, unavailable storage, unavailable worker, no-JS lesson",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
