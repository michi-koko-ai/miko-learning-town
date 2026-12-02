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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hibiki-"));
  const ctx = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: phone ? "reduce" : "no-preference",
  });
  try {
    const page = await ctx.newPage(),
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
      msg = (t) => see("#feedback", t);
    const click = async (n) => {
        await (phone ? n.tap() : n.press("Enter"));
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
            "hibiki-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 82,
        });
    };
    const download = async (l) => {
      const pending = page.waitForEvent("download");
      await click(l);
      const d = await pending;
      const dest = path.join(dir, d.suggestedFilename());
      await d.saveAs(dest);
      return dest;
    };
    const pad = async (n) => {
      if (phone || n === "echo") await use('[data-pad="' + n + '"]');
      else await page.keyboard.press(n === "don" ? "d" : "k");
    };
    await go("");
    await see("#street-name", "Bakery Lane");
    await use("#breakfast-start");
    await see("main", "the harness runs the tray tool");
    await go("walk.html#at/hibiki.html%23loft");
    await see("#door-name", "Hibiki Taiko Loft");
    await use("#door-enter");
    await see("#mission", "cicada");
    await see(".lead", "reconstructs its working memory");
    assert.ok(await q('[data-floor="1"]').isDisabled());
    await q(".scene").scrollIntoViewIfNeeded();
    await shot("stage");
    await pad("echo");
    await msg("next move");
    await pad("don");
    await pad("ka");
    await pad("echo");
    await see("#instrument", "no drum strike");
    await see("#diagram", "DON #1");
    await page.reload();
    await see("#diagram", "repeated ID");
    await act("encore");
    await pad("don");
    await pad("ka");
    await pad("don");
    await act("judge");
    await msg("try again");
    await act("clear-encore");
    await pad("don");
    await pad("ka");
    await act("judge");
    await act("next-set");
    await use("#sound");
    await see("#sound", "Sound off");
    for (const n of ["don", "ka", "don"]) await pad(n);
    await act("encore");
    for (const n of ["don", "ka", "don"]) await pad(n);
    await act("judge");
    await see("#awards", "1 / 3");
    await use("#sound");
    await act("floor-1");
    await act("pull");
    await act("bind");
    await msg("tape ran");
    await act("rule-batch");
    await act("cut-0");
    await act("pull");
    await see("#diagram", "changed the reconstructed score");
    await act("hear-staged");
    await page.waitForFunction(() =>
      document.querySelector("#instrument").textContent.includes("3/3"),
    );
    await act("hear-joined");
    await page.waitForFunction(() =>
      document.querySelector("#instrument").textContent.includes("2/2"),
    );
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("tape");
    await act("bind");
    await act("next-spool");
    await act("rule-append");
    await act("pull");
    await act("bind");
    await act("next-spool");
    await act("rule-seen");
    await act("cut-1");
    await act("pull");
    await act("bind");
    await see("#awards", "2 / 3");
    await page.route(
      "**/examples/hibiki-native.json",
      (r) => r.abort("failed"),
      { times: 1 },
    );
    await act("floor-2");
    await see("#controls", "Retry the native book");
    const book = page.waitForResponse(
      (r) => r.url().includes("examples/hibiki-native.json") && r.ok(),
    );
    await act("book");
    await book;
    await act("start");
    await msg("Predict both");
    const field = (k, v) =>
      q('[data-field="' + k + '"]').selectOption(String(v));
    const cfg = async (p, r, c) => {
      await field("pattern", p);
      await field("rule", r);
      await field("cadence", c);
    };
    const pred = async (l, m, t) => {
      await field("live", l);
      await field("morning", m);
      await field("tool", t);
    };
    const wind = async () => {
      for (let i = 0; i < 6 && (await q('[data-act="tick"]').count()); i++)
        await act("tick");
      await act("restart");
    };
    await pred(3, 3, "check_tickets");
    await act("start");
    await act("tick");
    await page.reload();
    await see("#diagram", "step 1");
    await wind();
    await act("file");
    await msg("Recheck");
    await pred(3, 2, "play_encore");
    await act("file");
    await msg("Matched the native");
    await act("hear-restored");
    await page.waitForFunction(() =>
      document.querySelector("#instrument").textContent.includes("2/2"),
    );
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("morning");
    await act("next-night");
    await pred(3, 2, "play_encore");
    await act("start");
    await wind();
    await act("file");
    await msg("Match the guest");
    await cfg("echo", "append", 100);
    await pred(3, 3, "check_tickets");
    await act("start");
    await wind();
    await act("file");
    await act("next-night");
    await cfg("echo", "batch", 1);
    await pred(3, 3, "check_tickets");
    await act("start");
    await wind();
    await act("file");
    await act("next-night");
    await cfg("parade", "seen", 2);
    await pred(3, 3, "play_encore");
    await act("start");
    await wind();
    await act("history-3");
    await see("#diagram", "Full snapshot at selected step");
    await act("history-4");
    await act("file");
    await see("#awards", "3 / 3");
    await act("free");
    await cfg("fresh", "seen", 100);
    await act("start");
    await wind();
    await act("file");
    await msg("Matched the native");
    await act("studio-echo");
    await see("#studio-status", "Strike a drum");
    await act("studio-record");
    await see("#mission", "Play your own recording");
    for (const n of ["ka", "don", "echo", "ka"]) await pad(n);
    await see("#controls", "4 / 16 deliveries");
    await act("studio-finish");
    await see("#studio-status", "mixing desk");
    await act("studio-rule-batch");
    await act("studio-cadence-100");
    await see(
      "#studio",
      "Stage tool · Check the tickets. Morning tool · Play the encore.",
    );
    const morning = await download(q('[data-act="studio-wav-morning"]')),
      stage = await download(q('[data-act="studio-wav-live"]'));
    const ms = fs.readFileSync(morning),
      ls = fs.readFileSync(stage);
    assert.equal(ms.subarray(0, 4).toString(), "RIFF");
    assert.equal(ms.length, 44 + 3 * 7938 * 2);
    assert.equal(ls.length, 44 + 4 * 7938 * 2);
    await q("#studio").scrollIntoViewIfNeeded();
    await shot("studio");
    await page.reload();
    await see("#studio", "Morning tool · Play the encore");
    const journal = await download(q("#journal")),
      py = await download(q('#reward a[href$=".py"]')),
      archive = await download(q('#reward a[href$=".json"]'));
    assert.equal(
      Object.keys(JSON.parse(fs.readFileSync(archive)).cases).length,
      27,
    );
    const j = JSON.parse(fs.readFileSync(journal));
    assert.deepEqual(j.composition, ["ka", "don", "echo", "ka"]);
    assert.deepEqual(j.studio.run.stage.played, []);
    const native = process.env.HIBIKI_PYTHON || "python3";
    assert.match(
      execFileSync(native, [py, "--journal", journal], { encoding: "utf8" }),
      /Verified two performances/,
    );
    j.studio.run.frames.at(-1).recovered.push(1);
    const bad = path.join(dir, "bad.json");
    fs.writeFileSync(bad, JSON.stringify(j));
    assert.throws(() =>
      execFileSync(native, [py, "--journal", bad], { stdio: "pipe" }),
    );
    await click(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await page.waitForURL("**/walk.html#at/hibiki.html%23loft");
    await go("pocket-map.html#intermediate");
    const extra = q("details").filter({ has: q('a[href*="hibiki.html"]') });
    await click(extra.locator("summary"));
    await Promise.all([
      page.waitForURL("**/hibiki.html?study=route-05#loft"),
      click(extra.locator('a[href*="hibiki.html"]')),
    ]);
    await see("#awards", "3 / 3");
    await go("mizuhiki.html#house");
    await click(q('footer a[href="hibiki.html#loft"]'));
    await see("#awards", "3 / 3");
    for (const unit of ["route-05", "route-10"]) {
      await go("school.html#unit/" + unit);
      await Promise.all([
        page.waitForURL("**/hibiki.html?study=" + unit + "#loft"),
        click(q('a[href="hibiki.html?study=' + unit + '#loft"]:visible')),
      ]);
      await see("#awards", "3 / 3");
    }
    await click(q('footer a[href="field-note-166.html"]'));
    await see("h1", "The beat that changed overnight");
    assert.equal(await q("town-flow").count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      viewport.width,
      "actual drum pads, repeated ticket and new strike, three tape rules, 27-session book recovery, four checkpoint nights, student composition, WAV replay and native SQLite journal verification.",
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
