const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 },
        film = capture && width === 1120;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: width < 500,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "miko-suzu-")),
                size: viewport,
              },
            }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const hit = async (sel) => {
        const l = p.locator(sel);
        if (width < 500) await l.tap();
        else await l.press("Enter");
        if (film) await p.waitForTimeout(220);
      };
      const see = (sel, text) =>
        p.locator(sel).filter({ hasText: text }).first().waitFor();
      const shot = async (name, sel) => {
        await p.locator(sel).scrollIntoViewIfNeeded();
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(
              __dirname,
              "suzunari-" + width + "-" + name + ".jpg",
            ),
            quality: 85,
          });
        if (film) await p.waitForTimeout(1600);
      };
      const fit = async () =>
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      const bells = async () => {
        for (let i = 0; i < 3; i++) await hit('[data-bell="' + i + '"]');
      };
      const tag = async (name) => hit('[data-tag="' + name + '"]');
      async function dropSlip(name) {
        await p.locator(".sorting-shelf").scrollIntoViewIfNeeded();
        const center = async (sel) => {
          const b = await p.locator(sel).boundingBox();
          return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        };
        const from = await center("#paper-slip"),
          to = await center('[data-tag="' + name + '"]');
        if (width >= 500) {
          await p.mouse.move(from.x, from.y);
          await p.mouse.down();
          await p.mouse.move(to.x, to.y, { steps: 10 });
          await p.mouse.up();
        } else {
          const finger = await ctx.newCDPSession(p);
          await finger.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [from],
          });
          await finger.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [to],
          });
          await finger.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
          await finger.detach();
        }
        assert.equal(await p.locator("#paper-slip.carried").count(), 0);
      }
      await p.goto(base);
      await see("#learn-title", "What is an AI agent");
      await p
        .getByText("More practice on Bakery Lane", { exact: true })
        .click();
      await p
        .getByRole("link", {
          name: "Walk to Suzunari Bell Bakery",
          exact: true,
        })
        .click();
      await see("#door-name", "Suzunari Bell Bakery");
      await hit("#door-enter");
      await p.locator("#shift:enabled").waitFor();
      await see(".learn-goal", "observed zero");
      await p.locator(".picture img").evaluate((i) => i.decode());
      await fit();
      await shot("shop", ".opening");
      assert.equal(await p.locator("#order option:disabled").count(), 5);
      assert.equal(await p.locator('[data-bell="1"]').isDisabled(), true);
      await bells();
      await shot("sort", ".sorting-shelf");
      await dropSlip("unknown");
      await see("#note", "valid count");
      await dropSlip("empty");
      await see("#progress", "1 / 6");
      assert.equal(await p.locator("#chimes li.earned").count(), 1);
      await shot("empty", "#slips");
      await hit("#next");
      await bells();
      await tag("empty");
      await see("#note", "contains an error");
      await tag("unknown");
      assert.equal(await p.locator("#send").isDisabled(), true);
      await hit("#handoff");
      await see("#progress", "2 / 6");
      await hit("#next");
      await bells();
      await tag("stocked");
      await hit("#next");
      await bells();
      await tag("unknown");
      await see("#slips", "invocations this turn: 0");
      await hit("#send");
      await bells();
      await tag("unknown");
      await hit("#handoff");
      await see("#note", "Replay");
      await see("#progress", "3 / 6");
      await hit("#again");
      await bells();
      await tag("unknown");
      await p.locator("#bun").selectOption("plum");
      await hit("#send");
      await bells();
      await tag("stocked");
      await see("#progress", "4 / 6");
      await hit("#next");
      await bells();
      await tag("unknown");
      await shot("repair", "#repair");
      await p.locator("#tool").selectOption("readTray");
      await hit("#send");
      await bells();
      await tag("stocked");
      await see("#progress", "5 / 6");
      await hit("#next");
      await bells();
      await tag("unknown");
      await hit("#send");
      await bells();
      await tag("stocked");
      await see("#progress", "6 / 6");
      await hit("#next");
      await p.waitForURL((u) => u.hash === "#workshop");
      for (const [mode, budget, fault, outcome] of [
        ["pi", "2", "unknown", "one bun"],
        ["default", "2", "unknown", "run stopped"],
        ["default", "1", "offline", "unknown"],
        ["raise", "2", "offline", "run stopped"],
        ["raise", "2", "empty", "sold out"],
      ]) {
        await p.locator("#mode").selectOption(mode);
        await p.locator("#budget").selectOption(budget);
        await p.locator("#fault").selectOption(fault);
        await hit("#trial");
        await see("#trace-out", "Outcome · " + outcome);
        await fit();
      }
      for (const [client, wrong, right] of [
        ["smith", "default", "pi"],
        ["operator", "pi", "raise"],
        ["clerk", "raise", "default"],
      ]) {
        await p.locator("#client").selectOption(client);
        await p.locator("#mode").selectOption(wrong);
        await hit("#test-rig");
        await see("#test-out h4", "Check again");
        await p.locator("#mode").selectOption(right);
        await hit("#test-rig");
        await see("#test-out .note", "Both orders passed");
        assert.equal(
          await p.locator("#test-out h4").filter({ hasText: "Pass" }).count(),
          2,
        );
        if (client === "operator") await shot("rig", "#test-out");
      }
      await see("#commissions", "3 / 3");
      await p.reload();
      await see("#progress", "6 / 6");
      await see("#commissions", "3 / 3");
      await p.goto(base + "school.html#unit/route-04");
      await p
        .locator('a[href="suzunari.html?study=route-04#workshop"]')
        .first()
        .click();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-04",
      );
      const zip = await p.request.get(base + "examples/suzunari-workshop.zip");
      assert.equal(zip.status(), 200);
      assert.equal((await zip.body()).readUInt16LE(), 0x4b50);
      await p.goto(base + "field-note-197.html");
      await p.locator("town-flow").waitFor();
      await fit();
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
          path.join(__dirname, "suzunari.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "Bakery Lane, six tickets, wrong stock stamps, exhausted coupons, failed and repaired calls, six saved bells, five practice configurations, three two-condition work orders, saved ribbons, course return, download, letter and layout.",
      );
    }
    const ns = await browser.newContext({ javaScriptEnabled: false });
    const n = await ns.newPage();
    await n.goto(base + "suzunari.html");
    assert.ok(await n.locator("#order").isDisabled());
    await n
      .locator("noscript p")
      .filter({ hasText: "stock is unknown" })
      .waitFor();
    await ns.close();
    const privatePage = await browser.newPage();
    await privatePage.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("disabled");
      };
    });
    await privatePage.goto(base + "suzunari.html#counter");
    await privatePage.locator("#shift:enabled").waitFor();
    for (const b of await privatePage.locator("[data-bell]").all())
      await b.click();
    await privatePage.locator('[data-tag="empty"]').click();
    await privatePage
      .locator("#note")
      .filter({ hasText: "lasts for this visit" })
      .waitFor();
    await privatePage.locator("#next").click();
    assert.equal(await privatePage.locator("#order").inputValue(), "rain");
    await privatePage.close();
    console.log(
      "PASS static worked case, disabled no-script controls, and in-session rewards with storage blocked.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
