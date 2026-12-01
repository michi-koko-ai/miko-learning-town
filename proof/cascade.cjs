const { chromium } = require("playwright"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live"),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "candy-proof-"));
(async () => {
  const b = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live,
        ctx = await b.newContext({
          viewport: phone
            ? { width: 375, height: 812 }
            : { width: 1200, height: 850 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: film ? "no-preference" : "reduce",
          ...(film
            ? { recordVideo: { dir: tmp, size: { width: 1000, height: 720 } } }
            : {}),
        });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (t) => p.goto(new URL(t, base).href);
      const hit = async (sel) => {
        const el = p.locator(sel).first();
        if (phone) await el.tap();
        else await el.click();
      };
      const a = async (x) => {
        await hit('[data-a="' + x + '"]');
        if (film)
          await p.waitForTimeout(
            ["tray", "run-fork"].includes(x) ? 1450 : x === "token" ? 500 : 100,
          );
      };
      const has = (sel, t) =>
        p.locator(sel).filter({ hasText: t }).first().waitFor();
      const shot = async (name, sel) => {
        if (live) return;
        await p
          .locator(sel)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({
          path: path.join(
            __dirname,
            "cascade-" + (phone ? "phone-" : "") + name + ".png",
          ),
        });
        if (film) await p.waitForTimeout(1500);
      };
      // Operate the browser's native range control through the available input device.
      const dial = async (id, n) => {
        const slider = p.locator(id);
        if (phone) {
          await slider.scrollIntoViewIfNeeded();
          const box = await slider.boundingBox();
          const max = Number(await slider.getAttribute("max"));
          await slider.tap({
            position: {
              x: 8 + ((box.width - 16) * n) / max,
              y: box.height / 2,
            },
          });
        } else {
          await slider.focus();
          await slider.press("Home");
          for (let i = 0; i < n; i++) await slider.press("ArrowRight");
        }
        assert.equal(await slider.inputValue(), String(n));
      };
      await go("");
      await hit('[data-role-demo="tool"]');
      await hit('#tool-cavern a[href*="cascade"]');
      await has("#door-name", "Konpeito Cascade");
      await hit("#door-enter");
      await has("h1", "Konpeito");
      await p.locator(".cover img").evaluate((i) => i.decode());
      await shot("shop", "#shop");
      await hit(".cover .button");
      assert.ok(p.url().endsWith("#shop"));
      await a("pack");
      await has("#feedback", "whole tray");
      if (phone) await hit(".crank");
      else {
        await p.locator(".crank").focus();
        await p.keyboard.press("Enter");
      }
      await has("figcaption", "1 of 20");
      await a("tray");
      await has("figcaption", "Red 2 · Blue 6 · Spill 12");
      await shot("catch", "#station");
      await a("bin-red");
      await a("bin-spill");
      await a("pack");
      await has("#feedback", "spoiled");
      await a("bin-spill");
      await a("bin-blue");
      await a("pack");
      await a("run-fork");
      await has("figcaption", "Red 12 · Blue 8 · Spill 0");
      await dial("#notch", 6);
      await a("run-fork");
      await has("#feedback", "differs");
      await dial("#notch", 5);
      await a("run-fork");
      await has(".prize", "5 red stars");
      await a("next-recipe");
      await p.reload();
      await has(".panel", "Moon festival recipe");
      await a("run-fork");
      await dial("#notch", 15);
      await a("run-fork");
      await has(".prize", "15 red stars");
      await shot("fork", ".bench");
      await a("next-recipe");
      const steps = async () => {
        for (
          let i = 0;
          i < 6 && (await p.locator('[data-a="token"]').count());
          i++
        )
          await a("token");
      };
      await has(".lane", "83.8%");
      await p.selectOption("#prompt", "blue");
      await has(".lane", "65.0%");
      await steps();
      await has("#feedback", "first tokens matched");
      await p.selectOption("#prompt", "counter");
      await dial("#mark", 75);
      await a("token");
      await p.reload();
      await has(".lane code", "Red");
      await steps();
      await has(".lane", "Sealed for Red Panda");
      await has(".lane", "Sealed for Blue Jay");
      await a("sample-large");
      await has("#raw-report", "65 sealed / 10000");
      await shot("press", "#station");
      await a("to-counter");
      await a("stamp");
      await a("handoff");
      await has("#feedback", "needs this claim");
      await a("lookup");
      await a("handoff");
      await has("#feedback", "wrong guest");
      await shot("claim", ".bench");
      await a("bind");
      await a("stamp");
      await has(".slip", "Blue Jay");
      await a("handoff");
      await a("hold");
      await has("#feedback", "whether the claim");
      await a("lookup");
      await a("hold");
      await has("#feedback", "still has a ready order");
      await a("bind");
      await a("stamp");
      await a("handoff");
      await a("lookup");
      await a("bind");
      await a("stamp");
      await has("#feedback", "no allowed recipient");
      await a("hold");
      await has(".prize", "Keeper of the candy crank");
      await p.reload();
      await has(".prize", "K-43 · Hold");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await hit(".study summary");
      for (const name of ["cascade.json", "measure_cascade.py"]) {
        const wait = p.waitForEvent("download");
        await hit('a[download][href$="' + name + '"]');
        const dest = path.join(tmp, name);
        await (await wait).saveAs(dest);
        assert.deepEqual(
          fs.readFileSync(dest),
          fs.readFileSync(path.join(__dirname, "../dist/examples", name)),
        );
      }
      await go("walk.html#at/cascade.html%23shop");
      await has("#door-place", "Stamp earned");
      await go("school.html#unit/route-13");
      await hit('#unit-route-13 a[href*="cascade"]');
      await has(".brief-nav", "Test-time search");
      await hit(".brief-nav a");
      await p.locator("#unit-route-13[open]").waitFor();
      await go("field-note-85.html");
      await hit('town-flow [data-step="2"]');
      await has(".flow-detail", "one quarter");
      await go("cascade.html#shop");
      await a("replay");
      await has("#station", "Catch");
      assert.ok(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("miko-konpeito-cascade-v1")).earned,
        ),
      );
      assert.deepEqual(errors, []);
      const video = film && p.video();
      await ctx.close();
      if (video)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "cascade.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop keyboard and pointer") +
          " · all four stations, two fork recipes, both measured prompts, rejection sampler, three claims, reload, award, school return, diagram and both downloads.",
      );
    }
    const cold = await b.newContext();
    const p = await cold.newPage();
    try {
      await p.addInitScript(() =>
        localStorage.setItem(
          "miko-konpeito-cascade-v1",
          JSON.stringify({ stage: 2 }),
        ),
      );
      await p.route(
        "**/examples/cascade.json",
        (route) => route.fulfill({ status: 503, body: "offline" }),
        { times: 1 },
      );
      await p.goto(new URL("cascade.html#shop", base).href);
      await p.locator('[data-a="retry"]').click();
      await p.locator('[data-a="token"]').waitFor();
      console.log(
        "PASS model archive retry restores a saved press without replaying the candy trays.",
      );
    } finally {
      await cold.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
