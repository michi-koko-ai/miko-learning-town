const { chromium } = require("playwright");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live"),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bento-qa-"));
(async () => {
  const browser = await chromium.launch();
  const lines = [];
  try {
    for (const phone of [false, true]) {
      const film = !live && !phone;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1220, height: 830 },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1000, height: 680 } } }
          : {}),
      });
      const page = await ctx.newPage();
      const fail = [];
      page.on("pageerror", (e) => fail.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400 && r.url().startsWith(base))
          fail.push(r.status() + " " + r.url());
      });
      page.setDefaultTimeout(8500);
      const click = async (s) => {
        const b = typeof s === "string" ? page.locator(s).first() : s;
        if (phone) await b.tap();
        else await b.click();
      };
      const has = async (s, t) =>
        page.locator(s).filter({ hasText: t }).first().waitFor();
      const go = async (u) => page.goto(new URL(u, base).href);
      const shot = async (name, selector) => {
        if (live) return;
        await page
          .locator(selector)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: "start" }));
        await page.screenshot({
          path: path.join(
            __dirname,
            "bentobook-" + (phone ? "phone-" : "") + name + ".png",
          ),
        });
        if (film) await page.waitForTimeout(3200);
      };
      await go("");
      await page.locator("#delivery-start").waitFor();
      await click(".town-syllabus summary");
      await click('.town-syllabus a[href*="bentobook"]');
      await has("h1", "Bento Recipe Workshop");
      assert.equal(
        await page
          .locator("main img")
          .first()
          .evaluate(async (el) => {
            await el.decode();
            return el.naturalWidth > 300;
          }),
        true,
      );
      await shot("workshop", ".cover");
      await click(".cover a");
      await has("#goal", "model");
      assert.ok(await page.locator("#chapters button").nth(1).isDisabled());
      const good = [
        "register",
        "revision",
        phone ? "reference" : "envelope",
        "order",
      ];
      const evidence = [
        ["Register returns", "Leave the parcel"],
        ["Reopened B23", "Reopened C41"],
        ["Accepted responsibility", "Accepted responsibility"],
        ["Returned existing receipt P1", "Returned existing receipt P2"],
      ];
      const choose = async (id) => click('input[value="' + id + '"]');
      const ring = async () => {
        if (!phone) {
          await page.locator("#run").focus();
          await page.keyboard.press("Enter");
        } else await click("#run");
      };
      const certify = async (l, b) => {
        await click(
          page.locator("#evidence button").filter({ hasText: evidence[l][b] }),
        );
        await has("#message", b ? "charm earned" : "First bell stamped");
      };
      for (let l = 0; l < 4; l++) {
        await ring();
        await has("#result", "recipe needs a change");
        if (film) await page.waitForTimeout(2400);
        if (l === 1) {
          await choose("arrival");
          await ring();
          await has("#trail", "another order");
        }
        if (l === 3) {
          await choose("contents");
          await ring();
          await certify(l, 0);
          await click("#advance");
          await ring();
          await has("#result", "recipe needs a change");
          await has("#trail", "conflicting parcel");
        }
        await choose(good[l]);
        await ring();
        await has("#result", "Order fulfilled");
        await click(".board-controls button:last-child");
        await has(".parcel-board p", "2/");
        if (film) await page.waitForTimeout(1500);
        await click(".board-controls button:first-child");
        await click(
          page
            .locator("#evidence button")
            .filter({ hasText: "Propose read_order" }),
        );
        await has("#message", "before the outcome");
        if (l === 1) await shot("resume", ".log");
        await certify(l, 0);
        if (l === 0) {
          await page.reload();
          await has("#job", "closed counter");
        } else await click("#advance");
        await ring();
        await has("#result", "Order fulfilled");
        await certify(l, 1);
        if (l === 1) {
          await page.reload();
          await has("#message", "charm earned");
        }
        if (l === 2) {
          await shot("handoff", "#trail");
        }
        await click("#advance");
      }
      await has("#message", "8/8 orders");
      await shot("charms", "#evidence");
      const dl = page.waitForEvent("download");
      await click("#download");
      const file = await dl;
      assert.equal(file.suggestedFilename(), "my-bento-agent.mjs");
      const dst = path.join(tmp, phone ? "phone.mjs" : "desktop.mjs");
      await file.saveAs(dst);
      const rows = execFileSync(process.execPath, [dst], { encoding: "utf8" })
        .trim()
        .split("\n")
        .map(JSON.parse);
      assert.equal(rows.length, 8);
      assert.ok(rows.every((r) => r.passed));
      assert.equal(rows[4].reads, phone ? 2 : 1);
      const inBrowser = await page.evaluate(async () => {
        const m = await import("./examples/bento_agent.mjs");
        const s = JSON.parse(localStorage.getItem("miko-bento-workshop-v1"));
        return m.bells.flatMap((pair, i) =>
          pair.map((job, b) => ({
            chapter: i + 1,
            job: job.name,
            ...m.runAgent(s.parts, i, b),
          })),
        );
      });
      assert.deepEqual(rows, inBrowser);
      await page.reload();
      await has("#stamps", "4 / 4");
      await click("#chapters button:first-child");
      await choose("poster");
      await ring();
      await has("#result", "recipe needs a change");
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await go("walk.html#at/bentobook.html%23workshop");
      await has("#door-name", "Bento Recipe Workshop");
      await has("#door-place", "Stamp earned");
      await click("#door-enter");
      await has("h1", "Bento Recipe Workshop");
      await go("school.html#unit/route-08");
      await click('#unit-route-08 a[href*="bentobook"]');
      await has(".brief-nav", "Multi-agent orchestration");
      await click("#course-entry button");
      await has("#chapter", "Cross Koko");
      await click(".brief-nav a");
      await page.locator("#unit-route-08[open]").waitFor();
      await go("field-note-81.html");
      await click('town-flow [data-step="4"]');
      await has(".flow-detail", "deliver/F32");
      assert.deepEqual(fail, []);
      const movie = film && page.video();
      await ctx.close();
      if (movie)
        execFileSync("ffmpeg", [
          "-loglevel",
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
          path.join(__dirname, "bentobook.mp4"),
        ]);
      lines.push(
        "PASS " +
          (phone
            ? "Phone touch with a versioned reference"
            : "Desktop keyboard and pointer with a full envelope") +
          ": wrong choices and corrective feedback, all eight orders, receipt evidence, four charms, refreshed saves, eight browser/Node trace matches, street stamp, course return and field-letter diagram.",
      );
      console.log(lines.at(-1));
    }
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, "bentobook-verification.txt"),
        lines.join("\n") + "\n",
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
