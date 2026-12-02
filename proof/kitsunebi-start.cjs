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
    await small.addInitScript(() => {
      localStorage.setItem(
        "miko-kitsunebi-v1",
        JSON.stringify({
          chapter: 3,
          wishes: [["bad"], ["prefix"], ["cycle"]],
          tapes: [[["issue"]]],
          invites: { "atomic/blink": { moves: ["pickup"], answer: "yes" } },
          foxWin: ["refer"],
        }),
      );
      localStorage.setItem("miko-kitsunebi-moon-v1", "true");
    });
    const p = await small.newPage();
    let release, arrival;
    const held = new Promise((r) => (release = r)),
      waiting = new Promise((r) => (arrival = r));
    await p.route("**/examples/kitsunebi/shrine.mjs", async (r) => {
      arrival();
      await held;
      await r.continue();
    });
    await p.route("**/examples/kitsunebi/*.json", (r) => r.abort());
    await p.goto(base + "kitsunebi.html#shrine", { waitUntil: "commit" });
    await waiting;
    await p.locator('a[href="#play"]').tap();
    assert(await p.locator('[data-a="issue"]').isDisabled());
    assert(await p.locator('[data-spot="issue"]').isDisabled());
    assert.equal(await p.locator(".roles li").count(), 4);
    release();
    await p.locator('[data-a="issue"]:enabled').tap();
    assert.match(await p.locator("#coins").innerText(), /1 issued/);
    assert(await p.locator('[data-chapter="3"]').isDisabled());
    assert(await p.locator("#duel").isHidden());
    assert.equal(
      await p.evaluate(() => localStorage.getItem("miko-kitsunebi-moon-v1")),
      null,
    );
    await p.locator("#lab > summary").tap();
    await p.locator("#checks").filter({ hasText: "could not load" }).waitFor();
    assert(await p.locator("#step").isDisabled());
    await p.locator("#pi > summary").tap();
    await p.locator("#p-note").filter({ hasText: "could not load" }).waitFor();
    assert(await p.locator("#p-rule").isDisabled());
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
          throw Error("disabled");
        },
      }),
    );
    const t = await temp.newPage();
    await t.goto(base + "kitsunebi.html");
    for (const a of ["issue", "issue"])
      await t.locator('[data-a="' + a + '"]').click();
    await t.locator('[data-j="bad"]').click();
    await t.locator("#next").click();
    assert.match(await t.locator("#stage").innerText(), /Intermediate/i);
    assert.match(await t.locator("#stars").innerText(), /this visit/);
    await temp.close();
    const plain = await browser.newContext({ javaScriptEnabled: false });
    const n = await plain.newPage();
    await n.goto(base + "kitsunebi.html");
    assert.match(await n.locator("noscript").innerText(), /fourth/);
    assert.equal(await n.locator(".roles li:visible").count(), 4);
    await plain.close();
    console.log(
      "PASS delayed entry, broken saves, unavailable workshop recordings, storage-free wish progress, static agent diagram and 320px layout.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
