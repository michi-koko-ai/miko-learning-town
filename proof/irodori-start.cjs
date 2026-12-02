const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 320, height: 760 } });
    const p = await ctx.newPage();
    await p.goto(base + "walk.html#at/irodori.html%23orders");
    await p
      .locator("#door-name")
      .filter({ hasText: "Irodori Card Press" })
      .waitFor();
    await p.locator("#door-enter").click();
    await p.locator("#press-controls:enabled").waitFor();
    assert.equal(
      await p
        .locator(".lesson-purpose .brief-nav a")
        .first()
        .getAttribute("href"),
      "school.html#unit/route-03",
    );
    await p
      .getByRole("link", { name: "Back to my street", exact: true })
      .click();
    await p
      .locator("#door-name")
      .filter({ hasText: "Irodori Card Press" })
      .waitFor();
    await p.goto(base + "pocket-map.html#expert");
    await p
      .locator("details")
      .filter({ has: p.locator('a[href*="irodori.html?study=route-11"]') })
      .locator("summary")
      .click();
    await p.locator('a[href*="irodori.html?study=route-11"]').first().click();
    assert.equal(
      await p
        .locator(".lesson-purpose .brief-nav a")
        .first()
        .getAttribute("href"),
      "school.html#unit/route-11",
    );
    await p.evaluate(() => {
      localStorage.setItem("miko-irodori-complete-v1", "true");
      localStorage.setItem(
        "irodori-proof-v1/first-0",
        '{"capacity":1,"page":"moon-night"}',
      );
      localStorage.setItem(
        "miko-irodori-commission-v1/express",
        '{"plate":1,"ranker":"exact","reader":"row","capacity":9}',
      );
    });
    await p.reload();
    await p.locator("#book").filter({ hasText: "0 / 3" }).waitFor();
    await p.locator("#commissions").filter({ hasText: "0 / 2" }).waitFor();
    assert.equal(
      await p.evaluate(() => localStorage.getItem("miko-irodori-complete-v1")),
      "false",
    );
    const peer = await ctx.newPage();
    await peer.goto(base + "irodori.html#orders");
    for (const id of ["print", "load", "read-cart", "deliver"])
      await peer.locator("#" + id).press("Enter");
    await p.locator("#book").filter({ hasText: "1 / 3" }).waitFor();
    await peer.evaluate(() =>
      localStorage.setItem("irodori-proof-v1/first-0", "broken"),
    );
    await p.locator("#book").filter({ hasText: "0 / 3" }).waitFor();
    await ctx.close();
    const priv = await b.newPage();
    await priv.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("blocked");
        },
      }),
    );
    await priv.goto(base + "irodori.html#night");
    for (const id of ["print", "load", "read-cart", "deliver"])
      await priv.locator("#" + id).click();
    await priv
      .locator("#book")
      .filter({ hasText: "1 / 3 · saved for this visit" })
      .waitFor();
    const lag = await b.newPage();
    let release, arrived;
    const wait = new Promise((done) => (arrived = done)),
      allow = new Promise((done) => (release = done));
    await lag.route("**/irodori.js", async (r) => {
      arrived();
      await allow;
      await r.continue();
    });
    await lag.goto(base + "irodori.html#orders", { waitUntil: "commit" });
    await wait;
    assert(await lag.locator("#print").isDisabled());
    assert((await lag.locator("#question").textContent()).includes("Plum"));
    release();
    await lag.locator("#press-controls:enabled").waitFor();
    const mute = await b.newContext({ javaScriptEnabled: false });
    const s = await mute.newPage();
    await s.goto(base + "irodori.html#night");
    await s.locator("#night details summary").click();
    assert((await s.locator("#night details").innerText()).includes("19:10"));
    assert(await s.locator("#serve").isDisabled());
    console.log(
      "PASS street and expert route, keyboard and 320px, cross-tab stamp, corrupt records, blocked storage, delayed script and static examples.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
