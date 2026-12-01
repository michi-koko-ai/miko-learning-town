const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const archive = require("../dist/examples/ume-runs.json");
const missing = "Please show me your ticket.";
(async () => {
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ume-proof-"));
  const lines = [];
  const pass = (t) => {
    lines.push("PASS " + t);
    console.log(lines.at(-1));
  };
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live;
      const viewport = phone
        ? { width: 375, height: 812 }
        : { width: 1280, height: 850 };
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1080, height: 720 } } }
          : {}),
      });
      const p = await ctx.newPage();
      const started = Date.now();
      let demoSeconds;
      async function hold(selector, ms = 1700) {
        if (!film) return;
        await p
          .locator(selector)
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.waitForTimeout(ms);
      }
      p.setDefaultTimeout(8000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (u) => p.goto(new URL(u, base).href);
      const hit = async (selector) => {
        const e = p.locator(selector).first();
        if (phone) await e.tap();
        else await e.click();
      };
      const has = (selector, text) =>
        p.locator(selector).filter({ hasText: text }).first().waitFor();
      const pick = (name, value) =>
        hit('input[name="' + name + '"][value="' + value + '"]');
      async function ring(answer, expected = answer) {
        await pick("prediction", answer);
        if (phone) await hit("#ring");
        else {
          await p.locator("#ring").focus();
          await p.keyboard.press("Enter");
        }
        await has("#report-title", expected);
      }
      async function snap(name, target) {
        if (live) return;
        if (target)
          await p
            .locator(target)
            .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.evaluate(() => document.fonts.ready);
        await p.screenshot({
          path: path.join(
            __dirname,
            "ume-" + (phone ? "phone-" : "") + name + ".png",
          ),
        });
        if (film) await p.waitForTimeout(1900);
      }
      await go("");
      await hit(".town-syllabus summary");
      await hit('.town-syllabus a[href*="ume.html"]');
      await has("#door-name", "Ume Cloakroom");
      await hold("#door-name", 1000);
      await hit("#door-enter");
      await has("h1", "Ume Cloakroom");
      await p.locator(".portrait img").evaluate((i) => i.decode());
      await snap("arrival", ".welcome");
      await hit("#night summary");
      await has("#warm", "Plum 7");
      await hit(".jump");
      await hit("#claim-stub summary");
      await has("#stubs", "Iris 4 → Reed 9");
      await hold("#shift-title");
      await ring("Plum 7", missing);
      await has("#feedback", "You predicted");
      assert.ok(await p.locator("#next").isHidden());
      await ring(missing);
      await has("#tasks .done", "closed slate");
      await hold("#report", 1600);
      await pick("storage", "paper");
      await ring("Plum 7");
      await has("#passport", "1 / 5");
      await hold("#report");
      await hit("#next");
      await ring("Reed 9");
      await pick("visit", "winter");
      await ring("Plum 7");
      await hit("#next");
      await ring(missing);
      await has("#stored-title", "6 items");
      await has("#input-title", "3 items");
      assert.ok(!(await p.locator("#input").innerText()).includes("Plum 7"));
      await snap("frame", "#report");
      await p.reload();
      await has("#shift-title", "missing line");
      await hold("#shift-title", 1300);
      await has("#report-title", missing);
      await pick("frame", "all");
      assert.ok(await p.locator("#report").isHidden());
      await ring("Plum 7");
      await hit("#next");
      await ring("Cedar 2");
      await hold("#report");
      await pick("frame", "latest");
      await ring("Plum 7");
      await has("#input-title", "2 items");
      await hold("#report");
      await hit("#next");
      await pick("storage", "paper");
      await pick("visit", "spring");
      await ring("Reed 9");
      await has("#feedback", "exactly one earlier item");
      await hold("#report");
      assert.ok(await p.locator("#prize").isHidden());
      await pick("frame", "latest");
      await ring("Reed 9");
      await has("#prize", "Plum Key earned");
      await has("#passport", "5 / 5");
      await snap("key", "#prize");
      const width = async (n) => {
        const slider = p.locator("#width");
        if (phone) await slider.fill(String(n));
        else {
          await slider.focus();
          await p.keyboard.press("Home");
          for (let i = 1; i < n; i++) await p.keyboard.press("ArrowRight");
        }
      };
      for (const n of [4, 6, 1, 2, 3, 5]) {
        await width(n);
        await hit("#inspect-window");
        const row = archive.windows.find((w) => w.limit === n);
        await has("#window-result", row.answer);
        assert.deepEqual(
          await p.locator("#ribbon-slips .inside span").allTextContents(),
          row.input.slice(0, -1).map((i) => i.text),
        );
        if (n === 4) {
          await hit("#tie-ribbon");
          await has("#window-result", "one item smaller");
        }
      }
      await width(4);
      await hit("#tie-ribbon");
      await has("#ribbon-earned", "Ribbon earned");
      await hold("#loom-title", 1800);
      await snap("ribbon", "#loom-title");
      demoSeconds = (Date.now() - started) / 1000;

      await hit("#next");
      await has("#shift-title", "Free counter");
      for (const r of archive.runs) {
        for (const name of ["storage", "visit", "frame"])
          await pick(name, r[name]);
        await ring(r.answer);
        for (const [id, rows] of [
          ["stored", r.stored],
          ["input", r.input],
        ]) {
          const visible = await p.locator("#" + id + " li").allTextContents();
          assert.deepEqual(
            visible,
            rows.length
              ? rows.map(
                  (x) =>
                    (x.role === "user" ? "Guest" : "Michi") + " · " + x.text,
                )
              : ["The reopened drawer is empty."],
          );
        }
      }
      await hit(".sourcebook summary");
      for (const name of ["ume-runs.json", "ume_sessions.py"]) {
        const download = p.waitForEvent("download");
        await hit('a[download][href$="' + name + '"]');
        const file = path.join(tmp, name);
        await (await download).saveAs(file);
        assert.deepEqual(
          fs.readFileSync(file),
          fs.readFileSync(path.join(__dirname, "../dist/examples", name)),
        );
      }
      await hit("#replay button");
      await p.reload();
      await has("#shift-title", "dawn restart");
      await has("#passport", "5 / 5");
      await has("#ribbon-earned", "Ribbon earned");
      if (phone) {
        await p.setViewportSize({ width: 320, height: 680 });
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      }
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await has("#door-place", "Stamp earned");
      await go("school.html#unit/route-05");
      await hit('#unit-route-05 a[href*="ume.html"]');
      await has(".brief-nav", "Context and memory");
      await hit(".brief-nav a");
      await p.locator("#unit-route-05[open]").waitFor();
      await go("field-note-79.html");
      await hit('town-flow [data-step="3"]');
      await has(".flow-detail", "newest two winter items");
      assert.deepEqual(errors, []);
      const movie = film && p.video();
      await ctx.close();
      if (movie)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await movie.path(),
          "-t",
          String(demoSeconds),
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "ume.mp4"),
        ]);
      pass(
        (phone ? "Phone touch" : "Desktop keyboard and mouse") +
          " walked from town, played five shifts, corrected a wrong prediction, restored a mid-shift receipt, caught the over-budget spring answer, earned the key, proved the three-to-four-item boundary across six measured widths, compared both trays in all sixteen runs, downloaded the exact files and returned to the street and study unit.",
      );
    }
    if (!live) {
      const ctx = await browser.newContext(),
        p = await ctx.newPage();
      await p.route(
        "**/ume-runs.json",
        (r) => r.fulfill({ status: 503, body: "asleep" }),
        { times: 1 },
      );
      await p.goto(new URL("ume.html#counter", base).href);
      await p.getByRole("button", { name: "Reopen the ledger" }).click();
      await p.locator("#bench").waitFor();
      await p.evaluate(() =>
        localStorage.setItem("miko-ume-cloakroom-v1", "not JSON"),
      );
      await p.reload();
      await p.locator("#passport").filter({ hasText: "0 / 5" }).waitFor();
      await ctx.close();
      pass(
        "Recovered from an interrupted ledger download and an unreadable browser save.",
      );
      fs.writeFileSync(
        path.join(__dirname, "ume-verification.txt"),
        lines.join("\n") + "\n",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
