const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-kasuri-"));
  const ctx = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: film ? "no-preference" : "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const p = await ctx.newPage(),
    video = p.video(),
    errors = [];
  p.setDefaultTimeout(13000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (url) => p.goto(new URL(url, base).href),
    see = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor();
  const hit = async (el) => {
    if (phone) await el.tap();
    else await el.press("Enter");
  };
  const cmd = (k) => hit(p.locator('[data-cmd="' + k + '"]')),
    note = (t) => see("#notice", t);
  async function shot(id, sel) {
    if (!capture) return;
    if (sel) await p.locator(sel).first().scrollIntoViewIfNeeded();
    await p.screenshot({
      path: path.join(
        __dirname,
        "kasuri-" + (phone ? "phone-" : "") + id + ".jpg",
      ),
      quality: 83,
    });
    if (film) await p.waitForTimeout(2400);
  }
  if (phone) {
    await go("school.html#unit/route-11");
    await hit(
      p.locator('#unit-route-11 a[href*="kasuri.html?study=route-11#loom"]'),
    );
  } else {
    await go("walk.html#at/kasuri.html%23loom");
    await see("#door-name", "Kasuri Loom House");
    await hit(p.locator("#door-enter"));
  }
  await see(".cover", "small set of learned weights");
  await see(".learn-goal", "Train a low-rank update");
  await p.getByRole("button", { name: "Take a seat at the loom" }).waitFor();
  assert.equal(
    await p.locator("[data-study-return]").getAttribute("href"),
    "school.html#unit/" + (phone ? "route-11" : "route-13"),
  );
  assert.ok(
    await p.locator(".cover img").evaluate(async (img) => {
      await img.decode();
      return img.naturalWidth === 1080 && img.naturalHeight === 720;
    }),
  );
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await shot("arrival");
  await hit(p.locator("#start"));
  await cmd("habit");
  await note("both days");
  await cmd("read");
  await see(".sample", "west pier");
  await cmd("memorize");
  await note("one day");
  await cmd("day");
  await cmd("read");
  await see(".sample", "tea stall");
  await shot("register", "#game");
  await cmd("habit");
  await cmd("validate");
  await see(".tested", "[3, 0]");
  await cmd("run-agent");
  await note("tool did not run");
  await cmd("zero-seed");
  await cmd("pass8");
  await note("Both gradients are zero");
  await cmd("unthread");
  await cmd("pass1");
  await note("B moved");
  await cmd("unthread");
  await cmd("pass8");
  await cmd("validate");
  await note("Reply still wins");
  await cmd("pass8");
  await cmd("validate");
  await see(".tested", "[1.356, 1.644]");
  await cmd("commission");
  await note("register observation");
  await cmd("run-agent");
  await see(".receipt", "tea stall");
  await cmd("other-day");
  await see(".receipt", "west pier");
  await p.reload();
  await see(".receipt", "west pier");
  await shot("training", ".tested");
  await cmd("commission");
  await cmd("judge");
  await note("Weave one");
  await cmd("a2");
  await cmd("b2");
  await cmd("weave");
  await cmd("weave");
  await note("frame is full");
  await cmd("judge");
  await note("determinant 0");
  await cmd("judge");
  await note("four squares");
  await cmd("undo");
  await cmd("a0");
  await cmd("b0");
  await cmd("weave");
  await cmd("a1");
  await cmd("b1");
  await cmd("weave");
  await see(".swatches", "determinant · 1");
  await shot("weave", ".swatches");
  await cmd("judge");
  await see("#title", "cross-stitches");
  await cmd("tie");
  await note("cross terms");
  await shot("seam", ".swatches");
  await cmd("sum");
  await see("#title", "Serve the bakery");
  const deliver = async (id, delivery) => {
    await cmd("check/" + id);
    await cmd("ship/" + delivery);
  };
  await cmd("admit/bun");
  await cmd("admit/sail");
  await note("needs 5 free pages");
  await cmd("lift/bakery");
  await note("pinned");
  await cmd("check/bun");
  await cmd("ship/lookup");
  await note("tagged shop");
  await cmd("cancel");
  await deliver("bun", "reply");
  await cmd("admit/plum");
  await deliver("plum", "reply");
  await cmd("lift/bakery");
  await cmd("admit/sail");
  await deliver("sail", "lookup");
  await cmd("claim");
  await note("overlap two tickets");
  await cmd("restart-rack");
  await cmd("admit/bun");
  await cmd("admit/plum");
  await see(".numbers", "5/6 pages");
  await see(".numbers", "Peak live · 2");
  await shot("rack", ".rack");
  await deliver("bun", "reply");
  await deliver("plum", "reply");
  await cmd("admit/sail");
  await note("has 4");
  await cmd("lift/bakery");
  await cmd("admit/sail");
  await cmd("check/sail");
  await see(".card", "other shop’s stamp");
  await p.reload();
  await see(".card", "Sailing notice");
  await cmd("ship/reply");
  await note("tagged shop");
  await cmd("ship/lookup");
  await cmd("claim");
  await see(".charm", "Crane brooch");
  await see("#game", "27 legal");
  await p.locator("#gain").selectOption("0");
  await see("#sample", "Gain 0 · Adapted [3, 0]");
  await see("#sample", "Proposal reply");
  await p.locator("#gain").selectOption("0.5");
  await see("#sample", "Proposal reply");
  await p.locator("#gain").selectOption("1");
  await see("#sample", "Proposal lookup");
  await p.locator(".lab-input input").nth(1).fill("0");
  await see("#sample", "Proposal reply");
  await hit(p.locator("#game details summary").first());
  await see("#game details[open]", "lift bakery");
  await shot("brooch", ".charm");
  await p.reload();
  await see(".charm", "Crane brooch");
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p.locator("#game a[download]").click(),
  ]);
  assert.deepEqual(
    fs.readFileSync(await dl.path()),
    fs.readFileSync(path.join(__dirname, "../dist/examples/kasuri.mjs")),
  );
  await hit(p.locator('#game a[href="kagaribi.html#steps"]'));
  await see("#title", "brightest trail");
  await p.goBack();
  await see(".charm", "Crane brooch");
  await cmd("again");
  await see("#stage", "First shift");
  await go("journey.html");
  await p.waitForFunction(
    () => !!window.TownTrail || typeof TownTrail !== "undefined",
  );
  assert.equal(
    await p.evaluate(() =>
      TownTrail.collect(
        JSON.parse(document.getElementById("trail-quests").textContent),
      )
        .find((e) => e.url === "kasuri.html#loom")
        .done(),
    ),
    true,
  );
  await go("first-turn.html");
  await hit(p.locator('a[href="kasuri.html#loom"]'));
  await see("#title", "today’s answer");
  await hit(p.locator('nav a[href="field-note-140.html"]'));
  const points = p.locator("town-flow svg [role=button]");
  await points.last().waitFor();
  assert.equal(await points.count(), 4);
  await points.last().press("Enter");
  await see("town-flow", "register gives the keeper");
  assert.deepEqual(errors, []);
  await ctx.close();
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
      path.join(__dirname, "kasuri.mp4"),
    ]);
  console.log(
    "PASS",
    size.width,
    "two live shop days, untrained and trained agent receipts, zero gradients, 16-pass validation, changed register, reload, rank-one failure and two-shuttle solve, blocked admission and eviction, wrong-shop stamp, two serving schedules, saved brooch, exact download and course, letter and register routes.",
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
