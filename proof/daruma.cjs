const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-daruma-")),
        film = capture && !phone;
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        isMobile: phone,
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
      const hit = async (s) => {
        const b = p.locator(s).first();
        if (phone) await b.tap();
        else {
          await b.focus();
          await p.keyboard.press("Enter");
        }
      };
      const op = (v) => hit('[data-op="' + v + '"]');
      async function shot(name, s) {
        if (!capture) return;
        await p.locator(s).first().scrollIntoViewIfNeeded();
        await p.screenshot({
          path: path.join(
            __dirname,
            "daruma-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
        if (film) await p.waitForTimeout(1900);
      }
      async function download(s, file) {
        const ready = p.waitForEvent("download");
        await hit(s);
        const d = await ready;
        assert.equal(d.suggestedFilename(), file);
        const target = path.join(dir, file);
        await d.saveAs(target);
        return target;
      }
      await go("walk.html#at/school.html%23commission%2Fsupport");
      await see("#door-name", "Michi’s Request Counter");
      await hit("#door-enter");
      await see("#commission", "What problems can an agent solve?");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Michi’s Request Counter");
      await go("walk.html#at/daruma.html%23dojo");
      await see("#door-name", "Daruma Stamp Dojo");
      await hit("#door-enter");
      await see(".learn-goal", "updating model weights");
      await shot("dojo", ".banner");
      await hit("#start");
      await op("morning");
      await p.reload();
      await see(".house.chosen", "House 1");
      await op("send-2");
      await see("#feedback", "holds the parcel");
      await op("send-1");
      await see("#seals", "1 / 4");
      await op("next");
      assert.deepEqual(await p.locator(".score").allTextContents(), [
        "32 / 32",
        "32 / 32",
        "0 / 32",
        "0 / 32",
      ]);
      await op("afternoon");
      await p.reload();
      await see(".house.chosen", "House 2");
      assert.deepEqual(await p.locator(".score").allTextContents(), [
        "1 / 32",
        "0 / 32",
        "32 / 32",
        "31 / 32",
      ]);
      await see(".house.chosen", "House 2");
      await shot("ink", phone ? ".tray" : ".field");
      await op("follow");
      await see("#feedback", "signed tag");
      await op("hold");
      await op("next");
      for (const i of [0, 1, 2, 3]) await op("card-" + i);
      await op("card-4");
      await see("#feedback", "All four pockets are full");
      await op("rehearse");
      await see("#feedback", "Ink Eater kept a street");
      await see(".guardian", "3 / 4");
      await shot("lost", phone ? ".desk" : ".field");
      await op("empty");
      for (const i of [1, 2, 5, 7]) await op("card-" + i);
      await p.reload();
      await see("#floor", "Pack a four-stamp satchel");
      assert.equal(await p.locator(".drawer [aria-pressed=true]").count(), 4);
      await op("rehearse");
      assert.deepEqual(await p.locator(".score").allTextContents(), [
        "32 / 32",
        "31 / 32",
        "32 / 32",
        "31 / 32",
      ]);
      await see("#seals", "3 / 4");
      await shot("replay", phone ? ".drawer" : ".field");
      await hit("#studio summary");
      await hit("#copy-stamp");
      await see(
        "#predictions",
        "Morning reader → house 1. Afternoon without replay → house 2.",
      );
      await hit("#clear-stamp");
      await see("#predictions", "stamp is blank");
      await hit('[data-cell="19"]');
      if (!phone) {
        await p.keyboard.press("ArrowDown");
        await p.keyboard.press("Space");
        assert.equal(
          await p.locator('[data-cell="27"]').getAttribute("aria-pressed"),
          "true",
        );
      }
      assert.equal(
        await p.locator('[data-cell="19"]').getAttribute("aria-pressed"),
        "true",
      );
      await hit("#copy-stamp");
      await shot("carve", "#studio");
      await hit("#studio summary");
      await op("next");
      assert.equal(await p.locator(".matrix").count(), 0);
      await op("freeze");
      await p.reload();
      await see("#floor", "Face the night examiner");
      assert.equal(await p.locator(".drawer button:disabled").count(), 8);
      assert.deepEqual(await p.locator(".score").allTextContents(), [
        "176 / 178",
        "158 / 182",
        "170 / 177",
        "173 / 183",
      ]);
      await hit(".desk details summary");
      assert.equal(await p.locator(".matrix tbody tr").count(), 4);
      await op("review");
      await see("#feedback", "Check each numerator");
      await op("release");
      await see("#seals", "4 / 4");
      await shot("exam", phone ? ".desk" : ".field");
      await shot("reward", '[data-op="portrait"]');
      const png = fs.readFileSync(
        await download('[data-op="portrait"]', "Koko-postmaster-daruma.png"),
      );
      assert.equal(png.readUInt32BE(16), 960);
      assert.equal(png.readUInt32BE(20), 660);
      const receipt = JSON.parse(
        fs.readFileSync(
          await download('[data-op="award"]', "Koko-daruma-postmaster.json"),
        ),
      );
      assert.equal(receipt.weights.length, 260);
      assert.deepEqual(receipt.cards, [1, 2, 5, 7]);
      assert.equal(receipt.decision, "release");
      await hit("details.lab:not(#studio) summary");
      for (const name of [
        "daruma_lab.mjs",
        "daruma-digits.json",
        "daruma_digits.py",
      ])
        await download('a[download][href="examples/' + name + '"]', name);
      const native = JSON.parse(
        execFileSync(
          process.execPath,
          [path.join(dir, "daruma_lab.mjs"), "1", "2", "5", "7"],
          { encoding: "utf8" },
        ),
      );
      assert.deepEqual(native.exam, receipt.exam);
      if (process.env.DARUMA_ARCHIVE) {
        execFileSync("python3", [
          path.join(dir, "daruma_digits.py"),
          "--archive",
          process.env.DARUMA_ARCHIVE,
          "--out",
          path.join(dir, "rebuilt.json"),
        ]);
        assert.ok(
          fs
            .readFileSync(path.join(dir, "rebuilt.json"))
            .equals(fs.readFileSync(path.join(dir, "daruma-digits.json"))),
        );
      }
      await op("floor-2");
      await op("empty");
      await op("floor-3");
      assert.equal(await p.locator(".drawer [aria-pressed=true]").count(), 4);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await go("field-note-113.html");
      await hit('[data-step="3"]');
      assert.equal(
        await p.locator('[data-step="3"]').getAttribute("aria-pressed"),
        "true",
      );
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "daruma.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        "two street doors, morning delivery, forgetting, wrong dispatch, constrained replay, persistence, stamp editor, frozen night audit, receipt, illustrated reward, downloaded training and UCI reproduction.",
      );
    }
    const p = await browser.newPage();
    let first = true;
    await p.route("**/examples/daruma-digits.json", (r) => {
      if (first) {
        first = false;
        return r.fulfill({ status: 503, body: "closed drawer" });
      }
      return r.continue();
    });
    await p.goto(base + "daruma.html#exam");
    await p.locator('[data-op="retry"]').click();
    await p.locator('[data-op="freeze"]').click();
    assert.deepEqual(await p.locator(".score").allTextContents(), [
      "0 / 178",
      "0 / 182",
      "177 / 177",
      "174 / 183",
    ]);
    await p.locator('[data-op="release"]').click();
    await p.locator("#feedback", { hasText: "Check each numerator" }).waitFor();
    await p.locator('[data-op="review"]').click();
    await p.locator("#seals", { hasText: "1 / 4" }).waitFor();
    assert.equal(await p.locator('[data-op="award"]').count(), 0);
    console.log(
      "PASS retry after an unavailable drawer, direct expert entrance, frozen empty satchel, withheld release and four-floor reward gate.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
