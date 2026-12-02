const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function shift(browser, phone) {
  const viewport = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "utsushi-"));
  const ctx = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(!phone && capture ? { recordVideo: { dir, size: viewport } } : {}),
  });
  try {
    const page = await ctx.newPage(),
      vid = page.video(),
      errors = [];
    page.setDefaultTimeout(12000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const q = (s) => page.locator(s),
      go = (u) => page.goto(new URL(u, base).href),
      see = (s, t) => q(s).filter({ hasText: t }).first().waitFor();
    const press = async (node) => {
      await (phone ? node.tap() : node.press("Enter"));
      if (vid) await page.waitForTimeout(95);
    };
    const use = (s) => press(q(s)),
      act = (a) => use('[data-act="' + a + '"]'),
      place = (a) => use('[data-place="' + a + '"]'),
      msg = (t) => see("#feedback", t);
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
            "utsushi-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 82,
        });
      if (vid) await page.waitForTimeout(1400);
    };
    const download = async (l) => {
      const pending = page.waitForEvent("download");
      await press(l);
      const d = await pending;
      const dest = path.join(dir, d.suggestedFilename());
      await d.saveAs(dest);
      return dest;
    };
    await go("");
    await see("#street-name", "Bakery Lane");
    await go("walk.html#at/utsushi.html%23pressroom");
    await see("#door-name", "Utsushi Print Shop");
    await use("#door-enter");
    await see("#mission", "Track one notice home");
    await see(".lead", "research agent");
    assert.ok(await q('[data-floor="1"]').isDisabled());
    await page.evaluate(() => scrollTo(0, 0));
    await shot("shop");
    await place("window");
    await msg("board next");
    for (const id of ["board", "press", "window"]) await place(id);
    await msg("Michi saw East");
    await see("#diagram", "Noticeboard edition");
    for (let i = 0; i < 6; i++) await act("print");
    await see("#task", "9 East notices");
    await act("root-board");
    await act("count-9");
    await act("stamp");
    await msg("signed slip");
    await act("root-window");
    await act("stamp");
    await msg("Count the cat once");
    await act("count-1");
    await act("stamp");
    await see("#lanterns", "1 / 3");
    await act("floor-1");
    await act("pin-board");
    await act("pin-suzu");
    await act("dispatch");
    await msg("Pin her window slip");
    await act("pin-board");
    await act("pin-window");
    await place("window");
    await msg("four schedule slips");
    await act("answer-East");
    for (const [id, why] of [
      ["plum", "Plum Express"],
      ["noon", "Saturday noon"],
      ["blot", "seal fails"],
      ["dusk", "names West"],
    ]) {
      await act("sheet-" + id);
      await act("file");
      await msg(why);
    }
    await act("answer-West");
    await act("file");
    await msg("Second lantern");
    await see("#diagram", "Suzu");
    await q("#feedback").scrollIntoViewIfNeeded();
    await shot("dispatch");
    await act("floor-2");
    const plates = async (a, b) => {
      await q('[data-plate="0"]').selectOption(a);
      await q('[data-plate="1"]').selectOption(b);
    };
    await act("run");
    await msg("Label both");
    await plates("copy", "map");
    await act("count-1");
    await act("run");
    await msg("labels disagree");
    const jobs = [
      ["map", "map", 2],
      ["map", "copy", 1],
      ["copy", "copy", 0],
      ["unknown", "map", 1],
    ];
    for (const [i, [a, b, n]] of jobs.entries()) {
      await plates(a, b);
      if (i === 0) {
        await act("count-1");
        await act("run");
        await msg("produce 2 eyewitnesses");
      }
      await act("count-" + n);
      await (i === 2 ? place("press") : act("run"));
      if (i === 2) {
        await see("#diagram", "Loop");
        await q("#folio").scrollIntoViewIfNeeded();
        await shot("cycle");
      }
      if (i === 1) {
        await page.reload();
        await see("#mission", "second byline");
        assert.equal(await q('[data-plate="1"]').inputValue(), "copy");
      }
      if (i < jobs.length - 1) await act("next-order");
    }
    await see("#lanterns", "3 / 3");
    await see("#souvenir", "paper-tail pass");
    await act("sandbox");
    await plates("unknown", "copy");
    await act("count-0");
    await act("run");
    await msg("Free press receipt");
    await see("#diagram", "Unknown");
    await plates("map", "map");
    await act("count-2");
    await act("run");
    await see("#diagram", "Michi and Suzu");
    await q("#souvenir").scrollIntoViewIfNeeded();
    await shot("pass");
    await use('[data-clip="article"]');
    await use('[data-teams="2"]');
    await use("#cut-stamp");
    await see("#cut-feedback", "each publisher once");
    await use('[data-clip="announcement"]');
    await use('[data-teams="1"]');
    await use("#cut-stamp");
    await see("#cuttings", "separate agent");
    await use('[data-clip="announcement"]');
    await use('[data-teams="1"]');
    await use("#cut-stamp");
    await see("#cut-feedback", "each publisher once");
    await use('[data-clip="announcement"]');
    await use('[data-clip="article"]');
    await use("#cut-stamp");
    await see("#cuttings", "Editor’s seal earned");
    const ticket = await download(q("#download")),
      engine = await download(q("#souvenir a[download]"));
    assert.match(
      execFileSync(process.execPath, [engine, ticket], { encoding: "utf8" }),
      /9 notices, one original.*West and 4 press orders/,
    );
    const saved = JSON.parse(fs.readFileSync(ticket));
    assert.equal(saved.clippings.length, 2);
    saved.orders[2].receipt.witnesses.push("Koko");
    const bad = path.join(dir, "bad.json");
    fs.writeFileSync(bad, JSON.stringify(saved));
    assert.throws(() =>
      execFileSync(process.execPath, [engine, bad], { stdio: "pipe" }),
    );
    await press(page.getByRole("link", { name: "Back to my street" }));
    await page.waitForURL("**/walk.html#at/utsushi.html%23pressroom");
    await go("school.html#unit/route-03");
    const lab = q('a[href*="utsushi.html"]').first();
    await press(lab);
    await see("#lanterns", "3 / 3");
    await see("#mission", "Make a paper trail");
    await go("koyomi.html#tea");
    await press(q('a[href="utsushi.html#pressroom"]'));
    await see("#lanterns", "3 / 3");
    await press(q('a[href="field-note-162.html"]').last());
    await see("h1", "notice with three bylines");
    assert.equal(await q("town-flow").count(), 1);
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
        "26",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "utsushi.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "town and course entry, 9 sheets / 1 observer, signature and service mismatches, four ink orders, free press, two real publication clippings, reload, exported harness replay, changed ticket rejection and street return.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) await shift(browser, phone);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
