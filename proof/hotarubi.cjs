const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
const fixture = require("../dist/examples/hotarubi-guestbook.json");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const viewport = phone
        ? { width: 375, height: 812 }
        : { width: 1120, height: 820 };
      const film = capture && !phone;
      const temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-hotarubi-"));
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: temp, size: viewport } } : {}),
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (p) => page.goto(new URL(p, base).href);
      const press = async (s) => {
        const b = page.locator(s).first();
        if (phone) await b.tap();
        else {
          await b.focus();
          await page.keyboard.press("Enter");
        }
      };
      const op = (id) => press('[data-op="' + id + '"]');
      const see = (sel, text) =>
        page.locator(sel).filter({ hasText: text }).first().waitFor();
      const fb = (text) => see("#feedback", text);
      const scene = async (name, sel, caption) => {
        await page
          .locator(sel)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: "center" }));
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " width",
        );
        if (!capture) return;
        await page.screenshot({
          path: path.join(
            __dirname,
            "hotarubi-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 82,
        });
        if (film) {
          await page.evaluate((line) => {
            const a = document.createElement("aside");
            a.id = "demo-line";
            a.style.cssText =
              "position:fixed;bottom:4px;left:4%;width:92%;padding:.7rem .9rem;border-radius:.65rem;text-align:center;background:#163e39;color:#fff3c7;z-index:99;pointer-events:none";
            a.textContent = line;
            document.body.append(a);
          }, caption);
          await page.waitForTimeout(2000);
          await page.locator("#demo-line").evaluate((e) => e.remove());
        }
      };
      const download = async (selector) => {
        const d = page.waitForEvent("download");
        await press(selector);
        return await d;
      };
      const cold = await ctx.newPage();
      await cold.route("**/hotarubi.mjs", (r) => r.abort());
      await cold.goto(new URL("hotarubi.html#gate", base).href);
      assert.match(await cold.locator(".intro").innerText(), /Bloom filter/);
      assert.match(
        await cold.locator(".primer").innerText(),
        /receipt names Michi/,
      );
      assert.equal(await cold.locator(".primer li").count(), 4);
      await cold.close();
      await go("");
      await see("#street-name", "Bakery Lane");
      await press("#open-map");
      await page.locator("#street-search").fill("Hotarubi Guestbook");
      await press('[data-door="hotarubi.html#gate"]');
      await see("#door-name", "Hotarubi Guestbook");
      await press("#door-enter");
      await page.locator(".intro img").evaluate((i) => i.decode());
      await scene(
        "arrival",
        ".intro",
        "Koko needs a signature. When can her agent skip opening the guestbook?",
      );
      await press("#enter");
      await see(".learn-goal", "verify a possible match");
      await op("lamp-2");
      await op("hang");
      await fb("extra lamp");
      await op("lamp-2");
      for (const n of [1, 4, 5]) await op("lamp-" + n);
      await op("hang");
      await see("#marks", "1 / 6");
      await scene(
        "light",
        ".board",
        "Adding plum lights 1, 4 and 5. Each stored ticket sets every one of its marks.",
      );
      await op("next");
      await op("probe-1");
      await fb("outside");
      await op("probe-9");
      await fb("glows");
      await op("probe-3");
      await fb("cannot be in this edition");
      await op("next");
      await op("report");
      await fb("Open both");
      await op("lookup");
      await op("pick-plum");
      await op("lookup");
      await op("swear");
      await fb("borrowed the glow");
      await op("report");
      await see("#marks", "3 / 6");
      await scene(
        "receipt",
        ".receipt",
        "Both tickets light every mark. Only plum has a signed SQLite row.",
      );
      await op("next");
      await op("fit");
      await fb("55 reads");
      await op("size-48");
      await op("fit");
      await fb("shorter rail");
      await op("size-24");
      await see(".receipt", "13 exact reads");
      await op("fit");
      await scene(
        "budget",
        ".receipt",
        "24 lamps use 13 archive reads for 132 visitors and fit the bridge’s budget.",
      );
      await op("next");
      await see(".learn-goal", "late inserts");
      await op("skip");
      await fb("hide a real");
      await op("exact");
      await fb("names Koko");
      await scene(
        "boat",
        ".board",
        "The late boat is in guestbook revision 2. The dark revision-1 gate cannot decide.",
      );
      await op("next");
      await op("test");
      await fb("Choose a repair");
      await op("clear");
      await op("test");
      await fb("false negative");
      await op("rebuild");
      await op("stamp-plum");
      await fb("left the signed");
      await op("stamp-koi");
      await op("test");
      await fb("1 of three");
      await page.reload();
      await see("#shift-title", "lantern thief");
      await see(".receipt", "1 / 3");
      if (phone) await op("stamp-sakura");
      else
        await page
          .locator('[data-op="stamp-sakura"]')
          .dragTo(page.locator(".board"));
      await op("stamp-matcha");
      assert.equal(
        await page.locator(".board .on").count(),
        fixture.deleted.rebuilt.length,
      );
      await op("test");
      await see("#marks", "6 / 6");
      await scene(
        "boss",
        ".board",
        "Restamp sakura, matcha and koi. Lamp 4 still protects matcha’s signed receipt.",
      );
      await scene(
        "pass",
        ".prize",
        "The three signed stubs reopen the night gate and earn Koko’s firefly pass.",
      );
      const pass = await download('[data-op="download"]');
      assert.equal(pass.suggestedFilename(), "hotarubi-night-pass.png");
      const pixels = fs.readFileSync(await pass.path());
      assert.equal(pixels.readUInt32BE(16), 960);
      assert.equal(pixels.readUInt32BE(20), 540);
      assert.equal(pixels[0], 0x89);
      await press(".lab summary");
      const lab = await download('a[download][href$=".py"]');
      const result = JSON.parse(
        execFileSync("python3", [await lab.path()], { encoding: "utf8" }),
      );
      assert.deepEqual(result, fixture);
      assert.deepEqual(
        result.sizes.map((s) => [s.reads, s.falsePositives]),
        [
          [55, 51],
          [13, 9],
          [6, 2],
        ],
      );
      await go("walk.html#at/hotarubi.html%23night");
      await see("#door-name", "Hotarubi Night Gate");
      await press("#door-enter");
      await see(".prize", "Keeper of the Fireflies");
      await see(".learn-goal", "late inserts");
      await page
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Hotarubi Night Gate");
      await go("field-note-107.html");
      await see("h1", "tanuki");
      await press('town-flow [data-step="3"]');
      await see(".flow-detail", "No row matches");
      assert.deepEqual(errors, []);
      const video = page.video();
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
          path.join(__dirname, "hotarubi.mp4"),
        ]);
      console.log(
        "PASS",
        viewport.width,
        phone ? "touch" : "keyboard + drag",
        "two town doors, cold primer, six shifts, failed guesses, reads, late insert, deletion, reload, downloadable pass, native SQLite replay and field diagram.",
      );
    }
    const failed = await browser.newPage();
    let first = true;
    await failed.route("**/examples/hotarubi-guestbook.json", (r) => {
      if (first) {
        first = false;
        return r.fulfill({ status: 503, body: "closed" });
      }
      return r.continue();
    });
    await failed.goto(new URL("hotarubi.html#gate", base).href);
    await failed
      .getByRole("button", { name: "Fetch the guestbook again" })
      .click();
    await failed.locator('[data-op="lamp-1"]').waitFor();
    await failed.close();
    console.log("PASS retry after missing guestbook.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
