const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pawprint-proof-"));
const area = [
  ["ferry", "Find the ferry", ["move", "close"], [false, true]],
  ["ticket", "Recover the parcel", ["lost", "second"], [true, false]],
  ["scouts", "Join the two scouts", ["reverse", "echo"], [false, true]],
  [
    "memory",
    "Guard the tea ledger",
    ["outsider", "amend", "erase"],
    [true, false],
  ],
];
async function filmFerry(browser) {
  const size = { width: 1100, height: 760 };
  const ctx = await browser.newContext({
    viewport: size,
    recordVideo: { dir: tmp, size },
  });
  const p = await ctx.newPage();
  const act = (a) => p.locator('[data-a="' + a + '"]').click();
  async function frame(selector, text, ms = 3400) {
    await p
      .locator(selector)
      .first()
      .evaluate((el) => el.scrollIntoView({ block: "start" }));
    await p.evaluate((line) => {
      let caption = document.querySelector("#demo-caption");
      if (!caption) {
        caption = document.createElement("div");
        caption.id = "demo-caption";
        caption.style.cssText =
          "position:fixed;z-index:10000;left:4%;right:4%;bottom:12px;padding:12px 22px;border-radius:10px;background:#1d3439f5;color:#fff8e7;border:1px solid #f8d272;font:600 20px/1.3 system-ui;text-align:center;pointer-events:none";
      }
      (document.querySelector("dialog[open]") || document.body).append(caption);
      caption.textContent = line;
    }, text);
    await p.waitForTimeout(ms);
  }
  await p.goto(new URL("walk.html", base).href);
  await frame(
    "#learn-title",
    "Koko has a real job for an agent. Where should she board the ferry?",
  );
  await p.locator("#passport").click();
  await frame(
    "#guild-passport",
    "Open your passport. Each bridge asks you to solve a new kind of agent problem.",
  );
  await p.locator("#guild-passport a").first().click();
  await frame(
    ".cover",
    "First commission • Can the helper respond to a changed world?",
  );
  await frame(
    "#commission",
    "The model proposes a lookup. The harness runs the board tool and returns its observation.",
  );
  await p.selectOption("#probe", "move");
  await p.selectOption("#agent", "2");
  await act("bell");
  await frame(
    ".panel label",
    "The board moved to Willow. Yesterday Fox still announced Plum.",
  );
  await p.selectOption("#agent", "0");
  await act("bell");
  await frame(
    ".panel label",
    "Same job, different helper. The board reader saw Willow and announced Willow.",
  );
  await act("pin");
  await p.selectOption("#probe", "close");
  await act("pin");
  await p.selectOption("#judge", "message");
  await act("race");
  await frame(
    "#score",
    "A “job complete” note lets both faulty helpers through.",
  );
  await p.selectOption("#judge", "effect");
  await act("race");
  await frame(
    "#score",
    "Listen to the passenger announcement. This rule catches two faults and admits two valid approaches.",
  );
  await act("freeze");
  await act("inspect-outcome");
  await frame(
    "#gate",
    "A fresh shift • Today’s board says Maple. The visitor sent the passenger to Cedar.",
  );
  await act("refuse");
  await act("visitor-next");
  await act("inspect-outcome");
  await act("accept");
  await act("visitor-next");
  await frame(
    "#desk .prize",
    "Two new shifts judged. The ferry stamp records what you tested.",
  );
  await p.goto(new URL("walk.html", base).href);
  await p.locator("#passport").click();
  await frame(
    "#guild-passport",
    "Next bridge • Recover a parcel that reached the shelf just before its receipt disappeared.",
    3800,
  );
  const video = p.video();
  await ctx.close();
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-i",
    await video.path(),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    path.join(__dirname, "guild.mp4"),
  ]);
  fs.copyFileSync(
    await video.path(),
    path.join(__dirname, "../dist/assets/guild-tutorial.webm"),
  );
  fs.copyFileSync(
    path.join(__dirname, "guild.mp4"),
    path.join(__dirname, "../dist/assets/guild-tutorial.mp4"),
  );
  console.log(
    "PASS recorded an annotated ferry playthrough from Bakery Lane to the earned passport stamp.",
  );
}

(async () => {
  const browser = await chromium.launch();
  try {
    if (process.argv.includes("--demo")) {
      await filmFerry(browser);
      return;
    }
    for (const phone of [false, true]) {
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1152, height: 795 },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage(),
        errors = [];
      page.setDefaultTimeout(14000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = async (f) => page.goto(new URL(f, base).href);
      const click = async (sel) =>
        phone
          ? page.locator(sel).first().tap()
          : page.locator(sel).first().click();
      const act = async (a) => click('[data-a="' + a + '"]');
      const see = async (sel, part) =>
        page.locator(sel).filter({ hasText: part }).first().waitFor();
      const snap = async (name, sel) => {
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          ),
          false,
          "overflow at " + name,
        );
        if (live) return;
        await page
          .locator(sel)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await page.screenshot({
          path: path.join(
            __dirname,
            "guild-" + (phone ? "phone-" : "") + name + ".png",
          ),
        });
      };
      await go("");
      await see("#learn-title", "What is an AI agent?");
      await click("#passport");
      await see("#guild-passport", "Find the ferry");
      assert.equal(await page.locator("#guild-passport a").count(), 4);
      assert.equal(
        await page
          .locator("#guild-passport a")
          .filter({ hasText: "Open commission" })
          .count(),
        4,
      );
      await click("#guild-passport a");
      await see("#commission", "Find the ferry");
      assert.equal(new URL(page.url()).hash, "#ferry");
      await snap("counter", ".cover");
      await click(".tutorial summary");
      const length = await page
        .locator(".tutorial video")
        .evaluate(async (v) => {
          if (v.readyState < 1) {
            const ready = new Promise((resolve, reject) => {
              v.addEventListener("loadedmetadata", resolve, { once: true });
              v.addEventListener(
                "error",
                () =>
                  reject(
                    new Error(v.error?.message || "Tutorial playback failed."),
                  ),
                { once: true },
              );
            });
            v.load();
            await ready;
          }
          await v.play();
          v.pause();
          return v.duration;
        });
      assert.ok(length > 32 && length < 55);
      await click(".tutorial summary");
      const school = await ctx.newPage();
      await school.goto(new URL("school.html#roadmap", base).href);
      for (const [n, [id, title]] of area.entries()) {
        const chapter = school.locator("#roadmap details").nth(n);
        await chapter.locator("summary").click();
        const assignment = chapter.locator('a[href="guild.html#' + id + '"]');
        assert.ok(await assignment.isVisible());
        assert.ok((await assignment.innerText()).includes(title));
      }
      await school.close();
      const sources = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/guild-receipts.json"),
          "utf8",
        ),
      );
      for (const [id, title, probes, visitors] of area) {
        if (id !== "ferry") await click('#map a[href="#' + id + '"]');
        await see("#commission", title);
        await see("#desk .goal", "Why it matters");
        assert.ok((await page.locator("#desk .flow li").count()) >= 4);
        assert.match(await page.locator(".sample").innerText(), /.{40}/);
        await act("race");
        await see("#score h3", "0 /");
        assert.equal(await page.locator('[data-a="freeze"]').count(), 0);
        await page.selectOption("#probe", "paint");
        await act("pin");
        await click('[data-a="remove-paint"]');
        for (const probe of probes) {
          await page.selectOption("#probe", probe);
          if (probe === probes[0]) {
            await page.selectOption("#agent", "2");
            await act("bell");
            await see(".receipt", "Observed");
            assert.ok((await page.locator(".trace li").count()) > 1);
          }
          await act("pin");
        }
        await page.selectOption("#judge", "steps");
        await act("race");
        await see("#score h3", "healthy couriers stopped");
        assert.equal(await page.locator('[data-a="freeze"]').count(), 0);
        await page.selectOption("#judge", "effect");
        await act("race");
        await see(
          "#score h3",
          probes.length + " / " + probes.length + " faults caught · 0 healthy",
        );
        if (id === "ferry") await snap("runners", "#score");
        await act("runner-2");
        await see(".receipt", "Job requires");
        await act("freeze");
        await see("#gate", "A visitor");
        for (const [n, pass] of visitors.entries()) {
          const right = pass ? "accept" : "refuse",
            wrong = pass ? "refuse" : "accept";
          await act(right);
          await see("#message", "Open an observation");
          await act("inspect-note");
          await act(right);
          await see("#message", "Every helper");
          assert.equal(
            await page.locator('[data-a="visitor-next"]').count(),
            0,
          );
          await act(n === 0 ? "inspect-steps" : "inspect-outcome");
          await act(wrong);
          await see("#message", "Check the requested");
          assert.equal(
            await page.locator('[data-a="visitor-next"]').count(),
            0,
          );
          await act(right);
          await see(".prize", "Recorded result");
          if (n === 0 && id === "ferry") await snap("visitor", "#gate");
          if (n === 1) {
            await page.reload();
            await see(".prize", "Recorded result");
          }
          await act("visitor-next");
        }
        await see("#desk .prize", "Passport stamped");
        await page.reload();
        await see("#desk .prize", "Passport stamped");
      }
      await see("#album-summary", "4 of 4 guild stamps");
      assert.equal(await page.locator("#album .stamped").count(), 4);
      const exportPromise = page.waitForEvent("download");
      await click("#export");
      const exported = await exportPromise;
      assert.equal(exported.suggestedFilename(), "miko-bridge-field-notes.md");
      const notes = fs.readFileSync(await exported.path(), "utf8");
      for (const [id, title] of area) {
        assert.ok(notes.includes(title));
        assert.ok(notes.includes("guild.html#" + id));
      }
      assert.equal(
        (notes.match(/Evidence opened: tool trace/g) || []).length,
        4,
      );
      assert.equal(
        (notes.match(/Evidence opened: receiver result/g) || []).length,
        4,
      );
      if (!phone) {
        await act("sdk");
        await page.locator("#native").waitFor();
        for (const [i, row] of sources.rows.entries()) {
          await page.selectOption("#native", String(i));
          const panel = await page.locator("#sdk-ledger").innerText();
          assert.ok(
            panel.includes(
              "East " +
                (row.receipt.East || 0) +
                " · West " +
                (row.receipt.West || 0),
            ),
          );
          for (const [criterion, n] of Object.entries(row.scores))
            assert.ok(panel.includes(criterion + " · " + n));
        }
        await snap("ledger", "#sdk-ledger");
        for (const filename of ["guild_receipts.py", "guild-receipts.json"]) {
          const downloadPromise = page.waitForEvent("download");
          await click('a[download][href="examples/' + filename + '"]');
          const d = await downloadPromise;
          assert.deepEqual(
            fs.readFileSync(await d.path()),
            fs.readFileSync(path.join(__dirname, "../dist/examples", filename)),
          );
        }
      }
      await go("walk.html");
      await click("#passport");
      await see("#guild-passport", "Stamp earned");
      assert.equal(
        await page
          .locator("#guild-passport a")
          .filter({ hasText: "Stamp earned" })
          .count(),
        4,
      );
      await see("#atlas-results", "4 earned stamps");
      await snap("passport", "#guild-passport");
      await click("#guild-passport a");
      await see("#desk .prize", "Passport stamped");
      await act("again");
      await see("#desk", "Walk the trial route");
      await see("#album-summary", "4 of 4");
      await page.reload();
      await see("#desk", "Walk the trial route");
      const bridges = [
        "index.html#play/q14",
        "index.html#play/q18",
        "mill.html#ferry",
      ];
      for (const [n, original] of bridges.entries()) {
        await go("walk.html#at/" + encodeURIComponent(original));
        const old = new URL(
          await page.locator("#door-enter").getAttribute("href"),
          base,
        );
        assert.equal(old.pathname.split("/").at(-1) + old.hash, original);
        await click("#guild-crossing");
        await see("#commission", area[n][1]);
        await page.getByRole("link", { name: "Back to my street" }).click();
        assert.equal(
          new URL(page.url()).hash,
          "#at/" + encodeURIComponent(original),
        );
      }
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop") +
          " · first visit, four commissions and passport entries, three bridge return trips, all eight transfer decisions, weak and strong evidence, saved shifts and Markdown export." +
          (phone ? "" : " Six native grades and both exact downloads checked."),
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
