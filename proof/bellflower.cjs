const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1120, height: 820 };
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bellflower-")),
        film = capture && !phone;
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const see = (s, t) =>
        p.locator(s).filter({ hasText: t }).first().waitFor();
      const go = (s) => p.goto(new URL(s, base).href);
      const hit = async (s) => {
        const el = p.locator(s).first();
        if (phone) await el.tap();
        else await el.click();
      };
      const op = (v) => hit('[data-bun="' + v + '"]');
      async function shot(name, s) {
        if (!capture) return;
        await p.locator(s).first().scrollIntoViewIfNeeded();
        await p.screenshot({
          path: path.join(
            __dirname,
            "bellflower-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 82,
        });
        if (film) await p.waitForTimeout(1000);
      }
      async function walk(i, loc) {
        await hit('.house-pin[data-slot="' + i + '"]');
        await see("#bun-standing", loc);
      }
      async function act() {
        if (phone) await hit("#bun-map-act");
        else {
          await p.locator("#street-frame").focus();
          await p.keyboard.press("e");
        }
      }
      const download = async (s, n) => {
        const d = p.waitForEvent("download");
        await hit(s);
        const r = await d;
        assert.equal(r.suggestedFilename(), n);
        const file = path.join(dir, n);
        await r.saveAs(file);
        return file;
      };
      await go("walk.html");
      await see("#learn-title", "What is an AI agent");
      await hit("#bun-launch");
      await see("#bun-intro", "How an agent works");
      await see("#bun-standing", "Bakery");
      await shot("first-order", "#bun-intro");
      // An empty bag cannot be offered. Walking costs no tool calls.
      await walk(2, "Bell Archive");
      assert.ok(!(await p.locator("#bun-map-act").isVisible()));
      await walk(0, "Bakery");
      await act();
      await see("#bun-slip", "B01");
      await walk(2, "Bell Archive");
      await act();
      await see("#bun-slip", "cannot accept");
      await shot("wrong-desk", "#bun-errand");
      for (let i = 0; i < 3; i++) await act();
      await see("#bun-direction", "Tool budget used");
      await op("retry");
      await act();
      await walk(1, "Taiyaki School");
      await act();
      await see("#bun-direction", "B01-R1");
      await op("next");
      await act();
      await walk(2, "Bell Archive");
      await act();
      await see("#bun-direction", "B02-R1");
      await op("next");
      await act();
      await walk(1, "Taiyaki School");
      await act();
      await see("#bun-slip", "New slip r2");
      await shot("forward", "#bun-slip");
      await p.reload();
      await see("#bun-slip", "New slip r2");
      await walk(2, "Bell Archive");
      await act();
      await see("#bun-direction", "B03-R2");
      await op("next");
      await act();
      await walk(2, "Bell Archive");
      await act();
      await see("#bun-slip", "Willow Footbridge");
      await op("bridge");
      await see("#street-name", "Willow Footbridge");
      assert.ok(!(await p.locator("#bun-map-act").isVisible()));
      if (!phone) {
        const x = Number(
          await p.locator("#street-frame").getAttribute("data-x"),
        );
        await p.keyboard.down("ArrowRight");
        await p.waitForTimeout(150);
        await p.keyboard.up("ArrowRight");
        assert.ok(
          Number(await p.locator("#street-frame").getAttribute("data-x")) > x,
        );
      }
      await walk(0, "Willow Footbridge");
      await shot("bridge", "#street-frame");
      await act();
      await see("#bun-direction", "B04-R2");
      await op("next");
      await act();
      await walk(1, "Taiyaki School");
      await act();
      await see("#bun-slip", "smudged");
      await walk(0, "Bakery");
      await act();
      await see("#bun-direction", "B05-HELP");
      await shot("handoff", "#bun-slip");
      await op("guess-split");
      await see("#bun-message", "three marked trials");
      for (const [policy, budget, signed, referred, calls] of [
        ["fixed", 3, 1, 0, 16],
        ["first", 3, 2, 0, 16],
        ["feedback", 2, 2, 0, 16],
        ["feedback", 3, 6, 2, 22],
      ]) {
        await p.locator("#bun-policy").selectOption(policy);
        await p.locator("#bun-budget").selectOption(String(budget));
        await op("compare");
        await see(
          "#bun-results",
          signed + " signed · " + referred + " referred",
        );
        await see("#bun-results", calls + " tool calls");
      }
      await op("guess-all");
      await see("#bun-message", "smudged slips");
      await shot("comparison", "#bun-results");
      await op("guess-split");
      await see("#bun-message", "Courier seal earned");
      await p.reload();
      await see("#bun-reward", "Four signed orders");
      assert.equal(
        await p
          .locator("#bun-reward img")
          .evaluate((im) => im.decode().then(() => im.naturalWidth)),
        1200,
      );
      await shot("postcard", "#bun-reward");
      const record = JSON.parse(
        fs.readFileSync(
          await download('[data-bun="record"]', "bellflower-run.json"),
          "utf8",
        ),
      );
      assert.deepEqual(
        record.street.map((r) => r.receipt || r.caseNumber),
        ["B01-R1", "B02-R1", "B03-R2", "B04-R2", "B05-HELP"],
      );
      const program = await download(
        '#bun-reward a[href$=".mjs"]',
        "bellflower-run.mjs",
      );
      for (const v of record.inspections) {
        const native = JSON.parse(
          execFileSync(process.execPath, [program, v.policy, String(v.budget)]),
        );
        assert.deepEqual(native.results, v.results);
      }
      await download('#bun-reward a[href$=".webp"]', "bellflower-courier.webp");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await op("pause");
      assert.ok(!new URL(p.url()).searchParams.has("lesson"));
      await hit("#door-enter");
      await p.waitForURL("**/playhouse.html?street=*#bakery");
      await go("school.html#unit/route-06");
      await p
        .getByRole("link", {
          name: "Carry a bun through town and revise the delivery plan →",
        })
        .last()
        .click();
      await see("#bun-reward", "Four signed orders");
      await go("field-note-114.html");
      await hit('[data-step="2"]');
      assert.equal(
        await p.locator('[data-step="2"]').getAttribute("aria-pressed"),
        "true",
      );
      assert.deepEqual(errors, []);
      const v = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await v.path(),
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "bellflower.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px: first lesson, physical doors, failed offer, exhausted budget, retry, changed order, restored forwarding slip, bridge, human handoff, four comparisons, gated reward, downloaded native parity, normal bakery, curriculum and diagram.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
