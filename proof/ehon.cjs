const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const target = new URL("ehon.html", base).href;
const output = process.env.EHON_PROOF;
const questions = [
  ["first", "tea", 5, "Pier 2"],
  ["moon", "moon-night", 2, "Gate 4"],
  ["bloom", "bloom-night", 4, "19:10"],
  ["archive", "moon-night-old", 5, "Gate 4"],
  ["absent", "moon-night", null, "Heron has no entry on this sheet"],
];
(async () => {
  const browser = await chromium.launch();
  try {
    if (output) fs.mkdirSync(output, { recursive: true });
    for (const width of [1120, 375]) {
      const viewport = { width, height: width === 375 ? 812 : 800 };
      const context = await browser.newContext({
        viewport,
        recordVideo:
          output && width === 1120
            ? { dir: output, size: viewport }
            : undefined,
      });
      const p = await context.newPage();
      const errors = [];
      p.on("pageerror", (error) => errors.push(error.message));
      p.on("response", (res) => {
        if (
          res.url().startsWith(new URL(target).origin + "/") &&
          res.status() >= 400
        )
          errors.push(res.url() + " " + res.status());
      });
      const see = async (sel, words) => {
        await p.locator(sel).filter({ hasText: words }).first().waitFor();
      };
      const click = (sel) => p.locator(sel).click();
      const cell = (n) => click("#cells [data-cell='" + n + "']");
      const cover = (id) => click("[data-page='" + id + "']");
      const image = async (name) => {
        if (!output) return;
        await p.screenshot({
          path: path.join(output, "ehon-" + width + "-" + name + ".jpg"),
          quality: 80,
        });
        if (width === 1120) await p.waitForTimeout(1900);
      };
      await p.goto(base);
      await see("#learn-title", "What is an AI agent");
      await p.locator(".arrival-order-card summary").click();
      await p.locator("label[for=today-three]").click();
      await see(".three-out", "Ask Koko");
      assert.ok(await p.locator(".two-out").isHidden());
      await image("bakery");
      await p.locator("label[for=today-two]").click();
      await see(".two-out", "Koko can buy one");
      await p.locator(".arrival-order-card summary").click();
      await p.locator("#first-walk-start").click();
      await p.locator('a[href="ehon.html#desk"]').click();
      await p.locator("h1").scrollIntoViewIfNeeded();
      await see("h1", "Ehon Picture Library");
      await p.locator(".hero img").evaluate((i) => i.decode());
      await image("opening");
      await p.locator(".hero a").click();
      for (const [id, page, chosen, answer] of questions) {
        await p.locator("#ask").selectOption(id);
        await click("#search");
        assert.equal(await p.locator("#ranks button").count(), 5);
        if (id === "moon") {
          await cover("moon-night-old");
          await cell(2);
          await click("#stamp");
          await see("#feedback", "edition date");
          await image("old-slip");
        }
        if (output && width === 1120 && id === "moon") await p.waitForTimeout(1500);
        await cover(page);
        await p.locator("#scan").evaluate((i) => i.decode());
        const hit = await p.locator("#cells button").first().boundingBox();
        assert.ok(hit.width > 24 && hit.height > 14);
        if (id === "first") {
          await click("#stamp");
          await see("#feedback", "Tap a square");
          await cell(2);
          await click("#stamp");
          await see("#feedback", "Jasmine row");
          await cell(4);
          await click("#stamp");
          await see("#feedback", "Pier column");
          await p.locator("#large summary").click();
          await click("#large-cells [data-cell='5']");
          await p.locator("#large summary").click();
        }
        if (chosen !== null) {
          await cell(chosen);
          if (output && width === 1120 && (id === "moon" || id === "first")) await p.waitForTimeout(1600);
          await click("#stamp");
        } else {
          await click("#missing");
          await see("#feedback", "all 3 names");
          await cell(2);
          await click("#stamp");
          await see("#feedback", "belongs to Fox");
          for (const n of [0, 3, 6]) await cell(n);
          await click("#missing");
        }
        await see("#receipt-text", answer);
        if (id === "moon") await image("citation");
        if (id === "absent") await image("unlisted");
      }
      await see("#collection", "Keeper of the Picture Library");
      await p.reload();
      await see("#collection", "5 of 5");
      assert.equal(
        await p.evaluate(() => localStorage.getItem("miko-ehon-complete-v1")),
        "true",
      );
      await p.locator("#ask").selectOption("absent");
      await see("#receipt-text", "Fox, Crane, Koi");
      await click("[data-clue='0'][data-side='1']");
      await click("[data-clue='1'][data-side='0']");
      await see("#math-feedback", "0.3");
      await click("[data-clue='0'][data-side='0']");
      await click("[data-clue='1'][data-side='1']");
      await see("#math-feedback", "1.7");
      await click("#measured summary");
      await p.locator("#numbers-ask").selectOption("bloom");
      await see("#measurement", "ranked 1 of 5");
      await p.locator("#rule").selectOption("pooled");
      await see("#measurement", "ranked 4 of 5");
      await image("scores");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.deepEqual(errors, []);
      const video = p.video();
      await context.close();
      if (video && output) {
        await video.saveAs(path.join(output, "ehon.webm"));
        await video.delete();
      }
      console.log(
        "PASS",
        width,
        "five citations, edition/row/column errors, absence check, durable seals, MaxSim and pooling.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
