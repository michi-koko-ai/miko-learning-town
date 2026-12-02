const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "terakoya-"));
  const film = capture && !phone,
    ctx = await browser.newContext({
      viewport: size,
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: "reduce",
      ...(film ? { recordVideo: { dir, size } } : {}),
    });
  try {
    const p = await ctx.newPage(),
      video = p.video(),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const go = (f) => p.goto(new URL(f, base).href),
      press = (l) => (phone ? l.tap() : l.press("Enter")),
      btn = (k, v) => p.locator("[data-" + k + '="' + v + '"]'),
      cmd = (a) => press(btn("act", a)),
      wait = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor(),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("miko-terakoya-v1")));
    async function shot(name, selector) {
      if (!capture) return;
      if (selector)
        await p
          .locator(selector)
          .first()
          .evaluate((el) =>
            el.scrollIntoView({ block: "center", behavior: "instant" }),
          );
      else await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({
        path: path.join(
          __dirname,
          "terakoya-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 84,
      });
      if (film) await p.waitForTimeout(1150);
    }
    if (phone) {
      await go("school.html#unit/route-05");
      await press(
        p.locator(
          '#unit-route-05 a[href*="terakoya.html?study=route-05#house"]',
        ),
      );
    } else {
      await go("");
      await press(
        p.getByRole("link", { name: "Practice the four jobs", exact: true }),
      );
      await wait("#door-name", "Terakoya Chalk House");
      await press(p.locator("#door-enter"));
    }
    await wait("h1", "Chalk House");
    await wait(
      "[data-study-return]",
      phone ? "Memory course" : "Beginner course",
    );
    assert.equal(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-05" : "route-01"),
    );
    assert.ok(
      await p.locator(".hero img").evaluate(async (el) => {
        await el.decode();
        return el.naturalWidth === 1080;
      }),
    );
    await shot("arrival");
    const roles = ["model", "harness", "tool", "runtime"];
    for (const role of roles) {
      await press(btn("role", role));
      await wait(
        "#example",
        role === "tool"
          ? "rack reader"
          : role === "model"
            ? "rack lookup"
            : role === "runtime"
              ? "reload"
              : "claim ticket",
      );
    }
    await shot("chalks", "#slate");
    await cmd("hunt");
    const ids = ["paper-crane", "borrowed-pass", "wind-vane", "theatre-break"],
      expectedExtra = phone ? "firefly-path" : "ink-jar";
    for (let i = 0; i < 6; i++) {
      const wanted = await p.evaluate(async () => {
        const m = await import("./examples/terakoya.mjs");
        const data = JSON.parse(localStorage.getItem("miko-terakoya-v1"));
        const c = m.nextCard(data.book);
        return { skill: c.skill, title: c.title, id: c.id };
      });
      if (i < 4) assert.equal(wanted.id, ids[i]);
      if (i === 4) assert.equal(wanted.id, expectedExtra);
      await wait("#title", wanted.title);
      if (i === (phone ? 0 : 1)) {
        await press(btn("guess", phone ? "runtime" : "tool"));
        await wait("#status", phone ? "The shelf" : "permission");
        const first = (await state()).book.at(-1);
        assert.equal(first.caught, false);
        assert.equal(first.hinted, false);
        await p.reload();
        await wait("#title", wanted.title);
        await cmd("hint");
        await wait("#status", "Michi’s clue");
        await shot("clue", "#stage");
        await press(btn("guess", wanted.skill));
        assert.equal((await state()).book.at(-1).hinted, false);
      } else {
        if (i === 2) {
          await cmd("hint");
          await p.reload();
          await wait("#status", "Michi’s clue");
        }
        await press(btn("guess", wanted.skill));
        if (i === 2) assert.equal((await state()).book.at(-1).hinted, true);
      }
      await wait("#stage", "Spirit caught");
      if (i < 5) await cmd("next");
    }
    await press(p.locator("#album-title"));
    assert.equal(await p.locator(".sketch").count(), 6);
    await press(p.locator(".sketch summary").nth(2));
    await wait(".sketch[open]", "sensor tool");
    await shot("album", "#album");
    await press(p.locator("#math summary"));
    await wait("#calculation", "60% next prior");
    await p.locator("#guess").fill("50");
    await wait("#calculation", "45% next prior");
    await p.locator("#outcome").selectOption("hint");
    await wait("#calculation", "25% retained");
    await shot("notebook", "#math");
    await cmd("rescue");
    const place = phone ? "East rack" : "Bridge rack";
    await p.locator("#location").selectOption(place);
    await cmd("run-guess");
    await wait("#status", "Yesterday’s shelf");
    await cmd("run-lookup");
    await cmd("run-other");
    await wait("#status", "Permission denied");
    assert.equal((await state()).run.calls, 0);
    await shot("guard", "#slate");
    await cmd("run-own");
    await cmd("run-pretend");
    await wait("#status", "evidence slot");
    await cmd("run-scan");
    await wait(".trace", place);
    await cmd("run-forget");
    await wait("#status", "loses the rack");
    await cmd("run-store");
    await p.reload();
    await wait(".receipt", "Restored shift slip");
    assert.equal((await state()).run.reply, null);
    await shot("shift", "#slate");
    await cmd(phone ? "run-bridge" : "run-east");
    await wait("#status", "Try that rack");
    await cmd(phone ? "run-east" : "run-bridge");
    await wait(".caught", "Ink-Paw Chalk earned");
    await p.reload();
    assert.equal((await state()).badge, true);
    assert.equal((await state()).run.calls, 1);
    await shot("reward", "#slate");
    await cmd("again");
    assert.notEqual(await p.locator("#location").inputValue(), place);
    for (const a of [
      "lookup",
      "own",
      "scan",
      "store",
      phone ? "bridge" : "east",
    ])
      await cmd("run-" + a);
    assert.notEqual((await state()).run.receipt, "U4 · " + place);
    await cmd("next");
    for (let i = 6; i < 12; i++) {
      const skill = await p.evaluate(async () => {
        const m = await import("./examples/terakoya.mjs");
        return m.nextCard(
          JSON.parse(localStorage.getItem("miko-terakoya-v1")).book,
        ).skill;
      });
      await press(btn("guess", skill));
      if (i < 11) await cmd("next");
    }
    assert.equal((await state()).book.length, 12);
    assert.equal(await btn("act", "next").count(), 0);
    await press(p.locator("#album-title").filter({ hasText: "12 / 12" }));
    assert.equal(await p.locator(".sketch").count(), 12);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
    );
    const downloaded = await p.request.get(
      new URL("examples/terakoya.mjs", base).href,
    );
    assert.deepEqual(
      await downloaded.body(),
      fs.readFileSync(path.join(__dirname, "../dist/examples/terakoya.mjs")),
    );
    await go("field-note-147.html");
    await wait("h1", "The chalk that remembers");
    await p.locator("town-flow").waitFor();
    assert.equal(await p.locator('a[href*="BF01099821"]').count(), 1);
    await go("walk.html#at/terakoya.html%23house");
    await wait("#door-name", "Terakoya Chalk House");
    assert.deepEqual(errors, []);
    await p.close();
    await ctx.close();
    if (film) {
      await video.saveAs(path.join(dir, "game.webm"));
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
        "-i",
        path.join(dir, "game.webm"),
        "-c:v",
        "libx264",
        "-crf",
        "25",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "terakoya.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "town or memory-course entry, all four roles, missed and guided evidence, adaptive fifth case, twelve spirits, probability controls, denied lookup, saved shift, both signatures, reward persistence and article.",
    );
  } finally {
    await ctx.close();
    fs.rmSync(dir, { force: true, recursive: true });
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
