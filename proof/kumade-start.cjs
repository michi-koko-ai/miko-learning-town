const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const small = await browser.newContext({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 320, height: 720 },
    });
    await small.addInitScript(() =>
      localStorage.setItem(
        "miko-kumade-v1",
        JSON.stringify({
          round: 3,
          proofs: [{ wait: { menu: "bad", events: ["wrap"] } }],
          files: ["K12"],
          prize: {
            scope: "issue",
            join: "selected",
            failure: "hold",
            seal: "once",
          },
        }),
      ),
    );
    const p = await small.newPage();
    let unlock, requested;
    const held = new Promise((r) => (unlock = r)),
      arrived = new Promise((r) => (requested = r));
    await p.route("**/examples/kumade.mjs", async (r) => {
      requested();
      await held;
      await r.continue();
    });
    await p.route("**/examples/kumade-runs.json", (r) => r.abort());
    await p.goto(base + "kumade.html#fair", { waitUntil: "commit" });
    await arrived;
    await p.locator('a[href="#play"]').tap();
    assert(await p.locator("#work").isDisabled());
    assert(await p.locator('#stalls [data-place="fan"]').isDisabled());
    assert.equal(await p.locator(".parts li").count(), 4);
    unlock();
    await p.locator('.lane [data-place="fan"]:enabled').tap();
    await p.locator("#work").tap();
    assert.match(await p.locator("#fan-state").innerText(), /Delivered/);
    assert(await p.locator('[data-round="3"]').isDisabled());
    assert(await p.locator("#souvenir").isHidden());
    await p.locator("#native > summary").tap();
    await p.locator("#strands").filter({ hasText: "could not load" }).waitFor();
    assert(await p.locator("#lab-rule").isDisabled());
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await small.close();
    const temp = await browser.newContext();
    await temp.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("blocked");
        },
      }),
    );
    const t = await temp.newPage();
    await t.goto(base + "kumade.html");
    for (const answer of ["waiting", "one"]) {
      await t.locator('.lane [data-place="fan"]').click();
      await t.locator("#work").click();
      await t.locator('.lane [data-place="wrap"]').click();
      await t.locator('[data-answer="' + answer + '"]').click();
      if (answer === "waiting") await t.locator("#reset").click();
    }
    await t.locator("#next").click();
    assert.match(await t.locator("#level").innerText(), /Intermediate/i);
    assert.match(await t.locator("#awards").innerText(), /this visit/);
    await temp.close();
    const plain = await browser.newContext({ javaScriptEnabled: false }),
      n = await plain.newPage();
    await n.goto(base + "kumade.html");
    assert.match(await n.locator("noscript").innerText(), /fan arrives first/);
    assert.equal(await n.locator(".flow li:visible").count(), 4);
    await plain.close();
    console.log(
      "PASS 320px, delayed startup, corrupt saves, recording outage, storage-free progression, static worked example and flow.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
