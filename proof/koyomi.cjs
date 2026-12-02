const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    temp = fs.mkdtempSync(path.join(os.tmpdir(), "koyomi-"));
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
    page.setDefaultTimeout(16000);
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
      if (vid) await page.waitForTimeout(130);
    };
    const use = (s) => press(q(s)),
      pin = (id) => use('[data-pin="' + id + '"]'),
      jar = (tea) => use('[data-tea="' + tea + '"]');
    const shot = async (name) => {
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
            "koyomi-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 82,
        });
      if (vid) await page.waitForTimeout(1550);
    };
    const download = async (s) => {
      const wait = page.waitForEvent("download");
      await use(s);
      const d = await wait,
        p = path.join(temp, d.suggestedFilename());
      await d.saveAs(p);
      return p;
    };
    await go("");
    await see("#street-name", "Bakery Lane");
    await press(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    const course = q("details").filter({ has: q('a[href*="koyomi.html"]') });
    await press(course.locator("summary"));
    let release;
    const delay = new Promise((r) => (release = r));
    await page.route(
      "**/sqlite3.wasm",
      async (r) => {
        await delay;
        await r.continue();
      },
      { times: 1 },
    );
    await press(course.locator('a[href*="koyomi.html"]'));
    await see("#opening", "Opening");
    assert.equal(
      await page.getByRole("button", { name: "Select the barley jar" }).count(),
      0,
    );
    release();
    await see("#mission", "Serve Tuesday");
    await q(".scene img").evaluate((i) => i.decode());
    await page.evaluate(() => scrollTo(0, 0));
    await shot("counter");
    await pin("B");
    await jar("plum");
    await use("#pour");
    await see("#message", "Too early");
    await use("#ask");
    await see("#message", "already has a letter");
    await pin("A");
    await use("#pour");
    await see("#message", "matching jar");
    await jar("barley");
    await use("#pour");
    await see("#message", "Ticket stamped");
    await use("#next");
    await pin("B");
    await page.reload();
    await see("#cup", "Pin · B");
    await jar("plum");
    await use("#pour");
    await see("#message", "Served plum for Sat");
    await use("#next");
    await see("#slips", "empty");
    await use("#ask");
    await see("#message", "Tea sprig earned");
    await use("#next");
    async function serve(id, tea) {
      await pin(id);
      await jar(tea);
      await use("#pour");
    }
    await serve("A", "barley");
    await see("#message", "mail through Wed");
    await use("#next");
    await serve("A", "barley");
    await see("#message", "later amendment");
    await serve("C", "yuzu");
    await see("#message", "mail through Thu");
    await use("#next");
    await serve("A", "barley");
    await see("#message", "newest qualifying");
    await serve("D", "barley");
    await see("#message", "mail through Fri");
    await q(".play").scrollIntoViewIfNeeded();
    await shot("correction");
    await use("#next");
    await serve("D", "barley");
    await see("#message", "ends before");
    await serve("C", "yuzu");
    await see("#message", "Calendar ribbon earned");
    await use("#next");
    await use("#test");
    await see("#audit", "Expected ask Michi");
    await press(q("#audit button"));
    await see("#cell", "mail through Eve");
    await see("#explain", "still sealed");
    assert.equal(await q("#amend").isVisible(), false);
    for (const value of [1, 2, 4, 8])
      await q('#engine input[value="' + value + '"]').check();
    await use("#test");
    await see("#audit", "64 / 64");
    await use('[data-echo="missing"]');
    await see("#echo-msg", "no database lookup");
    await use('[data-echo="service"]');
    await see("#echo-msg", "barley from A");
    await use('[data-echo="today"]');
    await see("#echo-msg", "barley from D");
    await use('[data-echo="original"]');
    await see("#echo-msg", "yuzu from C");
    await q("#amend").scrollIntoViewIfNeeded();
    await shot("workshop");
    await q("#begin").selectOption("6");
    await q("#last").selectOption("5");
    await use("#file");
    await see("#amend-msg", "last service day");
    await q("#begin").selectOption("5");
    await q("#prediction").selectOption("0");
    await use("#file");
    await see("#amend-msg", "still open");
    await q("#prediction").selectOption("1");
    await use("#file");
    await see("#amend-msg", "Filed E1");
    await see("#charms", "3 / 3");
    assert.ok(await q("#file").isDisabled());
    await use("#again");
    await q("#prediction").selectOption("0");
    await use("#file");
    await see("#amend-msg", "All flavors stayed the same");
    await see("#cell", "letter E2");
    await use('[data-day="5"][data-known="5"]');
    await see("#cell", "yuzu · letter C");
    await q("#calendar").scrollIntoViewIfNeeded();
    await shot("calendar");
    await page.reload();
    await see("#cell", "yuzu · letter C");
    await see("#charms", "3 / 3");
    assert.equal(await q("#matrix button").count(), 64);
    const db = await download("#save-db"),
      json = await download("#save-json"),
      py = await download('a[download][href$=".py"]');
    assert.equal(
      fs.readFileSync(db).subarray(0, 16).toString(),
      "SQLite format 3\0",
    );
    const checked = execFileSync("python3", [py, db, json], {
      encoding: "utf8",
    });
    assert.match(
      checked,
      /7\/7 served tickets, 6 immutable letters, 2 amendments and all 64/,
    );
    const receipts = JSON.parse(fs.readFileSync(json));
    receipts.tickets[1][2].id = "A";
    fs.writeFileSync(path.join(temp, "bad.json"), JSON.stringify(receipts));
    assert.throws(() =>
      execFileSync("python3", [py, db, path.join(temp, "bad.json")], {
        stdio: "pipe",
      }),
    );
    await press(q('a[href="field-note-161.html"]'));
    await see("h1", "Three cups");
    assert.ok(await q("town-flow").count());
    await go("breakfast-order.html?study=route-01#counter");
    await press(q('a[href="koyomi.html#tea"]'));
    await see("#charms", "3 / 3");
    await go("walk.html#at/koyomi.html%23tea");
    await see("#door-name", "Koyomi Tea House");
    await use("#door-enter");
    await see("#charms", "3 / 3");
    await use("#reset");
    assert.equal(await q("#amend").isVisible(), false);
    await use('[data-day="5"][data-known="7"]');
    await see("#cell", "plum · letter E2");
    await use('[data-level="0"]');
    await use("#reset");
    await see("#mission", "Serve Tuesday");
    await see("#charms", "3 / 3");
    await press(page.getByRole("link", { name: "Back to my street" }));
    await page.waitForURL("**/walk.html#at/koyomi.html%23tea");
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
        path.join(__dirname, "koyomi.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "town and course entry, late SQLite boot, seven ticket-and-source checks, future and expired orders, abstention, calendar rules, two custom amendments, same-flavor new evidence, reload, database export, native replay, altered-ticket rejection and street return.",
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
