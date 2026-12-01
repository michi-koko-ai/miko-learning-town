const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

(async () => {
  const base = process.env.TOWN_URL || "http://127.0.0.1:8214/";
  const live = process.argv.includes("--live");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "town-postcards-"));
  const browser = await chromium.launch();
  const notes = [];
  try {
    for (const phone of [false, true]) {
      const record = !phone && !live;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 390, height: 844 }
          : { width: 1200, height: 850 },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: record ? "no-preference" : "reduce",
        ...(record
          ? { recordVideo: { dir: tmp, size: { width: 1000, height: 708 } } }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.url());
      });
      p.setDefaultTimeout(10000);
      const go = (u) => p.goto(new URL(u, base).href);
      const has = (sel, t) =>
        p.locator(sel).filter({ hasText: t }).first().waitFor();
      const hit = async (sel) => {
        const el = p.locator(sel).first();
        if (phone) await el.tap();
        else await el.click();
      };
      const snap = async (name, selector) => {
        await p.locator(selector).scrollIntoViewIfNeeded();
        if (record) await p.waitForTimeout(1300);
        if (!live)
          await p.screenshot({
            path: path.join(
              __dirname,
              "postcards-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
      };
      await go("");
      await has("h1", "Bakery Lane");
      await hit('a[href="school.html#postcards"]');
      await has("h1", "lantern postcards");
      assert.equal(await p.locator(".poststops a").count(), 4);
      assert.equal(
        await p.locator(".postmarks-count").textContent(),
        "0/8 postmarks",
      );
      await snap("arrival", ".posthead");
      const nativeResponse = await p.request.get(
        new URL("examples/moonseal-native.json", base).href,
      );
      assert.equal(nativeResponse.status(), 200);
      const native = (await nativeResponse.json()).candidates;
      const other = await ctx.newPage();
      await other.goto(new URL("school.html#postcards/cafe", base).href);
      await other
        .locator(".postmarks-count")
        .filter({ hasText: "0/8" })
        .waitFor();
      const solutions = {
        cafe: [0, 1],
        theatre: [1, 0],
        orchard: [0, 1],
        vault: [1, 0],
      };
      let count = 0;
      for (const [stage, answers] of Object.entries(solutions)) {
        await hit('.poststops a[href="#postcards/' + stage + '"]');
        for (const [day, answer] of answers.entries()) {
          await hit('.postday [data-letter="' + day + '"]');
          await hit('[data-send="' + answer + '"]');
          await has(".postfeedback", "Choose the slip");
          await hit('[data-slip="0"]');
          await hit('[data-send="' + answer + '"]');
          assert.ok(
            (await p.locator(".postfeedback").textContent()).length > 25,
          );
          assert.equal(
            await p.locator(".postmarks-count").textContent(),
            count + "/8 postmarks",
          );
          await hit('[data-slip="1"]');
          await hit('[data-send="' + (1 - answer) + '"]');
          await has(".postfeedback", "Read your selected slip");
          if (stage === "theatre" && day === 0) {
            await p.reload();
            await has(".postreceipt", "DECLINED");
            assert.equal(
              await p.locator(".postslip[aria-pressed=true]").textContent(),
              "Look up T-7 in the ledger",
            );
          }
          if (stage === "vault") {
            const c =
              native[day === 0 ? "shelf-skip-arrival" : "shelf-keep-sequence"];
            const erased = c.receipts.shelves.results.find(
              (x) => x.id === "erased",
            );
            await has(".postreceipt", c.revision.slice(0, 10));
            await has(
              ".postreceipt",
              "observed " + JSON.stringify(erased.actual),
            );
          }
          await hit('[data-send="' + answer + '"]');
          await has(".postfeedback", "Postmark earned");
          await has(".postmarks-count", ++count + "/8");
          if (stage === "orchard")
            await has(".postfeedback", "tick " + (day === 0 ? "5." : "8."));
          if (record) await p.waitForTimeout(1400);
          if (stage === "vault" && day === 1)
            await snap("evidence", ".postfeedback");
          assert.ok(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          await hit('[data-send="' + answer + '"]');
          await has(".postmarks-count", count + "/8");
        }
        assert.equal(await p.locator(".postread a[target=_blank]").count(), 2);
        const unit = await p.locator(".postread a.subcta").getAttribute("href");
        await hit(".postread a.subcta");
        await p.locator("details.unit[open]").waitFor();
        assert.equal(new URL(p.url()).hash, unit);
        await go("school.html#postcards/" + stage);
        await has(".postmarks-count", count + "/8");
      }
      await go("school.html#tier/3");
      await hit('a[href="#postcards/vault"]');
      await has(".postmarks-count", "8/8");
      await has(".postmarks-count", "Town Courier");
      await other.locator('[data-slip="1"]').click();
      await other.locator('[data-send="0"]').click();
      await other.close();
      await p.reload();
      await has(".postmarks-count", "8/8");
      await hit('.postread a[href="moonvault.html#door"]');
      await has("h1", "Moonseal Memory Vault");
      await go("school.html#path");
      await has(".course-count", "0/4 capstone rewards");
      await go("field-note-61.html");
      await hit('town-flow [data-step="2"]');
      await has(".flow-detail", "eight");
      assert.deepEqual(errors, []);
      const movie = p.video();
      await ctx.close();
      if (record)
        execFileSync("ffmpeg", [
          "-v",
          "error",
          "-y",
          "-i",
          await movie.path(),
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "postcards.mp4"),
        ]);
      const message =
        "PASS " +
        (phone ? "Touch" : "Desktop") +
        " opened at the town gate, compared eight changing cases, rejected unsupported and incorrect replies, restored evidence on reload, verified both real Git receipts, retained eight unique postmarks and kept all four capstone rewards separate. Unit and project doors and the field letter opened.";
      console.log(message);
      notes.push(message);
    }
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, "postcards-verification.txt"),
        notes.join("\n") + "\n",
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
