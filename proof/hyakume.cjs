const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const solutions = [
  ["inspect", "append", "no", "quiet", "1 · Pine", 2],
  ["before-read", "append", "yes", "new", "2 · Pine → Willow", 4],
  ["after-read", "append", "no", "new", "2 · Reed → Reed", 3],
  ["fork", "append", "no", "new", "2 · Pine → Plum", 3],
  ["after-read", "match-request", "no", "reused", "1 · Reed", 3],
  ["before-read", "match-request", "yes", "conflict", "1 · Reed", 4],
];
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const viewport = phone
        ? { width: 375, height: 812 }
        : { width: 1140, height: 820 };
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-hyakume-"));
      const record = !live && !phone;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(record ? { recordVideo: { dir: tmp, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
      });
      const go = (url) => p.goto(new URL(url, base).href),
        see = (sel, str) =>
          p.locator(sel).filter({ hasText: str }).first().waitFor();
      const hit = async (sel) =>
        phone ? p.locator(sel).tap() : p.locator(sel).click();
      async function shot(name, sel) {
        await p
          .locator(sel)
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " overflows",
        );
        if (!live) {
          await p.screenshot({
            path: path.join(
              __dirname,
              "hyakume-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 85,
          });
          if (record) {
            const caption = {
              arrival:
                "Koko’s lantern went to Pine. The live desk is now Willow.",
              cue: "Choose where the runtime resumes, then predict the lookup and receipt.",
              notebook:
                "Inspection made no calls. Replaying before lookup read Willow and delivered again.",
              fork: "Michi writes Plum on a branch. The original still says Pine and the live register says Willow.",
              baku: "The lookup read Cedar. The counter refused changed parameters under the original order ID.",
              puppet:
                "Six lanterns lit. The receipt-eating Baku joins the troupe.",
            }[name];
            await p.evaluate((line) => {
              const label = document.createElement("div");
              label.id = "film-caption";
              label.textContent = line;
              Object.assign(label.style, {
                position: "fixed",
                bottom: "12px",
                left: "6%",
                right: "6%",
                borderRadius: "8px",
                padding: "11px",
                background: "#28273d",
                color: "#fff6de",
                font: "700 18px/1.4 system-ui",
                textAlign: "center",
                zIndex: "9999",
                pointerEvents: "none",
              });
              document.body.append(label);
            }, caption);
            await p.waitForTimeout(3100);
            await p.locator("#film-caption").evaluate((e) => e.remove());
          }
        }
      }
      async function setup(cue, counter, read, effect) {
        await hit('[data-cue="' + cue + '"]');
        await p.locator("#counter").selectOption(counter);
        await p.locator("#read").selectOption(read);
        await p.locator("#effect").selectOption(effect);
      }
      async function ring() {
        let n = 0;
        do {
          await hit("#bell");
          assert.ok(++n <= 3);
        } while (await p.locator("#bell").isEnabled());
      }
      // Hold the game module to check the teaching surface on a slow first visit.
      const cold = await ctx.newPage();
      let release;
      const held = new Promise((resolve) => (release = resolve));
      await cold.route("**/hyakume.mjs*", async (r) => {
        await held;
        await r.continue();
      });
      try {
        await cold.goto(new URL("hyakume.html#stage", base).href, {
          waitUntil: "commit",
        });
        await cold.locator(".primer summary").click();
        assert.equal(await cold.locator(".primer li").count(), 3);
        assert.match(
          await cold.locator(".primer").innerText(),
          /No tool|without calling either tool/,
        );
        assert.equal(await cold.locator("#bell").isDisabled(), true);
      } finally {
        release();
      }
      await cold.locator('[data-cue="inspect"]').waitFor();
      await cold.close();
      await go("");
      await see("#street-name", "Bakery Lane");
      await hit("#open-map");
      await p.locator("#street-search").fill("Hundred Lantern");
      await hit('[data-door="hyakume.html#stage"]');
      await see("#door-name", "Hundred Lantern");
      await hit("#door-enter");
      await see("h1", "Hundred Lantern Playhouse");
      await p.locator(".cover img").evaluate((img) => img.decode());
      await shot("arrival", ".cover");
      await hit('.cover a[href="#play"]');
      await see("#act-title", "folded page");
      await hit("#hint");
      await see("#hint-text", "only opens");
      await setup("inspect", "append", "yes", "quiet");
      await ring();
      await see("#outcome", "no fresh lookup");
      await see("#count", "0 / 6");
      await hit("#reset");
      await setup("before-read", "append", "yes", "new");
      await ring();
      await see("#outcome", "Read the mission again");
      await see("#count", "0 / 6");
      await hit("#reset");
      for (const [
        i,
        [cue, counter, read, effect, rail, eventCount],
      ] of solutions.entries()) {
        if (i === 5) {
          await p.locator("#baku-puppet").waitFor();
          assert.equal(await p.locator("#reward").isVisible(), false);
          await setup("before-read", "append", "yes", "new");
          await ring();
          await see("#rail", "2 · Reed → Cedar");
          await see("#count", "5 / 6");
          assert.equal(
            await p.locator("#baku-puppet").getAttribute("data-mood"),
            "snatch",
          );
          await hit("#reset");
        }
        await setup(cue, counter, read, effect);
        if (i === 1) {
          await shot("cue", "#controls");
          await hit("#bell");
          await see("#case", "No desk yet");
          await p.reload();
          await see("#case", "No desk yet");
          assert.equal(
            await p.locator("#controls").evaluate((el) => el.disabled),
            true,
          );
          assert.ok(await p.locator("#counter").isDisabled());
        }
        if (i === 3) {
          await hit("#bell");
          await see("#original", "Pine");
          await see("#live", "Willow");
          await see("#case", "Plum");
          await shot("fork", ".boards");
        }
        if (!phone && i === 0) {
          await p.locator("#bell").focus();
          await p.keyboard.press("Enter");
        } else await ring();
        await see("#rail", rail);
        await see("#count", String(i + 1) + " / 6");
        assert.equal(await p.locator("#events li").count(), eventCount);
        if (i <= 1) {
          await hit("#pin");
          assert.equal(await p.locator("#pins article").count(), i + 1);
        }
        if (i === 1) {
          await shot("notebook", "#album");
          await hit("#pin");
          await see("#outcome", "already pinned");
        }
        if (i === 2) {
          await hit("#pin");
          await see("#outcome", "different order");
        }
        if (i < 5) await hit("#next");
      }
      await see("#outcome", "Baku leaves one receipt");
      await shot("baku", ".boards");
      await see("#reward", "Baku joins your troupe");
      assert.equal(
        await p.locator("#baku-puppet").getAttribute("data-mood"),
        "bow",
      );
      const puppetDownload = p.waitForEvent("download");
      await hit("#reward a");
      const puppet = await puppetDownload;
      assert.equal(puppet.suggestedFilename(), "baku-paper-puppet.webp");
      const bytes = fs.readFileSync(await puppet.path());
      assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
      await shot("puppet", "#reward");
      await p.reload();
      await see("#count", "6 / 6");
      await see("#outcome", "Baku");
      assert.equal(await p.locator("#pins article").count(), 2);
      await hit("#pins button");
      assert.equal(await p.locator("#pins article").count(), 0);
      await go("walk.html#at/hyakume.html%23stage");
      await see("#door-place", "Stamp earned");
      await go("hyakume.html?study=route-07#stage");
      await see(".brief-nav", "Evaluation");
      const download = p.waitForEvent("download");
      await hit("footer a[download]");
      const d = await download;
      assert.equal(d.suggestedFilename(), "hundred_lantern_rehearsal.py");
      const dest = path.join(tmp, "rehearsal.py");
      await d.saveAs(dest);
      const output = execFileSync(
        process.env.LANGGRAPH_PYTHON || "python3",
        [dest],
        { encoding: "utf8" },
      );
      assert.equal(JSON.parse(output).length, 16);
      await hit('footer a[href="field-note-100.html"]');
      await see("h1", "desk that moved");
      await p.locator("town-flow").waitFor();
      await p.getByRole("link", { name: "Previous letter" }).click();
      await see("h1", "fan with the wrong number");
      await p.getByRole("link", { name: "Next letter" }).click();
      await see("h1", "desk that moved");
      await go("letters.html");
      const urls = await p
        .locator("li a")
        .evaluateAll((es) => es.map((e) => e.getAttribute("href")));
      assert.deepEqual(urls.slice(97, 100), [
        "field-note-98.html",
        "field-note-99.html",
        "field-note-100.html",
      ]);
      assert.ok(urls.length >= 100);
      assert.equal(new Set(urls).size, urls.length);
      await go("field-note-10.html");
      assert.doesNotMatch(
        await p.locator("h1").innerText(),
        /desk that moved/i,
      );
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (record)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-c:v",
          "libx264",
          "-crf",
          "26",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "hyakume.mp4"),
        ]);
      fs.rmSync(tmp, { recursive: true, force: true });
      console.log(
        "PASS",
        phone ? "375px touch" : "1140px keyboard",
        "town door, cold-load primer, six acts, failed predictions and mismatched cue, saved replay, two-run notebook, Baku, native download, stamp, course routing and letter 100.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
