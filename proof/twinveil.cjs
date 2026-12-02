const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const viewport = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        film = capture && !phone;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "twinveil-"));
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(10000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (x) => p.goto(new URL(x, base).href),
        see = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const hit = async (s) => {
        const el = p.locator(s).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
      };
      const act = (k) => hit('[data-go="' + k + '"]'),
        snap = async (n, s) => {
          if (!capture) return;
          await p.locator(s).first().scrollIntoViewIfNeeded();
          await p.screenshot({
            path: path.join(
              __dirname,
              "twinveil-" + (phone ? "phone-" : "") + n + ".jpg",
            ),
            quality: 82,
          });
          if (film) await p.waitForTimeout(2200);
        };
      const memory = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("miko-twinveil-v1")));
      const steps = async () => {
        await act("start");
        for (let i = 0; i < 3; i++) await act("step");
      };
      await go("walk.html#at/twinveil.html%23pocket");
      await see("#door-name", "Firefly Noren Inn");
      await hit("#door-enter");
      await see(".learn-goal", "earlier observation");
      const first = await p.locator("#check-in").boundingBox();
      assert.ok(first.y >= 0 && first.y + first.height <= viewport.height);
      await snap("arrival", ".welcome");
      await hit("#check-in");
      await steps();
      await act("door-right");
      await see("#notice", "override");
      await act("door-left");
      await see("#view", "guest ledger confirms left");
      await act("other");
      await steps();
      await act("door-left");
      await see("#view", "guest ledger confirms right");
      assert.deepEqual((await memory()).seals, []);
      await act("retry");
      await act("rule-first");
      await act("start");
      await act("step");
      await p.reload();
      await see(".instruments", "Right slip");
      await act("step");
      await act("step");
      await see(".instruments", "Two matching curtains");
      await snap("pocket", ".scene");
      await act("door-right");
      await act("other");
      await steps();
      await act("door-left");
      await see("#seals", "1 / 3");
      await act("up");
      await act("start");
      await see("#view", "75%");
      await act("step");
      await see("#view", "50%");
      await act("step");
      await see("#view", "75%");
      await act("step");
      await act("door-right");
      await act("other");
      await steps();
      await act("door-right");
      await see(".worked", "A sound forecast can miss");
      await snap("moth", ".worked");
      await see("#seals", "2 / 3");
      await act("up");
      await act("forecast-left");
      await see("#notice", "selected rule");
      await act("forecast-right");
      assert.equal((await memory()).seals.length, 2);
      await act("rule-belief");
      await act("forecast-right");
      await see("#notice", "selected rule");
      await act("forecast-left");
      await see(".relic", "Moon-Moth Charm earned");
      await see(".score", "468/512");
      await snap("ledger", ".score");
      const download = p.waitForEvent("download");
      await hit("a[download]");
      const file = path.join(dir, "noren-memory.mjs");
      await (await download).saveAs(file);
      const native = JSON.parse(
        execFileSync(process.execPath, [file], { encoding: "utf8" }),
      );
      const online = await p
        .locator("table tbody tr")
        .evaluateAll((rs) =>
          rs.map((r) =>
            [...r.querySelectorAll("td")].map((c) => c.textContent),
          ),
        );
      assert.deepEqual(
        online,
        native.map((r) => [
          ...r.rows.map((v) => v.found + "/" + v.total),
          r.correct + "/" + r.total,
        ]),
      );
      await act("night-festival");
      assert.ok(
        !(await p
          .locator(".night-slip")
          .textContent()
          .then((t) => t.includes("Michi’s room"))),
      );
      await act("night-light");
      const mid = (await memory()).night;
      await p.reload();
      assert.deepEqual((await memory()).night, mid);
      await see(".night-slip", "Flashes");
      await act("night-light");
      await act("night-light");
      assert.equal(await p.locator('[data-go="night-light"]').count(), 0);
      await snap("shift", ".night-shift");
      await act("night-open-right");
      const end = (await memory()).night;
      assert.equal(end.visits, 1);
      assert.equal(end.points, end.guest.guest === "right" ? 3 : -3);
      await p.reload();
      assert.equal((await memory()).night.visits, 1);
      await act("night-equal");
      await act("night-open-left");
      assert.equal((await memory()).night.visits, 2);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-place", "Stamp earned");
      await go("walk.html#at/twinveil.html%23ledger");
      await see("#door-name", "Firefly Guest Ledger");
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await see("#level", "Keeper’s ledger");
      await go("field-note-118.html");
      await hit('[data-step="2"]');
      assert.equal(
        await p.locator('[data-step="2"]').getAttribute("aria-pressed"),
        "true",
      );
      await go("school.html#unit/route-05");
      const lab = p.locator('#unit-route-05 .assessment a[href*="twinveil"]');
      await lab.click();
      assert.equal(new URL(p.url()).searchParams.get("study"), "route-05");
      await p
        .locator('.brief-nav a[href="school.html#unit/route-05"]')
        .waitFor();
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
          "-vf",
          "setpts=2*PTS",
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "twinveil.mp4"),
        ]);
      console.log(
        "PASS " +
          viewport.width +
          "px · town doors, matched bare and one-bit policies, mid-walk reload, incorrect forecast, noise with a justified miss, all eight audit rows against the downloaded Node module, earned charm, random hide-and-seek, three-clue cap, scoring, source diagram and study unit.",
      );
    }
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    await p.goto(new URL("twinveil.html#ledger", base).href);
    await p.locator('[data-go="rule-belief"]').click();
    await p.locator('[data-go="forecast-left"]').click();
    assert.equal(await p.locator(".relic").count(), 0);
    assert.deepEqual(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("miko-twinveil-v1")).seals,
      ),
      [2],
    );
    await ctx.close();
    console.log(
      "PASS an expert-door arrival earns the ledger seal independently and needs both walking floors for the full charm.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
