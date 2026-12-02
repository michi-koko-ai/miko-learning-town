const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-nagashi-"));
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
      key = (name, value) => p.locator("[data-" + name + '="' + value + '"]'),
      cmd = (id) => press(key("cmd", id)),
      job = (id) => press(key("job", id)),
      start = async (id, worker = 0) => {
        if (phone) {
          await job(id);
          await press(key("lane", worker));
        } else await key("job", id).dragTo(key("lane", worker));
      },
      wire = async (source, socket) => {
        if (phone) {
          await press(key("source", source));
          await press(key("socket", socket));
        } else await key("source", source).dragTo(key("socket", socket));
      },
      bells = async (n) => {
        for (let i = 0; i < n; i++) await cmd("tick");
      },
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("miko-nagashi-v1")));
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
          "nagashi-" + (phone ? "phone-" : "") + id + ".jpg",
        ),
        quality: 83,
      });
      if (film) await p.waitForTimeout(2200);
    }
    if (phone) {
      await go("school.html#unit/route-08");
      await press(
        p.locator(
          '#unit-route-08 a[href*="nagashi.html?study=route-08#flume"]',
        ),
      );
    } else {
      await go("");
      await see("#learn-title", "What is an AI agent?");
      await press(p.locator(".town-syllabus summary"));
      await press(
        p.getByRole("link", {
          name: "Run two tools together at the summer noodle flume.",
        }),
      );
      await see("#door-name", "Nagashi Noodle Flume");
      await press(p.locator("#door-enter"));
    }
    await see(".learn-goal", "independent calls");
    await see(".hero", "You’ll learn");
    assert.equal(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-08" : "route-06"),
    );
    assert.deepEqual(
      await p.locator(".hero img").evaluate(async (i) => {
        await i.decode();
        return [i.naturalWidth, i.naturalHeight];
      }),
      [1080, 720],
    );
    await shot("arrival");
    await press(p.locator('.primary[href="#counter"]'));
    await job("garnish");
    await see("#note", "Wait for Read ticket");
    await cmd("tick");
    await see("#note", "Dispatch a ready call");
    await start("ticket");
    await bells(1);
    await p.reload();
    await see(".lane.busy", "Read ticket");
    await see(".stats", "Bell 1");
    await bells(1);
    await start("garnish");
    await bells(2);
    await see(".result", "plum topping");
    await cmd("next");
    await cmd("compile");
    await see("#note", "needs a source");
    for (const [ref, socket] of [
      ["serve", "order"],
      ["rinse", "rinse"],
      ["chill", "noodles"],
      ["garnish", "topping"],
    ])
      await wire(ref, socket);
    await cmd("compile");
    await see("#note", "Cycle");
    await wire("rinse", "order");
    await cmd("compile");
    await see("#note", "returns rinsed noodles");
    await wire("ticket", "order");
    await cmd("compile");
    await see(".result", "shiso bowl");
    await shot("wiring", ".wiring");
    await p.reload();
    await see(".result", "shiso bowl");
    await cmd("next");
    async function readyStart() {
      await start("ticket", 0);
      await start("rinse", 1);
      await bells(2);
      await start("garnish", 0);
      await bells(1);
      await start("chill", 1);
      await bells(1);
    }
    // A legal but serial run misses the player's deadline and can be rewound.
    for (const [id, b] of [
      ["ticket", 2],
      ["rinse", 3],
      ["garnish", 2],
      ["chill", 2],
      ["serve", 1],
    ]) {
      await start(id);
      await bells(b);
    }
    await see(".result", "Finished at bell 10");
    assert.equal(await key("cmd", "next").count(), 0);
    await cmd("reset");
    await readyStart();
    await job("serve");
    await see("#note", "Wait for Chill noodles");
    await bells(1);
    await start("serve");
    await bells(1);
    await see(".result", "Finished at bell 6 · 10 bells");
    await shot("join", ".result");
    await cmd("next");
    assert.equal(await key("job", "rinse").count(), 0);
    await start("ticket", 0);
    await bells(1);
    await start("rinse", 1);
    await bells(1);
    await start("garnish", 0);
    await bells(2);
    await start("chill", 1);
    await bells(2);
    await start("serve", 0);
    await bells(1);
    await see(".result", "Finished at bell 7");
    await see("#compare", "Wait for scroll · 10 elapsed · 10 work");
    await press(p.locator("#compare summary").nth(2));
    await shot("scroll", "#compare");
    await cmd("next");
    await readyStart();
    await see(".error", "plum sold out");
    await cmd("switch");
    await start("backup", 0);
    await bells(2);
    await start("serve", 0);
    await bells(1);
    await see(".result", "yuzu bowl");
    await see(".result", "Finished at bell 7");
    await cmd("next");
    await readyStart();
    await cmd("switch");
    await see("#note", "no permission");
    await shot("spirit", ".sheet.error");
    await cmd("ask-diner");
    await job("backup");
    await see("#note", "Wait for Ask diner");
    await start("ask");
    await bells(1);
    await see(".result", "Diner declined · no bowl served");
    await cmd("next");
    await p.reload();
    await see("#chapter", "Wind Chime Apron earned");
    assert.equal((await state()).badge, true);
    await p.locator("#stock").selectOption("empty");
    await p.locator("#guest").selectOption("ask");
    await p.locator("#mode").selectOption("ready");
    await cmd("auto");
    await see(".result", "yuzu bowl");
    await see(".result", "Finished at bell 8");
    await press(p.locator(".ledger summary"));
    await see(".ledger", "changed topping source");
    await shot("studio", ".result");
    await p.locator("#guest").selectOption("decline");
    await p.locator("#rinseTicks").selectOption("6");
    await cmd("auto");
    await see(".result", "no bowl served");
    await job("rinse");
    await see("#note", "closed");
    await p.locator("#workers").selectOption("1");
    await p.locator("#stock").selectOption("full");
    await p.locator("#mode").selectOption("batch");
    await cmd("auto");
    await see(".result", "Finished at bell 17");
    await see(".result", "plum bowl");
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      press(p.getByRole("link", { name: "Download the runnable kitchen" })),
    ]);
    assert.deepEqual(
      fs.readFileSync(await download.path()),
      fs.readFileSync(path.join(__dirname, "../dist/examples/nagashi.mjs")),
    );
    await cmd("again");
    await see("#title", "Read the first ticket");
    await p.reload();
    await see("#chapter", "Apron earned");
    await go("walk.html#at/nagashi.html%23flume");
    await see("#door-place", "Stamp earned");
    await go("tsubame.html#exchange");
    await press(
      p.getByRole("link", {
        name: "Schedule independent tools at Nagashi Noodle Flume",
      }),
    );
    await see("#chapter", "Apron earned");
    await go("field-note-146.html");
    const flow = p.locator("town-flow svg [role=button]");
    await flow.last().waitFor();
    assert.equal(await flow.count(), 4);
    await flow.last().press("Enter");
    await see("town-flow", "Keep the chilled batch");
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
        path.join(__dirname, "nagashi.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "town or study entry, six kitchen floors, wiring errors, dual-cook schedule, streamed calls, failed topping, permission and refusal, editable studio, persisted apron and download.",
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
