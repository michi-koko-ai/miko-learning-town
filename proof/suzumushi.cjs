const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync, spawnSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
const python = process.env.SUZUMUSHI_PYTHON || "python3";
async function run(browser, phone) {
  const viewport = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "suzu-post-"));
  const ctx = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: phone ? "reduce" : "no-preference",
    ...(!phone && capture ? { recordVideo: { dir, size: viewport } } : {}),
  });
  try {
    const p = await ctx.newPage(),
      video = p.video(),
      errors = [];
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.url() + " " + r.status());
    });
    const q = (s) => p.locator(s),
      go = (url) => p.goto(new URL(url, base).href),
      see = (sel, txt) => q(sel).filter({ hasText: txt }).first().waitFor();
    const click = async (b) => {
      if (phone) await b.tap();
      else await b.press("Enter");
      if (video) await p.waitForTimeout(125);
    };
    const action = (a) => click(q('[data-action="' + a + '"]'));
    const msg = (text) => see("#msg", text);
    const shot = async (name, region) => {
      await q(region).scrollIntoViewIfNeeded();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      if (capture)
        await p.screenshot({
          path: path.join(
            __dirname,
            "suzumushi-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 85,
        });
      if (video) await p.waitForTimeout(1600);
    };
    const dl = async (locator) => {
      const event = p.waitForEvent("download");
      await click(locator);
      const receipt = await event,
        file = path.join(dir, receipt.suggestedFilename());
      await receipt.saveAs(file);
      return file;
    };
    const visit = async (g, slot) => {
      await action("guest-" + g);
      await action("read");
      await action("gate-" + slot);
      await see("#receipts", g + " ·");
    };
    await go("");
    await see("#street-name", "Bakery Lane");
    await click(q("#breakfast-start"));
    await see(".runtime-frame", "across turns");
    await click(q('a[href="suzumushi.html#library"]'));
    await see("#heading", "Morning post");
    await go("walk.html#at/suzumushi.html%23library");
    await see("#door-name", "Suzumushi Wind-Chime Library");
    await p.route(
      "**/examples/suzumushi-native.json",
      (route) => route.abort("failed"),
      { times: 1 },
    );
    await click(q("#door-enter"));
    await see("#heading", "still closed");
    await action("retry");
    await see("#heading", "Morning post");
    assert(await q('[data-floor="1"]').isDisabled());
    await shot("arrival", ".scene");
    await action("start");
    await action("list");
    await action("guest-plum");
    await action("read");
    await see("#flow-read", "East Gate");
    await action("ring");
    await action("predict");
    await msg("Trace each signal");
    await action("guess-plum");
    await action("guess-catalog");
    await shot("chimes", "#counter");
    await action("predict");
    await see("#wire", "notifications/resources/updated · plum");
    assert.equal(
      await q("#wire li").filter({ hasText: "updated · peach" }).count(),
      0,
    );
    await action("gate-0");
    await msg("needs a fresh slip");
    await action("read");
    await see("#flow-read", "West Bridge");
    await see("#flow-act", "Ready to walk to West Bridge");
    await action("gate-2");
    await msg("Try that gate");
    await shot("gates", ".courtyard");
    await action("gate-1");
    await see("#receipts", "plum · West Bridge");
    await p.reload();
    await see("#receipts", "plum · West Bridge");
    assert.equal(await q('[data-action="guest-ink"]').count(), 0);
    await action("list");
    await visit("ink", 4);
    await visit("peach", 3);
    await see("#heading", "Plum ribbon earned");
    await action("next");
    await action("start");
    await action("list");
    await action("guest-peach");
    await action("read");
    await action("ring");
    await action("trust");
    await msg("predates the break");
    await p.reload();
    await see("#job", "moth unhooked");
    await shot("moth", "#counter");
    await action("retie");
    await action("guess-peach");
    await action("predict");
    await msg("fresh listening stream");
    await action("guess-peach");
    await action("predict");
    assert.equal(
      await q("#wire li")
        .filter({ hasText: "notifications/resources" })
        .count(),
      0,
    );
    await visit("peach", 4);
    await visit("plum", 0);
    await action("list");
    await visit("ink", 1);
    await see("#heading", "Glass moth charm earned");
    await action("next");
    await q('[data-field="wind"]').selectOption("hill");
    await q('[data-field="ribbon"]').selectOption("quiet");
    await q('[data-field="catalog"]').selectOption("off");
    await q('[data-field="gap"]').selectOption("off");
    await shot("rack", "#counter");
    await action("start");
    await action("list");
    await action("guest-plum");
    await action("read");
    await action("ring");
    await action("predict");
    await visit("plum", 3);
    await visit("peach", 2);
    await see("#heading", "Bellmaker’s seal earned");
    await action("replay");
    await q('[data-field="wind"]').selectOption("festival");
    await q('[data-field="ribbon"]').selectOption("peach");
    await q('[data-field="catalog"]').selectOption("on");
    await action("start");
    await action("list");
    await action("guest-peach");
    await action("read");
    await action("ring");
    await action("guess-peach");
    await action("guess-catalog");
    await action("predict");
    await visit("peach", 3);
    await action("list");
    await visit("ink", 4);
    await visit("plum", 1);
    await see("#earned", "4 / 48");
    await shot("seal", "#counter");
    const journal = await dl(q("#save-journal")),
      records = JSON.parse(fs.readFileSync(journal));
    const here = path.join(__dirname, "../dist/examples");
    for (const name of ["suzumushi.py", "suzumushi-legacy.py"]) {
      if (name.includes("legacy"))
        await click(
          p.getByText("Compare two MCP versions on the same plum notice", {
            exact: true,
          }),
        );
      const file = await dl(q('a[download][href="examples/' + name + '"]'));
      assert.deepEqual(
        fs.readFileSync(file),
        fs.readFileSync(path.join(here, name)),
      );
      if (name.includes("legacy")) {
        const older = JSON.parse(
          execFileSync(python, [file], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "pipe"],
          }),
        );
        assert.equal(older.updatedURI, "town://notices/plum");
        assert.equal(older.nextRead, "West Bridge");
        assert.equal(older.afterUnsubscribeRead, "Lamp Row");
      } else {
        assert.match(
          execFileSync(python, [file, "--journal", journal], {
            encoding: "utf8",
          }),
          /Verified 4 commissioned shifts/,
        );
        const regen = path.join(dir, "fresh-book.json");
        execFileSync(python, [file, "--archive", regen]);
        assert.deepEqual(
          fs.readFileSync(regen),
          fs.readFileSync(path.join(here, "suzumushi-native.json")),
        );
        for (const edit of [
          (r) => r[0].prediction.push("peach"),
          (r) =>
            r[1].actions.splice(
              r[1].actions.findIndex((a) => a[0] === "read"),
              1,
            ),
          (r) => {
            r[2].receipts.plum = "Lamp Row";
          },
        ]) {
          const copy = structuredClone(records);
          edit(copy.rounds);
          const bad = path.join(dir, "altered.json");
          fs.writeFileSync(bad, JSON.stringify(copy));
          assert.notEqual(
            spawnSync(python, [file, "--journal", bad]).status,
            0,
          );
        }
      }
    }
    await click(
      p.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await see("#door-name", "Suzumushi Wind-Chime Library");
    assert.equal(new URL(p.url()).hash, "#at/suzumushi.html%23library");
    await go("pocket-map.html#advanced");
    const elective = q("details").filter({
      has: q('a[href*="suzumushi.html"]'),
    });
    await click(elective.locator("summary"));
    await Promise.all([
      p.waitForURL("**/suzumushi.html?study=route-09#library"),
      click(elective.locator('a[href*="suzumushi.html"]')),
    ]);
    await see("#earned", "4 / 48");
    for (const route of ["route-05", "route-09"]) {
      await go("school.html#unit/" + route);
      await click(
        q(
          'a[href="suzumushi.html?study=' + route + '#library"]:visible',
        ).first(),
      );
      await see("#earned", "4 / 48");
    }
    await click(q('a[href="field-note-169.html"]:visible').first());
    await see("h1", "The bell that knew no address");
    assert.equal(await q("town-flow").count(), 1);
    assert.deepEqual(errors, []);
    if (video) {
      await p.close();
      await ctx.close();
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
        "26",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "suzumushi.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "bakery and street entry, archived signals, three floors, interrupted download and stream, two reloads, stale and wrong gates, four receipts including two authored racks, native journal and archive, older protocol, altered journal rejection and study returns.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    for (const p of [false, true]) await run(b, p);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
