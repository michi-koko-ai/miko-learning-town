const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process"),
  { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const b = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 },
        film = capture && width === 1120;
      const ctx = await b.newContext({
          viewport,
          hasTouch: width < 500,
          reducedMotion: "reduce",
          ...(film
            ? {
                recordVideo: {
                  dir: fs.mkdtempSync(path.join(os.tmpdir(), "miko-crumb-")),
                  size: viewport,
                },
              }
            : {}),
        }),
        p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const enter = async (l) => {
        if (width < 500) await l.tap();
        else await l.press("Enter");
        if (film) await p.waitForTimeout(550);
      };
      const btn = (name) => enter(p.getByRole("button", { name, exact: true })),
        hit = (sel) => enter(p.locator(sel));
      const see = (sel, txt) =>
        p.locator(sel).filter({ hasText: txt }).first().waitFor();
      const shot = async (label, sel) => {
        await p.locator(sel).scrollIntoViewIfNeeded();
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(__dirname, "crumb-" + width + "-" + label + ".jpg"),
            quality: 82,
          });
        if (film) await p.waitForTimeout(2300);
      };
      const fit = async () =>
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      await p.goto(base);
      await hit("#breakfast-start");
      await p.locator("#order-counter #parts.ready").waitFor();
      assert.equal(await p.locator("#parts .role-stamp").count(), 5);
      await see("#acting-role", "Model");
      await hit('[data-inspect="runtime"]');
      await see("#role-reading", "keeps the goal");
      await see("#acting-role", "Model");
      await btn("Ask the model about breakfast");
      await btn("Give the helper a way to look");
      await btn("Attach the tray reader");
      await btn("Try buyBun(plum)");
      await see("#role-reading", "Rejected buyBun(plum)");
      await see("#acting-role", "Harness");
      await hit(".counter-log summary");
      await see("#trace", "Rejected buyBun(plum)");
      await fit();
      await shot("harness", "#parts");
      await btn("Run readTray(plum)");
      await see("#acting-role", "Tool");
      await see("#trace", "Tool returned 2 at 2 coins");
      await see("#role-reading", "2 plum left");
      await btn("Put the slip in the case");
      await btn("Hand over a name only");
      await see("#role-reading", "Filed the name only");
      await btn("Ring the shift bell");
      await see("#feedback", "no tray slip");
      await see("#trace", "Next clerk could not recover the tray slip");
      await btn("File the order and tray slip");
      await p.reload();
      await see("#role-reading", "Filed the goal and slip");
      await btn("Ring the shift bell");
      await see("#acting-role", "Model again");
      await btn("Tell the guest it fits the purse");
      await see("#acting-role", "Order complete");
      await p.locator('#after-receipt a[href="#crumb-case"]').click();
      for (const [i, right] of ["source", "case", "reply"].entries()) {
        const wrong = right === "source" ? "case" : "source";
        await see("#crumb-reply", "It fits the purse.");
        await hit('[data-repair="' + wrong + '"]');
        await see("#crumb-result", "still hears the wrong answer");
        if (i === 1) {
          await see("#crumb-tool", "Today");
          await see("#crumb-file", "Yesterday");
          await shot("mystery", "#crumb-trace");
        }
        await hit('[data-repair="' + right + '"]');
        assert.equal(
          await p.locator("#crumb-trace .earlier-slip").count(),
          3 - i,
        );
        assert.equal(await p.locator("#crumb-trace .caught-sprite").count(), 1);
        await see("#crumb-result", "Sprite caught");
        await see("#crumb-reply", "raising the budget");
        await see("#crumb-stamps", i + 1 + " / 3");
        assert.equal(
          await p
            .locator("#crumb-guests li")
            .filter({ hasText: "Current evidence and correct reply" })
            .count(),
          3,
        );
        await fit();
        if (i === 2) {
          await shot("stamps", "#crumb-result");
          await see("#crumb-graduated", "evaluation practice");
        } else await hit("#crumb-next");
      }
      await p.reload();
      await see("#crumb-stamps", "3 / 3");
      await p.goto(base + "walk.html#at/breakfast-order.html%23crumb-case");
      await see("#door-name", "Flour Sprite");
      await hit("#door-enter");
      await see(".learn-goal", "test a targeted repair");
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-01",
      );
      await p.goto(base + "school.html#unit/route-07");
      await p
        .locator('a[href="breakfast-order.html?study=route-07#crumb-case"]')
        .first()
        .click();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-07",
      );
      await p.goto(base + "field-note-195.html");
      assert.ok(await p.locator("town-flow").count());
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "crumb.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "town start, five live roles, denied purchase, correct lookup, missing handoff, recovery after reload, three wrong and right interventions, transfer trays, stamps, both curriculum routes and field letter",
      );
    }
    const off = await b.newContext({ javaScriptEnabled: false });
    const pp = await off.newPage();
    await pp.goto(base + "breakfast-order.html#crumb-case");
    await pp
      .locator("#crumb-example[open] p")
      .filter({ hasText: "mistake appears on the tool slip" })
      .waitFor();
    assert.ok(await pp.locator("#crumb-window").isDisabled());
    assert.ok(await pp.locator("#parts [data-role=tool] span").isVisible());
    await off.close();
    const isolated = await b.newContext();
    await isolated.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("unavailable");
      };
    });
    const page = await isolated.newPage();
    await page.route(
      (u) => u.href.split("?")[0] === new URL("breakfast-order.mjs", base).href,
      (r) => r.abort("failed"),
    );
    await page.goto(base + "breakfast-order.html#crumb-case");
    await page.locator('[data-repair="source"]').click();
    assert.match(
      await page.locator("#crumb-result").innerText(),
      /lasts for this visit/,
    );
    await page.locator("#crumb-next").click();
    assert.match(await page.locator("#crumb-stamps").innerText(), /1 \/ 3/);
    await isolated.close();
    console.log(
      "PASS no-JavaScript worked receipts, independent mystery when the main order module fails, and storage-free stamps during the visit.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
