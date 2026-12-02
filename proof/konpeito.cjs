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
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "sugar-stars-")),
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
      add = (id) => press(sel("pick", id)),
      wait = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor(),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("miko-konpeito-v1")));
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
          "konpeito-" + (phone ? "phone-" : "") + id + ".jpg",
        ),
        quality: 84,
      });
      if (film) await p.waitForTimeout(1500);
    }
    if (phone) {
      await go("school.html#unit/route-12");
      await press(
        p.locator(
          '#unit-route-12 a[href*="konpeito.html?study=route-12#shop"]',
        ),
      );
    } else {
      await go("");
      await press(
        p.getByRole("link", {
          name: "Build a sugar-star counting program",
          exact: true,
        }),
      );
      await wait("#door-name", "Konpeitō Counting House");
      await press(p.locator("#door-enter"));
    }
    await wait("h1", "Counting House");
    await wait(
      "[data-study-return]",
      phone ? "Coding-agent course" : "Tool-agent course",
    );
    assert.equal(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-12" : "route-02"),
    );
    assert.ok(
      await p.locator(".hero img").evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth === 1080;
      }),
    );
    await shot("arrival");
    await press(p.getByText("Pour Michi’s guess of nine", { exact: true }));
    assert.equal(await p.locator("#board .tray .empty").count(), 3);
    await add("twelve");
    await cmd("run");
    await wait("#report", "the order needs 15");
    assert.equal(await sel("act", "next").count(), 0);
    await cmd("undo");
    if (phone) {
      await add("guests");
      await add("rate");
    } else {
      await add("rate");
      await sel("pick", "guests").dragTo(sel("remove", 0));
    }
    await add("times");
    await cmd("run");
    await wait("#report", "twelve");
    await press(p.locator("#report summary"));
    assert.equal(await p.locator("#report .trace li").count(), 3);
    assert.equal(await p.locator("#report .star").count(), 12);
    await shot("multiply", "#report");
    await cmd("next");
    await cmd("run");
    await wait("#report", "Executed tiles: 0");
    await shot("units", "#report");
    await press(sel("remove", 2));
    await add("times");
    await add("stock");
    await add("short");
    await cmd("run");
    await wait("#report", "seven");
    await cmd("next");
    await cmd("compare");
    await wait("#report", "Both recipes passed");
    assert.equal(await sel("act", "next").count(), 0);
    await p.locator("#guests").fill("5");
    await cmd("compare");
    await wait("#report", "3 missing");
    assert.equal(await p.locator("#report .star.empty").count(), 3);
    await shot("pair", "#report");
    assert.equal(await sel("act", "next").count(), 0);
    await cmd("open-bag");
    await press(sel("pour", 0));
    await wait("#report", "This tray is full");
    await press(sel("pour", 4));
    await p.reload();
    await wait("#report", "2 empty spots");
    await press(sel("pour", 4));
    await press(sel("pour", 4));
    await wait("#report", "sugar bead");
    await wait("#report", "2 stars stay in the bag");
    await shot("comet", "#report .duel");
    await p.reload();
    await wait("#board", "4, 5 guests");
    await cmd("next");
    await cmd("run");
    await wait("#report", "3 stars are missing");
    assert.equal((await state()).sealed.length, 0);
    await cmd("undo");
    await add("up");
    await cmd("run");
    await wait("#report", "2 spare stars");
    await press(sel("ticket", "pantry"));
    await cmd("run");
    await wait("#report", "0 whole bags");
    await cmd("undo");
    assert.equal((await state()).sealed.length, 0);
    await add("up");
    await cmd("run");
    await press(sel("ticket", "bridge"));
    await cmd("run");
    await press(sel("ticket", "drums"));
    await cmd("run");
    await wait("#board", "3 / 3 sealed");
    await shot("receipt", "#report");
    await cmd("next");
    await cmd("inspect");
    await wait("#report", "A fact is missing");
    await cmd("assume");
    await wait("#report", "No observation yet");
    await p.locator("#reply").selectOption(phone ? "seven" : "available");
    await cmd("ask");
    await wait("#report", phone ? "now 7" : "now 5");
    await p.reload();
    await wait("#board", "Run again with the observed");
    await cmd("resume");
    await wait("#board", phone ? "4 whole bags" : "3 whole bags");
    await shot("answer", "#board .result");
    await cmd("other");
    await cmd("inspect");
    await cmd("ask");
    await wait("#board", "Order held");
    assert.equal((await state()).observed, null);
    await wait(".reward", "Sugar-Star Abacus earned");
    const sugarShop = p.url();
    await press(
      p.getByRole("link", {
        name: "Test a question at Kagami Lantern Parade →",
      }),
    );
    await wait("#door-name", "Kagami Lantern Parade");
    await press(p.locator("#door-enter"));
    await wait("h1", "Kagami Lantern Parade");
    await p.goto(sugarShop);
    await p.reload();
    assert.equal((await state()).badge, true);
    await shot("hold", "#board .result");
    await cmd("next");
    await p.locator('[data-field="stock"]').fill("25");
    await cmd("run");
    await wait("#report", "0 whole bags");
    await p.locator('[data-field="stock"]').fill("2");
    await cmd("undo");
    await add("down");
    await cmd("run");
    await wait("#report", "3 stars are missing");
    await shot("studio", "#report");
    await press(p.getByText("Comet’s three-stamp trick", { exact: true }));
    await cmd("trick");
    await cmd("run");
    await wait("#report", "A full tray");
    await press(p.getByText("Comet’s three-stamp trick", { exact: true }));
    await cmd("seven");
    await wait("#report", "4 stars are missing");
    await shot("shortcut", "#report");
    if (phone) {
      await p.locator("#visit").selectOption("3");
      await cmd("reset");
      for (let i = 0; i < 7; i++) await cmd("undo");
      for (const tile of [
        "twelve",
        "twelve",
        "plus",
        "stock",
        "stock",
        "plus",
        "stock",
        "plus",
        "short",
        "bag",
        "down",
      ])
        await add(tile);
      for (const t of ["bridge", "pantry", "drums"]) {
        await press(sel("ticket", t));
        await cmd("run");
      }
      await cmd("next");
      await cmd("inspect");
      await wait("#report", "Calculation finished without attendance");
      await p.locator("#reply").selectOption("seven");
      await cmd("ask");
      await cmd("resume");
      await wait("#report", "Three stamps missed this case");
      await cmd("repair-night");
      await p.reload();
      await cmd("resume");
      await wait("#board", "4 whole bags");
    }
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
    );
    const module = await p.request.get(
      new URL("examples/konpeito.mjs", base).href,
    );
    assert.deepEqual(
      await module.body(),
      fs.readFileSync(path.join(__dirname, "../dist/examples/konpeito.mjs")),
    );
    await go("field-note-148.html");
    await wait("h1", "The bag with three missing stars");
    await p.locator("town-flow").waitFor();
    assert.equal(await p.locator('a[href*="gao23f.html"]').count(), 1);
    await go("walk.html#at/konpeito.html%23shop");
    await wait("#door-name", "Konpeitō Counting House");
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
        path.join(__dirname, "konpeito.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "working street or expert entry, literal counterexample, tile wiring, unit rejection, guest-count controls, paired rounding runs, three sealed orders, missing and confirmed replies, reload, reward, studio, download and illustrated letter.",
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
