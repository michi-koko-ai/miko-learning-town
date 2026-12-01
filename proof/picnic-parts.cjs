const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const parts = [
  ["model", "goal", "no proposed move"],
  ["harness", "proposal", "nobody checks or dispatches"],
  ["tool", "missing", "no reader"],
  ["checkpoint", "lost", "no saved clue"],
];
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1100, height: 820 };
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-picnic-parts-"));
      const film = !live && !phone;
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      });
      const page = await ctx.newPage(),
        errors = [];
      page.setDefaultTimeout(15000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => page.goto(new URL(s, base).href);
      const press = async (selector) => {
        const target = page.locator(selector);
        if (phone) await target.tap();
        else {
          await target.focus();
          await page.keyboard.press("Enter");
        }
      };
      const see = (sel, s) =>
        page.locator(sel).filter({ hasText: s }).first().waitFor();
      const snap = async (name, sel) => {
        const el = page.locator(sel).first();
        await el.evaluate((e) => e.scrollIntoView({ block: "center" }));
        if (!live)
          await page.screenshot({
            path: path.join(
              __dirname,
              "picnic-parts-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 84,
          });
        if (film) {
          const captions = {
            street:
              "Koko’s lunchbox moved. Follow one search from an old shelf label to a fresh receipt.",
            kit: "Unplug one component. Predict which evidence will reach the new worker.",
            proposal:
              "Without the harness, the model can propose a call. Nobody dispatches it.",
            shift:
              "Michi saw Bookshop. The new worker loses that clue when the checkpoint is unplugged.",
            restored:
              "Restore the checkpoint. Koko follows the saved slip and the keeper returns her box.",
            commission:
              "Choose a helper for a new problem. A fixed recipe handles the same known steps every morning.",
            bell: "Four repairs and three commissions earn Koko’s mechanic bell.",
          };
          await page.evaluate((line) => {
            const note = document.createElement("aside");
            note.id = "demo-subtitle";
            note.textContent = line;
            note.style.cssText =
              "position:fixed;bottom:6px;left:4%;width:92%;padding:10px 14px;background:#234737;color:#fff9e8;border:1px solid #d4be89;border-radius:8px;text-align:center;font:600 17px/1.3 system-ui;z-index:10000;pointer-events:none;box-sizing:border-box";
            (document.querySelector("dialog[open]") || document.body).append(
              note,
            );
          }, captions[name]);
          await page.waitForTimeout(3200);
          await page.locator("#demo-subtitle").evaluate((n) => n.remove());
        }
      };
      await go("");
      await see("#learn-title", "What is an AI agent?");
      await see(".welcome-copy", "Yesterday’s shelf label");
      await snap("street", "#learn-title");
      await press("#find-components");
      for (const [id, clue] of [
        ["model", "plum lunchbox"],
        ["harness", "her own ticket"],
        ["tool", "Bookshop"],
        ["runtime", "PIC-1"],
      ]) {
        await press('[data-role-demo="' + id + '"]');
        await see("#demo-receipt", clue);
      }
      await press('a.bench-link[href*="lab=parts"]');
      await page.locator("#first-shift[open] .kit-tray[open]").waitFor();
      await see(".kit-content", "one register read");
      await snap("kit", ".kit-tray summary");
      for (const [i, [part, answer, last]] of parts.entries()) {
        await press('[data-kit-part="' + part + '"]');
        assert.equal(await page.locator(".kit-trace").count(), 0);
        await press(
          '[data-kit-guess="' + (answer === "goal" ? "lost" : "goal") + '"]',
        );
        await see(".kit-feedback", "Try another prediction");
        await see(".kit-trace li:last-child", last);
        assert.equal(
          await page.locator('.kit-route [data-lamp="stopped"]').count(),
          1,
        );
        assert.equal(await page.locator("[data-kit-repair]").count(), 0);
        if (i === 1) await snap("proposal", ".kit-trace");
        if (i === 3) await snap("shift", ".kit-trace");
        await press('[data-kit-guess="' + answer + '"]');
        await see(".kit-feedback", "found the break");
        await press("[data-kit-repair]");
        await see(".kit-feedback", "plum box to Koko at the Bookshop");
        assert.equal(
          await page.locator('.kit-route [data-lamp="reached"]').count(),
          6,
        );
        await see(".kit-stamps", "Parts repaired · " + (i + 1) + " / 4");
        if (i === 1) {
          await page.reload();
          await see(".kit-stamps", "Parts repaired · 2 / 4");
        }
        if (i === 3) await snap("restored", ".kit-trace");
      }
      for (const [i, [wrong, right]] of [
        ["workflow", "model"],
        ["agent", "workflow"],
        ["model", "agent"],
      ].entries()) {
        if (i === 1) await snap("commission", ".kit-commission");
        await press('[data-kit-job="' + wrong + '"]');
        assert.equal(
          (await page.locator(".kit-job-feedback").innerText()).length > 0,
          true,
        );
        await press('[data-kit-job="' + right + '"]');
        await see(".kit-stamps", "Commissions " + (i + 1) + " / 3");
      }
      await see(".kit-job-title", "mechanic bell");
      await snap("bell", ".kit-commission");
      const dialogWidth = await page
        .locator("#first-shift")
        .evaluate((e) => [e.scrollWidth, e.clientWidth]);
      assert.ok(
        dialogWidth[0] <= dialogWidth[1] + 1,
        JSON.stringify(dialogWidth),
      );
      await page.reload();
      await see(".kit-job-title", "mechanic bell");
      await press("#first-shift header button");
      await page.waitForURL(
        (url) =>
          !url.searchParams.has("lab") && !url.searchParams.has("lesson"),
      );
      await press("#bench-start");
      await see("#shift-title", "Give your agent a goal");
      assert.equal(await page.locator(".kit-tray[open]").count(), 0);
      const trace = await page.evaluate(async () => {
        const { runPartsTrial } = await import("./picnic-bench.mjs?v=105");
        return [0, 1, 2].map((day) =>
          ["model", "harness", "tool", "checkpoint", null].map((part) =>
            runPartsTrial(day, part),
          ),
        );
      });
      for (const shift of trace) {
        assert.deepEqual(
          shift.slice(0, 4).map((r) => r.end),
          parts.map((p) => p[1]),
        );
        assert.ok(shift.slice(0, 4).every((r) => r.receipt === null));
        assert.equal(shift[4].trace.length, 6);
      }
      assert.match(trace[0][4].receipt, /Bookshop/);
      assert.match(trace[1][4].receipt, /Ferry/);
      assert.equal(trace[2][4].end, "handoff");
      assert.match(trace[2][4].receipt, /Location still unknown/);
      await go("school.html#roadmap");
      await press("#roadmap details:first-of-type summary");
      await see("#roadmap", "predict what remains");
      await press('#roadmap a[href*="lab=parts"]');
      await see(".kit-job-title", "mechanic bell");
      await press('.kit-commission a[href="field-note-102.html"]');
      await see("h1", "Four parts and a lost lunchbox");
      assert.ok((await page.locator('a[href*="huggingface.co"]').count()) > 0);
      assert.ok((await page.locator('a[href*="stanford-cs329s"]').count()) > 0);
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
          path.join(__dirname, "picnic-parts.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px " +
          (phone ? "touch" : "keyboard") +
          " · canonical town, four component definitions, four failures and repairs, refresh, three transfer commissions, 15 shift configurations, roadmap and research letter",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
