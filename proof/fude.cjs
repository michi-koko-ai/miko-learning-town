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
      const viewport = { width, height: 812 },
        film = capture && width === 1120;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: width < 500,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "fude-film-")),
                size: viewport,
              },
            }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(16000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const hit = async (s) => {
        const n = p.locator(s);
        if (width < 500) await n.tap();
        else await n.press("Enter");
        if (film) await p.waitForTimeout(180);
      };
      const see = (s, t) =>
        p.locator(s).filter({ hasText: t }).first().waitFor();
      const fit = async () => {
        await p.waitForLoadState("load");
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "layout fits " + width,
        );
      };
      const shot = async (label, sel) => {
        await p
          .locator(sel)
          .evaluate((n) =>
            n.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        if (film) await p.waitForTimeout(1750);
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(__dirname, "fude-" + width + "-" + label + ".jpg"),
            quality: 84,
          });
      };
      await p.goto(base);
      await hit("#breakfast-start");
      await hit("#first-source > summary");
      await hit("#first-source details:nth-of-type(1) summary");
      await see("#first-source details[open]", "Willow Bridge");
      await hit("#first-source details:nth-of-type(2) summary");
      await see("#first-source details[open]", "Koi Pond");
      assert.equal(await p.locator("#first-source details[open]").count(), 1);
      await shot("bakery", "#first-source");
      await hit("#first-source a");
      await see("#door-name", "Fude Festival Print House");
      await hit("#door-enter");
      await p.locator("#pad:enabled").waitFor();
      await see(".learn-goal", "Choose the source");
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-02",
      );
      await p.waitForFunction(() => {
        const im = document.querySelector("#shop .room");
        return im.complete && im.naturalWidth > 0;
      });
      const work = () => hit("#work"),
        go = (name) => hit('[data-station="' + name + '"]');
      const ids = ["collector", "painter", "visitor", "moth", "twins"];
      for (const [i, station] of [
        "archive",
        "easel",
        "easel",
        "easel",
        "archive",
      ].entries()) {
        await see("#progress", "Guest " + (i + 1) + " of 5");
        assert.equal(await p.locator("#replay").inputValue(), ids[i]);
        await work();
        await see("#response", "empty");
        await go(station === "archive" ? "easel" : "archive");
        await work();
        await go("press");
        await work();
        await see("#response", "Wrong edition");
        if (i === 0 && width >= 500) {
          await p.locator("#shop").focus();
          await p.keyboard.press("ArrowLeft");
          await p.keyboard.press("ArrowLeft");
          await p.keyboard.press("Enter");
          await see("#slip", "archive");
        } else {
          await go(station);
          await work();
        }
        if (i === 0) await shot("print-house", "#shop");
        if (i === 2) {
          await see("#response", "did not advertise");
          await hit("#ask");
          await see("#slip", "guest");
          await shot("closed-hatch", ".desk");
        }
        await go("press");
        await work();
        if (i === 3) {
          await see("#response", "changed");
          await go("easel");
          await work();
          await see("#slip", "Moon Garden");
          await go("press");
          await work();
        }
        await see("#response", "Seal earned");
        await see("#progress", i + 1 + " paper seal");
        if (i === 3) await shot("parade", "#shop");
        await fit();
        if (i === 0) {
          await p.reload();
          await p.locator("#pad:enabled").waitFor();
          await see("#progress", "Guest 2");
        } else await hit("#next");
      }
      await p.waitForURL((u) => u.hash === "#bench");
      await p.locator("#ledger-controls:enabled").waitFor();
      for (const [i, [label, source, answer]] of [
        ["open draft", "editor", "6"],
        ["saved edition", "disk", null],
        ["no editor read", "none", null],
        ["after saving", "disk", null],
        ["editor changed", "editor", "11"],
      ].entries()) {
        await p.locator("#which-case").selectOption({ label });
        await hit(
          '[data-source="' + (source === "disk" ? "editor" : "disk") + '"]',
        );
        await see("#explain", "Trace the read");
        await hit('[data-source="' + source + '"]');
        await see("#explain", "Yes.");
        await p.locator("#envelope").selectOption("1");
        await hit("#file-envelope");
        await see(
          "#postal-reply",
          answer === null ? "Look for" : "Find the last",
        );
        if (answer === null) {
          await hit("#no-envelope");
          await see(
            "#postal-reply",
            source === "disk" ? "read disk locally" : "made no file read",
          );
        } else {
          if (i === 4) {
            await p.locator("#envelope").selectOption("6");
            await hit("#file-envelope");
            await see("#postal-reply", "Find the last");
          }
          await p.locator("#envelope").selectOption(answer);
          await hit("#file-envelope");
          await see("#postal-reply", i === 4 ? "Moon Garden" : "Koi Pond");
        }
        await see("#postal-seals", i + 1 + " / 5");
      }
      await hit("#post-office summary");
      await see("#raw-envelope", "Moon Garden");
      await shot("envelope", "#post-office");
      await fit();
      await hit("#run-policy");
      await see("#policy-score", "2 / 5");
      await p.locator("#pick-open").selectOption("editor");
      await p.locator("#pick-closed").selectOption("editor");
      await hit("#run-policy");
      await see("#report", "never offered");
      await p.locator("#pick-closed").selectOption("ask");
      await hit("#run-policy");
      await see("#policy-score", "5 / 5");
      await see("#policy-pin", "collected");
      await see("#pi-ledger", "Willow Bridge");
      await see("#pi-ledger", "Moon Garden");
      await shot("workshop", "#policy");
      await p.reload();
      await see("#policy-pin", "collected");
      await see("#postal-seals", "5 / 5");
      await p.locator("#replay").selectOption("moth");
      await see("#progress", "Guest 4 of 5 · 5 paper seals");
      await p.goto(base + "school.html#unit/route-12");
      await p
        .locator('a[href="fude.html?study=route-12#bench"]')
        .first()
        .click();
      await see(".learn-goal", "Trace which reader");
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-12",
      );
      await p
        .locator('header nav a[href*="walk.html#at/fude"]')
        .first()
        .click();
      await see("#door-name", "Fude Festival Print House");
      await hit("#door-enter");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Fude Festival Print House");
      const zip = await p.request.get(base + "examples/fude-workshop.zip");
      assert.equal(zip.status(), 200);
      assert.equal((await zip.body()).readUInt16LE(), 0x4b50);
      await p.goto(base + "field-note-201.html");
      await p.locator("town-flow").waitFor();
      assert.deepEqual(errors, []);
      const vid = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await vid.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "fude.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "bakery editions, real town door, keyboard or touch walking, five guest missions, reload and replay, cross-direction ID collision, latest reply, five envelope seals, all three policy branches, Pi readings, course, zip and research letter.",
      );
    }
    const intro = await browser.newPage();
    await intro.goto(base);
    await intro
      .getByText("More practice on Bakery Lane", { exact: true })
      .click();
    await intro
      .getByRole("link", {
        name: "Walk to Fude Festival Print House",
        exact: true,
      })
      .click();
    await intro
      .locator("#door-name")
      .filter({ hasText: "Fude Festival Print House" })
      .waitFor();
    await intro.close();
    const ns = await browser.newContext({ javaScriptEnabled: false });
    const n = await ns.newPage();
    await n.goto(base + "breakfast-order.html#first-source");
    await n.locator("#first-source > summary").click();
    await n.locator("#first-source details:nth-of-type(2) summary").click();
    await n
      .locator("#first-source details[open]")
      .filter({ hasText: "Koi Pond" })
      .waitFor();
    await n.goto(base + "fude.html");
    await n
      .locator("noscript p")
      .filter({ hasText: "Willow Bridge" })
      .waitFor();
    assert.ok(await n.locator('[data-station="archive"]').isDisabled());
    await ns.close();
    const priv = await browser.newPage();
    await priv.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("blocked");
      };
    });
    await priv.route("**/examples/fude/editor-runs.json", (r) => r.abort(), {
      times: 1,
    });
    await priv.goto(base + "fude.html");
    await priv.locator('[data-station="archive"]:enabled').click();
    await priv.locator("#work").click();
    await priv.locator('[data-station="press"]').click();
    await priv.locator("#work").click();
    await priv
      .locator("#progress")
      .filter({ hasText: "1 paper seal" })
      .waitFor();
    await priv.locator("#reopen").click();
    await priv.locator("#ledger-controls:enabled").waitFor();
    await priv.locator("#envelope").selectOption("6");
    await priv.locator("#file-envelope").click();
    await priv.locator("#postal-seals").filter({ hasText: "1 / 5" }).waitFor();
    console.log(
      "PASS no-script worked invitation and native first-lesson choices, private-session seals and recording retry.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
