const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const archive = require("../dist/examples/ember-runs.json");
(async () => {
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ember-proof-"));
  const lines = [];
  function pass(t) {
    lines.push("PASS " + t);
    console.log(lines.at(-1));
  }
  try {
    for (const phone of [false, true]) {
      const film = !live && !phone;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1280, height: 850 },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1080, height: 720 } } }
          : {}),
      });
      const p = await ctx.newPage();
      const started = Date.now();
      let demoSeconds;
      p.setDefaultTimeout(8000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (u) => p.goto(new URL(u, base).href);
      const hit = async (s) => {
        const el = p.locator(s).first();
        if (phone) await el.tap();
        else await el.click();
      };
      const has = (s, t) =>
        p.locator(s).filter({ hasText: t }).first().waitFor();
      const cut = (n) => hit(n ? '[data-count="' + n + '"]' : "#cold");
      const hold = async (s, ms) => {
        if (film) {
          await p
            .locator(s)
            .evaluate((el) => el.scrollIntoView({ block: "start" }));
          await p.waitForTimeout(ms);
        }
      };
      async function snap(tag, s) {
        if (live) return;
        await p
          .locator(s)
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.evaluate(() => document.fonts.ready);
        await p.screenshot({
          path: path.join(
            __dirname,
            "ember-" + (phone ? "phone-" : "") + tag + ".png",
          ),
        });
        await hold(s, 1500);
      }
      async function fire(n) {
        await cut(n);
        if (!phone) {
          await p.locator("#fire").focus();
          await p.keyboard.press("Enter");
        } else await hit("#fire");
        await has("#receipt-title", "test bake");
      }
      async function tray(f, k) {
        const option = f.options[k],
          cells = await p.locator("#readings p b").allTextContents();
        assert.deepEqual(cells, [
          option.work.join(" / "),
          option.retained + " bytes",
          f.answer + " / " + option.winner,
        ]);
        if (!(await p.locator("#spectrum").evaluate((e) => e.open)))
          await hit("#spectrum summary");
        const rows = await p.locator("#scores tr").allTextContents();
        assert.equal(rows.length, 16);
        const values = await p
          .locator("#scores tr")
          .evaluateAll((rs) =>
            rs.map((r) => Array.from(r.children, (c) => c.textContent)),
          );
        for (const [i, [token, fresh, trial, error]] of values.entries()) {
          assert.equal(token, archive.vocabulary[i]);
          assert.ok(Math.abs(Number(fresh) - f.reference[i]) <= 0.000051);
          assert.ok(Math.abs(Number(trial) - option.scores[i]) <= 0.000051);
          assert.ok(
            Math.abs(
              Number(error) - Math.abs(f.reference[i] - option.scores[i]),
            ) <= 0.000051,
          );
        }
      }
      await go("");
      await hit(".town-syllabus summary");
      await hit('.town-syllabus a[href*="ember.html"]');
      await has("#door-name", "Ember Bun Kiln");
      await hit("#door-enter");
      await has("h1", "Ember Bun Kiln");
      await p.locator(".art").evaluate((e) => e.decode());
      await snap("arrival", ".welcome");
      await hit(".intro .action");
      await has("#goal", "fewest");
      await hold("#title", 1100);
      await fire(0);
      await hit("#serve");
      await has("#verdict", "longer matching prefix");
      await hold("#receipt", 1000);
      await fire(4);
      await tray(archive.floors[0], 4);
      await hit("#serve");
      await has("#verdict", "Stamp earned");
      await hit("#next");
      await fire(4);
      await hit("#serve");
      await has("#verdict", "holds the order");
      await hit("#send-back");
      await has("#verdict", "old fruit");
      await snap("edit", "#bench");
      await fire(2);
      await hit("#serve");
      await hit("#next");
      await fire(2);
      await hit("#serve");
      await has("#verdict", "Test the original");
      assert.ok(await p.locator("#next").isHidden());
      await fire(4);
      await tray(archive.floors[2], 4);
      await has("#comparison", "0.0168");
      await hit("#send-back");
      await has("#verdict", "Pin a score slip");
      await hit('[data-pin="red"]');
      await hit("#send-back");
      await has("#verdict", "another moved further");
      await hit('[data-pin="gold"]');
      await snap("fox", "#fox-slips");
      await hit("#send-back");
      await has("#verdict", "seal fooled the fox");
      await p.reload();
      await has("#verdict", "seal fooled the fox");
      await fire(2);
      await hit("#serve");
      await hit("#next");
      await fire(4);
      await hit("#send-back");
      await has("#verdict", "model switch");
      await hold("#receipt", 1300);
      await fire(0);
      await hit("#serve");
      await hit("#next");
      await has("#title", "One warm shelf");
      const choose = (id) => hit('[data-guest="' + id + '"]');
      await choose("basket");
      await p.reload();
      await has("#served", "Basket shop");
      await hit("#undo");
      assert.ok(await p.locator("#undo").isDisabled());
      for (const id of ["basket", "festival", "picnic"]) await choose(id);
      await has("#fuel", "switched too often");
      await hold("#festival", 1200);
      await hit("#reset");
      for (const id of ["festival", "basket", "picnic"]) await choose(id);
      await has("#fuel", "5 / 5");
      await has("#ornament", "1 / 2");
      await hit("#contracts button:nth-child(2)");
      for (const id of ["festival", "basket", "picnic"]) await choose(id);
      await has("#fuel", "missed its departure");
      await hit("#reset");
      for (const id of ["picnic", "basket", "festival"]) await choose(id);
      await has("#ornament", "Ember Fox Charm earned");
      await snap("festival", "#festival");
      const tinWidth = async (n) => {
        const slider = p.locator("#tin-count");
        if (phone) await slider.fill(String(n));
        else {
          await slider.focus();
          await p.keyboard.press("Home");
          for (let i = 0; i < n; i++) await p.keyboard.press("ArrowRight");
        }
      };
      for (const r of archive.floors[1].options) {
        await tinWidth(r.keep);
        for (const mode of ["view", "copy"]) {
          await hit("#" + mode);
          await has("#logical", r.retained + " bytes");
          await has("#backing", r[mode + "_backing"] + " bytes");
          if (r.keep === 1) {
            await hit("#pack");
            await has("#tin-verdict", "leaves usable");
          }
          if (r.keep === 3) {
            await hit("#pack");
            await has("#tin-verdict", "old fruit");
          }
        }
      }
      await tinWidth(2);
      await hit("#copy");
      await hit("#pack");
      await has("#tin-verdict", "Weigh the same cut");
      await hit("#view");
      await hit("#pack");
      await has("#tin-verdict", "768 bytes");
      await hit("#copy");
      await hit("#pack");
      await has("#tin-verdict", "384 bytes");
      await has("#tin-prize", "Clip earned");
      await snap("tin", "#tin");
      demoSeconds = (Date.now() - started) / 1000;

      await p.reload();
      await has("#ornament", "Ember Fox Charm earned");
      await has("#tin-prize", "Clip earned");
      if (phone) {
        await p.setViewportSize({ width: 320, height: 690 });
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      }
      // Rehearse every measured cut on the public controls and compare every displayed logit.
      for (const [i, f] of archive.floors.entries()) {
        await hit("#floors button:nth-child(" + (i + 1) + ")");
        for (const r of f.options) {
          await fire(r.keep);
          await tray(f, r.keep);
        }
      }
      await hit("#floors button:nth-child(5)");
      await hit("#contracts button:first-child");
      for (const r of archive.routes) {
        if (!(await p.locator("#reset").isDisabled())) await hit("#reset");
        for (const id of r.sequence) await choose(id);
        assert.deepEqual(
          await p.locator("#served li").allTextContents(),
          r.steps.map(
            (s) =>
              ({
                festival: "Festival stall",
                basket: "Basket shop",
                picnic: "Picnic cart",
              })[s.guest] +
              " · kept " +
              s.keep +
              ", baked " +
              s.work[0] +
              " per layer · " +
              s.winner +
              " seal",
          ),
        );
        await has("#fuel", r.total + " / 5");
      }
      await hit(".source summary");
      for (const file of ["ember_kiln.py", "ember-runs.json"]) {
        const d = p.waitForEvent("download");
        await hit('a[download][href$="' + file + '"]');
        const dest = path.join(tmp, file);
        await (await d).saveAs(dest);
        assert.deepEqual(
          fs.readFileSync(dest),
          fs.readFileSync(path.join(__dirname, "../dist/examples", file)),
        );
      }
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await has("#door-place", "Stamp earned");
      await go("school.html#unit/route-11");
      await hit('#unit-route-11 a[href*="ember.html"]');
      await has(".brief-nav", "Serving and observability");
      await hit(".brief-nav a");
      await p.locator("#unit-route-11[open]").waitFor();
      await go("field-note-80.html");
      await hit('town-flow [data-step="2"]');
      await has(".flow-detail", "0.0168");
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
          path.join(__dirname, "ember.mp4"),
        ]);
      pass(
        (phone ? "Phone touch" : "Desktop keyboard and mouse") +
          " walked to all four kiln floors, repaired a stale fruit and a model change, pinned the largest changed score to catch the same-winner forgery, checked all 320 displayed score pairs, completed both festival contracts, inspected six schedules, measured ten slice/copy configurations, packed the 384-byte tin, restored progress, downloaded the exact native lab and returned to the street and serving unit.",
      );
    }
    if (!live) {
      const ctx = await browser.newContext(),
        p = await ctx.newPage();
      await p.route(
        "**/ember-runs.json",
        (r) => r.fulfill({ status: 503, body: "cold" }),
        { times: 1 },
      );
      await p.goto(new URL("ember.html#kiln", base).href);
      await p.getByRole("button", { name: "Reopen the ledger" }).click();
      await p.locator("#work").waitFor();
      await p.evaluate(() => localStorage.setItem("miko-ember-kiln-v1", "{"));
      await p.reload();
      await hasFresh(p);
      await ctx.close();
      pass(
        "Recovered after an interrupted ledger download and a damaged browser save.",
      );
      fs.writeFileSync(
        path.join(__dirname, "ember-verification.txt"),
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
async function hasFresh(p) {
  await p.locator("#stamps").filter({ hasText: "0 / 4" }).waitFor();
  await p.locator("#title").filter({ hasText: "The warm hearth" }).waitFor();
}
