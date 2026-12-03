const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 };
      const filming = capture && width === 1120;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: width < 500,
        reducedMotion: filming ? "no-preference" : "reduce",
        ...(filming
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "haji-film-")),
                size: viewport,
              },
            }
          : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(15000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const see = (sel, txt) =>
        p.locator(sel).filter({ hasText: txt }).first().waitFor();
      const hit = async (sel) => {
        const node = p.locator(sel);
        if (width < 500) await node.tap();
        else await node.press("Enter");
        if (filming) await p.waitForTimeout(350);
      };
      const shot = async (name, sel) => {
        await p
          .locator(sel)
          .evaluate((n) =>
            n.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        if (filming) await p.waitForTimeout(2600);
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(
              __dirname,
              "hajimari-" + width + "-" + name + ".jpg",
            ),
            quality: 85,
          });
      };
      const fit = async () =>
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "layout at " + width,
        );
      await p.goto(base);
      await see("#learn-title", "What is an AI agent");
      await hit("#breakfast-start");
      await hit(".lesson-steps summary");
      await hit('a[href="#three-helpers"]');
      for (const [way, reply] of [
        ["alone", "No tool read"],
        ["workflow", "The plum bun costs 3 coins."],
        ["agent", "The sesame bun costs 3 coins."],
      ]) {
        await hit('[data-way="' + way + '"]');
        await see("#helper-reply", reply);
      }
      await see("#helper-reply", "read_tray(plum)");
      await fit();
      await shot("helpers", "#three-helpers");
      await hit('#three-helpers a[href*="hajimari"]');
      await p.locator("#play:enabled").waitFor();
      await p.waitForFunction(() => {
        const i = document.querySelector("#tower .paint");
        return i.complete && i.naturalWidth > 0;
      });
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-01",
      );
      assert.ok(await p.locator("#light").isDisabled());
      const tower = p.locator("#tower");
      for (const [i, role] of [
        "Model",
        "Harness",
        "Tool and runtime",
        "Answer check",
      ].entries()) {
        await see("#stage", "Floor " + (i + 1) + " of 4 · " + role);
        const good = i % 2 === 0 ? "right" : "left",
          bad = good === "left" ? "right" : "left";
        const walk = async (side) => {
          if (width < 500) await hit("#" + side + "-door");
          else {
            await tower.focus();
            await p.keyboard.press(
              side === "left" ? "ArrowLeft" : "ArrowRight",
            );
          }
          assert.equal(
            await p.locator("#" + side).getAttribute("aria-pressed"),
            "true",
          );
        };
        const light = async () => {
          if (width < 500) await hit("#light");
          else {
            await tower.focus();
            await p.keyboard.press("e");
          }
        };
        await walk(bad);
        await light();
        await see(
          "#feedback",
          [
            "Yesterday’s sign",
            "extra words",
            "Three coins alone",
            "called the bun sesame",
          ][i],
        );
        await walk(good);
        await see(
          "#preview",
          [
            "read_tray(plum)",
            "<end_function_call>",
            "price_coins",
            "The plum bun costs 3 coins",
          ][i],
        );
        if (i === 0) await shot("tower", "#tower");
        await light();
        await see(
          "#feedback",
          [
            "Model lantern lit",
            "Harness lantern lit",
            "Receipt lantern lit",
            "Moon moth befriended",
          ][i],
        );
        assert.equal(await p.locator("#flow .known").count(), i + 1);
        if (i === 1) {
          await p.reload();
          await see("#feedback", "Harness lantern lit");
        }
        if (i === 2) await shot("receipt", "#flow");
        if (i === 3) {
          await see("#charm", "lantern collected");
          await shot("moth", "#tower");
        }
        await fit();
        if (width < 500 || i === 3) await hit("#climb");
        else {
          await tower.focus();
          await p.keyboard.press("ArrowUp");
        }
      }
      await p.waitForURL((u) => u.hash === "#studio");
      await hit('[data-verdict="ready"]');
      await see("#verdict", "Check the tool receipt");
      await hit('[data-verdict="none"]');
      await see("#lenses", "1 / 3");
      await p.locator("#mode").selectOption("bounded");
      await see("#receipt", "read_tray(plum)");
      await see("#next-reply", "sesame bun costs 3 coins");
      await hit('[data-verdict="mismatch"]');
      await see("#lenses", "2 / 3");
      await p.locator("#price").selectOption("4");
      await see("#receipt", '"price_coins":4');
      await see("#next-reply", "costs 2 coins and is sold out");
      await hit('[data-verdict="mismatch"]');
      await see("#lenses", "3 / 3");
      await shot("studio", "#desk");
      await p.locator("#guest").selectOption("blue");
      assert.ok(await p.locator("#price").isDisabled());
      await see("#next-reply", "No follow-up");
      await see("#receipt", "No accepted call");
      await p.locator("#mode").selectOption("alone");
      await see("#receipt", "No accepted call");
      await hit("#grade");
      await see("#score", "4 / 7");
      await p.locator('input[value="bun"]').check();
      await p.locator('input[value="available"]').check();
      await hit("#grade");
      await see("#score", "7 / 7");
      await see("#pin", "pin collected");
      assert.equal(await p.locator("#reports article").count(), 7);
      await shot("checker", "#workbench");
      await fit();
      await p.reload();
      await see("#charm", "lantern collected");
      await see("#pin", "pin collected");
      await see("#lenses", "3 / 3");
      await hit("#restart");
      await see("#stage", "Floor 1");
      await see("#charm", "lantern collected");
      await p.goto(base);
      await p
        .getByText("More practice on Bakery Lane", { exact: true })
        .click();
      await p
        .getByRole("link", {
          name: "Walk to Hajimari Lantern School",
          exact: true,
        })
        .click();
      await see("#door-name", "Hajimari Lantern School");
      await hit("#door-enter");
      await p.locator("#play:enabled").waitFor();
      await p.goto(base + "school.html#unit/route-04");
      await p
        .locator('a[href="hajimari.html?study=route-04#studio"]')
        .first()
        .click();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-04",
      );
      const zip = await p.request.get(base + "examples/hajimari-workshop.zip");
      assert.equal(zip.status(), 200);
      assert.equal((await zip.body()).readUInt16LE(), 0x4b50);
      await p.goto(base + "field-note-200.html");
      await p.locator("town-flow").waitFor();
      assert.deepEqual(errors, []);
      const recording = p.video();
      await ctx.close();
      if (filming)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await recording.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "hajimari.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "first-order comparison, two cats, eight door choices, four floors, reward and saved climb, live tool observations, three studio lenses, seven answer cards, replay, street door, study return, download and field letter.",
      );
    }
    const ns = await browser.newContext({ javaScriptEnabled: false });
    const n = await ns.newPage();
    await n.goto(base + "hajimari.html");
    await n
      .locator("noscript p")
      .filter({ hasText: "checked plum receipt" })
      .waitFor();
    assert.ok(await n.locator("#left").isDisabled());
    await ns.close();
    const priv = await browser.newPage();
    await priv.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("blocked");
      };
    });
    await priv.goto(base + "hajimari.html");
    await priv.locator("#right").click();
    await priv.locator("#light").click();
    await priv.locator("#climb").click();
    await priv.locator("#stage").filter({ hasText: "Floor 2" }).waitFor();
    await priv.route(
      "**/examples/hajimari/captures.json",
      (route) => route.abort(),
      { times: 1 },
    );
    await priv.goto(base + "breakfast-order.html#three-helpers");
    await priv.locator('[data-way="agent"]').click();
    await priv
      .locator("#helper-reply")
      .filter({ hasText: "try again" })
      .waitFor();
    await priv.locator('[data-way="workflow"]').click();
    await priv
      .locator("#helper-reply")
      .filter({ hasText: "The plum bun costs 3 coins." })
      .waitFor();
    const slow = await browser.newPage();
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await slow.route("**/examples/hajimari/lantern.mjs", async (route) => {
      await gate;
      await route.continue();
    });
    await slow.goto(base + "breakfast-order.html#three-helpers");
    await slow.locator('[data-way="alone"]').press("Enter");
    await slow
      .locator("#helper-reply")
      .filter({ hasText: "Opening Koko" })
      .waitFor();
    await slow.locator('[data-way="agent"]').press("Enter");
    release();
    await slow
      .locator("#helper-reply")
      .filter({ hasText: "The sesame bun costs 3 coins." })
      .waitFor();
    await slow.close();
    console.log(
      "PASS static worked example, storage-blocked climb, retry after a failed recording request and instant helper selection with a delayed module.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
