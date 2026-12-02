const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  python = process.env.TOKI_PYTHON || "python3",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-toki-"));
  const ctx = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(!phone && capture ? { recordVideo: { dir: temp, size } } : {}),
  });
  try {
    const page = await ctx.newPage(),
      vid = page.video(),
      errors = [];
    page.setDefaultTimeout(14500);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const q = (s) => page.locator(s),
      see = (s, t) => q(s).filter({ hasText: t }).first().waitFor(),
      go = (u) => page.goto(new URL(u, base).href);
    const press = async (l) => {
      await (phone ? l.tap() : l.press("Enter"));
      if (vid) await page.waitForTimeout(170);
    };
    const use = (s) => press(q(s)),
      verdict = (v) => use('[data-verdict="' + v + '"]');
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
            "toki-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 82,
        });
      if (vid) await page.waitForTimeout(1800);
    };
    const download = async (s) => {
      const ev = page.waitForEvent("download");
      await use(s);
      const d = await ev,
        f = path.join(temp, d.suggestedFilename());
      await d.saveAs(f);
      return f;
    };
    await go("");
    await see("#street-name", "Bakery Lane");
    await press(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    const course = q("details").filter({ has: q('a[href*="toki.html"]') });
    await press(course.locator("summary"));
    let resume;
    const hold = new Promise((r) => (resume = r));
    await page.route(
      "**/toki-fixtures.json",
      async (r) => {
        await hold;
        await r.continue();
      },
      { times: 1 },
    );
    await press(course.locator('a[href*="toki.html"]'));
    await see("#loading", "Unrolling");
    assert.equal(
      await page.getByRole("button", { name: "Stamp at Koko’s desk" }).count(),
      0,
    );
    resume();
    await see("#mission", "Carry one question");
    assert.ok(
      await q(".paint img").evaluate(
        (i) =>
          (i.complete && i.naturalWidth > 0) ||
          i.decode().then(() => i.naturalWidth > 0),
      ),
    );
    await page.evaluate(() => scrollTo(0, 0));
    await shot("loft");
    await use("#cat-k");
    await use("#cat-k");
    await see("#feedback", "Envelope held");
    await see("#route", "K1");
    await use("#cat-m");
    await use("#stamp-m");
    await see("#flying", "Q17");
    await page.reload();
    await see("#route", "K1 → M1 → M2");
    await use("#stamp-k");
    await see("#clock-k", "09:57");
    await see("#clock-m", "10:02");
    await use("#stamp-k");
    await use("#stamp-m");
    await use("#stamp-m");
    await see("#feedback", "Winged stamp earned");
    await use("#next");
    await verdict("after");
    await see("#feedback", "smaller clock");
    await verdict("before");
    await verdict("concurrent");
    await verdict("after");
    await see("#pair", "lost");
    await use("#ledger summary");
    await see("#entries", "unmarked envelope");
    assert.ok(!(await q("#entries").innerText()).includes("vector"));
    await q("#trace-paper").scrollIntoViewIfNeeded();
    await shot("missing");
    await verdict("concurrent");
    await see("#feedback", "seal is missing");
    await verdict("unknown");
    await see("#feedback", "Thread-reader seal earned");
    await use("#next");
    await use("#wire");
    await see("#feedback", "fresh trace");
    for (const n of [1, 2, 8])
      await q('#loom input[value="' + n + '"]').check();
    await use("#wire");
    await see("#feedback", "weather");
    await q('#loom input[value="8"]').uncheck();
    await use("#wire");
    await see("#feedback", "each input");
    await q('#loom input[value="4"]').check();
    await use("#wire");
    await see("#feedback", "Both input links");
    await see("#charms", "2 / 3");
    await use("#to-evidence");
    await use('[data-claim="read_purse"]');
    await see("#claim", "Both purse receipts");
    await see("#connections", "stock and purse");
    await use('[data-stock="empty"]');
    await see("#sdk-answer", "Hold order");
    await see("#sdk-answer", "stock 0 at 2 coins");
    await see("#sdk-tree", "Koko → read_tray");
    await see("#sdk-tree", "Michi hands off to Koko");
    await use('[data-stock="stocked"]');
    await see("#sdk-answer", "Offer plum");
    await use('[data-claim="read_tray"]');
    await see("#claim", "Brass bobbin earned");
    await see("#charms", "3 / 3");
    await q("#sdk").scrollIntoViewIfNeeded();
    await shot("handoff");
    await q("#right").selectOption("M2");
    await use("#try");
    await see("#result", "different stamps");
    await q("#right").selectOption("K2");
    await q("#offset").selectOption("6");
    await q("#guess").selectOption("after");
    await use("#try");
    await see("#result", "Try another");
    await q("#guess").selectOption("before");
    await use("#try");
    await see("#result", "10:09");
    await q("#mask").selectOption("Q17");
    await q("#guess").selectOption("unknown");
    await use("#try");
    await see("#result", "Prediction matched");
    await q("#workshop").scrollIntoViewIfNeeded();
    await shot("bench");
    await page.reload();
    await see("#charms", "3 / 3");
    await see("#result", "Prediction matched");
    const checker = await download('a[download][href$=".py"]'),
      log = await download("#save"),
      data = await download('a[download][href$=".json"]');
    assert.match(
      execFileSync(python, [checker, log], { encoding: "utf8" }),
      /7\/7 stamps, 4\/4 clock verdicts/,
    );
    assert.equal(
      JSON.parse(fs.readFileSync(data, "utf8")).stocked.final,
      "Offer plum",
    );
    await press(q('a[href="field-note-160.html"]'));
    await see("h1", "envelope that arrived yesterday");
    assert.ok(await q("town-flow").count());
    await go("tegami.html#post");
    await press(q('a[href="toki.html#loft"]'));
    await see("h1", "Toki Postmark Loft");
    await go("walk.html#at/toki.html%23loft");
    await see("#door-name", "Toki Postmark Loft");
    await use("#door-enter");
    await see("#charms", "3 / 3");
    await use("#restart");
    assert.equal(await q('#loom input[value="1"]').isChecked(), false);
    for (const n of [1, 2, 4])
      await q('#loom input[value="' + n + '"]').check();
    await use("#wire");
    await see("#feedback", "Compare the two tool receipts");
    await see("#charms", "3 / 3");
    await press(page.getByRole("link", { name: "Back to my street" }));
    await page.waitForURL("**/walk.html#at/toki.html%23loft");
    assert.deepEqual(errors, []);
    if (vid) {
      await page.close();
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
        path.join(__dirname, "toki.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "fresh town and unit entry, delayed captures, held envelope, reload, two clocks, four judgments, three wiring mistakes, two SDK outcomes, custom missing-seal case, three charms, three downloaded artifacts, SDK replay, field letter and street return.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    await play(b, false);
    await play(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
