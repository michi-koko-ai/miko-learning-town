const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
const modulePath = path.resolve(__dirname, "../dist/examples/suriban.mjs"),
  score = JSON.parse(execFileSync(process.execPath, [modulePath])),
  folds = JSON.parse(execFileSync(process.execPath, [modulePath, "--folds"]));
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 860 },
    film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "suriban-"));
  const ctx = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const page = await ctx.newPage(),
    errors = [];
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (s) => page.goto(new URL(s, base).href);
  const see = (sel, t) =>
    page.locator(sel).filter({ hasText: t }).first().waitFor();
  const press = async (el) => {
    await el.waitFor({ state: "visible" });
    if (phone) await el.tap();
    else await el.press("Enter");
  };
  const cmd = (t) => press(page.locator('[data-cmd="' + t + '"]'));
  const hold = async (ms = 1950) => {
    if (film) await page.waitForTimeout(ms);
  };
  async function shot(name, sel) {
    if (sel) await page.locator(sel).first().scrollIntoViewIfNeeded();
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          "suriban-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 80,
      });
    await hold();
  }
  const street = "walk.html#at/suriban.html%23shop";
  let arrived, resumeModule;
  if (!phone) {
    arrived = new Promise((resolve) =>
      page.route(
        "**/suriban.mjs*",
        async (route) => {
          if (new URL(route.request().url()).pathname.includes("/examples/"))
            return route.continue();
          resolve();
          await new Promise((unblock) => {
            resumeModule = unblock;
          });
          await route.continue();
        },
        { times: 1 },
      ),
    );
  }
  if (phone) {
    await go("school.html#unit/route-12");
    await press(
      page.locator(
        '#unit-route-12 a[href*="suriban.html?study=route-12#shop"]',
      ),
    );
  } else {
    await go(street);
    await see("#door-name", "Suriban Print Shop");
    await page.locator("#door-enter").press("Enter", { noWaitAfter: true });
  }
  if (!phone) {
    await arrived;
    const opening = page.getByRole("button", { name: "Opening the press" });
    await opening.waitFor();
    assert.equal(await opening.isDisabled(), true);
    assert.equal(new URL(page.url()).hash, "#shop");
    resumeModule();
  }
  await see(".learn-goal", "Choose the unit to hold out");
  assert.equal(
    await page.locator("[data-study-return]").getAttribute("href"),
    "school.html#unit/" + (phone ? "route-12" : "route-07"),
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    scrollTo(0, 0);
  });
  assert.ok(
    await page.locator(".poster img").evaluate(async (e) => {
      await e.decode();
      return e.naturalWidth === 1080 && e.naturalHeight === 720;
    }),
  );
  await shot("arrival");
  await press(page.getByRole("button", { name: "Lift the first print" }));
  assert.equal(new URL(page.url()).hash, "#shop");
  await cmd("tray-copy");
  await see("#feedback", "Lift the print first");
  await cmd("lift");
  await see(".origin", "PL-11");
  await cmd("tray-familiar");
  await see("#feedback", "same task");
  await shot("tickets", ".pressbed");
  if (phone) await cmd("tray-copy");
  else
    await page.locator(".pending").dragTo(page.locator("[data-cmd=tray-copy]"));
  await cmd("lift");
  await cmd("tray-away");
  await cmd("lift");
  await page.reload();
  await see(".origin", "KI-21");
  await cmd("tray-familiar");
  await cmd("lift");
  await cmd("tray-copy");
  await see("#mission", "three counter bells");
  for (const shift of ["copy", "familiar", "away"]) {
    await cmd("shift-" + shift);
    if (shift === "copy") {
      await cmd("run");
      await see("#feedback", "Mark a prediction");
    }
    await cmd("guess-" + (shift === "familiar" ? 2 : 4));
    if (shift === "copy") await shot("prediction", ".prediction");
    await cmd("run");
    await see(".forecast", "Actual " + (shift === "away" ? 0 : 4) + "/4");
    for (const [k, n] of Object.entries(score[shift]))
      await see('[data-clerk="' + k + '"] strong', n + "/4");
    await cmd("row-3");
    await see(".inspect", "1 booked · pass");
    if (shift === "familiar") await shot("race", ".racers");
    else await hold(700);
  }
  await see(".inspect", "Live sign reader → moon");
  await press(page.locator(".workticket summary"));
  await cmd("seal-fish");
  await see(".ownreceipt", "1 lookup, 0 booked · miss");
  await cmd("seal-moon");
  await see(".ownreceipt", "0 lookup, 1 booked · pass");
  await shot("counter", ".workticket");
  await cmd("contract");
  await hold(1700);
  await cmd("audit");
  await see("#feedback", "exactly two");
  await cmd("pick-copy-pl");
  await cmd("pick-new-ki");
  await cmd("audit");
  await see(".result", "2 repeated bookings");
  assert.equal(await page.locator("[data-cmd=stamp]").count(), 0);
  await shot("audit", ".bundles");
  await cmd("pick-copy-pl");
  await cmd("pick-new-pl");
  await cmd("audit");
  await see(".result", "ready to stamp");
  await cmd("stamp");
  await see(".contract", "never practiced");
  await cmd("pick-new-pl");
  await cmd("pick-new-fu");
  await cmd("audit");
  await see("#feedback", "familiar shop");
  await cmd("pick-new-pl");
  await cmd("pick-new-um");
  await cmd("audit");
  await page.reload();
  await see(".result", "4 fresh at unseen shops");
  await cmd("stamp");
  await see("#mission", "seal earned");
  await cmd("run");
  await see("[data-clerk=labels] strong", "4/4");
  await cmd("blind");
  await cmd("run");
  await see("[data-clerk=labels] strong", "0/4");
  await shot("blind", ".racers");
  await cmd("blind");
  await cmd("run");
  await see("[data-clerk=labels] strong", "4/4");
  for (const split of ["print", "order", "shop"]) {
    await cmd("fold-" + split);
    await see(
      ".folds .result",
      "Ticket file " + folds[split].totals.order + "/32",
    );
    await see(
      ".folds .result",
      "Shop handbook " + folds[split].totals.shop + "/32",
    );
    assert.equal(await page.locator(".folds details").count(), 4);
    await press(page.locator(".folds details summary").first());
    await see(
      ".folds details[open]",
      folds[split].folds[0].knownShop + "/8 prints came from a shop present",
    );
    if (split === "shop") await shot("folds", ".folds .result");
    else await hold(650);
  }
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".guide summary").click();
  const read = page.waitForEvent("download");
  await page
    .getByRole("link", { name: "Download the ticket experiment" })
    .click();
  assert.deepEqual(
    fs.readFileSync(await (await read).path()),
    fs.readFileSync(modulePath),
  );
  await cmd("replay");
  await see("#mission", "carbon copies");
  await go(street);
  await see("#door-name", "Suriban");
  assert.ok(
    await page.evaluate(() =>
      TownTrail.collect(
        JSON.parse(document.getElementById("trail-quests").textContent),
      )
        .find((r) => r.url === "suriban.html#shop")
        .done(),
    ),
  );
  await go("walk.html?lesson=parcel-case");
  const last = page.locator("#agent-transfer .parcel-stop").last();
  await press(last.locator("summary"));
  await press(last.locator('a[href*="suriban.html"]'));
  await see("#mission", "carbon copies");
  await go("field-note-137.html");
  await see("h1", "Two prints, one booking");
  assert.equal(await page.locator("town-flow svg [role=button]").count(), 4);
  assert.deepEqual(errors, []);
  const recording = film && page.video();
  await ctx.close();
  if (film)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      await recording.path(),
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
      path.join(__dirname, "suriban.mp4"),
    ]);
  console.log(
    "PASS",
    size.width,
    "provenance sorting, nine clerk scores, physical ledger receipts, two release contracts, covered labels, three four-fold fits, resume, replay, passport and course return.",
  );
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
