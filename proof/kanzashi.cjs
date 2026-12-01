const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process"),
  { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
const fixture = require("../dist/examples/kanzashi-pouch.json");
(async () => {
  assert.equal(fixture.trials.length, 18);
  assert.deepEqual(fixture.ranked, ["plum", "mum", "bell", "snow"]);
  assert.deepEqual(fixture.third.picks, ["plum", "bell", "snow"]);
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        film = capture && !phone,
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-kanzashi-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (n) => p.goto(new URL(n, base).href),
        see = (sel, t) =>
          p.locator(sel).filter({ hasText: t }).first().waitFor();
      const press = async (n) => {
        const el = p.locator(n).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
      };
      const op = (n) => press('[data-op="' + n + '"]'),
        fb = (t) => see("#feedback", t),
        score = (n) => see("#petals", n + " / 6");
      const shot = async (name, sel, caption) => {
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
        if (!capture) return;
        await p.screenshot({
          path: path.join(
            __dirname,
            "kanzashi-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 83,
        });
        if (film) {
          await p.evaluate((text) => {
            const a = document.createElement("aside");
            a.id = "caption";
            a.style.cssText =
              "position:fixed;bottom:6px;left:4%;width:92%;padding:10px;background:#622e43;color:#fff1cd;border-radius:8px;text-align:center;z-index:99;pointer-events:none";
            a.textContent = text;
            document.body.append(a);
          }, caption);
          await p.waitForTimeout(1850);
          await p.locator("#caption").evaluate((e) => e.remove());
        }
      };
      const dial = async (selector, n) => {
        const s = p.locator(selector);
        if (phone) {
          const box = await s.boundingBox();
          await s.tap({
            position: { x: 8 + ((box.width - 16) * n) / 5, y: box.height / 2 },
          });
        } else {
          await s.focus();
          await s.press("Home");
          for (let i = 0; i < n; i++) await s.press("ArrowRight");
        }
        assert.equal(+(await s.inputValue()), n);
      };
      const pair = async (expected) =>
        assert.deepEqual(
          await p.locator("#pouch .pocket b").allTextContents(),
          expected.map((k) => fixture.notes[k].name),
        );
      const dl = async (s) => {
        const d = p.waitForEvent("download");
        await press(s);
        return d;
      };
      const cold = await ctx.newPage();
      await cold.route("**/kanzashi.mjs", (r) => r.abort());
      await cold.goto(new URL("kanzashi.html#atelier", base).href);
      assert.match(await cold.locator(".intro").innerText(), /both questions/);
      assert.match(
        await cold.locator(".example").innerText(),
        /Willow Bridge at four/,
      );
      assert.equal(await cold.locator(".example li").count(), 4);
      await cold.close();
      await go("");
      await see("#street-name", "Bakery Lane");
      await press("#open-map");
      await p.locator("#street-search").fill("Kanzashi Hairpin Atelier");
      await press('[data-door="kanzashi.html#atelier"]');
      await see("#door-name", "Kanzashi Hairpin Atelier");
      await press("#door-enter");
      await p.locator(".painting img").evaluate((e) => e.decode());
      await shot(
        "arrival",
        ".arrival",
        "Two true notes name Willow Bridge. Can Koko find the time in just two slots?",
      );
      await press("#enter");
      await see(".learn-goal", "two-part question");
      await op("deliver");
      await fb("Pack two");
      await op("pack-plum");
      await op("pack-mum");
      await op("deliver");
      await fb("Neither gives a time");
      await score(0);
      await op("unpin-mum");
      if (phone) await op("pack-bell");
      else await p.locator('[data-op="pack-bell"]').dragTo(p.locator("#pouch"));
      await op("deliver");
      await score(1);
      await shot(
        "pouch",
        "#pouch",
        "Michi’s card and Koko’s timetable support one place and one time.",
      );
      await op("next");
      await op("keep-pool");
      await fb("missing timetable");
      await op("depth-4");
      await op("keep-pool");
      await fb("smaller drawer");
      await op("depth-3");
      await pair(["plum", "bell"]);
      await op("keep-pool");
      await score(2);
      await shot(
        "pool",
        ".slip",
        "With three candidates, a two-slot reranker can finally select bellflower.",
      );
      await op("next");
      await op("pick-mum");
      await fb("nearly repeats");
      await op("pick-bell");
      await score(3);
      await shot(
        "scores",
        ".board-table",
        "Bellflower scores 0.217 after plum. Chrysanthemum nearly duplicates the first pin.",
      );
      await op("next");
      await op("send-dial");
      await fb("silk swatch");
      for (let i = 0; i < 6; i++) {
        await dial("#diversity", i);
        await pair(
          fixture.trials.find((t) => t.depth === 4 && t.diversity === i / 5)
            .picks,
        );
      }
      await dial("#diversity", 0);
      await op("send-dial");
      await fb("repeats");
      await dial("#diversity", 2);
      await press(".query-slip summary");
      await see("#dial-query", "diversity=0.4");
      const code = await p.locator("#dial-query").innerText();
      await dial("#diversity", 3);
      await see("#dial-query", "diversity=0.6");
      await dial("#diversity", 2);
      await press(".query-slip summary");
      await op("send-dial");
      await score(4);
      await shot(
        "dial",
        "#pouch",
        "A strong novelty setting brings ivory silk. At 0.4, the timetable returns.",
      );
      await op("next");
      await see(".learn-goal", "whole-set redundancy");
      await op("third-mum");
      await fb("plum is forgotten");
      await op("third-snow");
      await score(5);
      await pair(fixture.third.picks);
      await shot(
        "third",
        ".board-table",
        "Compare to both packed pins. The swatch wins when the guest also asks for fabric.",
      );
      await op("next");
      await op("sign");
      await fb("cannot corroborate");
      await dial("#boss-dial", 0);
      await pair(["plum", "mum"]);
      await op("sign");
      await see(".slip", "Torn timetable");
      await p.reload();
      await see(".slip", "Torn timetable");
      await op("guess-time");
      await fb("unsupported");
      await score(5);
      await op("ask-clock");
      await score(6);
      await shot(
        "dispatch",
        ".slip",
        "The timetable is missing. Koko can give the place and ask for an updated time.",
      );
      await shot("crest", ".prize", "Six folds complete the atelier crest.");
      await op("revisit");
      await see(".slip", "1 / 2");
      await score(6);
      await dial("#boss-dial", 0);
      await op("sign");
      await see(".slip", "Torn timetable");
      const card = await dl('[data-op="pass"]');
      assert.equal(card.suggestedFilename(), "kanzashi-atelier-crest.png");
      const pixels = fs.readFileSync(await card.path());
      assert.equal(pixels[0], 137);
      assert.equal(pixels.readUInt32BE(16), 960);
      assert.equal(pixels.readUInt32BE(20), 540);
      await press(".research summary");
      const py = await dl('a[download][href$=".py"]');
      const native = JSON.parse(
        execFileSync(
          process.env.QDRANT_PYTHON || "python3",
          [await py.path()],
          { encoding: "utf8" },
        ),
      );
      assert.deepEqual(native, fixture);
      fs.copyFileSync(await py.path(), path.join(dir, "kanzashi_pouch.py"));
      const rerun = execFileSync(
        process.env.QDRANT_PYTHON || "python3",
        ["-c", code],
        { cwd: dir, encoding: "utf8" },
      ).trim();
      assert.equal(rerun, "['plum', 'bell']");
      await go("walk.html#at/kanzashi.html%23moth");
      await see("#door-name", "Kanzashi Moth Commission");
      await press("#door-enter");
      await see(".prize", "Six-petal atelier crest");
      await see(".learn-goal", "whole-set redundancy");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Kanzashi Moth Commission");
      await go("field-note-108.html");
      await see("h1", "Two flowers");
      await press('town-flow [data-step="2"]');
      await see(".flow-detail", "0.217");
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
          path.join(__dirname, "kanzashi.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        phone ? "touch" : "keyboard + drag",
        "two doors, static worked example, six folds, candidate depth, six measured dial positions, full-case scoring, two commissions, restored turn, diagram, downloadable crest and independently rerun Qdrant lab.",
      );
    }
    const p = await browser.newPage();
    let first = true;
    await p.route("**/examples/kanzashi-pouch.json", (r) => {
      if (first) {
        first = false;
        return r.fulfill({ status: 503, body: "closed" });
      }
      return r.continue();
    });
    await p.goto(new URL("kanzashi.html#atelier", base).href);
    await p.getByRole("button", { name: "Reopen the flower drawer" }).click();
    await p.locator('[data-op="pack-plum"]').waitFor();
    await p.close();
    console.log("PASS recover a failed drawer request.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
