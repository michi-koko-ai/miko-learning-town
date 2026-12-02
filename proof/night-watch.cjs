const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function tour(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "night-watch-"));
  const ctx = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(!phone && capture ? { recordVideo: { dir, size } } : {}),
  });
  try {
    const page = await ctx.newPage(),
      vid = page.video(),
      errors = [];
    page.setDefaultTimeout(15000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const q = (s) => page.locator(s),
      see = (s, t) => q(s).filter({ hasText: t }).first().waitFor();
    const press = async (locator) => {
      await (phone ? locator.tap() : locator.press("Enter"));
      if (vid) await page.waitForTimeout(260);
    };
    const use = (s) => press(q(s)),
      go = (s) => page.goto(new URL(s, base).href);
    const shot = async (name) => {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      if (capture)
        await page.screenshot({
          path: path.join(
            __dirname,
            "night-watch-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 80,
        });
      if (vid) await page.waitForTimeout(2100);
    };
    const download = async (s) => {
      const event = page.waitForEvent("download");
      await use(s);
      const d = await event,
        p = path.join(dir, d.suggestedFilename());
      await d.saveAs(p);
      return p;
    };
    await go("");
    await see("#street-name", "Bakery Lane");
    await see(".welcome-copy", "Its harness checks each tool call");
    if (vid) await page.waitForTimeout(1000);
    await use("#breakfast-start");
    await see("h1", "Breakfast");
    if (vid) await page.waitForTimeout(1000);
    await go("");
    await press(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    const details = q("details").filter({
      has: q('a[href*="night-watch.html"]'),
    });
    await press(details.locator("summary"));
    await press(details.locator('a[href*="night-watch.html"]'));
    await see("h1", "Yomichi Signal Box");
    await see(".title", "You’ll learn");
    await see("#bridge-light", "Michi");
    assert.ok(
      await q(".scene img").evaluate((i) => i.complete && i.naturalWidth > 0),
    );
    await page.evaluate(() => scrollTo(0, 0));
    await shot("opening");
    await use("#step");
    await see("#bell-readout", "Bell 1");
    await page.reload();
    await see("#bell-readout", "Bell 1");
    await use("#step");
    await see("#lamp", "Gate held");
    await see("#log", "Michi still holds B");
    await use('[data-slip="scan"]');
    await see("#notice", "manifest");
    await use('[data-slip="start"]');
    await see("#notice", "back wheels");
    await q("#choose").scrollIntoViewIfNeeded();
    await shot("held");
    const checker = await download('a[download][href$=".py"]'),
      blocked = await download("#save");
    assert.match(
      execFileSync("python3", [checker, blocked], { encoding: "utf8" }),
      /bell 4 · gate held/,
    );
    await use('[data-slip="finish"]');
    await see("#notice", "bell 4");
    await use("#step");
    await see("#bell-readout", "Bell 7");
    await see("#bridge-light", "Koko");
    for (let n = 0; n < 4; n++) await use("#step");
    await see("#notice", "Receipt bell earned");
    if (vid) await page.waitForTimeout(1350);
    await use("#next");
    await use("#test");
    await see("#notice", "held the gate");
    await q("#bay").check();
    await use("#test");
    await see("#notice", "Michi returns");
    await q("#gate").check();
    await q("#barrier").check();
    await use("#test");
    await see("#notice", "14 bells");
    await q("#barrier").uncheck();
    await use("#test");
    await see("#notice", "11 bells");
    await shot("wired");
    await use("#next");
    await use("#compare");
    await see("#notice", "Choose which shift");
    await q("#prediction").selectOption("tie");
    await use("#compare");
    await see("#notice", "Change your prediction");
    await see("#bars", "14 bells");
    if (vid) await page.waitForTimeout(1050);
    await q("#prediction").selectOption("faster");
    await use("#compare");
    await see("#notice", "Prediction matched");
    await q("#scan").selectOption("1");
    await q("#prediction").selectOption("tie");
    await use("#compare");
    await see("#notice", "Moon charm earned");
    await see("#seals", "3 / 3");
    await page.reload();
    await see("#seals", "3 / 3");
    await q("#finish-chart").scrollIntoViewIfNeeded();
    await shot("clocks");
    const log = await download("#save");
    assert.match(
      execFileSync("python3", [checker, log], { encoding: "utf8" }),
      /bell 11 · both home/,
    );
    const js = await download('a[download][href$=".mjs"]');
    const verify =
      "import {shift} from " +
      JSON.stringify(require("node:url").pathToFileURL(js).href) +
      ";console.log(shift().at(-1).bell)";
    assert.equal(
      execFileSync(process.execPath, ["--input-type=module", "-e", verify], {
        encoding: "utf8",
      }).trim(),
      "11",
    );
    await press(q('a[href="field-note-159.html"]'));
    await see("h1", "cart that rang late");
    await go("yomichi.html#cavern");
    await press(q('a[href="night-watch.html#shift"]'));
    await see("h1", "Signal Box");
    await go("night-watch.html?street=night-watch.html%23shift#shift");
    await press(page.getByRole("link", { name: "Back to my street" }));
    await page.waitForURL("**/walk.html#at/night-watch.html%23shift");
    await see("#street-name", "Canal Works");
    await see("#door-name", "Yomichi Signal Box");
    await use("#door-enter");
    await see("#seals", "3 / 3");
    assert.deepEqual(errors, []);
    if (vid) {
      await ctx.close();
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
        "-i",
        await vid.path(),
        "-an",
        "-c:v",
        "libx264",
        "-crf",
        "25",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "night-watch.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "bakery, curriculum, cavern and street routes; wrong and right signals, two hazards, delayed group bell, tie, faster shift, three charms, reload and all three downloads.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    await tour(b, false);
    await tour(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
