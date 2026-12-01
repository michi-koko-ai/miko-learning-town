const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1130, height: 760 };
      const film = !phone && !live;
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-umbrella-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      p.setDefaultTimeout(12000);
      const click = async (s) =>
        phone ? p.locator(s).first().tap() : p.locator(s).first().click();
      const see = async (s, t) =>
        p.locator(s).filter({ hasText: t }).first().waitFor();
      const move = (k) => click('[data-move="' + k + '"]');
      const linger = async (sel, text) => {
        if (!film) return;
        await p
          .locator(sel)
          .evaluate((e) => e.scrollIntoView({ block: "center" }));
        await p.evaluate((text) => {
          const caption = document.createElement("p");
          caption.id = "film-caption";
          caption.style.cssText =
            "position:fixed;bottom:12px;left:5%;right:5%;padding:10px 16px;margin:0;background:#173e45f3;color:#fff9e9;border:1px solid #efce8d;border-radius:8px;font:600 19px/1.4 system-ui;text-align:center;z-index:1000;pointer-events:none";
          caption.textContent = text;
          document.body.append(caption);
        }, text);
        await p.waitForTimeout(2700);
        await p.locator("#film-caption").evaluate((e) => e.remove());
      };
      const snap = async (name, sel, delay = 950) => {
        await p.locator(sel).scrollIntoViewIfNeeded();
        if (!live) {
          await p.screenshot({
            path: path.join(
              __dirname,
              "umbrella-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
          if (film) await p.waitForTimeout(delay);
        }
      };
      await p.goto(base);
      await see(".welcome-copy", "a harness checks it");
      await linger(
        "#delivery-start",
        "Start on Bakery Lane. Build a helper for one changing delivery address.",
      );
      await click("#delivery-start");
      for (const a of ["model", "tool", "approve", "save", "resume", "bridge"])
        await move(a);
      await see("#lesson", "What if the register has no answer?");
      await linger(
        ".reward",
        "The register gave Michi today’s address. What if the answer belongs to the guest?",
      );
      await click('#lesson a[href="umbrella.html#stand"]');
      await see("h1", "Umbrella Stand");
      await see(".hero", "When should an agent ask");
      assert.ok(
        await p
          .locator(".hero img")
          .evaluate(async (img) => {
            await img.decode();
            return img.naturalWidth > 500;
          }),
      );
      await snap("awning", ".hero", 1600);
      await click(".hero .go");
      await see("#slip", "Learning goal");
      await move("read");
      await see("#slip", "2 of 4 guest cards");
      await see(".current-step", "Harness → stock tool");
      await move("maple");
      await see("#live", "requires Moonfold");
      await linger(
        ".rack",
        "Mugi already named the narrow gate. Both remaining guest cards fit Moonfold.",
      );
      await move("moon");
      await see("#slip", "receipt UM-11");
      await click('#slip [data-guest="1"]');
      await move("read");
      await move("maple");
      await see("#live", "guess");
      await move("charm");
      await move("listen");
      await see("#slip", "2 of 4 guest cards");
      await see("#slip", "two different loans");
      await snap("cards", ".cards", 1600);
      await linger(
        ".cards",
        "A fish charm rules out two cards. Each outing still has one card left.",
      );
      await move("route");
      await see("#slip", "Letter in flight");
      await linger(
        ".waiting",
        "The runtime has saved the question on UM-12. Reopen the page while Koko is away.",
      );
      await p.reload();
      await see("#slip", "Letter in flight");
      await move("listen");
      await see("#slip", "1 of 4 guest cards");
      await see(".current-step", "Observation → model");
      await linger(
        ".cards",
        "Koko answers two-cat picnic. Now the wide umbrella fits the evidence.",
      );
      await move("maple");
      await see("#slip", "receipt UM-12");
      await click('#slip [data-guest="2"]');
      await move("read");
      await move("route");
      await move("listen");
      await see("#slip", "Outing undecided");
      await linger(
        ".cards",
        "Ame’s outing is undecided. Asking produced an honest answer and the loan can wait.",
      );
      await move("hold");
      await see("#slip", "no loan receipt");
      await click('#slip a[href="#policy"]');
      await click("#rules button");
      await see("#results", "4 wrong loans");
      await p.selectOption("[name=mixed]", "route");
      await p.selectOption("[name=fallback]", "hold");
      await click("#rules button");
      await see("#results", "24 bells");
      await see("#results", "charm earned");
      await click("#results summary");
      assert.equal(await p.locator("#results tbody tr").count(), 10);
      await snap("festival", "#results", 1500);
      await linger(
        "#results .prize",
        "At the festival, six extra loans earn 24 bells. Asking eight questions costs eight bells.",
      );
      await click("[data-shift=fog]");
      await click("#rules button");
      await see("#results", "4 bells");
      await p.selectOption("[name=mixed]", "hold");
      await click("#rules button");
      await see("#results", "Fog ferry charm earned");
      await see("#stamps", "5 / 5");
      await snap("fog", "#policy");
      await linger(
        "#results .prize",
        "At the fog ferry only one guest could answer. Parking the blank tickets wins this shift.",
      );
      await p.reload();
      await see("#stamps", "5 / 5");
      await see("#slip", "Rain-check stamp");
      assert.equal(await p.locator(".flow li").count(), 5);
      await click("#lesson details:first-of-type summary");
      await see("#lesson a", "Module 3");
      const downloaded = p.waitForEvent("download");
      await click("a[download]");
      const f = await (await downloaded).path();
      assert.deepEqual(
        JSON.parse(execFileSync("python3", [f], { encoding: "utf8" })),
        JSON.parse(
          await (
            await p.request.get(new URL("umbrella-receipts.json", base).href)
          ).text(),
        ),
      );
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
      await click('a[href="field-note-88.html"]');
      await see("main", "six of eight");
      assert.ok(await p.locator('a[href*="research.google"]').count());
      await p.goto(new URL("walk.html#at/umbrella.html%23stand", base).href);
      await see("#street-name", "Bakery Lane");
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
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "umbrella.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop") +
          " · town → completed bakery → stand, 3 guests, wrong moves, stored question after reload, 2 crowd policies, 5 earned stamps, downloadable SQLite run, research letter and street return",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
