const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function run(browser, phone) {
  const viewport = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "chidori-"));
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
    page.setDefaultTimeout(13000);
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
      if (vid) await page.waitForTimeout(105);
    };
    const hit = (s) => click(q(s)),
      act = (a) => hit('[data-act="' + a + '"]'),
      isle = (i) => hit('[data-island="' + i + '"]');
    const shot = async (name) => {
      await page.locator("#basin").scrollIntoViewIfNeeded();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "width",
      );
      if (capture)
        await page.screenshot({
          path: path.join(
            __dirname,
            "chidori-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
      if (vid) await page.waitForTimeout(1900);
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
    await see(".runtime-frame", "Keeps this order running across turns");
    assert.equal(await q(".runtime-frame .flow li").count(), 5);
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          "chidori-" + (phone ? "phone-" : "") + "first-agent.jpg",
        ),
        quality: 84,
      });
    if (vid) await page.waitForTimeout(1900);
    await hit('a[href="#prompt"]');
    await see("#prompt", "afford breakfast");
    await go("walk.html#at/chidori.html%23bridges");
    await see("#door-name", "Chidori Tide Bridges");
    await hit("#door-enter");
    await see("#title", "Koko’s first crossing");
    await see("main", "when an agent should change a remembered fact");
    await shot("basin");
    assert.ok(await q('[data-floor="1"]').isDisabled());
    await isle(5);
    await msg("needs an open arrow");
    await act("hold");
    await msg("still reaches");
    await isle(1);
    await isle(3);
    await page.reload();
    await see("#trail", "Reed → Bell");
    await isle(4);
    await isle(5);
    await msg("Parcel delivered");
    await act("next-walk");
    await isle(1);
    await isle(3);
    await msg("needs an open arrow");
    await act("home");
    for (const x of [2, 3, 4, 5]) await isle(x);
    await act("next-walk");
    await isle(2);
    await act("hold");
    await msg("Parcel held");
    if (vid) await page.waitForTimeout(1600);
    await act("next-walk");
    await see("#title", "missing last plank");
    await isle(5);
    await msg("bridge switches");
    await act("gate-6");
    await act("lens-old");
    await isle(5);
    await msg("Read the keepers");
    await act("lens-neighbor");
    await isle(5);
    await act("next-lab");
    await act("gate-2");
    await act("gate-3");
    await act("lens-neighbor");
    assert.ok(await q("#spirit").isVisible());
    await shot("spirit");
    await act("lens-root");
    assert.ok(await q("#spirit").isHidden());
    if (vid) await page.waitForTimeout(1500);
    await isle(4);
    await msg("Trace the arrows");
    await isle(3);
    await act("next-lab");
    await act("gate-2");
    await act("lens-root");
    await isle(2);
    await page.route("**/examples/chidori-atlas.json", (route) =>
      route.abort(),
    );
    await act("next-lab");
    await msg("could not open");
    await page.unroute("**/examples/chidori-atlas.json");
    const fetched = page.waitForResponse(
      (r) => r.url().includes("chidori-atlas.json") && r.ok(),
    );
    await act("retry");
    await fetched;
    await isle(0);
    await act("mark");
    await msg("no dependency");
    await isle(0);
    await act("mark");
    await msg("downstream lamp");
    for (const x of [3, 4, 5]) await isle(x);
    await act("mark");
    await isle(5);
    await msg("No lit predecessor");
    await act("settle");
    await msg("one more lamp");
    await isle(3);
    await isle(4);
    await act("undo");
    await page.reload();
    await see("#trail", "Bakery, Reed, Plum, Bell");
    await isle(4);
    await isle(5);
    await shot("relight");
    await act("settle");
    await act("withhold");
    await msg("whether your guest");
    await act("dispatch");
    await msg("Matched the SQLite");
    await act("next-job");
    for (const x of [3, 4, 5]) await isle(x);
    await act("mark");
    await isle(4);
    await msg("No lit predecessor");
    await act("settle");
    await act("withhold");
    await msg("Matched");
    await act("next-job");
    for (const x of [2, 3, 4, 5]) await isle(x);
    await act("mark");
    await act("settle");
    await act("dispatch");
    await see("#crests", "3 / 3");
    if (vid) await page.waitForTimeout(1300);
    await act("edit");
    await act("before-5");
    await act("after-5");
    await see("#studioStatus", "already closed yesterday");
    await act("after-0");
    await q("#target").selectOption("4");
    await act("launch");
    for (const x of [1, 3, 4, 5]) await isle(x);
    await act("mark");
    for (const x of [3, 4, 5]) await isle(x);
    await act("settle");
    await act("dispatch");
    await msg("Matched the SQLite");
    await act("edit");
    await act("trip");
    await act("trip-hold");
    await msg("still has a route");
    await act("trip-deliver");
    await msg("Walk to the guest");
    await isle(2);
    await isle(3);
    await page.reload();
    await see("#title", "Walk your own");
    await see("#trail", "Plum → Bell");
    await isle(4);
    await act("trip-deliver");
    await msg("Filed the field observation");
    await shot("courier");
    await act("edit");
    const journal = await download(q("#journal")),
      native = await download(q('#reward a[href$=".py"]')),
      atlas = await download(q('#reward a[href$=".json"]'));
    const j = JSON.parse(fs.readFileSync(journal));
    assert.deepEqual(j.trip, { trail: [0, 2, 3, 4], tool: "dispatch" });
    assert.equal(j.studio.target, 4);
    const db = path.join(dir, "my-tides.sqlite"),
      py = (...args) =>
        execFileSync("python3", [native, ...args], {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        });
    assert.match(
      py("--journal", journal, "--database", db),
      /Reopened 8 SQLite dispatch receipts/,
    );
    assert.deepEqual(JSON.parse(py("--read", db)).at(-1), [
      "Courier field observation",
      "dispatch",
      "Pond",
    ]);
    const rebuilt = path.join(dir, "atlas.json");
    py("--atlas", rebuilt);
    assert.deepEqual(fs.readFileSync(rebuilt), fs.readFileSync(atlas));
    for (const alter of [
      (v) => (v.repairs[1].tool = "dispatch"),
      (v) => v.trip.trail.splice(1, 1, 1),
    ]) {
      const bad = structuredClone(j);
      alter(bad);
      const filename = path.join(dir, "bad.json");
      fs.writeFileSync(filename, JSON.stringify(bad));
      assert.throws(() => py("--journal", filename));
    }
    await click(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await page.waitForURL("**/walk.html#at/chidori.html%23bridges");
    await go("pocket-map.html#intermediate");
    const extra = q("details").filter({ has: q('a[href*="chidori.html"]') });
    await click(extra.locator("summary"));
    await Promise.all([
      page.waitForURL("**/chidori.html?study=route-05#bridges"),
      click(extra.locator('a[href*="chidori.html"]')),
    ]);
    await see("#crests", "3 / 3");
    await go("hibiki.html#loft");
    await click(q('footer a[href="chidori.html#bridges"]'));
    await see("#crests", "3 / 3");
    for (const unit of ["route-05", "route-06"]) {
      await go("school.html#unit/" + unit);
      await Promise.all([
        page.waitForURL("**/chidori.html?study=" + unit + "#bridges"),
        click(q('a[href="chidori.html?study=' + unit + '#bridges"]:visible')),
      ]);
      await see("#crests", "3 / 3");
    }
    await click(q('footer a[href="field-note-167.html"]'));
    await see("h1", "Two lanterns cut off from town");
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
        path.join(__dirname, "chidori.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "three physical deliveries, three lantern puzzles, circular spirit, three repairs, failed map book and retry, custom tide and field walk, SQLite download/reopen, atlas reproduction, altered slips, town and course returns.",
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
