const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "echoden-"));
(async () => {
  const browser = await chromium.launch();
  try {
    const cold = await browser.newContext();
    const first = await cold.newPage();
    let resume;
    const hold = new Promise((resolve) => {
      resume = resolve;
    });
    await first.route("**/echoden.mjs", async (route) => {
      await hold;
      await route.continue();
    });
    try {
      await first.goto(new URL("echoden.html#den", base).href, {
        waitUntil: "commit",
      });
      await first.locator("#begin").click();
      assert.ok(
        first.url().endsWith("#den"),
        "an early click must keep the course lesson address",
      );
      assert.equal(
        await first.evaluate(() => document.activeElement.id),
        "game",
      );
      resume();
      await first.locator('[data-do="play-wind"]').waitFor();
      console.log(
        "PASS slow module arrival kept the dungeon entrance and the first playable move.",
      );
    } finally {
      resume();
      await cold.close();
    }
    for (const phone of [false, true]) {
      const film = !phone && !live,
        ctx = await browser.newContext({
          viewport: phone
            ? { width: 375, height: 812 }
            : { width: 1200, height: 850 },
          hasTouch: phone,
          isMobile: phone,
          reducedMotion: film ? "no-preference" : "reduce",
          ...(film
            ? { recordVideo: { dir: tmp, size: { width: 1000, height: 720 } } }
            : {}),
        });
      const p = await ctx.newPage();
      p.setDefaultTimeout(9500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const goto = (u) => p.goto(new URL(u, base).href);
      const click = async (v) => {
        const el = typeof v === "string" ? p.locator(v).first() : v;
        if (phone) await el.tap();
        else await el.click();
      };
      const has = (selector, t) =>
        p.locator(selector).filter({ hasText: t }).first().waitFor();
      const act = async (a) => {
        await click('[data-do="' + a + '"]');
        if (film) {
          const pause = [
            "play-ring",
            "save",
            "try-gate",
            "face",
            "climb",
            "examine",
            "fog",
          ].includes(a)
            ? 800
            : a === "beat" || a === "next-room"
              ? 430
              : 160;
          await p.waitForTimeout(pause);
        }
      };
      const shot = async (tag, selector) => {
        if (live) return;
        await p
          .locator(selector)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({
          path: path.join(
            __dirname,
            "echoden-" + (phone ? "phone-" : "") + tag + ".png",
          ),
        });
        if (film) await p.waitForTimeout(1900);
      };
      await goto("");
      await has(".welcome-copy", "parcel helper");
      await shot("bakery", ".school-arrival");
      await click('[data-role-demo="tool"]');
      await has("#demo-receipt", "Maple desk");
      await click('[data-role-demo="runtime"]');
      await has("#demo-receipt", "end the job");
      await click(".town-syllabus summary");
      await click('.town-syllabus a[href*="echoden"]');
      await has("#door-name", "Echo Charm Den");
      await click("#door-enter");
      await has("h1", "Echo Charm Den");
      await p.locator(".cover-art img").evaluate((i) => i.decode());
      await shot("arrival", "#den");
      await click("#begin");
      assert.ok(p.url().endsWith("#den"));
      await act("play-ring");
      await has("#message", "rehearse again");
      await act("retry");
      if (!phone) {
        await p.locator('[data-do="play-wind"]').focus();
        await p.keyboard.press("Enter");
      } else await act("play-wind");
      await p.reload();
      await has(".receipt", "Wind the bell");
      await act("play-ring");
      await act("save");
      for (const [i, correct] of [
        "Rescue",
        "Setback",
        "Setback",
        "Rescue",
      ].entries()) {
        while (await p.locator('[data-do="beat"]').count()) await act("beat");
        if (i === 0) {
          await act("mark-Tie");
          await has("#message", "final states");
        }
        if (i === 1) await shot("twin", ".arena");
        await act("mark-" + correct);
        await act("next-room");
      }
      await act("try-gate");
      await has(".results", "2 rescued · 2 set back");
      await p.selectOption('[data-field="coat"]', "Amber");
      await act("try-gate");
      assert.equal(await p.locator('[data-do="meet-boss"]').count(), 0);
      await p.selectOption('[data-field="coat"]', "Any");
      await p.selectOption('[data-field="crest"]', "Sun");
      await act("try-gate");
      await has(".results", "Skill book 4/4");
      await act("meet-boss");
      await act("face");
      await has(".tracks", "Spirit startled");
      await act("test-boss");
      await has("#message", "hollow crest");
      await shot("mirror", ".floor-title");
      await p.selectOption('[data-field="echo"]', "Clear");
      await act("test-boss");
      await has("#message", "courtyard rescues");
      await p.reload();
      await act("climb");
      await act("examine");
      await has(".results", "Empty book 3/5");
      await has(".results", "Skill book 4/5");
      await click(
        p.locator(".results summary").filter({ hasText: "The Fog Dragon" }),
      );
      await has(".results details[open]", "Time ran out");
      await act("fog");
      await has("#message", "two moves left");
      await p.selectOption("[data-fog]", "4");
      await act("fog");
      await has("#message", "beat to spare");
      await p.selectOption("[data-fog]", "3");
      await act("fog");
      await has(".prize", "Echo Keeper charm earned");
      await shot("reward", ".fog-lab");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await p.reload();
      await has(".prize", "Echo Keeper charm earned");
      await has(".fog-lab .tracks", "Lantern open");
      await click(".reading summary");
      const d = p.waitForEvent("download");
      await click("a[download]");
      const dl = await d;
      const local = path.join(tmp, phone ? "phone.mjs" : "pc.mjs");
      await dl.saveAs(local);
      const result = execFileSync(
        process.execPath,
        [local, "--fog-beats", "3"],
        { encoding: "utf8" },
      );
      assert.match(result, /Skill book 5\/5/);
      await goto("walk.html#at/echoden.html%23den");
      await has("#door-place", "Stamp earned");
      await goto("school.html#unit/route-07");
      await click('#unit-route-07 a[href*="echoden"]');
      await has(".brief-nav", "Evaluation before");
      await click(".brief-nav a");
      await p.locator("#unit-route-07[open]").waitFor();
      await goto("field-note-84.html");
      await click('town-flow [data-step="2"]');
      await has(".flow-detail", "startles Tama");
      await goto("echoden.html#den");
      await act("replay");
      await has("#floor-title", "Teach the first charm");
      assert.ok(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("miko-echo-den-v1")).earned,
        ),
      );
      assert.deepEqual(errors, []);
      const v = film && p.video();
      await ctx.close();
      if (v)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await v.path(),
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "echoden.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop keyboard and pointer") +
          " · fresh town arrival, all five floors, failures and retries, pause and resume, award and replay, course return, field diagram, standalone download.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
