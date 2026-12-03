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
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-kage-"));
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
      slot = (i) => press(p.locator('[data-slot="' + i + '"]')),
      state = () =>
        p.evaluate(() =>
          JSON.parse(localStorage.getItem("miko-kage-shadow-v1")),
        );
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
          "kage-" + (phone ? "phone-" : "") + id + ".jpg",
        ),
        quality: 83,
      });
      if (film) await p.waitForTimeout(2200);
    }
    await go("");
    await see("#learn-title", "What is an AI agent?");
    await see(".welcome-copy", "model to choose what to do next");
    await press(p.locator("#lane-study summary"));
    const levels = p.locator("#lane-study li");
    assert.equal(await levels.count(), 4);
    const practices = ["first-turn.html#register", "starlit.html#booth", "relay.html#race", "moonvault.html#door"];
    for (const [i, practice] of practices.entries()) {
      const level = levels.nth(i);
      assert.equal(await level.locator('a[href="' + practice + '"]').count(), 1);
      assert.ok(await level.locator('a[href^="https://"]').count() >= 1);
    }
    await shot("first-journey", "#lane-study");
    await press(p.locator("#lane-study summary"));
    if (phone) {
      await go("school.html#unit/route-13");
      await press(
        p.locator('#unit-route-13 a[href*="kage.html?study=route-13#stage"]'),
      );
    } else {
      await go("walk.html#at/kage.html%23stage");
      await see("#door-name", "Kage-e Shadow Theatre");
      await press(p.locator("#door-enter"));
    }
    await see(".learn-goal", "Use tonight’s examples");
    await see(".copy", "You’ll learn");
    assert.equal(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-13" : "route-04"),
    );
    assert.deepEqual(
      await p.locator(".poster img").evaluate(async (i) => {
        await i.decode();
        return [i.naturalWidth, i.naturalHeight];
      }),
      [1080, 720],
    );
    await shot("arrival");
    await press(p.locator('.primary[href="#booth"]'));
    await slot(10);
    await see("#note", "earlier Moon");
    await slot(0);
    await slot(4);
    await see("#note", "right-hand neighbour");
    await slot(1);
    await see("#first-trace", "final Moon predicts Bell");
    assert.equal(await p.locator("#first-trace .pathway li").count(), 3);
    await shot("trace", "#first-trace");
    await cmd("next");
    await cmd("answer/Curtain");
    await see("#note", "Move Curtain");
    if (phone) {
      await press(p.locator('[data-card="0"]'));
      await press(p.locator('[data-card="1"]'));
    } else
      await p.locator('[data-card="0"]').dragTo(p.locator('[data-card="1"]'));
    await cmd("answer/Bell");
    await see("#note", "probability bars");
    await see(".bar:last-child", "94.5%");
    await cmd("answer/Curtain");
    await p.reload();
    await see("#title", "Train the two");
    await see(".stats", "36 / 108");
    for (let i = 0; i < 3; i++) await cmd("train");
    await see(".stats", "216 / 216");
    await see(".stats", "108 / 108");
    await cmd("flatPosition");
    await see("#ablation", "60 / 108");
    await cmd("flatMatch");
    await see("#ablation", "36 / 108");
    await shot("lenses", ".stats");
    await cmd("graduate");
    await cmd("next");
    for (const [i, action] of [
      "ask",
      "hold",
      "ask",
      "play",
      "receipt",
    ].entries()) {
      if (i < 3 || i === 4) {
        await cmd("decision/play");
        await see(
          "#note",
          ["missing", "disagree", "conflict", "", "replayed"][i],
        );
      }
      if (i === 1) {
        await see(".screen", "model proposes Curtain");
        await see(".sheet", "pair 1 · Bell");
        await shot("moth", ".sheet");
      }
      await cmd("decision/" + action);
      const saved = await state();
      assert.equal(saved.ledger.length, i >= 3 ? 1 : 0);
      assert.equal(saved.step, i + 4);
      if (i === 3) {
        assert.deepEqual(saved.ledger[0], {
          show: "Night",
          ticket: "Call 4",
          cue: "Moon",
          prop: "Curtain",
          slot: 1,
        });
        await see(".projection", "1 effect");
        await p.locator(".puppet-stage.open.motion").waitFor();
        await p.reload();
        await see("#title", "encore");
        await p.locator(".puppet-stage.open:not(.motion)").waitFor();
      } else await cmd("next");
    }
    await see(".badge", "Lantern Prism");
    await p.reload();
    await see("#title", "your own shadow");
    await slot(1);
    await see("#probe", "previous slide (Moon)");
    await see("#diagram", "Read slide 2");
    await p.locator("#binding-0").selectOption("Drum");
    await p.locator("#binding-1").selectOption("Bell");
    await p.locator("#binding-2").selectOption("Curtain");
    await p.locator("#echo").selectOption("Bell");
    await p.locator("#mode").selectOption("flat matching");
    await cmd("perform");
    await see("#receipt", "disagree");
    await see("#receipt", "Stage effects 0");
    await p.locator("#mode").selectOption("flat position");
    await slot(4);
    await see("#diagram", "Read slide 5");
    await p.locator("#mode").selectOption("both");
    await cmd("perform");
    await see("#receipt", "played · Moon → Drum");
    await see("#receipt", "Stage effects 1");
    await cmd("perform");
    await see("#receipt", "replayed");
    await see("#receipt", "Stage effects 1");
    assert.equal(await p.locator("#receipt .motion").count(), 0);
    await p.locator("#query").selectOption("Wave");
    await cmd("perform");
    await see("#receipt", "ticket mismatch");
    await cmd("ticket");
    await cmd("perform");
    await see("#receipt", "played · Wave → Curtain");
    await see("#receipt", "Stage effects 2");
    await shot("studio", "#receipt");
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      press(p.getByRole("link", { name: "Download the runnable model" })),
    ]);
    assert.deepEqual(
      fs.readFileSync(await download.path()),
      fs.readFileSync(path.join(__dirname, "../dist/examples/kage.mjs")),
    );
    await cmd("again");
    await see("#title", "Moon’s neighbour");
    await p.reload();
    await see(".badge", "Lantern Prism");
    await go("walk.html#at/kage.html%23stage");
    await see("#door-place", "Stamp earned");
    await go("field-note-144.html");
    const flow = p.locator("town-flow svg [role=button]");
    await flow.last().waitFor();
    assert.equal(await flow.count(), 4);
    await flow.last().press("Enter");
    await see("town-flow", "Night / Call 4");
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
        path.join(__dirname, "kage.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "four-level first-visit guide, exact lesson entry, drag or tap recut, both attention heads, training and ablations, five stage calls, receipt across reload, editable studio, stamp, native download and field-letter diagram.",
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
