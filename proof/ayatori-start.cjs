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
        "miko-ayatori-v1",
        JSON.stringify({
          act: 3,
          tickets: [{ caseId: "plum", events: ["ring"] }],
          proofs: [{ returned: { caseId: "plum", events: ["lookup"] } }],
          shown: true,
          prize: { pack: "receipt", mismatch: "return", existing: "inspect" },
        }),
      ),
    );
    const p = await small.newPage();
    let unlock, requested;
    const held = new Promise((r) => (unlock = r)),
      arrived = new Promise((r) => (requested = r));
    await p.route("**/examples/ayatori.mjs", async (r) => {
      requested();
      await held;
      await r.continue();
    });
    await p.route("**/examples/ayatori-strands.json", (r) => r.abort());
    await p.goto(base + "ayatori.html#theatre", { waitUntil: "commit" });
    await arrived;
    await p.locator('a[href="#play"]').tap();
    assert(await p.locator("#lookup").isDisabled());
    assert(await p.locator("#keeper").isDisabled());
    assert.equal(await p.locator(".parts li:visible").count(), 4);
    unlock();
    await p.locator("#lookup:enabled").tap();
    assert.match(await p.locator("#local").innerText(), /PLUM-A17/);
    assert(await p.locator('[data-act="3"]').isDisabled());
    assert(await p.locator("#print").isHidden());
    await p.locator("#native > summary").tap();
    await p
      .locator("#native-row")
      .filter({ hasText: "recording could not load" })
      .waitFor();
    assert(await p.locator("#advance").isDisabled());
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
    const open = await temp.newPage();
    await open.goto(base + "ayatori.html");
    await open.locator("#lookup").click();
    await open.locator("#envelope").selectOption("send-slip");
    for (const key of ["send", "ring", "finish", "finish"])
      await open.locator("#" + key).click();
    await open.locator('[data-answer="ready"]').click();
    await open.locator("#next").click();
    assert.match(await open.locator("#lesson").innerText(), /graph/);
    assert.match(await open.locator("#prizes").innerText(), /this visit/);
    await temp.close();
    const plain = await browser.newContext({ javaScriptEnabled: false });
    const n = await plain.newPage();
    await n.goto(base + "ayatori.html");
    assert.match(await n.locator("noscript").innerText(), /PLUM-A17/);
    assert.equal(await n.locator(".parts li:visible").count(), 4);
    await plain.close();
    console.log(
      "PASS 320px, delayed startup, invalid saves and reward, missing archive, storage-free act progression and static agent flow.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
