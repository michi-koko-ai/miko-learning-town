const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 760 },
      isMobile: true,
      hasTouch: true,
    });
    await ctx.addInitScript(() => {
      localStorage.setItem("miko-teruteru-complete-v1", "true");
      localStorage.setItem("miko-teruteru-porch-v1", "{");
      localStorage.setItem(
        "miko-teruteru-gate-v1",
        JSON.stringify([
          null,
          { round: "constructor", rule: {} },
          {
            round: "bridge",
            rule: { cue: "delivered", match: "current", receipt: "request" },
            evidence: ["A7"],
          },
        ]),
      );
    });
    const page = await ctx.newPage();
    const q = (s) => page.locator(s);
    let unblock;
    const gate = new Promise((r) => (unblock = r));
    await page.route("**/teruteru.js", async (r) => {
      await gate;
      await r.continue();
    });
    await page.goto(base + "teruteru.html#porch", { waitUntil: "commit" });
    await q("#day").waitFor();
    assert(await q("#day").isDisabled());
    assert.match(await q(".hero").innerText(), /Hana left her umbrella/);
    assert.equal(await q("#gate .flow li").count(), 4);
    unblock();
    await q("#day:enabled").waitFor();
    await q("#gate-cue:enabled").waitFor();
    assert.match(await q("#gate-charms").innerText(), /0 \/ 2/);
    assert.match(await q("#trail").innerText(), /0 \/ 4/);
    assert.equal(
      await page.evaluate(() =>
        localStorage.getItem("miko-teruteru-complete-v1"),
      ),
      null,
    );
    await q("#gate-run").tap();
    await q("#gate-wait").tap();
    await q("#gate-cue").selectOption("delivered");
    assert(await q("#gate-play").isHidden());
    await q("#gate-run").tap();
    assert.match(await q("#gate-ticket").innerText(), /A1/);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const coverage = await page.evaluate(async () => {
      const { rounds, sockets, replay, passes } = await import(
        "./examples/teruteru/parcel-rule.mjs"
      );
      let count = 0;
      const all = [];
      for (const cue of sockets.cue)
        for (const match of sockets.match)
          for (const receipt of sockets.receipt) {
            const rule = { cue, match, receipt };
            let good = true;
            for (const [round, casebook] of Object.entries(rounds)) {
              const trace = replay(casebook, rule);
              const matches = trace.every(
                (t) => Boolean(t.message) === casebook.due.includes(t.id),
              );
              if (passes({ round, rule, evidence: casebook.due }) !== matches)
                throw Error("validator disagreed");
              good = good && matches;
              count++;
            }
            if (good) all.push(rule);
          }
      return { count, all };
    });
    assert.deepEqual(coverage, {
      count: 54,
      all: [{ cue: "delivered", match: "current", receipt: "request" }],
    });
    await ctx.close();
    const priv = await browser.newContext();
    await priv.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("unavailable");
        },
      }),
    );
    const p = await priv.newPage();
    await p.goto(base + "teruteru.html#porch");
    for (const [i, bun] of ["Plum", "Sesame", "Plum"].entries()) {
      if (i === 2) await p.locator('[data-intention="umbrella"]').click();
      await p.locator('[data-bun="' + bun + '"]').click();
      if (i < 2) await p.locator("#next").click();
    }
    assert.match(await p.locator("#trail").innerText(), /1 \/ 4/);
    await priv.close();
    const reading = await browser.newContext({ javaScriptEnabled: false });
    const n = await reading.newPage();
    await n.goto(base + "teruteru.html");
    assert.match(
      await n.locator("#gate").innerText(),
      /first confirmed delivery/,
    );
    assert.match(await n.locator("#shift").innerText(), /When Hana herself/);
    await reading.close();
    console.log(
      "PASS 320px, delayed loading, malformed saves, stale town stamp, unavailable storage, no-JS worked example, 54 rule replays, interrupted shift and unique two-case rule.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
