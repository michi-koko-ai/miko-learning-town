const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone,
    temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-onigiri-"));
  const ctx = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir: temp, size } } : {}),
  });
  const page = await ctx.newPage(),
    video = page.video(),
    errors = [];
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const q = (s) => page.locator(s),
    go = (u) => page.goto(new URL(u, base).href),
    press = async (l) => (phone ? l.tap() : l.press("Enter")),
    tap = (id) => press(q("#" + id));
  const see = (s, t) => q(s).filter({ hasText: t }).first().waitFor();
  const frame = async (name, sel) => {
    if (sel) await q(sel).scrollIntoViewIfNeeded();
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          "onigiri-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 83,
      });
    if (film) await page.waitForTimeout(2300);
  };

  const sequence = async (ids) => {
    for (const id of ids) await tap(id);
  };
  const download = async (locator, file) => {
    const event = page.waitForEvent("download");
    await press(locator);
    const d = await event;
    await d.saveAs(file);
    return d.suggestedFilename();
  };
  const fit = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  try {
    await go("");
    await see("#learn-title", "What is an AI agent");
    await press(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    const unit = q("#expert .units li").filter({
      hasText: "When does searching for a better agent",
    });
    await press(unit.locator("summary"));
    await press(unit.locator('a[href*="onigiri.html"]'));
    await see(".cover", "You’ll learn");
    await see("[data-study-return]", "Search and optimization");
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-13",
    );
    for (const im of await q(".cover img").all())
      await im.evaluate((im) => im.decode());
    await frame("line", ".cover");
    await fit();
    await press(q(".cover .go"));
    await see("#title", "first lunch");
    assert.ok(await q("#shift-1").isDisabled());
    await tap("keeper");
    await see("#koko-says", "Load Plum at Rice Mill");
    await tap("ride-cafe");
    await see("#message", "No direct rail");
    await tap("serve-plum");
    await see("#message", "Move held");
    await see("#turn", "0");
    await tap("lift-plum");
    await see("#facts", "Plum in basket");
    await see("#change", "Basket empty");
    await tap("ride-arch");
    await see("#where", "Michi at Red Arch");
    await see("#change", "Michi at Rice Mill");
    await frame("basket", phone ? "#map" : ".yard");
    await tap("serve-plum");
    await see("#finish", "3 valid moves");
    await tap("next");
    await sequence(["punch", "punch", "punch"]);
    await see("#change", "Michi at Rice Mill");
    await see("#facts", "Michi at Hillside Café");
    await see("#imagined", "Michi at Rice Mill");
    assert.equal(
      await q("#facts li").filter({ hasText: "Michi at Rice Mill" }).count(),
      0,
    );
    await tap("guess-empty");
    await see("#message", "still true");
    await frame("shortcut", phone ? "#ghost-panel" : ".yard");
    await tap("guess-at-mill");
    await tap("punch");
    await see("#imagined", "Plum in basket");
    await see("#imagined", "Kelp in basket");
    await see("#imagined", "Basket empty");
    await sequence(["punch", "punch"]);
    await see("#finish", "six punches");
    await page.reload();
    await see("#title", "ten-punch ticket");
    const run = [
      "lift-plum",
      "ride-arch",
      "ride-cafe",
      "serve-plum",
      "ride-arch",
      "ride-mill",
      "lift-kelp",
      "ride-arch",
      "ride-cafe",
      "serve-kelp",
    ];
    await sequence(["ride-arch", "ride-mill", ...run]);
    await see("#finish", "12 punches");
    assert.equal(await q("#next").count(), 0);
    await tap("undo");
    await see("#where", "Kelp in basket");
    await tap("restart");
    await tap("hint");
    await see("#message", "10 moves remain");
    await sequence(run);
    await see("#finish", "Ten punches");
    assert.equal(await q("#punches .punched").count(), 10);
    await frame("punches", phone ? "#finish" : ".signal-panel");
    await tap("next");
    await see("#turn", "2");
    assert.ok(await q("#ride-mill").isDisabled());
    await see("#tickets", "Plum · Rice Mill → Hillside Café");
    await tap("keeper");
    await see("#koko-says", "two punches");
    await see("#tickets", "Plum · Rice Mill → Red Arch");
    await see("#message", "old shortest plan");
    await see("#where", "Plum in basket");
    await sequence(["serve-plum", "lift-kelp", "ride-mill", "serve-kelp"]);
    await see("#finish", "Golden rice whistle earned");
    await see("#finish", "6 valid moves");
    await tap("next");
    await see("#title", "My timetable");
    for (const [id, spot] of [
      ["start", "cafe"],
      ["from-plum", "cafe"],
      ["to-plum", "arch"],
      ["from-kelp", "arch"],
      ["to-kelp", "mill"],
    ])
      await q("#" + id).selectOption(spot);
    await press(q("#maker button"));
    await page.reload();
    await see("#badge", "Golden rice whistle earned");
    await see("#tickets", "Plum · Hillside Café → Red Arch");
    assert.equal(await q("#to-kelp").inputValue(), "mill");
    await sequence([
      "lift-plum",
      "ride-arch",
      "serve-plum",
      "lift-kelp",
      "ride-mill",
      "serve-kelp",
    ]);
    await see("#finish", "6 valid moves");
    await fit();
    await press(q("#compare summary"));
    await see(
      "#compare",
      "The shortest real route needs 6. The shortest relaxed route needs 6",
    );
    await see("#compare", "Real train holds · missing Michi at Hillside Café");
    await frame("audit", "#compare");
    const trip = path.join(temp, "trip.json"),
      prob = path.join(temp, "order.pddl");
    assert.equal(
      await download(q("#finish a[download]"), trip),
      "onigiri-trip.json",
    );
    assert.equal(await download(q("#problem"), prob), "lunch-order.pddl");
    for (const name of ["onigiri-domain.pddl", "onigiri.py"]) {
      const href = await q('a[href="examples/' + name + '"]').getAttribute(
        "href",
      );
      const res = await ctx.request.get(new URL(href, base).href);
      assert.equal(res.status(), 200);
      fs.writeFileSync(path.join(temp, name), await res.body());
    }
    const record = JSON.parse(fs.readFileSync(trip, "utf8"));
    const sdk = JSON.parse(
      execFileSync(
        process.env.ONIGIRI_PYTHON || "python3",
        [
          path.join(temp, "onigiri.py"),
          path.join(temp, "onigiri-domain.pddl"),
          prob,
          "--trip",
          trip,
        ],
        { encoding: "utf8" },
      ),
    );
    assert.deepEqual(sdk.frames, record.frames);
    assert.equal(sdk.delivered, true);
    assert.equal(sdk.shortest.length, 6);
    for (const id of ["start", "from-plum", "to-plum", "from-kelp", "to-kelp"])
      await q("#" + id).selectOption("cafe");
    await press(q("#maker button"));
    await sequence(["lift-plum", "serve-plum", "lift-kelp", "serve-kelp"]);
    await press(q("#compare summary"));
    await see(
      "#compare",
      "The shortest real route needs 4. The shortest relaxed route needs 4",
    );
    await see("#compare", "also delivers under the real rules");
    await go("walk.html#at/onigiri.html%23platform");
    await see("#door-name", "Onigiri Lunch Line");
    await press(q("#door-enter"));
    await see(".lesson-purpose", "one-basket train");
    await press(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await see("#door-name", "Onigiri Lunch Line");
    await go("school.html#unit/route-06");
    await press(
      q('#unit-route-06 a[href*="onigiri.html?study=route-06#platform"]'),
    );
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-06",
    );
    await go("field-note-155.html");
    await see("h1", "train that stayed at the mill");
    await see("main", "Test the third move");
    await fit();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      size.width,
      "town, pocket curriculum and course returns; one-lunch state changes, held moves, six-punch ghost diagnosis, 12-punch retry and 10-punch relay, changed pickup with retained state, golden whistle, saved custom order and downloaded PDDL/receipt replayed in Pyperplan.",
    );
  } finally {
    await ctx.close();
  }
  if (film)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      await video.path(),
      "-c:v",
      "libx264",
      "-crf",
      "27",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path.join(__dirname, "onigiri.mp4"),
    ]);
}
(async () => {
  const browser = await chromium.launch();
  try {
    await play(browser, false);
    await play(browser, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
