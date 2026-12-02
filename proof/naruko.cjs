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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "naruko-"));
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
      msg = (t) => see("#feedback", t);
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
            "naruko-" + (phone ? "phone-" : "") + name + ".jpg",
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
    await see("#learn-title", "What is an AI agent?");
    await use("#breakfast-start");
    await see("main", "the harness runs the tray tool");
    await go("walk.html#at/naruko.html%23forge");
    await see("#door-name", "Naruko Bell Forge");
    await use("#door-enter");
    await see("#mission", "One baton to Koko");
    await see(".lead", "Learn who owns an agent run");
    assert.ok(await q('[data-floor="1"]').isDisabled());
    await see("#rack", "Empty");
    await q(".scene").scrollIntoViewIfNeeded();
    await shot("room");
    await place("kiln");
    await msg("highlighted work station");
    await place("intake");
    await act("wire-box");
    await msg("guest wants Koko");
    await act("wire-baton");
    await place("kiln");
    await see("#rack", "1 bell");
    await page.reload();
    await see("#rack", "1 bell");
    await place("pack");
    await act("sign-Michi");
    await msg("Koko is closing");
    await act("sign-Koko");
    await act("other-order");
    await place("intake");
    await act("wire-box");
    await place("kiln");
    await place("pack");
    await act("sign-Koko");
    await place("intake");
    await act("sign-Michi");
    await see("#awards", "1 / 3");
    await act("floor-1");
    await act("bin-inner");
    await act("grade");
    await msg("Recheck");
    const assign = async (bins) => {
      for (const [i, b] of bins.entries()) {
        await act("chip-" + i);
        await act("bin-" + b);
      }
      await act("grade");
    };
    await assign(["outer", "off", "tool", "tool", "tool", "outer", "off"]);
    await act("other-board");
    await assign(["outer", "inner", "tool", "tool", "tool", "inner", "outer"]);
    await see("#awards", "2 / 3");
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("stamps");
    await page.route(
      "**/examples/naruko-sdk.json",
      (route) => route.abort("failed"),
      { times: 1 },
    );
    await act("floor-2");
    await see("#controls", "Reopen the SDK book");
    const recovered = page.waitForResponse(
      (r) => r.url().includes("/examples/naruko-sdk.json") && r.ok(),
    );
    await act("archive");
    await recovered;
    const field = async (k, v) =>
      q('[data-field="' + k + '"]').selectOption(String(v));
    const setup = async (route, outer, inner, rule, status, bells, signer) => {
      await field("route", route);
      await field("outer", outer);
      if (route === "box") await field("inner", inner);
      await field("rule", rule);
      await field("status", status);
      await field("bells", bells);
      await field("signer", signer);
      await act("start-run");
    };
    const wind = async () => {
      for (let i = 0; i < 5 && (await q('[data-act="beat"]').count()); i++)
        await act("beat");
      await q('[data-act="compare"]').waitFor();
    };
    await setup("baton", 2, 1, "off", "turn cap", 0, "none");
    await act("beat");
    await page.reload();
    await see("#diagram", "1 of 2 turns spent");
    await wind();
    await act("compare");
    await msg("Recheck");
    await field("bells", 1);
    await act("compare");
    await msg("no final receipt");
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("stopped");
    await act("next-case");
    await setup("box", 2, 2, "off", "delivered", 1, "Michi");
    await wind();
    await act("compare");
    await see("#diagram", "Ribbon receipt K1");
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("signed");
    await act("next-case");
    await setup("box", 2, 1, "off", "turn cap", 1, "none");
    await wind();
    await act("compare");
    await act("next-case");
    await setup("box", 2, 2, "both", "ribbon refused", 1, "none");
    await wind();
    await act("compare");
    await msg("Adjust the tickets");
    await setup("box", 2, 2, "Michi", "delivered", 1, "Michi");
    await wind();
    await act("compare");
    await see("#awards", "3 / 3");
    await act("free");
    await setup("baton", 1, 1, "off", "turn cap", 0, "none");
    await wind();
    await act("compare");
    await msg("0 bells");
    await see("#rack", "Empty");
    await act("race-box");
    await act("race-run");
    await see("#race", "3 of 3 chimes spent · purse empty");
    await see("#race-feedback", "0 / 3");
    await act("race-baton");
    await act("race-run");
    await see("#race-feedback", "1 / 3");
    await act("race-box");
    await act("race-run");
    await see("#race-feedback", "2 / 3");
    await see("#race", "Guest receipt · None");
    await q("#race").scrollIntoViewIfNeeded();
    await shot("purse");
    await page.reload();
    await see("#race-feedback", "2 / 3");
    await act("coin-4");
    await act("race-run");
    await see("#race-feedback", "3 / 3");
    await see("#race", "Ribbon receipt K1");
    const journal = await download(q("#download")),
      sdk = await download(q('#reward a[href$=".py"]')),
      archive = await download(q('#reward a[href$=".json"]'));
    assert.equal(
      Object.keys(JSON.parse(fs.readFileSync(archive)).records).length,
      80,
    );
    const j = JSON.parse(fs.readFileSync(journal));
    assert.equal(j.race.length, 3);
    const py =
      process.env.NARUKO_PYTHON || process.env.TOKI_PYTHON || "python3";
    assert.match(
      execFileSync(py, [sdk, "--journal", journal], { encoding: "utf8" }),
      /Verified two bell orders/,
    );
    j.race[1].run.bells = [];
    const bad = path.join(dir, "bad.json");
    fs.writeFileSync(bad, JSON.stringify(j));
    assert.throws(() =>
      execFileSync(py, [sdk, "--journal", bad], { stdio: "pipe" }),
    );
    await click(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await page.waitForURL("**/walk.html#at/naruko.html%23forge");
    await go("tsuzuri.html#bindery");
    await click(q('a[href="naruko.html#forge"]'));
    await see("#awards", "3 / 3");
    for (const unit of ["route-08", "route-10"]) {
      await go("school.html#unit/" + unit);
      await click(q('a[href="naruko.html?study=' + unit + '#forge"]:visible'));
      await see("#awards", "3 / 3");
    }
    await click(q('footer a[href="field-note-164.html"]'));
    await see("h1", "One bell, two tickets");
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
        path.join(__dirname, "naruko.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "first lesson, street entry, baton and box orders, two stamp trays, four commissioned shifts, SDK retry, free forge, shared purse, native replay and street return.",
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
