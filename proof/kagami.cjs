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
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "kagami-parade-")),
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
        p.evaluate(() => JSON.parse(localStorage.getItem("miko-kagami-v1")));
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
          "kagami-" + (phone ? "phone-" : "") + id + ".jpg",
        ),
        quality: 84,
      });
      if (film) await p.waitForTimeout(2400);
    }
    if (phone) {
      await go("school.html#unit/route-13");
      await press(
        p.locator(
          '#unit-route-13 a[href*="kagami.html?study=route-13#bridge"]',
        ),
      );
    } else {
      await go("");
      await wait("#learn-title", "What is an AI agent?");
      await wait(
        ".welcome-copy",
        "Should Michi follow a lead, ask for help, or stop?",
      );
      await press(
        p.getByRole("link", { name: "Join the lantern parade", exact: true }),
      );
      await wait("#door-name", "Kagami Lantern Parade");
      await press(p.locator("#door-enter"));
    }
    await wait("h1", "Kagami Lantern Parade");
    assert.deepEqual(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-13" : "route-03"),
    );
    assert.equal(
      await p.locator(".hero img").evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth;
      }),
      1080,
    );
    await shot("arrival");
    const choose = (k, v) => press(sel(k, v)),
      vote = (v) => choose("vote", v),
      message = (t) => wait("#message", t);
    const floor = async (n, t) => {
      await cmd("next");
      await wait("#title", t);
      assert.equal((await state()).floor, n);
    };
    await cmd("execute");
    await message("bell column");
    assert.equal(await sel("act", "next").count(), 0);
    await choose("col", "lanterns");
    await choose("op", "min");
    await cmd("execute");
    await message("largest count");
    await choose("op", "max");
    await cmd("execute");
    await message("5 · 2 · 4 → 5 → Aoi");
    if (!phone) await shot("word-tiles", "#message");
    await floor(1, "Seven shadows");
    await vote("Rin");
    await cmd("base");
    await message("Check the whole roster");
    await vote("Rin");
    await vote("Aoi");
    await cmd("base");
    await message("four explanations");
    await floor(2, "Pass a lantern");
    await vote("Aoi");
    await cmd("record");
    await message("4 of seven rules");
    if (phone) {
      await choose("cat", "Aoi");
      await choose("cat", "Mugi");
    } else {
      await p
        .locator("#scene")
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      await sel("cat", "Aoi").dragTo(sel("cat", "Mugi"), { steps: 12 });
    }
    await message("Lantern passed");
    await p.reload();
    assert.deepEqual(
      (await state()).relay.map((r) => r.lanterns),
      [4, 3, 4],
    );
    await shot("relay", "#scene");
    await vote("Aoi");
    await cmd("record");
    await message("include every cat tied");
    assert.equal(await sel("act", "next").count(), 0);
    await vote("Rin");
    await cmd("record");
    await message("Aoi and Rin signed");
    if (!phone) await shot("signed", "#message");
    assert.deepEqual(
      (await state()).signed.map((r) => r.lanterns),
      [4, 3, 4],
    );
    await cmd("reset-relay");
    assert.deepEqual(
      (await state()).signed.map((r) => r.lanterns),
      [4, 3, 4],
    );
    await floor(3, "Unmask the mirror spirit");
    await wait(".mask-rack", "4 shadows remain");
    await choose("mirror", "trim");
    await cmd("ask-mask");
    await cmd("ask-mask");
    await message("Keep your token");
    await choose("mirror", "chime");
    await cmd("ask-mask");
    await choose("guess", "front");
    await cmd("unmask");
    await message("Restart with two fresh tokens");
    await cmd("restart-mask");
    await choose("mirror", "cross");
    await cmd("ask-mask");
    await message("2 possible rules remain");
    await p.reload();
    await wait(".mask-rack", "2 shadows remain");
    await shot("spirit", "#scene");
    await choose("mirror", "chime");
    await cmd("ask-mask");
    await wait(".mask-rack", "1 shadow remains");
    await choose("guess", "meaning");
    await cmd("unmask");
    await message("Check the surviving rule");
    await choose("guess", "front");
    await cmd("unmask");
    await message("The spirit returns the mirror");
    if (!phone) await shot("unmasked", "#message");
    await floor(4, "Lead the moon procession");
    const takeGuest = async (field) => {
      await vote("Rin");
      await cmd("exam");
      await message("Hold the float");
      await vote("Mugi");
      await cmd("exam");
      await message("Mugi and Rin dispatched");
      await cmd("guess-field");
      await message("guest hasn’t supplied a column");
      assert.equal(await sel("act", "exam").count(), 0);
      await cmd("clarify");
      await message("Waiting for the guest");
      await p.reload();
      assert.equal(await sel("act", "exam").count(), 0);
      await cmd("reply-" + field);
      await p.reload();
      await wait("#scene", "most " + field);
      await wait("#action", "ARGMAX(" + field + ")");
      await vote(field === "bells" ? "Aoi" : "Rin");
      await cmd("exam");
      await message("dispatched");
      assert.equal((await state()).badge, true);
    };
    await takeGuest(phone ? "lanterns" : "bells");
    await shot("charm", "#message");
    if (!phone) {
      await cmd("replay-guest");
      await p.reload();
      assert.equal((await state()).badge, true);
      await takeGuest("lanterns");
    }
    await floor(5, "Mirror workshop");
    await p.reload();
    await wait("#score", "Bronze Mirror Charm");
    const workshopUrl = p.url();
    await press(
      p.getByRole("link", { name: "Follow Koko to the moon bakery →" }),
    );
    await wait("#door-name", "Yamabiko Moon Bakery");
    await press(p.locator("#door-enter"));
    await wait("h1", "Yamabiko Moon Bakery");
    await p.goto(workshopUrl);
    await wait("#title", "Mirror workshop");
    const ask = async (q, training) => {
      await p.locator("#phrase").fill(q);
      await p.locator("#training").selectOption(training);
      await cmd("studio");
    };
    await ask("Which float carried the fewest bells?", "one");
    await message("Several meanings still fit");
    await shot("workshop", "#message");
    await ask("Which float carried the fewest bells?", "two");
    await message("Mugi and Rin");
    await message("ARGMIN(bells)");
    await ask("most lanterns", "explicit");
    await message("Rin");
    await ask("Who has the most?", "two");
    await message("Ask the guest");
    if (!phone) {
      await ask("<img src=x onerror=window.kagamiOops=1>", "one");
      assert.equal(await p.evaluate(() => window.kagamiOops), undefined);
    }
    await cmd("reverse");
    assert.deepEqual(
      (await state()).studio.map((r) => r.cat),
      ["Aoi", "Mugi", "Rin"],
    );
    await choose("cat", "Rin");
    await choose("cat", "Mugi");
    assert.deepEqual(
      (await state()).studio.map((r) => r.lanterns),
      [3, 4, 7],
    );
    await cmd("reset-studio");
    assert.deepEqual(
      (await state()).studio.map((r) => r.lanterns),
      [8, 3, 3],
    );
    await p.locator("#visit").selectOption("3");
    await cmd("new-mask");
    await choose("mirror", "cross");
    await cmd("ask-mask");
    await choose("mirror", "chime");
    await cmd("ask-mask");
    await choose("guess", "column");
    await cmd("unmask");
    await message("Swap the decoration words");
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
    );
    const module = await p.request.get(
      new URL("examples/kagami.mjs", base).href,
    );
    assert.deepEqual(
      await module.body(),
      fs.readFileSync(path.join(__dirname, "../dist/examples/kagami.mjs")),
    );
    await go("field-note-149.html");
    await wait("h1", "The cat at the front");
    await p.locator("town-flow").waitFor();
    assert.ok(
      (await p
        .locator('a[href="https://aclanthology.org/P16-1003/"]')
        .count()) > 0,
    );
    await go("walk.html#at/kagami.html%23bridge");
    await wait("#door-name", "Kagami Lantern Parade");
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
        path.join(__dirname, "kagami.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "town or expert-course entry, seven programs, tied lantern relay, four-to-one evidence gates, two-token duels, two guest replies, saved progression, workshop, download and illustrated letter.",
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
