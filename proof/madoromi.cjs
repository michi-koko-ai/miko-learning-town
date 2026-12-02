const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live"),
  python = process.env.MADOROMI_PYTHON || "python3";
async function run(browser, phone) {
  const viewport = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "madoromi-"));
  const ctx = await browser.newContext({
    viewport,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: phone ? "reduce" : "no-preference",
    ...(!phone && capture ? { recordVideo: { dir, size: viewport } } : {}),
  });
  try {
    const page = await ctx.newPage(),
      vid = page.video(),
      errors = [];
    page.setDefaultTimeout(14000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const q = (s) => page.locator(s),
      go = (u) => page.goto(new URL(u, base).href),
      see = (s, t) => q(s).filter({ hasText: t }).first().waitFor(),
      msg = (t) => see("#message", t);
    const click = async (b) => {
      if (phone) await b.tap();
      else await b.press("Enter");
      if (vid) await page.waitForTimeout(115);
    };
    const hit = (s) => click(q(s)),
      act = (a) => hit('[data-act="' + a + '"]'),
      spot = (i) => hit('[data-place="' + i + '"]'),
      field = (k, v) => q('[data-field="' + k + '"]').selectOption(String(v));
    const pause = async (ms) => {
      if (vid) await page.waitForTimeout(ms);
    };
    const shot = async (label, selector = "#scene") => {
      await q(selector).scrollIntoViewIfNeeded();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "no horizontal overflow",
      );
      if (capture)
        await page.screenshot({
          path: path.join(
            __dirname,
            "madoromi-" + (phone ? "phone-" : "") + label + ".jpg",
          ),
          quality: 84,
        });
      await pause(2200);
    };
    const download = async (b) => {
      const pending = page.waitForEvent("download");
      await click(b);
      const d = await pending,
        dest = path.join(dir, d.suggestedFilename());
      await d.saveAs(dest);
      return dest;
    };
    await go("");
    await see("#street-name", "Bakery Lane");
    await hit("#breakfast-start");
    await see("main", "the harness runs the tray tool");
    await hit('a[href="#parts"]');
    await see(".runtime-frame", "across turns");
    await go("walk.html#at/madoromi.html%23slide");
    await see("#door-name", "Madoromi Star Slide");
    await hit("#door-enter");
    await see("#title", "Film the summit");
    await see("main", "why an agent needs");
    assert.ok(await q('[data-floor="1"]').isDisabled());
    await shot("ride");
    await spot(2);
    await msg("one cloud");
    await spot(3);
    await act("file-take");
    await msg("Stamp each");
    await act("stamp-0");
    await act("file-take");
    await msg("stamps fit");
    await act("rewind");
    await spot(1);
    await page.reload();
    await see("#position", "Middle cloud");
    await spot(2);
    await act("stamp-0");
    await act("file-take");
    await msg("Filed");
    await act("next-take");
    await spot(1);
    await act("stamp-1");
    await act("file-take");
    await see("#diagram", "Order still open");
    await see("#diagram", "terminated=false, truncated=true");
    await pause(1800);
    await act("next-take");
    await spot(1);
    await act("stamp-0");
    await act("file-take");
    await see("#diagram", "ribbon expired");
    await pause(1500);
    await act("next-take");
    await spot(1);
    await spot(2);
    await act("stamp-0");
    await act("stamp-1");
    await act("file-take");
    await see("#crests", "1 / 3");
    await field("lesson", 0);
    await see("#title", "Film the summit");
    await field("lesson", 3);
    await page.route("**/examples/madoromi-native.json", (r) => r.abort());
    await act("next-take");
    await msg("could not open");
    await page.unroute("**/examples/madoromi-native.json");
    const reloadBook = page.waitForResponse(
      (r) => r.url().includes("madoromi-native.json") && r.ok(),
    );
    await act("book");
    await reloadBook;
    await act("develop");
    await act("splice");
    await msg("Match the guest");
    await field("film", 1);
    await act("develop");
    await act("src-returned");
    await act("splice");
    await msg("next ride");
    await act("src-final");
    await act("carry-no");
    await field("guess", 0);
    await act("splice");
    await msg("Add 0.8");
    await act("carry-yes");
    await field("guess", 4.8);
    await page.reload();
    await see("#diagram", "Middle cloud");
    await act("splice");
    await msg("Splice verified");
    await shot("pockets", "#diagram");
    await act("next-cut");
    await field("contract", 1);
    await act("develop");
    await act("src-final");
    await act("carry-no");
    await field("guess", 0);
    await act("splice");
    await msg("Splice verified");
    await act("next-cut");
    await field("film", 2);
    await act("develop");
    await act("src-final");
    await act("carry-no");
    await field("guess", 6);
    await act("splice");
    await see("#diagram", "6 + 0 = 6");
    await pause(1500);
    await act("next-cut");
    await see("#crests", "2 / 3");
    const pred = async (moves) => {
        for (let i = 0; i < 3; i++) await field("pred" + i, moves[i]);
      },
      race = async () => {
        await act("start-race");
        while (await q('[data-act="race-step"]').count())
          await act("race-step");
      };
    await act("start-race");
    await msg("Choose a first move");
    await field("short", 1);
    await pred(["glide", "glide", "glide"]);
    await race();
    await act("file-race");
    await msg("minimum film count");
    await field("short", 2);
    await pred(["glide", "glide", "glide"]);
    await race();
    await act("file-race");
    await msg("differ from your forecast");
    await field("pred1", "picnic");
    await act("start-race");
    await act("race-step");
    await page.reload();
    await see("#position", "beat 1");
    await shot("race");
    await act("race-step");
    await act("file-race");
    await msg("matched the native");
    await act("next-race");
    await field("full", 3);
    await field("short", 3);
    await pred(["glide", "glide", "glide"]);
    await race();
    await act("file-race");
    await msg("matched the native");
    await act("next-race");
    await field("full", 1);
    await field("short", 0);
    await field("horizon", 1);
    await pred(["glide", "glide", "picnic"]);
    await race();
    await act("file-race");
    await see("#crests", "3 / 3");
    await act("booth");
    await field("camera", 2);
    await act("original");
    await act("move-wait");
    await spot(1);
    await act("stamp-1");
    await act("file-take");
    await see("#studio", "Wait → Glide");
    await act("custom-race");
    await field("full", 2);
    await field("short", 3);
    await field("horizon", 2);
    await pred(["glide", "picnic", "glide"]);
    await race();
    await shot("director", "#diagram");
    await act("file-race");
    await see("#studioStatus", "original screening");
    await page.reload();
    await see("#studio", "Saved screening");
    const journal = await download(q("#journal")),
      native = await download(q('#reward a[href$=".py"]')),
      archive = await download(q('#reward a[href$=".json"]'));
    const j = JSON.parse(fs.readFileSync(journal));
    assert.deepEqual(j.studio.clip.actions, ["wait", "glide"]);
    assert.equal(j.studio.clip.frames.at(-1).truncated, true);
    const py = (...args) =>
      execFileSync(python, [native, ...args], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    assert.match(py("--journal", journal), /original student film/);
    const rebuilt = path.join(dir, "fresh.json");
    py("--archive", rebuilt);
    assert.deepEqual(fs.readFileSync(rebuilt), fs.readFileSync(archive));
    for (const alter of [
      (v) => (v.cuts[0].packet.final = 0),
      (v) => (v.studio.show.result.paths[0][0].reward = 5),
    ]) {
      const bad = structuredClone(j);
      alter(bad);
      const file = path.join(dir, "bad.json");
      fs.writeFileSync(file, JSON.stringify(bad));
      assert.throws(() => py("--journal", file));
    }
    await click(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await page.waitForURL("**/walk.html#at/madoromi.html%23slide");
    await go("pocket-map.html#expert");
    const extra = q("details").filter({ has: q('a[href*="madoromi.html"]') });
    await click(extra.locator("summary"));
    await Promise.all([
      page.waitForURL("**/madoromi.html?study=route-13#slide"),
      click(extra.locator('a[href*="madoromi.html"]')),
    ]);
    await see("#crests", "3 / 3");
    await go("chidori.html#bridges");
    await click(q('footer a[href="madoromi.html#slide"]'));
    await see("#crests", "3 / 3");
    for (const unit of ["route-06", "route-13"]) {
      await go("school.html#unit/" + unit);
      await Promise.all([
        page.waitForURL("**/madoromi.html?study=" + unit + "#slide"),
        click(q('a[href="madoromi.html?study=' + unit + '#slide"]:visible')),
      ]);
      await see("#crests", "3 / 3");
    }
    await click(q('footer a[href="field-note-168.html"]'));
    await see("h1", "The frame after the clock sheep blinked");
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
        path.join(__dirname, "madoromi.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "four playable takes and rewinds, vector pocket edits, recovered book request, three policy races, mid-race reload, new original film, downloadable Gymnasium replay, archive recapture, tamper checks and curriculum returns.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    for (const phone of [false, true]) await run(b, phone);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
