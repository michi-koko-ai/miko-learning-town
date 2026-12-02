const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "shiori-browser-"));
(async () => {
  const browser = await chromium.launch();
  try {
    for (const mobile of [false, true]) {
      const film = capture && !mobile;
      const size = mobile
        ? { width: 375, height: 812 }
        : { width: 1120, height: 800 };
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: mobile,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.url() + " " + r.status());
      });
      const go = (route) => p.goto(new URL(route, base).href);
      const has = (q, t) =>
        p.locator(q).filter({ hasText: t }).first().waitFor();
      const press = async (q) => {
        const el = p.locator(q).first();
        if (mobile) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
        if (film) await p.waitForTimeout(270);
      };
      const msg = (t) => has("#report", t);
      const snap = async (name, q) => {
        await p.locator(q).first().scrollIntoViewIfNeeded();
        if (capture)
          await p.screenshot({
            path: path.join(__dirname, "shiori-" + name + ".jpg"),
            quality: 82,
          });
        if (film) await p.waitForTimeout(700);
      };
      if (!mobile) {
        await go("");
        await has("h1", "Bakery Lane");
        await press(".first-build summary");
        await has(".first-build", "Give it a goal and a stopping rule");
        await press('.first-build a[href^="shiori"]');
      } else {
        await go("school.html#unit/route-04");
        await press('#unit-route-04 a[href^="shiori"]');
      }
      await has("h1", "Bookmark Burrow");
      await has(".cover", "enough evidence");
      await p.locator("img[src*=shiori]").evaluate((img) => img.decode());
      await snap(mobile ? "phone" : "cover", ".cover");
      await press(".cover .enter");
      await press('[data-answer="Pier"]');
      await msg("Pin a current line");
      await press('[data-read="0"]');
      await has(".slip code", "read(");
      await press('[data-pin="2"]');
      await press('[data-answer="Bakery"]');
      await msg("belongs to P-71");
      await p.locator("#reader").selectOption("claude");
      await press('[data-read="1"]');
      await has(".slip code", "Read(");
      await press('[data-pin="5"]');
      await p.reload();
      await has(".work", "Pinned line 5");
      await press('[data-answer="Pier"]');
      await msg("Line 5 supports Pier");
      await press("[data-next]");
      await has(".mission", "latest desk");
      await press('[data-read="0"]');
      await press('[data-pin="1"]');
      await press('[data-answer="Pier"]');
      await msg("later handoff");
      await p.locator("#reader").selectOption("codex");
      await press('[data-read="2"]');
      await has(".slip code", "sed -n");
      await press('[data-read="1"]');
      await press('[data-answer="Pier"]');
      await msg("later entry");
      await press('[data-pin="8"]');
      await press('[data-answer="Bakery"]');
      await msg("Line 8 supports Bakery");
      await snap(mobile ? "phone-slips" : "handoffs", ".slips");
      await press("[data-next]");
      await has(".mission", "S-51");
      await press('[data-read="0"]');
      await msg("rebound");
      assert.equal(await p.locator(".slip.old button:enabled").count(), 0);
      await press('[data-answer="Pier"]');
      await msg("Pin a current line");
      await press('[data-read="1"]');
      await press('[data-read="2"]');
      await press('[data-answer="Missing"]');
      await msg("unread window");
      await p.reload();
      await has(".work", "6 of 9");
      await press('[data-read="0"]');
      await has(".work", "9 of 9");
      await press('[data-answer="Missing"]');
      await msg("absent from this register");
      await press("[data-next]");
      await has("#desk h2", "Shiori wakes up");
      await p.reload();
      await has("#desk h2", "Shiori wakes up");
      assert.equal(await p.locator(".ribbons .lit").count(), 3);
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await snap(mobile ? "phone-prize" : "prize", ".prize");
      await press(".prize .enter");
      if (mobile) await p.waitForURL("**/school.html#unit/route-04");
      else await has("h1", "Bakery Lane");
      await go("school.html#unit/route-12");
      await press('#unit-route-12 a[href^="shiori"]');
      await p.waitForURL("**/shiori.html?from=coding");
      assert.equal(
        await p.locator("#back").getAttribute("href"),
        "school.html#unit/route-12",
      );
      await press("[data-replay]");
      await has(".mission", "P-17");
      assert.equal(await p.locator(".slip").count(), 0);
      await go("school.html#harness-window");
      await press('a[href="shiori.html?from=till"]');
      await p.waitForURL("**/shiori.html?from=till");
      assert.equal(
        await p.locator("#back").getAttribute("href"),
        "school.html#harness-window",
      );
      await press('footer a[href="field-note-125.html"]');
      await has("h1", "fox between two editions");
      assert.ok(await p.locator('a[href*="cs186berkeley"]').count());
      const shelf =
        "stacks.html?study=route-03&street=stacks.html%23find%2F2#find/2";
      await go(shelf);
      await press("#burrow-steps");
      await has("h1", "Bookmark Burrow");
      await press("#back");
      await p.waitForURL("**/stacks.html?*#find/2");
      const returned = new URL(p.url());
      assert.equal(returned.searchParams.get("street"), "stacks.html#find/2");
      assert.equal(returned.searchParams.get("study"), "route-03");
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
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "shiori.mp4"),
        ]);
      console.log(
        "PASS " +
          (mobile ? "375px touch" : "1120px keyboard") +
          " entry, three reader interfaces, wrong and right evidence, edition change, persisted pin and prize, replay, curriculum and clockwork till links.",
      );
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
