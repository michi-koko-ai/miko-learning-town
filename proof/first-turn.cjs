const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
async function run(browser, phone) {
  const size = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "town-turn-"));
  const ctx = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const p = await ctx.newPage(),
    errors = [],
    movie = p.video();
  p.setDefaultTimeout(11000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const press = async (l) => {
    if (phone) await l.tap();
    else await l.press("Enter");
  };
  const move = (k) => press(p.locator('[data-move="' + k + '"]')),
    see = (sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor(),
    go = (part) => p.goto(new URL(part, base).href);
  async function shot(name) {
    if (capture)
      await p.screenshot({
        path: path.join(
          __dirname,
          "first-turn-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 83,
      });
    if (film) await p.waitForTimeout(2800);
  }
  await go("");
  await see("#learn-title", "What is an AI agent?");
  const button = p.locator("#turn-start"),
    bounds = await button.boundingBox();
  assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= size.height);
  await press(button);
  await see(".cover", "You’ll learn");
  await shot("opening");
  await press(p.locator(".launch"));
  await see("#case-title", "success");
  for (const [i, day] of ["ferry", "blank", "signed"].entries()) {
    if (i) await move("again-" + day);
    if (!i && film) await p.waitForTimeout(1500);
    await move("guess");
    await see("#answer", "matching tag");
    await move("goal");
    await move("claim");
    await see("#answer", "yesterday");
    await move("propose");
    await move("wrong");
    await see("#answer", "rejected");
    assert.equal(
      await p.locator("#turn-flow [aria-current]").textContent(),
      "Harness checks",
    );
    if (!i) await shot("harness");
    await move("dispatch");
    const observation = await p.locator("#slip").innerText();
    assert.ok(
      observation.includes(
        ["Ferry keeper", "keeper field is blank", "Koko signed"][i],
      ),
    );
    if (!i) await shot("tool");
    await move("inspect");
    await move("guess-save");
    await see("#answer", "yesterday");
    await move("save");
    await p.reload();
    await see("#case-title", "Michi do now");
    assert.equal(await p.locator("#slip").innerText(), observation);
    if ((await p.locator("#ledger").getAttribute("open")) === null)
      await press(p.locator("#ledger summary"));
    assert.equal(await p.locator("#record").innerText(), observation);
    await move(i === 2 ? "follow" : "close");
    await p
      .locator("#answer")
      .filter({ hasText: /lead|goal|evidence/i })
      .waitFor();
    if (!i) await shot("receipt");
    await move(["follow", "ask", "close"][i]);
    await see(
      "#case-title",
      ["Follow a lead", "Ask for help", "Stop with evidence"][i],
    );
    if (i === 2) {
      await shot("stamps");
      await p.reload();
      assert.deepEqual(
        await p.locator("#turn-stamps li.inked").allTextContents(),
        ["Follow a lead", "Ask for help", "Stop with evidence"],
      );
    }
  }
  await go("walk.html#at/first-turn.html%23register");
  await see("#door-name", "Lunchbox Register");
  await press(p.locator("#door-enter"));
  await see(".lesson-purpose", "checked tool call");
  assert.equal(
    await p
      .getByRole("link", { name: "Back to my street", exact: true })
      .getAttribute("href"),
    "walk.html#at/first-turn.html%23register",
  );
  await go("school.html#unit/route-01");
  await press(
    p.locator(
      '#unit-route-01 a[href*="first-turn.html?study=route-01#register"]',
    ),
  );
  await see("#case-title", "Stop with evidence");
  assert.equal(
    await p.locator("[data-study-return]").getAttribute("href"),
    "school.html#unit/route-01",
  );
  await press(p.locator(".next a").first());
  await p.locator("#first-shift[open]").first().waitFor();
  assert.deepEqual(errors, []);
  await ctx.close();
  if (film)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      await movie.path(),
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
      path.join(__dirname, "first-turn.mp4"),
    ]);
  console.log(
    "PASS",
    size.width,
    "first-screen entry, goal, model proposal, harness rejection, real tool observation, three saved cases, retries, reload, three different next actions and stamps, street visit, course return and handoff to builder.",
  );
}
(async () => {
  const b = await chromium.launch();
  try {
    await run(b, false);
    await run(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
