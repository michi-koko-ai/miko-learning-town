const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
const root = path.join(__dirname, "..");
const native = JSON.parse(
  execFileSync("python3", [path.join(root, "examples/omoide_lab.py")], {
    encoding: "utf8",
  }),
);
async function play(browser, phone) {
  const size = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 860 };
  const film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "omoide-"));
  const ctx = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(11000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (u) => p.goto(new URL(u, base).href);
  const see = (sel, v) =>
    p.locator(sel).filter({ hasText: v }).first().waitFor();
  const tap = async (l) => {
    if (phone) await l.tap();
    else {
      await l.focus();
      await p.keyboard.press("Enter");
    }
  };
  const cmd = (id) => tap(p.locator('[data-cmd="' + id + '"]'));
  const linger = async (ms) => {
    if (film) await p.waitForTimeout(ms);
  };
  const shot = async (slug, sel) => {
    if (sel) await p.locator(sel).first().scrollIntoViewIfNeeded();
    if (capture)
      await p.screenshot({
        path: path.join(
          __dirname,
          "omoide-" + (phone ? "phone-" : "") + slug + ".jpg",
        ),
        quality: 80,
      });
    await linger(2000);
  };
  const street = "walk.html#at/omoide.html%23inn";
  if (phone) {
    await go("school.html#unit/route-07");
    await tap(
      p.locator('#unit-route-07 a[href*="omoide.html?study=route-07#inn"]'),
    );
  } else {
    await go(street);
    await see("#door-name", "Omoide Tea Inn");
    await p.route("**/examples/omoide.sql", (r) => r.abort(), { times: 1 });
    await tap(p.locator("#door-enter"));
    await tap(p.getByRole("button", { name: "Open the desk again" }));
  }
  await p.locator(".slip[draggable=true]").waitFor();
  await see(".learn-goal", "Choose the right memory");
  await p.evaluate(() => {
    scrollTo(0, 0);
    return document.fonts.ready;
  });
  assert.ok(
    await p
      .locator(".art img")
      .evaluate((im) => im.complete && im.naturalWidth === 1080),
  );
  assert.equal(
    await p.locator("[data-study-return]").getAttribute("href"),
    "school.html#unit/" + (phone ? "route-07" : "route-05"),
  );
  await shot("arrival");
  await tap(p.locator("#start"));
  await cmd("semantic");
  await see("#feedback", "this stay only");
  if (phone) await cmd("working");
  else await p.locator(".slip").dragTo(p.locator("[data-cmd=working]"));
  await shot("drawers", ".desk");
  await cmd("episodic");
  await cmd("semantic");
  await cmd("procedural");
  await see("#title", "Breakfast by the window");
  await cmd("working");
  await cmd("cup-plum");
  await see("#feedback", "different question");
  await linger(1100);
  await cmd("episodic");
  await see(".readout", "K08");
  await p.locator(".query summary").click();
  await see(".query code", "visit=?");
  await shot("source", ".readout");
  await cmd("cup-plum");
  await cmd("working");
  await see(".readout", "K17");
  await p.reload();
  await see(".readout", "K17");
  await cmd("cup-plum");
  await cmd("semantic");
  await see(".readout", "usual");
  await cmd("cup-sencha");
  await see("#feedback", "tea named");
  const sibling = await ctx.newPage();
  await sibling.goto(p.url());
  await sibling.locator("[data-cmd=cup-barley]").click();
  await p.locator("[data-cmd=checkout]").waitFor();
  await sibling.close();
  await cmd("checkout");
  await see(".receipt", "Active room slates 0");
  await cmd("mat-A");
  await cmd("flag");
  await see("#feedback", "agree at table A");
  await cmd("mat-B");
  await shot("mats", ".mats");
  await cmd("flag");
  await see("#feedback", "Mismatch caught");
  await linger(1100);
  await cmd("hang");
  await see("#feedback", "passing practice receipts");
  for (const [priority, fallback] of [
    ["profile", "ask"],
    ["profile", "pour"],
    ["stay", "pour"],
    ["stay", "ask"],
  ]) {
    await cmd(priority);
    await cmd(fallback);
    await cmd("taste");
    const rows = native.practice_and_transfer[priority + "-" + fallback].slice(
      0,
      4,
    );
    const cards = p.locator(".trials .card");
    assert.equal(await cards.count(), 4);
    for (const [i, [visit, action, pass]] of rows.entries()) {
      assert.match(
        await cards.nth(i).innerText(),
        new RegExp(visit + " · " + (pass ? "Pass" : "Miss")),
      );
      assert.ok((await cards.nth(i).innerText()).includes("→ " + action));
    }
    if (priority === "stay" && fallback === "pour") {
      await cmd("surprise");
      await see("#feedback", "Pass all four");
      await shot("test", ".trials");
    }
  }
  await cmd("surprise");
  assert.equal(await p.locator(".trials .pass").count(), 6);
  await p.reload();
  assert.equal(await p.locator(".trials .pass").count(), 6);
  await cmd("hang");
  await see("#title", "Two letters");
  await linger(1300);
  await cmd("semantic");
  await see("#feedback", "dated visit");
  await cmd("episodic");
  await cmd("semantic");
  await see(".chronicle", "K08");
  await see(".chronicle", "K22");
  await see(".chronicle", "sencha");
  await cmd("final-plum");
  await see("#feedback", "now prefers sencha");
  await shot("returns", ".chronicle");
  await cmd("final-ask");
  await see(".medal", "charm earned");
  await see("#lab-result", "wants sencha → ask");
  await p.selectOption("#guest", "Sora");
  await p.selectOption("#request", "plum");
  await tap(p.locator("[data-pour]"));
  await see("#lab-result", "Old scroll · wants unspecified → ask");
  await see("#lab-result", "Tested scroll · wants plum → plum");
  await p.locator("[name=stock][value=plum]").uncheck();
  await tap(p.locator("[data-pour]"));
  await see("#lab-result", "wants plum → ask");
  await shot("lab", ".lab");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.reload();
  await see(".medal", "charm earned");
  await p.locator(".notes summary").click();
  const next = p.waitForEvent("download");
  await p.getByRole("link", { name: "Download the SQLite desk" }).click();
  const kit = await next;
  assert.deepEqual(
    fs.readFileSync(await kit.path()),
    fs.readFileSync(path.join(root, "dist/examples/omoide-desk.zip")),
  );
  await cmd("replay");
  await see("#title", "Open the memory drawers");
  await go(street);
  await see("#door-name", "Omoide Tea Inn");
  assert.ok(
    await p.evaluate(() =>
      TownTrail.collect(
        JSON.parse(document.getElementById("trail-quests").textContent),
      )
        .find((e) => e.url === "omoide.html#inn")
        .done(),
    ),
  );
  await go("field-note-135.html");
  await see("h1", "cup Koko had once");
  assert.equal(await p.locator("town-flow svg [role=button]").count(), 4);
  assert.deepEqual(errors, []);
  const video = film && p.video();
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
      "-preset",
      "fast",
      "-crf",
      "27",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path.join(__dirname, "omoide.mp4"),
    ]);
  console.log(
    "PASS",
    size.width,
    "four drawers, cited retrieval, cross-tab checkout, actual SQLite candidate receipts, six-case release, updated guest, sandbox isolation, replay, stamp, downloadable kit and return",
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
