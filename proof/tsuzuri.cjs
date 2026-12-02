const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function game(browser, phone) {
  const viewport = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsuzuri-"));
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
    page.setDefaultTimeout(16000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const q = (s) => page.locator(s),
      go = (u) => page.goto(new URL(u, base).href),
      see = (s, t) => q(s).filter({ hasText: t }).first().waitFor(),
      msg = (t) => see("#notice", t);
    const click = async (n) => {
        await (phone ? n.tap() : n.press("Enter"));
        if (vid) await page.waitForTimeout(95);
      },
      use = (s) => click(q(s));
    const act = (a) => use('[data-act="' + a + '"]'),
      place = (a) => use('[data-place="' + a + '"]');
    const shot = async (name) => {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "no horizontal page overflow",
      );
      if (capture)
        await page.screenshot({
          path: path.join(
            __dirname,
            "tsuzuri-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 82,
        });
      if (vid) await page.waitForTimeout(1550);
    };
    const download = async (l) => {
      const pending = page.waitForEvent("download");
      await click(l);
      const d = await pending;
      const dest = path.join(dir, d.suggestedFilename());
      await d.saveAs(dest);
      return dest;
    };
    await go("");
    await see("#street-name", "Bakery Lane");
    await click(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    const guide = q("details").filter({ has: q('a[href*="tsuzuri.html"]') });
    await click(guide.locator("summary"));
    await page.route(
      "**/examples/tsuzuri-weights.json",
      (route) => route.abort("failed"),
      { times: 1 },
    );
    await click(guide.locator('a[href*="tsuzuri.html"]'));
    await see("#loading", "could not be opened");
    await use("#retry");
    await see("#mission", "One plum bun");
    assert.ok(await q('[data-floor="1"]').isDisabled());
    await page.evaluate(() => scrollTo(0, 0));
    await shot("room");
    assert.equal(
      await q(".station[data-next]").getAttribute("data-place"),
      "spool",
    );
    await place("hatch");
    await msg("once per order");
    await place("spool");
    await place("loom");
    await see("#diagram", "Model · CHECK");
    await place("hatch");
    await see("#shelf", "One plum bun");
    await page.reload();
    await see("#task", "Weave the reply");
    await place("loom");
    await see("#diagram", "Model · SERVE");
    await place("spool");
    await msg("Case filed");
    await act("next-order");
    await place("spool");
    await place("loom");
    await place("hatch");
    await see("#shelf", "Empty tray");
    await place("loom");
    await see("#diagram", "Model · ASK");
    await place("spool");
    await see("#score", "1 / 3");
    await act("floor-1");
    await act("mark-5");
    await act("mark-7");
    await act("mark-9");
    await act("offset--1");
    await act("bind");
    await msg("pantry writes");
    await act("mark-7");
    await act("offset-0");
    await act("bind");
    await msg("one tile before");
    await act("offset--1");
    await act("bind");
    await msg("IN observation");
    await act("next-scroll");
    await act("mark-5");
    await act("mark-9");
    await act("offset--1");
    await q("#cursor").focus();
    await page.keyboard.press("Home");
    await see("#window", "position 1");
    await page.keyboard.press("End");
    await see("#window", "ends here");
    await page.keyboard.press("ArrowLeft");
    await see("#window", "ASK");
    assert.equal(await q("#window .future").count(), 1);
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("scroll");
    await act("bind");
    await act("moth-start");
    await see("#mission", "Shimi");
    await see("#diagram", "[UNK]");
    await act("moth-bind");
    await msg("Lift the ink");
    await place("spool");
    await act("moth-bind");
    await msg("Lift the ink");
    await place("spool");
    await place("hatch");
    await act("moth-bind");
    await msg("Unstitch");
    await q(".moth-card").scrollIntoViewIfNeeded();
    await shot("moth");
    await place("spool");
    await place("loom");
    await msg("Shimi folds");
    await see("#score", "2 / 3");
    await act("floor-2");
    const compare = async () => {
      await place("spool");
      await place("loom");
      await see("#diagram", "2 / 2 final replies correct");
    };
    await compare();
    await see("#diagram", "0 / 2 grounded replies · 0 shelf reads");
    await act("decision-open");
    await msg("Which part");
    await act("decision-retrain");
    await msg("proposed SERVE before");
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("trial");
    await act("next-job");
    await compare();
    await see("#diagram", "2 / 2 grounded replies · 2 shelf reads");
    await act("decision-open");
    await act("next-job");
    await compare();
    await see("#diagram", "permission denied");
    await page.reload();
    await see("#diagram", "0 / 2 grounded replies · 0 shelf reads");
    await act("decision-clerk");
    await see("#score", "3 / 3");
    await see("#souvenir", "Take your agent home");
    await act("free");
    await act("edition-last");
    await act("permit-off");
    await compare();
    await see("#diagram", "no lookup requested");
    await act("decision-retrain");
    await act("edition-bound");
    await compare();
    await see("#diagram", "permission denied");
    await act("permit-on");
    await compare();
    await see("#diagram", "2 / 2 grounded replies");
    await q("#souvenir").scrollIntoViewIfNeeded();
    await shot("pass");
    const journal = await download(q("#save-journal")),
      engine = await download(q('#souvenir a[href$=".mjs"]')),
      weights = await download(q('#souvenir a[href$=".json"]')),
      trainer = await download(q('#souvenir a[href$=".py"]'));
    assert.match(
      fs.readFileSync(trainer, "utf8"),
      /return_assistant_tokens_mask=True/,
    );
    assert.match(
      execFileSync(process.execPath, [engine, weights, journal], {
        encoding: "utf8",
      }),
      /Verified 2 live orders, 2 assistant-only scrolls and 3 paired trials/,
    );
    const tampered = JSON.parse(fs.readFileSync(journal));
    tampered.trials[0].live[0].reads = 1;
    const bad = path.join(dir, "bad.json");
    fs.writeFileSync(bad, JSON.stringify(tampered));
    assert.throws(() =>
      execFileSync(process.execPath, [engine, weights, bad], { stdio: "pipe" }),
    );
    await go("breakfast-order.html?study=route-01#counter");
    await click(q('a[href="tsuzuri.html#bindery"]'));
    await see("#score", "3 / 3");
    await go("walk.html#at/tsuzuri.html%23bindery");
    await see("#door-name", "Tsuzuri Scroll Bindery");
    await use("#door-enter");
    await see("#score", "3 / 3");
    await click(page.getByRole("link", { name: "Back to my street" }));
    await page.waitForURL("**/walk.html#at/tsuzuri.html%23bindery");
    await go("school.html#unit/route-13");
    await click(q('a[href="tsuzuri.html?study=route-13#bindery"]:visible'));
    await see("#mission", "Mix your own");
    await click(q('footer a[href="field-note-163.html"]'));
    await see("h1", "word the pantry wrote");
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
        path.join(__dirname, "tsuzuri.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "town and pocket course, failed-weight recovery, two live pantry turns, saved receipt, action-only targets, prefix cursor, ink-moth repair, three release shifts, two free editions, offline journal replay, tamper rejection and street return.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    for (const phone of [false, true]) await game(b, phone);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
