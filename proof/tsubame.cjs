const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8328/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-tsubame-"));
  const ctx = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  try {
    const p = await ctx.newPage(),
      movie = p.video(),
      errors = [];
    p.setDefaultTimeout(14000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const go = (part) => p.goto(new URL(part, base).href),
      see = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor(),
      press = async (l) => (phone ? l.tap() : l.press("Enter")),
      cmd = (id) => press(p.locator('[data-do="' + id + '"]')),
      open = (i) => press(p.locator('[data-open="' + i + '"]')),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("miko-tsubame-v1")));
    async function shot(id, selector) {
      if (!capture) return;
      if (selector)
        await p
          .locator(selector)
          .first()
          .evaluate((el) =>
            el.scrollIntoView({ block: "center", behavior: "instant" }),
          );
      else await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await p.screenshot({
        path: path.join(
          __dirname,
          "tsubame-" + (phone ? "phone-" : "") + id + ".jpg",
        ),
        quality: 83,
      });
      if (film) await p.waitForTimeout(2200);
    }
    if (phone) {
      await go("school.html#unit/route-13");
      await press(
        p.locator(
          '#unit-route-13 a[href*="tsubame.html?study=route-13#exchange"]',
        ),
      );
    } else {
      await go("");
      await see("#learn-title", "What is an AI agent?");
      await press(p.locator("#turn-start"));
      assert.equal(await p.locator("#courier-job").isVisible(), false);
      for (const move of [
        "goal",
        "propose",
        "dispatch",
        "inspect",
        "save",
        "follow",
      ])
        await press(p.locator('[data-move="' + move + '"]'));
      await press(p.locator("#courier-job a"));
      await see("#door-name", "Tsubame Courier Exchange");
      await press(p.locator("#door-enter"));
    }
    await see(".learn-goal", "Choose when to pay");
    await see(".cover", "You’ll learn");
    assert.equal(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-13" : "route-06"),
    );
    assert.deepEqual(
      await p.locator(".cover img").evaluate(async (i) => {
        await i.decode();
        return [i.naturalWidth, i.naturalHeight];
      }),
      [1080, 720],
    );
    await shot("arrival");
    await press(p.locator('.primary[href="#desk"]'));
    await cmd("book");
    await see(".feedback", "2.5 more bells");
    assert.equal(await p.locator('[data-do="next"]').count(), 0);
    await cmd("reset");
    await press(p.locator("#forecast summary"));
    await see("#forecast", "7.5");
    await shot("first-call", "#forecast");
    await open(0);
    await see("#note", "returned 14");
    await p.reload();
    await see(".env.open", "14");
    assert.deepEqual((await state()).moves, [0]);
    await cmd("book");
    await see(".ticket", "= 12 bells");
    await cmd("next");
    await open(0);
    await cmd("book");
    await see(".ticket", "Booking receipt · Bakery");
    await see(".ticket", "= 3 bells");
    await cmd("next");
    await see("#cutoffs", "Swallow · 10");
    await see("#cutoffs", "Leaf · 8");
    await open(0);
    await see(".branch", "Swallow replies 0");
    await open(1);
    await cmd("book");
    await see(".ticket", "= 7 bells");
    await cmd("next");
    await see("#shift", "Tanuki Tollkeeper");
    await see("#cutoffs", "Swallow · 4");
    await shot("toll", "#cutoffs");
    await open(0);
    await see("#note", "expected bells");
    await cmd("book");
    await see(".feedback", "on average");
    await cmd("reset");
    await open(1);
    await cmd("book");
    await see(".ticket", "= 5 bells");
    await cmd("next");
    await open(0);
    await see(".panel", "1 of 2");
    await open(1);
    await cmd("book");
    await see(".ticket", "= 10 bells");
    await cmd("next");
    await open(0);
    await see(".env.s2", "16 (100%)");
    await open(2);
    await cmd("book");
    await see("#dispatch", "Wire the return crossing");
    await cmd("trial");
    await see("#note", "both replies");
    const tag = (i) => p.locator('[data-tag="' + i + '"]'),
      dock = (i) => p.locator('[data-dock="' + i + '"]');
    async function route(action, slot) {
      if (phone) {
        await press(tag(action));
        await press(dock(slot));
      } else await tag(action).dragTo(dock(slot));
    }
    await route(1, 0);
    await route(1, 1);
    await cmd("trial");
    await see("#route-score", "3.5 of 10");
    assert.equal(await p.locator('[data-do="next"]').count(), 0);
    await p.reload();
    await see("#route-score", "3.5 of 10");
    await route(2, 1);
    await cmd("trial");
    await see("#route-score", "10 of 10");
    await shot("dispatch", "#route-score");
    await cmd("next");
    assert.equal((await state()).badge, true);
    await p.reload();
    await see("#chapter", "Swallow Postmark earned");
    async function averages() {
      return p.locator("#policies tbody tr td:last-child").allTextContents();
    }
    assert.deepEqual(await averages(), ["5", "6.25", "8.5", "8.5"]);
    await p.locator("#market").selectOption("linked");
    await p.locator("#fee").selectOption("1");
    await p.locator("#base").selectOption("3");
    assert.deepEqual(await averages(), ["3", "5", "8.5", "10"]);
    await open(0);
    await see(".panel", "1 of 2");
    await open(1);
    await cmd("book");
    await see(".ticket", "= 10 bells");
    await shot("studio", "#policies");
    await cmd("day");
    await open(0);
    await open(2);
    await cmd("book");
    await see(".ticket", "Wave");
    await p.locator("#base").selectOption("20");
    assert.deepEqual(await averages(), ["20", "9", "20", "20"]);
    await cmd("again");
    await see("#shift", "One sealed");
    await p.reload();
    await see("#chapter", "Swallow Postmark earned");
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      press(p.getByRole("link", { name: "Download the search lab" })),
    ]);
    assert.deepEqual(
      fs.readFileSync(await download.path()),
      fs.readFileSync(path.join(__dirname, "../dist/examples/tsubame.mjs")),
    );
    await press(p.getByRole("link",{name:"Next kitchen job · dispatch two noodle cooks →"}));
    await see("#door-name","Nagashi Noodle Flume");await press(p.locator("#door-enter"));await see("#title","Read the first ticket");
    await go("walk.html#at/tsubame.html%23exchange");
    await see("#door-place", "Stamp earned");
    await go("field-note-145.html");
    const flow = p.locator("town-flow svg [role=button]");
    await flow.last().waitFor();
    assert.equal(await flow.count(), 4);
    await flow.last().press("Enter");
    await see("town-flow", "earn 10 on both crossings");
    assert.deepEqual(errors, []);
    if (film) {
      await p.close();
      await movie.saveAs(path.join(dir, "done.webm"));
      execFileSync("ffmpeg", [
        "-y",
        "-loglevel",
        "error",
        "-i",
        path.join(dir, "done.webm"),
        "-c:v",
        "libx264",
        "-crf",
        "26",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "tsubame.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "first-turn or expert entry, six live courier shifts, bad and good calls, paid fees, reload, two-branch dispatch, saved stamp, policy race, native download and article diagram.",
    );
  } finally {
    await ctx.close();
    fs.rmSync(dir, { recursive: true, force: true });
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
