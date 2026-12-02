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
    temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-komorebi-"));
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
          "komorebi-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 83,
      });
    if (film) await page.waitForTimeout(2300);
  };

  async function ring(count) {
    for (let i = 0; i < count; i++) await tap("tick");
  }
  async function forecast(route) {
    const marker = q('#markers button[data-route="' + route + '"]');
    await press(marker);
    assert.equal(await marker.getAttribute("aria-pressed"), "true");
    await see("#forecast", "Koko is waiting at " + route);
  }
  async function noOverflow() {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  }
  try {
    await go("");
    await see("#learn-title", "What is an AI agent");
    await see(
      ".welcome-copy",
      "how a model picks a tool and a harness checks it",
    );
    await press(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    const unit = q("#intermediate .units li").filter({
      hasText: "What if the bridge closes halfway",
    });
    await press(unit.locator("summary"));
    await press(unit.locator('a[href*="komorebi.html"]'));
    await see(".cover", "You’ll learn");
    await q(".cover img").evaluate((im) => im.decode());
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-06",
    );
    await see("[data-study-return]", "Planning and feedback");
    assert.deepEqual(await q(".flow b").allTextContents(), [
      "Model",
      "Harness",
      "Runtime",
      "Tools",
    ]);
    await noOverflow();
    await frame("lodge", ".cover");
    await press(q(".cover .go"));
    await see("#title", "The closing gate");
    assert.ok(await q("#shift-1").isDisabled());
    if (phone) {
      const sign = await q("#map-sign").boundingBox();
      const pin = await q('#markers [data-route="bridge"]').boundingBox();
      assert.ok(
        sign.x + sign.width < pin.x,
        "the prediction pin leaves the signal readable",
      );
    }
    await forecast("bridge");
    await ring(1);
    assert.ok(await q("#sequence").isDisabled());
    await see("#tree-permit", "SUCCESS · open");
    await see("#forecast", "tree chose bridge");
    await forecast("hold");
    await ring(1);
    await see("#forecast", "Koko predicted hold. The tree chose bridge");
    await see("#tree-permit", "Skipped this bell");
    await see("#position", "delivered by bridge");
    await tap("explain-no");
    await see("#history", "Bridge delivery completed");
    await tap("explain-yes");
    await tap("next");
    await ring(2);
    await see("#tree-bridge", "INVALID");
    await see("#tree-sequence", "FAILURE");
    await see("#position", "holds the order");
    await tap("explain-yes");
    await tap("next");
    await see("#title", "A ferry interrupted");
    await ring(2);
    await see("#position", "delivered by ferry");
    await see("#tree-permit", "Skipped");
    await tap("explain-yes");
    await tap("next");
    await forecast("ferry");
    await ring(1);
    await forecast("bridge");
    await ring(1);
    await see("#tree-ferry", "INVALID");
    await see("#ledger", "interrupted ferry still has a paid receipt");
    await see("#tree-bridge", "RUNNING");
    await noOverflow();
    await frame("interrupted", phone ? "#map" : ".playgrid");
    await ring(1);
    await tap("explain-yes");
    await tap("next");
    await see("#title", "M41");
    await q("#sequence").selectOption("false");
    await q("#selector").selectOption("false");
    await ring(5);
    await see("#ending", "Retry · At most one ferry fare was charged");
    await see("#ledger", "2 ferry charges");
    assert.equal(await q("#next").count(), 0);
    await frame("receipts", "#ending");
    await tap("reset");
    await q("#fare").selectOption("true");
    await ring(3);
    await see("#feedback", "Counter reused ferry receipt 1");
    await ring(2);
    await see("#ending", "The leaf spirit stamps");
    assert.equal(
      await q("#ending li").filter({ hasText: "Pass ·" }).count(),
      4,
    );
    await tap("next");
    await page.reload();
    await see("#title", "M52");
    assert.ok(await q("#sequence").isDisabled());
    assert.equal(await q("#fare").inputValue(), "true");
    await ring(3);
    await see("#ledger", "Order M52 · 1 ferry charge");
    await see("#badge", "Golden maple bell earned");
    await frame("seal", "#ending");
    await tap("next");
    await see("#title", "My bell tower");
    await q("#weather").fill("OZ");
    await press(q("#maker button"));
    await see("#form-error", "one to eight");
    await q("#shape").selectOption("bridge");
    await q("#weather").fill("O");
    await press(q("#maker button"));
    await ring(1);
    await see("#ending", "worker is still running");
    await q("#shape").selectOption("choice");
    await q("#weather").fill("cocoo");
    await q("#order-id").fill("PICNIC_2");
    await press(q("#maker button"));
    await q("#sequence").selectOption("false");
    await q("#selector").selectOption("false");
    await q("#fare").selectOption("true");
    await ring(5);
    await see("#ending", "Delivery receipt");
    const download = page.waitForEvent("download");
    await press(q("#ending a[download]"));
    const selected = await download;
    assert.equal(selected.suggestedFilename(), "komorebi-route.json");
    const file = path.join(temp, selected.suggestedFilename());
    await selected.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    assert.deepEqual(data.order, {
      id: "PICNIC_2",
      kind: "choice",
      weather: "COCOO",
    });
    assert.equal(data.frames.at(-1).root, "SUCCESS");
    assert.equal(data.frames.at(-1).charges, 1);
    for (const [name, executable] of [
      ["komorebi.mjs", process.execPath],
      ["komorebi.py", process.env.KOMOREBI_PYTHON || "python3"],
    ]) {
      const href = await q(
        'a[download][href="examples/' + name + '"]',
      ).getAttribute("href");
      const response = await ctx.request.get(new URL(href, base).href);
      assert.equal(response.status(), 200);
      const code = path.join(temp, name);
      fs.writeFileSync(code, await response.body());
      assert.deepEqual(
        JSON.parse(
          execFileSync(executable, [code, "--replay", file], {
            encoding: "utf8",
          }),
        ),
        data.frames,
      );
    }
    await go("walk.html#at/komorebi.html%23lodge");
    await see("#door-name", "Komorebi Crossing");
    await press(q("#door-enter"));
    await see(".lesson-purpose", "permit");
    await press(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await see("#door-name", "Komorebi Crossing");
    await go("school.html#unit/route-04");
    await press(
      q('#unit-route-04 a[href*="komorebi.html?study=route-04#lodge"]'),
    );
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-04",
    );
    await go("field-note-154.html");
    await see("h1", "bell after the bridge closed");
    await see("main", "Read once");
    await noOverflow();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      size.width,
      "town and pocket map → crossing, both sequence and selector traces, map predictions, interrupted fare, failing and successful relay, frozen wiring on reload, maple bell, custom card, matching Node and py_trees downloads, course links and street return.",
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
      path.join(__dirname, "komorebi.mp4"),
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
