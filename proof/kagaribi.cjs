const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
async function play(b, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "kagaribi-"));
  const ctx = await b.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: film ? "no-preference" : "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const p = await ctx.newPage(),
    filmPath = p.video(),
    errors = [];
  p.setDefaultTimeout(13000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (s) => p.goto(new URL(s, base).href),
    see = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor(),
    note = (t) => see("#notice", t);
  const press = async (el) => {
      if (phone) await el.tap();
      else await el.press("Enter");
    },
    cmd = (c) => press(p.locator('[data-cmd="' + c + '"]').first());
  async function shot(n, sel) {
    if (!capture) return;
    if (sel) await p.locator(sel).first().scrollIntoViewIfNeeded();
    await p.screenshot({
      path: path.join(
        __dirname,
        "kagaribi-" + (phone ? "phone-" : "") + n + ".jpg",
      ),
      quality: 83,
    });
    if (film) await p.waitForTimeout(2350);
  }
  if (phone) {
    await go("school.html#unit/route-13");
    await press(
      p.locator('#unit-route-13 a[href*="kagaribi.html?study=route-13#steps"]'),
    );
  } else {
    await go("walk.html#at/kagaribi.html%23steps");
    await see("#door-name", "Kagaribi Lantern Steps");
    await press(p.locator("#door-enter"));
  }
  await see(".learn-goal", "Track which candidate plans");
  await see(".scene", "You’ll learn");
  await p.getByRole("button", { name: "Light the first lantern" }).waitFor();
  assert.ok(
    await p.locator(".scene img").evaluate(async (i) => {
      await i.decode();
      return i.naturalWidth === 1080 && i.naturalHeight === 720;
    }),
  );
  assert.equal(
    await p.locator("[data-study-return]").getAttribute("href"),
    "school.html#unit/" + (phone ? "route-13" : "route-06"),
  );
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await shot("arrival");
  await press(p.locator("#start"));
  await cmd("climb");
  await note("whole-route");
  await cmd("map/roof");
  await cmd("climb");
  await note("whole-route");
  await cmd("map/market");
  await p
    .locator("#landing")
    .evaluate((el) =>
      el.scrollIntoView({ block: "start", behavior: "instant" }),
    );
  await shot("gate");
  await cmd("climb");
  await cmd("map/roof");
  await note("No lantern");
  await cmd("pick/awning");
  await cmd("climb");
  await cmd("pick/apple");
  await cmd("climb");
  await see(".terminal-list", "9.9%");
  await cmd("next");
  await note("Inspect");
  await cmd("send");
  await note("Open");
  await cmd("inspect/apple");
  await note("K05");
  await cmd("send");
  await note("held");
  await cmd("next");
  await cmd("pick/market");
  await cmd("pick/pier");
  await cmd("pick/roof");
  await note("Both lanterns");
  await cmd("climb");
  await cmd("pick/wharf");
  await cmd("pick/stall");
  await cmd("climb");
  await note("whole-route");
  await cmd("pick/stall");
  await cmd("pick/awning");
  await shot("beam", ".lanes");
  await cmd("climb");
  await cmd("pick/ferry");
  await cmd("pick/apple");
  await cmd("climb");
  await cmd("inspect/ferry");
  await note("K71");
  await cmd("send");
  await note("held");
  await cmd("next");
  await cmd("all");
  await note("11");
  await cmd("escort");
  await note("Ask Koko");
  await cmd("three");
  await cmd("step");
  await cmd("step");
  await see(".cut", "Attic window");
  await cmd("step");
  await cmd("inspect/plum");
  await note("heron");
  await cmd("send");
  await note("held");
  await cmd("proof");
  await note("matching tag");
  await cmd("repack");
  if (phone) {
    await cmd("hint");
    await cmd("escort");
  } else await cmd("four");
  await cmd("step");
  await cmd("step");
  await cmd("step");
  await see(".terminal-list", "14.553%");
  await cmd("inspect/crane");
  await see(".terminal-list", "K17 · crane");
  await p.reload();
  await see(".terminal-list", "K17 · crane");
  await cmd("send");
  await note("exactly one receipt");
  await cmd("send");
  await note("original receipt");
  await shot("receipt", ".slip:has-text('Delivery receipt')");
  await cmd("proof");
  await cmd("ring");
  await note("No route");
  await cmd("open/root");
  await cmd("open/pier");
  await note("brightest");
  for (const id of ["market", "pier", "awning"]) await cmd("open/" + id);
  await cmd("ring");
  await note("Too soon");
  await see(".watchbox", "9.9%");
  await shot("bound", ".watchbox");
  await cmd("open/wharf");
  await see(".watchbox", "17.6%");
  await cmd("ring");
  await cmd("seal");
  await note("average can rise");
  await cmd("short");
  await note("last tile");
  await cmd("extend");
  await see(".moonwalk", "99%");
  await p.reload();
  await see(".hud", "2/5");
  await cmd("extend");
  await cmd("extend");
  await cmd("extend");
  await see(".ledger", "82.5886%");
  await cmd("short");
  await note("raw product");
  await shot("mirror", ".ledger");
  await cmd("long");
  await see(".badge", "Night compass");
  const change = (sel, value) => p.locator(sel).selectOption(value);
  await see("#atlas", "Matching parcel retained · none");
  await change("#lab-width", "4");
  await see("#atlas", "Matching parcel retained · Attic chest");
  await change("#lab-width", "2");
  await change("#lab-hint", "roof");
  await see("#atlas", "Highest score · Attic chest");
  await see("#atlas .hud", "expanded · 5");
  await change("#lab-hint", "pier");
  await see("#atlas", "Matching parcel retained · none");
  await change("#lab-width", "Infinity");
  await see("#atlas", "expanded · 11");
  await change("#lab-width", "2");
  await change("#lab-hint", "");
  await p.locator("#lab-roof").fill("50");
  await see("#weights", "Market 20% · Pier 30% · Rooftops 50%");
  await see("#atlas", "Attic chest 48.51%");
  await see("#atlas", "Live deliveries · 1");
  await p.locator("#lab-roof").fill("15");
  await see("#atlas", "Ferry locker 21.06%");
  await change("#lab-width", "2");
  await press(p.locator("#rehearse"));
  await see("#rehearsal", "Ask Koko");
  await see("#rehearsal", "Rehearsal receipts · 0");
  await change("#lab-hint", "roof");
  assert.equal(await p.locator("#rehearsal").innerText(), "");
  await press(p.locator("#rehearse"));
  await see("#rehearsal", "Rehearsal receipts · 1");
  await see("#rehearsal", "Verifier · accept");
  await shot("courier", "#rehearsal");
  await shot("compass", ".badge");
  await p.reload();
  await see(".badge", "Night compass");
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    p.locator("#board a[download]").click(),
  ]);
  assert.deepEqual(
    fs.readFileSync(await d.path()),
    fs.readFileSync(path.join(__dirname, "../dist/examples/kagaribi.mjs")),
  );
  await cmd("again");
  await see("#title", "brightest");
  await go("journey.html");
  await p.waitForFunction(() => typeof TownTrail !== "undefined");
  assert.ok(
    await p.evaluate(() =>
      TownTrail.collect(
        JSON.parse(document.getElementById("trail-quests").textContent),
      )
        .find((x) => x.url === "kagaribi.html#steps")
        .done(),
    ),
  );
  await go("field-note-141.html");
  const nodes = p.locator("town-flow svg [role=button]");
  await nodes.last().waitFor();
  assert.equal(await nodes.count(), 4);
  await nodes.last().press("Enter");
  await see("town-flow", "dispatcher writes one receipt");
  assert.deepEqual(errors, []);
  await ctx.close();
  if (film)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      await filmPath.path(),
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
      path.join(__dirname, "kagaribi.mp4"),
    ]);
  console.log(
    "PASS",
    size.width,
    "map lanterns, wrong picks and global pool, three search widths, guided or four-wide rescue, tag mismatches, single replayed effect, early stopping rejection and certificate, normalized-score reversal, checkpoint, compass, atlas, matching native download and field diagram.",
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
