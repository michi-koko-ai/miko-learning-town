const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 700 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    try {
      await ctx.addInitScript(() =>
        localStorage.setItem(
          "miko-narabikae-v1",
          JSON.stringify({
            wins: [{ claim: "B", cards: [0, 2, 1] }],
            permanent: [true, true, true],
            level: 9,
            board: -8,
            rule: { blank: "toString" },
            guest: "no",
            stamp: [{}],
            opened: [3, 0],
          }),
        ),
      );
      const p = await ctx.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      let release, seen;
      const blocked = new Promise((resolve) => (release = resolve)),
        capturing = new Promise((resolve) => (seen = resolve));
      await p.route("**/examples/narabikae-records.json", async (r) => {
        seen();
        await blocked;
        await r.continue();
      });
      await p.goto(base + "narabikae.html#station", { waitUntil: "commit" });
      await capturing;
      await p.locator('a[href="#counter"]').tap();
      assert(await p.locator('[data-slot="0"]').isDisabled());
      assert(
        (await p.locator("#counter-status").innerText()).includes("two coins"),
      );
      release();
      await p.locator('[data-clerk="gate"]').tap();
      await p.locator("#send").tap();
      assert(
        (await p.locator("#counter-status").innerText()).includes(
          "fare is two coins",
        ),
      );
      assert(await p.locator("#trophy").isHidden());
      assert(await p.locator('[data-room="1"]').isDisabled());
      assert.equal(await p.locator("#blank").inputValue(), "none");
      await p.locator("#transfer").tap();
      assert(
        (await p.locator("#shift-status").innerText()).includes("6 matching"),
      );
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= 320),
      );
      assert.deepEqual(errors, []);
    } finally {
      await ctx.close();
    }
    const limited = await browser.newContext();
    try {
      await limited.addInitScript(() =>
        Object.defineProperty(window, "localStorage", {
          get() {
            throw Error("unavailable");
          },
        }),
      );
      const p = await limited.newPage();
      await p.goto(base + "narabikae.html");
      await p.locator('[data-clerk="gate"]').click();
      await p.locator("#send").click();
      await p.locator("#badges").click();
      await p.locator("#send").click();
      await p.locator("#stamp:visible").waitFor();
    } finally {
      await limited.close();
    }
    const offline = await browser.newContext();
    try {
      const p = await offline.newPage();
      await p.route("**/examples/narabikae-records.json", (r) => r.abort());
      await p.goto(base + "narabikae.html");
      await p
        .locator("#counter-status")
        .filter({ hasText: "Reload to retry" })
        .waitFor();
      assert(await p.locator('[data-slot="0"]').isDisabled());
      await p.locator('a[href="field-note-179.html"]').click();
      await p.locator("town-flow").waitFor();
    } finally {
      await offline.close();
    }
    const plain = await browser.newContext({ javaScriptEnabled: false });
    try {
      const p = await plain.newPage();
      await p.goto(base + "narabikae.html");
      assert(
        (await p.locator("#counter-status").innerText()).includes("two coins"),
      );
      assert.equal(await p.locator("#counter-flow li:visible").count(), 4);
      await p.locator('a[href="field-note-179.html"]').click();
      await p
        .locator("h1")
        .filter({ hasText: "letter that bought a fare" })
        .waitFor();
    } finally {
      await plain.close();
    }
    console.log(
      "PASS at 320px with delayed data, invalid rewards, unavailable storage, failed capture fetch and a no-JavaScript worked example.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
