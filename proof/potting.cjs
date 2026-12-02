const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
const expected = JSON.parse(
  execFileSync(
    process.execPath,
    [path.resolve(__dirname, "../dist/examples/potting.mjs")],
    { encoding: "utf8" },
  ),
);
async function visit(b, mobile) {
  const size = mobile
    ? { width: 375, height: 812 }
    : { width: 1120, height: 860 };
  const film = capture && !mobile,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-potting-"));
  const ctx = await b.newContext({
    viewport: size,
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(10500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (relative) => p.goto(new URL(relative, base).href);
  const see = (sel, t) =>
    p.locator(sel).filter({ hasText: t }).first().waitFor();
  const press = async (el) => {
    await el.waitFor({ state: "visible" });
    if (mobile) await el.tap();
    else {
      await el.focus();
      await p.keyboard.press("Enter");
    }
  };
  const cmd = (name) => press(p.locator('[data-move="' + name + '"]'));
  const linger = async (ms = 2600) => {
    if (film) await p.waitForTimeout(ms);
  };
  async function shot(name, sel) {
    if (sel) await p.locator(sel).scrollIntoViewIfNeeded();
    if (capture)
      await p.screenshot({
        path: path.join(
          __dirname,
          "potting-" + (mobile ? "phone-" : "") + name + ".jpg",
        ),
        quality: 79,
      });
    await linger();
  }
  const door = "walk.html#at/potting.html%23bench";
  if (mobile) {
    await go("school.html#unit/route-01");
    await press(
      p.locator('#unit-route-01 a[href*="potting.html?study=route-01#bench"]'),
    );
  } else {
    await go(door);
    await see("#door-name", "Koko’s Potting Bench");
    await press(p.locator("#door-enter"));
  }
  await see(".learn-goal", "Define an agent’s task environment");
  assert.equal(
    await p.locator("[data-study-return]").getAttribute("href"),
    "school.html#unit/route-01",
  );
  await p.evaluate(async () => {
    await document.fonts.ready;
    scrollTo(0, 0);
  });
  assert.ok(
    await p
      .locator(".intro img")
      .evaluate((e) => e.complete && e.naturalWidth > 400),
  );
  await shot("arrival");
  await press(p.getByRole("link", { name: "Tend the seedlings" }));
  await cmd("demo");
  await see(".plant b", "dry");
  await linger(1200);
  await cmd("demo");
  await see(".plant b", "No fresh reading");
  await linger(1300);
  await cmd("demo");
  await see(".plant b", "damp");
  await shot("worked", ".steps");
  await cmd("shift");
  await cmd("grade");
  await see(".inspection", "Plum pot · damp / Moon pot · dry");
  await cmd("clip");
  await cmd("water");
  await cmd("clip");
  await see(".plant.selected b", "soaked");
  await linger(1500);
  await cmd("wick");
  await cmd("finger");
  await cmd("bed-1");
  await cmd("finger");
  await see(".plant.selected b", "dry");
  await p.reload();
  await see(".plant.selected b", "dry");
  await cmd("water");
  await cmd("grade");
  await see("#response", "1 of 2 fresh damp readings");
  await linger(1200);
  await cmd("finger");
  await shot("two-pots", ".sill");
  await cmd("grade");
  await see("#mission", "four spring mornings");
  async function totals(policy, fault) {
    await cmd("rule-" + policy);
    await cmd("race");
    const v = expected.find(
      (x) => x.policy === policy && x.clip === (fault ? "stuck" : "working"),
    );
    await see(".scores", v.healthy + "/4 healthy mornings");
    await see(".scores", v.green + "/4 green reports");
    await see(".scores", v.pours + " total pours");
    assert.equal(await p.locator(".runs details").count(), 4);
  }
  for (const policy of ["clock", "leave", "finger", "clip"])
    await totals(policy, false);
  await shot("race", ".scores");
  await cmd("frost");
  await linger(1300);
  await totals("finger", true);
  assert.equal(await p.locator("[data-move=earn]").count(), 0);
  await totals("clip", true);
  await press(p.locator(".runs summary").first());
  await see(".runs details[open]", "Actual soil · dry + damp");
  await shot("fault", ".runs details[open]");
  await p.reload();
  await see(".scores", "2/4 healthy mornings");
  for (const policy of ["clock", "leave", "finger"]) await totals(policy, true);
  await cmd("earn");
  await see("#mission", "charm earned");
  await shot("charm", "#mission");
  await p.locator(".reading summary").click();
  const dl = p.waitForEvent("download");
  await p
    .getByRole("link", { name: "Download the game’s environment and policies" })
    .click();
  const file = await dl;
  assert.deepEqual(
    fs.readFileSync(await file.path()),
    fs.readFileSync(path.resolve(__dirname, "../dist/examples/potting.mjs")),
  );
  await cmd("replay");
  await see("#mission", "Michi shows you one pot");
  await go(door);
  await see("#door-name", "Potting Bench");
  assert.ok(
    await p.evaluate(() =>
      TownTrail.collect(
        JSON.parse(document.getElementById("trail-quests").textContent),
      )
        .find((i) => i.url === "potting.html#bench")
        .done(),
    ),
  );
  // A fresh player starts on Bakery Lane. A returning player reopens their saved street.
  const fresh = await b.newContext({
    viewport: size,
    hasTouch: mobile,
    isMobile: mobile,
  });
  const start = await fresh.newPage();
  await start.goto(new URL("walk.html", base).href);
  const build = start.locator(".first-build");
  const summary = build.locator("summary");
  await summary.waitFor();
  if (mobile) await summary.tap();
  else await summary.press("Enter");
  const link = build.getByRole("link", { name: /Practice choosing a goal/ });
  await link.waitFor();
  if (mobile) await link.tap();
  else await link.press("Enter");
  await start
    .locator("#mission")
    .filter({ hasText: "Michi shows you one pot" })
    .waitFor();
  await fresh.close();
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await go("field-note-136.html");
  await see("h1", "pot that stayed dry");
  assert.equal(await p.locator("town-flow svg [role=button]").count(), 4);
  assert.deepEqual(errors, []);
  const recording = film && p.video();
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
      path.join(__dirname, "potting.mp4"),
    ]);
  console.log(
    "PASS",
    size.width,
    "worked example, soil mutations and evidence, recovery, four policies in two conditions, independent grading, both entrances, live course ticket, stamp, kit and public letter",
  );
}
(async () => {
  const b = await chromium.launch();
  try {
    await visit(b, false);
    await visit(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
