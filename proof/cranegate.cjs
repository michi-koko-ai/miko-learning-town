const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1130, height: 765 };
      const film = !live && !phone,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-crane-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      });
      try {
        const p = await ctx.newPage(),
          errors = [];
        p.setDefaultTimeout(14000);
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("response", (r) => {
          if (r.url().startsWith(base) && r.status() >= 400)
            errors.push(r.status() + " " + r.url());
        });
        const click = (s) =>
          phone ? p.locator(s).first().tap() : p.locator(s).first().click();
        const see = (s, msg) =>
          p.locator(s).filter({ hasText: msg }).first().waitFor();
        const wind = (i) => click('[data-wind="' + i + '"]');
        const order = async (steps) => {
          for (const i of steps) await wind(i);
        };
        const snap = async (name, sel) => {
          if (live) return;
          await p
            .locator(sel)
            .first()
            .evaluate((e) => e.scrollIntoView({ block: "center" }));
          await p.screenshot({
            path: path.join(
              __dirname,
              "cranegate-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
        };
        const scene = async (sel, caption) => {
          if (!film) return;
          await p
            .locator(sel)
            .first()
            .evaluate((e) => e.scrollIntoView({ block: "center" }));
          await p.evaluate((c) => {
            const el = document.createElement("p");
            el.id = "film-caption";
            el.style.cssText =
              "position:fixed;bottom:12px;left:5%;right:5%;background:#273c52f2;color:#fff4db;border:1px solid #e4b865;border-radius:9px;margin:0;padding:10px 16px;font:600 19px/1.4 system-ui;text-align:center;z-index:9999;pointer-events:none";
            el.textContent = c;
            document.body.append(el);
          }, caption);
          await p.waitForTimeout(2800);
          await p.locator("#film-caption").evaluate((e) => e.remove());
        };
        await p.goto(base);
        await click("#delivery-start");
        for (const a of [
          "model",
          "tool",
          "approve",
          "save",
          "resume",
          "bridge",
        ])
          await click('[data-move="' + a + '"]');
        await see("#compare", "Both ticket clerks read one free seat");
        await click('#compare a[href="cranegate.html#loft"]');
        await see("h1", "Paper Crane Clocktower");
        await see(".hero", "You’ll learn");
        await p.locator(".hero img").evaluate((i) => i.decode());
        await snap("tower", ".hero");
        await scene(
          ".hero",
          "You wind both agents. The train has one seat and the tower has two ticket presses.",
        );
        await click(".hero .play");
        await order([0, 0, 1, 1]);
        await see("#reward", "happened to avoid a collision");
        await click("#reset");
        await order([0, 1]);
        await scene(
          ".workers",
          "Both observations were true. Both cats now hold the same free-seat slip.",
        );
        await order([0, 1]);
        await see("#reward", "Paper feather earned");
        await see(".receipts", "Michi + Koko");
        await see(".train-window", "Koko aboard");
        await snap("race", "#board");
        await scene(
          "#board",
          "Two receipts came out. Only Koko appears on the board. Michi’s reservation was overwritten.",
        );
        await click('#reward [data-floor="1"]');
        await order([0, 1, 1, 0]);
        await see("#event", "412");
        await p.reload();
        await see("#event", "No change and no receipt");
        await snap("conflict", "#board");
        await scene(
          "#board",
          "The checked write stops at the counter. The runtime can bring this conflict back to the model.",
        );
        await click('[data-recover="0-retag"]');
        await see("#reward", "Two promises for one seat");
        await click("#reset");
        await order([0, 1, 1, 0]);
        await click('[data-recover="0-replan"]');
        await wind(0);
        await see("#event", "waitlist");
        await see("#reward", "Moon ticket earned");
        await click('#reward [data-floor="2"]');
        await order([0, 1, 0, 1]);
        await see("#reward", "Shadow crane caught");
        assert.equal(await p.locator(".lantern.dark").count(), 2);
        await snap("shadow", "#board");
        await scene(
          "#board",
          "Both local stamps passed. Each keeper changed a different lamp, and the bridge went dark.",
        );
        await click('[data-gate="bridge"]');
        await order([1, 0, 1, 0]);
        await see("#event", "412");
        await click('[data-recover="0-replan"]');
        await wind(0);
        await see("#reward", "Dawn lantern earned");
        assert.equal(await p.locator(".lantern.lit").count(), 1);
        await scene(
          "#board",
          "With one bridge stamp, the second cat reads again, sees a dark partner lamp and keeps its own light on.",
        );
        await click('#reward a[href="#auditor"]');
        await click("#policy button");
        await see("#audit-result", "2 / 6");
        await p.selectOption("[name=guard]", "bridge");
        await click("#policy button");
        await see("#audit-result", "2 / 6");
        await p.selectOption("[name=recovery]", "replan");
        await click("#policy button");
        await see("#audit-result", "6 / 6");
        await click('[data-trace="1"]');
        await see("#trace", "No change and no receipt");
        await see("#tally", "5 / 5");
        await snap("cranes", "#audit-result");
        await scene(
          "#audit-result",
          "Test the rule against all six turn orders. A shared stamp and a fresh decision leave one light on in every run.",
        );
        await p.reload();
        await see("#tally", "5 / 5");
        await see("#reward", "Dawn lantern earned");
        await click("#history summary");
        await see("#tape", "Reconsider");
        await click("#native summary");
        await p
          .locator("#sample option")
          .first()
          .waitFor({ state: "attached" });
        assert.equal(await p.locator("#sample option").count(), 5);
        await p.selectOption("#sample", "1");
        await see("#native-tape", "428");
        await p.selectOption("#sample", "4");
        await see("#native-tape", "412");
        await see("#native-tape", '"east":false');
        await snap("http", "#native");
        await scene(
          "#native",
          "The Python counter repeats the race over HTTP. A fresh tag can still carry a stale decision.",
        );
        const download = p.waitForEvent("download");
        await click('a[download][href$=".py"]');
        const artifact = await (await download).path();
        const local = execFileSync("python3", [artifact], { encoding: "utf8" });
        const native = await (
          await p.request.get(new URL("crane-http.json", base).href)
        ).text();
        assert.equal(local, native);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        );
        await click('a[href="field-note-89.html"]');
        await see("main", "six turn orders");
        assert.ok(await p.locator('a[href*="rfc9110"]').count());
        await p.goto(new URL("school.html#unit/route-10", base).href);
        await p
          .locator('a[href="cranegate.html#loft"]')
          .first()
          .waitFor({ state: "attached" });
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
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path.join(__dirname, "cranegate.mp4"),
          ]);
        console.log(
          "PASS " +
            (phone ? "375px touch" : "Desktop") +
            " · normal bakery entry, both serial and overlapping turns, wrong recovery, reload of conflict, split and shared lamps, 6-order audit, 5 charms, exact native HTTP download, field letter and curriculum link",
        );
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
