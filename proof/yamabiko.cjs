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
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "yamabiko-oven-")),
    film = capture && !phone;
  const ctx = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  try {
    const p = await ctx.newPage(),
      video = p.video(),
      errors = [];
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const go = (f) => p.goto(new URL(f, base).href),
      press = (l) => (phone ? l.tap() : l.press("Enter")),
      sel = (k, v) => p.locator("[data-" + k + '="' + v + '"]'),
      cmd = (a) => press(sel("act", a)),
      wait = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor(),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("miko-yamabiko-v1")));
    async function shot(id, sel) {
      if (!capture) return;
      if (sel)
        await p
          .locator(sel)
          .first()
          .evaluate((e) =>
            e.scrollIntoView({ block: "center", behavior: "instant" }),
          );
      else await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({
        path: path.join(
          __dirname,
          "yamabiko-" + (phone ? "phone-" : "") + id + ".jpg",
        ),
        quality: 84,
      });
      if (film) await p.waitForTimeout(2400);
    }
    if (phone) {
      await go("school.html#unit/route-10");
      await press(
        p.locator(
          '#unit-route-10 a[href*="yamabiko.html?study=route-10#oven"]',
        ),
      );
    } else {
      await go("");
      await wait("#learn-title", "What is an AI agent?");
      await shot("street");
      await press(
        p.getByText("What will I build from beginner to expert?", {
          exact: true,
        }),
      );
      await press(
        p.getByRole("link", { name: "Take the moon bakery night shift" }),
      );
      await wait("#door-name", "Yamabiko Moon Bakery");
      await press(p.locator("#door-enter"));
    }
    await wait("h1", "Yamabiko Moon Bakery");
    await wait(".hero-copy", "You’ll learn");
    await wait(".overview", "Requires Koko’s answer first.");
    assert.equal(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-10" : "route-04"),
    );
    assert.equal(
      await p.locator(".hero img").evaluate(async (el) => {
        await el.decode();
        return el.naturalWidth;
      }),
      1080,
    );
    await shot("arrival");
    const choose = (k, v) => press(sel(k, v)),
      msg = (t) => wait("#message", t),
      counter = (t) => wait(".counter", t),
      next = async (n, t) => {
        await cmd("next");
        await wait("#title", t);
        assert.equal((await state()).floor, n);
      };
    await press(p.locator("#machine summary"));
    await cmd("step");
    assert.ok(await p.locator("#machine details").evaluate((d) => d.open));
    assert.ok(
      await sel("act", "step").evaluate((b) => b === document.activeElement),
    );
    await press(p.locator("#machine summary"));
    await counter("1 baked · 0 delivered");
    await cmd("step");
    await wait("#machine", "Waiting for Koko");
    assert.equal(await sel("act", "yes").count(), 0);
    await cmd("wrong-thread");
    await msg("MOON-17 is still waiting");
    await choose("guess", phone ? "1" : "2");
    await p.reload();
    await wait("#machine", "Waiting for Koko");
    await shot("pause", "#machine");
    await cmd("yes");
    await wait("#machine", "Attempt 2");
    await cmd("step");
    await counter("2 baked · 0 delivered");
    await cmd("run");
    await counter("2 baked · 1 delivered");
    await press(p.locator("#machine summary"));
    await wait(".trace", "Tool made receipt #2");
    await shot("echo", "#machine");
    await choose("culprit", "ship");
    await msg("Watch line 1");
    await choose("culprit", "bake");
    await msg("Echo caught");
    await next(1, "Move the approval gate");
    await cmd("test");
    await msg("Compare the slips");
    assert.equal(await sel("act", "next").count(), 0);
    if (phone) {
      await choose("down", "bake");
      await choose("down", "bake");
    } else {
      await p
        .locator(".tiles")
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      await sel("piece", "bake").dragTo(sel("piece", "guard"), { steps: 12 });
    }
    assert.deepEqual((await state()).recipe, ["send", "guard", "bake", "ship"]);
    await cmd("test");
    await msg("Recipe stamp earned");
    await shot("recipe", ".tiles");
    await p.reload();
    await next(2, "Untangle Koko’s two replies");
    await cmd("wrap-yes");
    await choose("version", "swap");
    await p.reload();
    await cmd("send-no");
    await msg("unwanted bun");
    await counter("1 baked · 1 delivered");
    assert.equal(await p.locator(".wires .crossed").count(), 2);
    await shot("crossed", ".wires");
    await choose("wire", "2");
    await msg("Follow the yes");
    await choose("wire", "1");
    await msg("crossed reply");
    await cmd("reset-slots");
    await cmd("wrap-yes");
    await choose("version", "pin");
    await cmd("send-no");
    await msg("Both sleeves match");
    await counter("0 baked · 0 delivered");
    assert.equal(await p.locator(".wires .crossed").count(), 0);
    await next(3, "Beat the midnight echo");
    await choose("policy", "attempt");
    await cmd("night");
    await msg("echo found a gap");
    assert.equal(await p.locator('[data-seal="repair"]').count(), 2);
    await wait(".terminal .outcomes", "2 baked · 2 delivered");
    await choose("policy", "shared");
    await cmd("night");
    await wait(".terminal .outcomes", "different order");
    await choose("policy", "order");
    await cmd("night");
    await msg("Midnight echo beaten");
    assert.equal(await p.locator('[data-seal="matched"]').count(), 3);
    await wait(".terminal .outcomes", "TEA-19");
    await wait(".terminal .outcomes", "0 baked · 0 delivered");
    await press(p.locator(".terminal summary"));
    await wait(".trace", "Tool found receipt");
    await shot("boss", ".terminal");
    await next(4, "Make your own shift");
    await wait("#score", "Copper Moon Bell");
    const savedShift = p.url();
    await press(
      p.getByRole("link", { name: "Carry the recipe to Suzuri Ink Loft →" }),
    );
    await wait("#door-name", "Suzuri Ink Loft");
    await press(p.locator("#door-enter"));
    await wait("h1", "Suzuri Ink Loft");
    await p.goto(savedShift);
    await wait("#title", "Make your own shift");
    await p.reload();
    assert.equal((await state()).seals.filter(Boolean).length, 4);
    await p.locator("#studioKey").selectOption("order");
    await p.locator("#studioFault").selectOption(phone ? "bake" : "ship");
    await cmd("run");
    await wait(".tale, #station p", "Wrap the bun?");
    await cmd("yes");
    await cmd("run");
    await wait("#station p", "Send this order?");
    await cmd("yes");
    await cmd("run");
    await wait("#machine", "Worker stopped");
    await p.reload();
    await wait("#machine", "Worker stopped");
    await cmd("retry");
    await cmd("run");
    await counter("1 baked · 1 delivered");
    await press(p.locator("#machine summary"));
    await wait(".trace", "Tool found receipt");
    await shot("workshop", "#machine");
    await cmd("reset-run");
    await p.locator("#studioRecipe").selectOption("repaired");
    await cmd("run");
    await cmd("no");
    await cmd("run");
    await counter("0 baked · 0 delivered");
    await wait("#machine", "Order held");
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const download = await p.request.get(
      new URL("examples/yamabiko.mjs", base).href,
    );
    assert.deepEqual(
      await download.body(),
      fs.readFileSync(path.join(__dirname, "../dist/examples/yamabiko.mjs")),
    );
    await go("field-note-150.html");
    await wait("h1", "The oven that heard yes twice");
    await p.locator("town-flow").waitFor();
    assert.equal(
      await p
        .locator(
          'a[href="https://www.usenix.org/conference/osdi23/presentation/ding"]',
        )
        .count(),
      1,
    );
    await go("walk.html#at/yamabiko.html%23oven");
    await wait("#door-name", "Yamabiko Moon Bakery");
    assert.deepEqual(errors, []);
    await p.close();
    await ctx.close();
    if (film) {
      await video.saveAs(path.join(dir, "play.webm"));
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
        "-i",
        path.join(dir, "play.webm"),
        "-c:v",
        "libx264",
        "-crf",
        "25",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "yamabiko.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "town or durable-execution course entry, actual re-entry and duplicate bun, recipe repair, crossed and pinned replies, three-ticket courier boss, crash recovery across reload, workshop, download and illustrated letter.",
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
