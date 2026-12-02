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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mizuhiki-"));
  const ctx = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: phone ? "reduce" : "no-preference",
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
            "mizuhiki-" + (phone ? "phone-" : "") + name + ".jpg",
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
    await use("#breakfast-start");
    await see("main", "the harness runs the tray tool");
    await go("walk.html#at/mizuhiki.html%23house");
    await see("#door-name", "Mizuhiki Knot House");
    await use("#door-enter");
    await see("#mission", "Give Michi Ume");
    await see(".lead", "Learn when an agent team");
    assert.ok(await q('[data-floor="1"]').isDisabled());
    await q(".scene").scrollIntoViewIfNeeded();
    await shot("room");
    await place("tag");
    await msg("highlighted");
    await place("cord");
    await place("tag");
    await see("#mission", "Two results");
    await place("pack");
    await msg("harness held");
    await see("#diagram", "Checking guest IDs allows 0");
    await page.reload();
    await see("#mission", "Finish both guests");
    await act("worker-sora");
    await place("cord");
    await act("pickcord-sora");
    await place("pack");
    await see("#shelf", "Sora");
    await act("worker-ume");
    await place("tag");
    await place("pack");
    await see("#awards", "1 / 3");
    await act("floor-1");
    await act("move-send_tag");
    await place("tag");
    await see("#controls", "No enabled moves");
    await act("reason-early");
    await msg("Look at the parcel");
    await act("reason-stuck");
    await act("repair-start");
    await msg("needs both jobs");
    await act("loom-split-both");
    await act("repair-start");
    const fix = async (reverse) => {
      await act("move-fork");
      await place(reverse ? "tag" : "cord");
      await place(reverse ? "cord" : "tag");
      await place("pack");
      await act("file-repair");
    };
    await fix(false);
    await act("other-tangle");
    await act("move-fork");
    await act("move-label");
    await act("move-post_tag");
    await see("#shelf", "1 parcel");
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("tangle");
    await page.reload();
    await see("#shelf", "1 parcel");
    await act("reason-early");
    await act("loom-join-all");
    await act("repair-start");
    await fix(true);
    await see("#awards", "2 / 3");
    await act("open-loom");
    await act("loom-split-one");
    await see("#diagram", "5 reachable layouts");
    await act("loom-join-each");
    await see("#diagram", "6 reachable layouts");
    await act("move-send_cord");
    await place("cord");
    await place("pack");
    await see("#shelf", "1 parcel");
    await page.route(
      "**/examples/mizuhiki-native.json",
      (route) => route.abort("failed"),
      { times: 1 },
    );
    await act("floor-2");
    await see("#controls", "Reopen the record book");
    const book = page.waitForResponse(
      (r) => r.url().includes("/examples/mizuhiki-native.json") && r.ok(),
    );
    await act("book");
    await book;
    await act("start");
    await msg("Predict all three");
    const field = (k, v) => q('[data-field="' + k + '"]').selectOption(v);
    const predict = async (n, last, contract) => {
      await field("count", n);
      await field("last", last);
      await field("contract", contract);
      await act("start");
    };
    const wind = async () => {
      for (let i = 0; i < 6 && (await q('[data-act="tick"]').count()); i++)
        await act("tick");
      await act("file-shift");
    };
    await predict("1", "full", "yes");
    await act("tick");
    await page.reload();
    await see("#diagram", "Step 1");
    await wind();
    await msg("exactly one complete parcel");
    await act("next-shift");
    await predict("0", "none", "no");
    await wind();
    await msg("no guest receipt");
    await act("next-shift");
    await predict("1", "full", "yes");
    await wind();
    await msg("Recheck each receipt");
    await field("count", "2");
    await field("contract", "no");
    await act("file-shift");
    await see("#diagram", "tag / cord + tag");
    await q("#diagram").scrollIntoViewIfNeeded();
    await shot("shifts");
    await act("next-shift");
    await predict("1", "tag", "no");
    await wind();
    await see("#awards", "3 / 3");
    await act("free-shift");
    await act("graph-split-one");
    await act("graph-join-each");
    await act("start");
    await wind();
    await msg("Matched the native");
    await act("test-seal");
    await see("#seal-status", "0 / 3");
    await act("mask-tag-0");
    await act("mask-tag-1");
    await act("test-seal");
    await see("#seal-status", "1 / 3");
    await act("seal-ume");
    await act("mask-cord-0");
    await act("mask-cord-1");
    await act("test-seal");
    await see("#seal-status", "2 / 3");
    await q("#seal-game").scrollIntoViewIfNeeded();
    await shot("seal");
    await page.reload();
    await see("#seal-status", "2 / 3");
    await act("seal-same");
    await act("test-seal");
    await see("#seal-status", "3 / 3");
    const journal = await download(q("#save")),
      sdk = await download(q('#souvenir a[href$=".py"]')),
      archive = await download(q('#souvenir a[href$=".json"]'));
    const records = JSON.parse(fs.readFileSync(archive));
    assert.equal(Object.keys(records.pairs).length, 32);
    const j = JSON.parse(fs.readFileSync(journal));
    assert.equal(j.seals.length, 3);
    assert.deepEqual(j.delivered, ["sora", "ume"]);
    const py = process.env.MIZUHIKI_PYTHON || "python3";
    assert.match(
      execFileSync(py, [sdk, "--journal", journal], { encoding: "utf8" }),
      /Verified both guest identities/,
    );
    j.desk[j.desk.length - 1] = "wrap/ume/sora";
    const bad = path.join(dir, "bad.json");
    fs.writeFileSync(bad, JSON.stringify(j));
    assert.throws(() =>
      execFileSync(py, [sdk, "--journal", bad], { stdio: "pipe" }),
    );
    await click(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await page.waitForURL("**/walk.html#at/mizuhiki.html%23house");
    await go("pocket-map.html#advanced");
    const extra = q("details").filter({ has: q('a[href*="mizuhiki.html"]') });
    await click(extra.locator("summary"));
    await Promise.all([
      page.waitForURL("**/mizuhiki.html?study=route-08#house"),
      click(extra.locator('a[href*="mizuhiki.html"]')),
    ]);
    await see("#awards", "3 / 3");
    await go("naruko.html#forge");
    await click(q('a[href="mizuhiki.html#house"]'));
    await see("#awards", "3 / 3");
    for (const unit of ["route-08", "route-10"]) {
      await go("school.html#unit/" + unit);
      await click(
        q('a[href="mizuhiki.html?study=' + unit + '#house"]:visible'),
      );
      await see("#awards", "3 / 3");
    }
    await click(q('footer a[href="field-note-165.html"]'));
    await see("h1", "Two guests, one knot");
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
        path.join(__dirname, "mizuhiki.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "two guest IDs, held mismatch, reverse delivery, jam and early send, repaired join, native book recovery, four night shifts, three seal trials, native journal replay, street and course entries.",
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
