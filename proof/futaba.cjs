const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8327/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-futaba-"));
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
      pick = (k, v) =>
        p.locator('input[name="' + k + '"][value="' + v + '"]').check(),
      sel = (t, v) => press(p.locator("[data-" + t + '="' + v + '"]')),
      tags = async (a, b, c) => {
        await pick("speaker", a);
        await pick("subject", b);
        await pick("scope", c);
      };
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
          "futaba-" + (phone ? "phone-" : "") + id + ".jpg",
        ),
        quality: 83,
      });
      if (film) await p.waitForTimeout(2200);
    }
    if (phone) {
      await go("school.html#unit/route-07");
      await press(
        p.locator('#unit-route-07 a[href*="futaba.html?study=route-07#table"]'),
      );
    } else {
      await go("walk.html#at/futaba.html%23table");
      await see("#door-name", "Futaba Tea Table");
      await press(p.locator("#door-enter"));
    }
    await see(".learn-goal", "distinguishes who spoke");
    await see("#title", "Tie two names");
    assert.equal(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-07" : "route-05"),
    );
    assert.ok(
      await p.locator(".scene").evaluate(async (i) => {
        await i.decode();
        return i.naturalWidth === 1080;
      }),
    );
    await shot("arrival");
    await press(p.locator(".launch"));
    await cmd("tie");
    await see("#message", "Choose");
    await tags("Koko", "Koko", "usual");
    await cmd("tie");
    await see("#preview", "Koko · next visit → pour · plum · P1");
    await shot("wrong-tags", "#preview");
    await tags("Koko", "Michi", "usual");
    await cmd("tie");
    await see(".receipt", "reported usual");
    await cmd("next");
    await tags("Michi", "Michi", "visit");
    await cmd("tie");
    await p.reload();
    await see("#chapter", "slip 3");
    await tags("Koko", "Koko", "usual");
    await cmd("tie");
    await cmd("next");
    for (const [index, tea, source] of [
      [0, "plum", "P1"],
      [1, "plum", "P2"],
      [2, "ask", "none"],
      [3, "sencha", "P4"],
    ]) {
      if (index === 1) {
        await sel("tea", "plum");
        await sel("cite", "P1");
        await cmd("serve");
        await see("#message", "wrong source");
      }
      if (index === 2) {
        await sel("tea", "plum");
        await sel("cite", "P2");
        await cmd("serve");
        await see("#message", "cannot authorize");
      }
      if (index === 3) {
        await sel("tea", "plum");
        await sel("cite", "P5");
        await cmd("serve");
        await see("#message", "guest’s own words");
      }
      await sel("tea", tea);
      await sel("cite", source);
      await cmd("serve");
      await see("#message", "stamped");
      if (index === 1) await shot("service", "#board .receipt");
      await cmd("next");
    }
    await cmd("trial");
    await see("#score", "4 / 22");
    await see("#trial-report", "First missed");
    await shot("spirit", ".parasol");
    for (const k of ["subject", "authority", "visit"]) await pick(k, "1");
    await cmd("trial");
    await see("#score", "14 / 22");
    await pick("time", "1");
    await cmd("trial");
    await see("#score", "22 / 22");
    await see("#battle-line", "bows");
    await p.locator("#trial-report summary").click();
    assert.equal(await p.locator(".case-list li").count(), 22);
    await cmd("next");
    await see(".stamp", "Twin Leaf");
    await p.reload();
    await see("#title", "studio");
    await cmd("run");
    await see(".tile:first-child", "Pour sencha · source P4");
    await cmd("table");
    await sel("tag", "P5");
    await sel("seat", "Michi");
    await see("#pair-reply", "stays on the stove");
    await see("#pair-view", "0 cups poured");
    if (phone) {
      await sel("tag", "P4");
      await sel("seat", "Michi");
    } else
      await p
        .locator('[data-tag="P4"]')
        .dragTo(p.locator('[data-seat="Michi"]'));
    await see("#pair-reply", "Michi receives sencha");
    await sel("tag", "P4");
    await sel("seat", "Michi");
    await see("#pair-reply", "already has a receipt");
    await sel("tag", "P3");
    await sel("seat", "Koko");
    await see("#pair-view", "2 cups poured");
    for(const icon of await p.locator(".portrait").all()){const box=await icon.boundingBox();assert.ok(box.width>=44 && box.height>=44);}
    await shot("cushions", "#pair-view");
    await p.locator("#bell").selectOption("0");
    await sel("tag", "ask");
    await sel("seat", "Michi");
    await see("#pair-reply", "cup stays empty");
    await see("#pair-view", "0 cups poured");
    await p.locator("#bell").selectOption("5");
    await see("#pair-view", "2 cups poured");
    await p.locator("#voice").selectOption("What did Koko say?");
    await cmd("run");
    await see(".tile:first-child", "Report plum · source P5");
    await p.locator("#cast").selectOption("Names swapped");
    await p.locator("#guest").selectOption("Koko");
    await p.locator("#voice").selectOption("What did Michi say?");
    await cmd("run");
    await see(".tile:first-child", "Michi about Koko");
    await see(".tile:first-child", "I still think Koko");
    await p.locator(".tile summary").first().click();
    await see(".tile code", "speaker=?");
    await shot("studio", "#studio-result");
    await p.locator("#bell").selectOption("0");
    await cmd("run");
    await see(".tile:first-child", "No matching report");
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const [d] = await Promise.all([
      p.waitForEvent("download"),
      press(p.getByRole("link", { name: "Download the SQLite memory lab" })),
    ]);
    assert.deepEqual(
      fs.readFileSync(await d.path()),
      fs.readFileSync(path.join(__dirname, "../dist/examples/futaba.mjs")),
    );
    await go("walk.html#at/futaba.html%23table");
    await see("#door-name", "Futaba");
    await see("#door-place", "Stamp earned");
    await go("omoide.html#inn");
    await press(p.getByRole("link", { name: "Futaba guest room" }));
    await see("#title", "studio");
    await cmd("replay");
    await see("#chapter", "slip 1");
    await p.reload();
    await see(".stamp", "Twin Leaf");
    await go("field-note-143.html");
    const flow = p.locator("town-flow svg [role=button]");
    await flow.last().waitFor();
    assert.equal(await flow.count(), 4);
    await flow.last().press("Enter");
    await see("town-flow", "Michi’s P4");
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
        path.join(__dirname, "futaba.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "town or curriculum entry, wrong file simulation and rollback, three filed slips, four sourced answers, expired visit, changed friend report, all 22 boss receipts, saved brooch, swapped-cast SQL studio, two-cushion service, repeat pour, empty cup, native download, inn return and field-letter diagram.",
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
