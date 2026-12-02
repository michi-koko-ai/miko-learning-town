const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const ledger = require("../dist/examples/emaki-ledger.json");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        film = capture && !phone;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "emaki-")),
        ctx = await browser.newContext({
          viewport: size,
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: "reduce",
          ...(film ? { recordVideo: { dir, size } } : {}),
        });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href),
        see = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const press = async (sel) => {
        const b = p.locator(sel).first();
        if (phone) await b.tap();
        else {
          await b.focus();
          await p.keyboard.press("Enter");
        }
      };
      const op = (s) => press('[data-act="' + s + '"]'),
        fb = (t) => see("#feedback", t);
      const shot = async (name, sel) => {
        await p
          .locator(sel)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: "center" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " overflow",
        );
        if (capture) {
          await p.screenshot({
            path: path.join(
              __dirname,
              "emaki-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 83,
          });
          if (film) await p.waitForTimeout(2400);
        }
      };
      await go("walk.html#at/emaki.html%23bench");
      await see("#door-name", "Emaki Scroll Bindery");
      await press("#door-enter");
      await see(".learn-goal", "working context");
      await shot("bindery", ".arrival");
      await press("#begin");
      await op("leaf0");
      await op("stamp");
      await fb("belongs to Michi");
      await op("leaf9");
      await see("#readout", "Willow Bridge");
      await shot("slips", phone ? "#leaves" : "#work");
      await op("stamp");
      await see("#seals", "1 / 5");
      await op("next");
      if (!phone) {
        await p
          .locator('[data-act="leaf9"]')
          .dragTo(p.locator('[data-act="leaf0"]'));
        await see("#feedback", "panel 1");
        await op("read");
        await see(".readback", "Willow Bridge");
        await p.locator("#roller").focus();
        await p.keyboard.press("End");
        await see("#feedback", "panel 10");
      } else {
        const slider = p.locator("#roller");
        const b = await slider.boundingBox();
        await slider.tap({ position: { x: b.width - 4, y: b.height / 2 } });
        await see("#feedback", "panel 10");
      }
      await op("cap128");
      await op("read");
      await see(".readback", "Copper Tower");
      await p.locator("#roller").fill("5");
      await op("cap64");
      await op("read");
      await see("#readout", "no text from this panel");
      await see(".readback", "Michi’s paper fan");
      await shot("cut", phone ? "#readout" : "#work");
      await p.reload();
      await see(".readback", "Copper Tower");
      await op("leaf2");
      await see("#readout", "Input copy ends after");
      await op("cap512");
      await op("read");
      await see(".readback", "243 tokens");
      await op("cap128");
      await op("read");
      await see(".readback", "Willow Bridge");
      await see("#seals", "2 / 5");
      await op("next");
      await see("#readout", "Copper Tower");
      await op("send");
      await fb("Pause dispatch");
      await op("reject");
      await fb("revoked slip 17");
      await op("bundlecurrent");
      await see("#readout", "Willow Bridge");
      await op("send");
      await op("bundlemissing");
      await see("#readout", "Michi’s fan");
      await shot("moth", phone ? "#readout" : "#work");
      await op("ask");
      await see("#seals", "3 / 5");
      await op("next");
      await op("pack");
      await fb("stayed in the archive");
      assert.equal(await p.locator("#leaves .kept").count(), 4);
      await op("methodsearch");
      await op("pack");
      await see(".receipt", "Koko");
      await op("pos9");
      await op("pack");
      await see("#seals", "4 / 5");
      await shot("pockets", phone ? "#leaves" : "#work");
      await op("next");
      await op("sign");
      await fb("Label the receipt");
      await op("metric");
      await op("sign");
      await fb("lowest bar");
      await op("methodsearch");
      await op("budget6");
      await op("sign");
      await fb("four notes");
      await op("budget4");
      await see(".track", "1,539");
      await op("sign");
      await fb("Commission sealed");
      await p.reload();
      await see('[data-act="job0"]', "✓");
      await op("job1");
      await op("sign");
      await fb("both edge bars");
      await op("methodblend");
      await see(".track", "1,148");
      await shot("audit", phone ? "#leaves" : "#work");
      await op("sign");
      await see("#seals", "5 / 5");
      await shot("seal", phone ? "#next" : "#work");
      const awardEvent = p.waitForEvent("download");
      await op("award");
      const award = await awardEvent;
      assert.equal(award.suggestedFilename(), "Michi-Koko-scroll-keeper.png");
      const png = fs.readFileSync(await award.path());
      assert.equal(png.readUInt32BE(16), 960);
      assert.equal(png.readUInt32BE(20), 640);
      await press(".manual summary");
      const dl = p.waitForEvent("download");
      await press('a[download][href="examples/emaki_bindery.py"]');
      const file = path.join(dir, "emaki_bindery.py");
      await (await dl).saveAs(file);
      const args = [file];
      if (process.env.EMAKI_CACHE)
        args.push("--cache", process.env.EMAKI_CACHE);
      const native = JSON.parse(
        execFileSync(process.env.EMAKI_PYTHON || "python3", args, {
          encoding: "utf8",
        }),
      );
      assert.deepEqual(native, ledger);
      await go("walk.html#at/emaki.html%23examiner");
      await see("#door-name", "Emaki Scroll Examiner");
      await press("#door-enter");
      await see(".learn-goal", "controlled document positions");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Emaki Scroll Examiner");
      await go("field-note-111.html");
      await see("h1", "The slip outside the window");
      await press('town-flow [data-step="2"]');
      await see(".flow-detail", "Copper Tower");
      assert.deepEqual(errors, []);
      const vid = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await vid.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-crf",
          "25",
          "-movflags",
          "+faststart",
          path.join(__dirname, "emaki.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        phone ? "touch" : "keyboard and drag",
        "source identification, clipped and partial text, repaired model input, three revision dispatches, four-pocket binding, both archive commissions, persisted work, seal PNG, native reader and benchmark reproduction, town routes and field letter.",
      );
    }
    const p = await browser.newPage();
    let failed = false;
    await p.route("**/examples/emaki-ledger.json", (r) => {
      if (!failed) {
        failed = true;
        return r.fulfill({ status: 503, body: "late courier" });
      }
      return r.continue();
    });
    await p.goto(base + "emaki.html#examiner");
    await p.getByRole("button", { name: "Fetch the ledger" }).click();
    await p.locator('[data-act="stage4"]').click();
    const op = (n) => p.locator('[data-act="' + n + '"]').click();
    for (const method of ["edges", "search", "blend"]) {
      await op("method" + method);
      for (const n of [2, 4, 6]) {
        await op("budget" + n);
        const texts = await p.locator(".track strong").allTextContents();
        const expected = ledger.archive.counts[method][n];
        assert.deepEqual(
          texts,
          expected.map(
            (v, i) =>
              "Panel " +
              [1, 5, 10][i] +
              " · " +
              v.toLocaleString("en-US") +
              " / 2,655",
          ),
        );
      }
    }
    await op("budget4");
    await op("methodsearch");
    await op("metric");
    await op("sign");
    await op("job1");
    await op("methodblend");
    await op("sign");
    assert.equal(await p.locator('[data-act="award"]').count(), 0);
    await op("missing");
    await p.getByRole("heading", { name: "Find the lantern slip" }).waitFor();
    await p.close();
    console.log(
      "PASS first-fetch recovery, all 27 position counts, expert entrance and five-room award gate.",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
