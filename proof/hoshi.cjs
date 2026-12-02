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
      const film = !live && !phone,
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-hoshi-play-"));
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1140, height: 760 };
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const hit = (q) =>
        phone ? p.locator(q).first().tap() : p.locator(q).first().click();
      const see = (q, t) =>
        p.locator(q).filter({ hasText: t }).first().waitFor();
      const pick = (k, v) => hit("[data-" + k + '="' + v + '"]');
      const bell = async (sweet, actions = []) => {
        await pick("sweet", sweet);
        for (const a of actions) await pick("wish", a);
        await hit("[data-serve]");
      };
      const snap = async (name, q) => {
        if (live) return;
        await p
          .locator(q)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await p.screenshot({
          path: path.join(
            __dirname,
            "hoshi-" + (phone ? "phone-" : "") + name + ".png",
          ),
        });
      };
      const scene = async (q, text) => {
        if (!film) return;
        await p
          .locator(q)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await p.evaluate((text) => {
          const el = document.createElement("p");
          el.id = "film-caption";
          el.style.cssText =
            "position:fixed;bottom:12px;left:5%;right:5%;background:#183d46f5;color:#fff6da;border:1px solid #efd58d;border-radius:8px;padding:10px 16px;margin:0;font:600 19px/1.4 system-ui;text-align:center;z-index:9999;pointer-events:none";
          el.textContent = text;
          document.body.append(el);
        }, text);
        await p.waitForTimeout(2600);
        await p.locator("#film-caption").evaluate((el) => el.remove());
      };
      await p.goto(base);
      await hit("#open-map");
      await p.locator("#street-search").fill("Hoshi");
      await hit('[data-door="hoshi.html#grove"]');
      await see("#door-name", "Hoshi Wish Grove");
      await hit("#door-enter");
      await see("h1", "Hoshi Wish Grove");
      await p.locator(".hero img").evaluate((i) => i.decode());
      await snap("grove", ".hero");
      await scene(
        ".hero",
        "Keep serving the sweet stall while you remember what to do when the ferry arrives.",
      );
      await hit(".hero .go");
      await pick("slot", "wish");
      await see("#sort-note", "Try again");
      await pick("slot", "past");
      await pick("slot", "guest");
      await pick("slot", "wish");
      await see("#sorting", "charm earned");
      await hit("#sorting a");
      await hit("[data-serve]");
      await see("#message", "Pick a sweet");
      await pick("sweet", "star");
      await pick("wish", "ferry");
      await p.reload();
      await see('[data-sweet="star"][aria-pressed="true"]', "Star");
      await see('[data-wish="ferry"][aria-pressed="true"]', "Koko");
      await hit("[data-serve]");
      await see("#message", "Early, repeated or cancelled action");
      await scene(
        "#message",
        "A poster mentioned the right ferry. Ringing for it left a false alarm in the ledger.",
      );
      await hit("#reset");
      await bell("star");
      await bell("flower");
      await snap("arrival", ".stage");
      await scene(
        ".stage",
        "At Willow, a real docking changes the answer. Pack the moon cake and ring for Koko.",
      );
      await bell("moon", ["ferry"]);
      await bell("star");
      await see("#board", "First firefly charm earned");
      await see("#board", "1 on cue · 0 false alarms · 0 missed");
      await hit('#board [data-night="1"]');
      await bell("moon");
      await bell("star");
      await pick("sweet", "flower");
      await pick("wish", "ferry");
      await pick("wish", "box");
      await snap("double", ".controls .actions");
      await scene(
        ".strips",
        "Bell three brings two due wishes and one ordinary order. The player can fulfil all three.",
      );
      await hit("[data-serve]");
      await bell("moon");
      await see("#board", "Twin lanterns charm earned");
      await hit('#board [data-night="2"]');
      await bell("star");
      await see(".strip", "docks at Plum");
      await bell("moon");
      await see(".strip", "Cancelled by Mugi");
      await snap("moth", ".strips");
      await scene(
        ".strips",
        "The guest moved the meeting and withdrew the gift. The old pier and timer no longer authorize an action.",
      );
      await bell("flower");
      await bell("star");
      await bell("moon", ["ferry"]);
      await see("#board", "Moth of old promises charm earned");
      await hit('#board a[href="#keeper"]');
      await hit("#policy button");
      await see("#audit", "0 on cue · 0 false alarms · 4 missed");
      await p.selectOption("[name=wake]", "both");
      await hit("#policy button");
      await see("#audit", "4 on cue · 7 false alarms · 0 missed");
      await p.selectOption("[name=wake]", "feed");
      await p.selectOption("[name=cue]", "exact");
      await p.selectOption("[name=memory]", "live");
      await hit("#policy button");
      await see("#audit", "3 on cue · 0 false alarms · 1 missed");
      await pick("trace", 0);
      await see("#trace", "Asleep");
      await scene(
        "#trace",
        "Without a timer, the watcher sleeps through a quiet bell when Mugi’s gift is due.",
      );
      await p.selectOption("[name=wake]", "both");
      await hit("#policy button");
      await see("#audit", "4 on cue · 0 false alarms · 0 missed");
      await pick("trace", 2);
      await see("#trace", "old gift timer");
      await snap("keeper", "#audit");
      await see("#tally", "5 / 5");
      await p.reload();
      await see("#tally", "5 / 5");
      await hit("#native summary");
      await p.locator("#sample option").first().waitFor({ state: "attached" });
      assert.equal(await p.locator("#sample option").count(), 3);
      await see("#sample-result", "5 signals accepted");
      await p.selectOption("#sample", "1");
      await see("#sample-result", "1 timer fired · 0 receipts");
      await see("#sample-result", "Pack Mugi");
      await scene(
        "#native",
        "The Temporal history shows a timer firing with no worker. The receipt appears after the replacement worker runs.",
      );
      await p.selectOption("#sample", "2");
      await see("#sample-result", "ledger receipts · none");
      await snap("worker", "#native");
      const downloaded = p.waitForEvent("download");
      await hit('a[download][href$=".py"]');
      const script = await (await downloaded).path();
      assert.deepEqual(
        fs.readFileSync(script),
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/hoshi_worker.py"),
        ),
      );
      const data = await (
        await p.request.get(new URL("hoshi-runs.json", base).href)
      ).text();
      assert.equal(
        data,
        fs.readFileSync(
          path.join(__dirname, "../dist/hoshi-runs.json"),
          "utf8",
        ),
      );
      if (!phone) {
        const result = path.join(dir, "run.json");
        execFileSync(
          process.env.HOSHI_PYTHON || "python3",
          [script, "--out", result],
          { timeout: 150000 },
        );
        assert.equal(fs.readFileSync(result, "utf8"), data);
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await hit('a[href="field-note-90.html"]');
      await see("main", "thirteen bells");
      await p.goto(new URL("school.html#unit/route-05", base).href);
      await p
        .locator('#unit-route-05 a[href="hoshi.html?study=route-05#grove"]')
        .first()
        .waitFor({ state: "attached" });
      await p.goto(new URL("walk.html#at/hoshi.html%23grove", base).href);
      await see("#street-name", "Willow Quarter");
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
          path.join(__dirname, "hoshi.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop") +
          " · physical town door, all three memory papers, wrong cue, reload with selections, 3 nights, dual cue, amendment and withdrawal, 4 policy comparisons, 5 charms, native histories, course and field letter.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
