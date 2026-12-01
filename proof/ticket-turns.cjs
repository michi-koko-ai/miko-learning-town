const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");

(async () => {
  const { startCase, move } = await import("../dist/picnic-bench.mjs");
  let run = ["match", "propose", "scope", "run", "save"].reduce(
    (s, action) => move(s, action).state,
    startCase(),
  );
  // A plausible keeper clue cannot manufacture a signed return for the wrong tag.
  run = {
    ...run,
    observation: {
      ...run.observation,
      keeper: "ferry",
      text: "The slip names the Ferry.",
    },
  };
  const checked = move(run, "ferry").state;
  assert.equal(checked.outcome, "handoff");
  assert.match(checked.receipt, /unknown/);
  assert.equal(move(checked, "close").state, checked);
  assert.equal(move(checked, "handoff").state.stage, 7);
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1100, height: 820 };
      const film = !live && !phone,
        temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-ticket-turns-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: temp, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      p.setDefaultTimeout(12000);
      const see = (sel, t) =>
        p.locator(sel).filter({ hasText: t }).first().waitFor();
      const press = async (sel) => {
        const el = p.locator(sel).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
      };
      const pick = (a) => press('[data-ticket="' + a + '"]');
      const snap = async (name, caption) => {
        if (live) return;
        await p.screenshot({
          path: path.join(
            __dirname,
            "ticket-turns-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 85,
        });
        if (!film) return;
        const label = p.locator("#ticket-score"),
          prev = await label.innerText();
        await label.evaluate((el, t) => {
          el.textContent = t;
        }, caption);
        await p.waitForTimeout(2000);
        await label.evaluate((el, t) => {
          el.textContent = t;
        }, prev);
      };
      await p.goto(base);
      await see("#learn-title", "What is an AI agent?");
      assert.ok(
        (await p.locator("#street-frame").boundingBox()).y + 80 < size.height,
      );
      await press("#ticket-launch");
      await see("#ticket-aim", "fresh clue");
      assert.ok(p.url().includes("lesson=tickets"));
      await snap("window", "A changed world calls for a fresh observation.");
      await pick("guess");
      await see("#ticket-feedback", "current register");
      await pick("inspect");
      await see("#ticket-slip", "readSlip(Koko)");
      await pick("draft");
      await see("#ticket-feedback", "no keeper");
      await snap(
        "proposal",
        "The scripted model proposed a tool call. The register is still closed.",
      );
      await pick("check");
      await see("#ticket-slip", "Bookshop");
      await pick("empty");
      await see("#ticket-feedback", "Save");
      await pick("save");
      await see("#ticket-slip", "Reopened case PIC-1");
      if (!live) {
        let closedRegister = 0;
        const shut = async (route) => {
          const response = await route.fetch(),
            src = await response.text();
          assert.ok(src.includes("function readSlip(day, guest) {"));
          closedRegister++;
          await route.fulfill({
            response,
            body: src.replace(
              "function readSlip(day, guest) {",
              "function readSlip(day, guest) { throw Error('Test fixture: register is closed.');",
            ),
          });
        };
        const isolated = await browser.newContext({
          storageState: await ctx.storageState(),
          viewport: size,
        });
        const resumed = await isolated.newPage();
        await resumed.route("**/picnic-bench.mjs*", shut);
        await resumed.goto(p.url());
        await resumed
          .locator("#ticket-slip")
          .filter({ hasText: "Bookshop" })
          .waitFor();
        await resumed.locator("[data-ticket=bookshop]").click();
        await resumed
          .locator("#ticket-slip")
          .filter({ hasText: "returned the plum box" })
          .waitFor();
        assert.ok(closedRegister > 0);
        await isolated.close();
      }
      await p.reload();
      await see("#ticket-slip", "Bookshop");
      await pick("ferry");
      await see("#ticket-feedback", "Bookshop");
      assert.equal(
        await p.locator("#ticket-cat").getAttribute("data-place"),
        "ferry",
      );
      await pick("bookshop");
      await see("#ticket-slip", "returned the plum box");
      await pick("handoff");
      await see("#ticket-feedback", "receipt");
      await pick("close");
      await snap(
        "bookshop",
        "The reopened case led Koko to the Bookshop and a matching receipt.",
      );
      await pick("another");
      await see("#ticket-slip", "Ferry");
      await pick("bookshop");
      await see("#ticket-feedback", "Ferry");
      await pick("ferry");
      await see("#ticket-slip", "returned the moon box");
      await pick("close");
      await pick("another");
      await see("#ticket-slip", "blank");
      await pick("bookshop");
      await see("#ticket-feedback", "blank");
      await snap(
        "blank",
        "The same tool now returns a blank keeper field. Guessing a shop adds no evidence.",
      );
      await pick("askBaker");
      await see("#ticket-slip", "Location still unknown");
      await pick("close");
      await see("#ticket-feedback", "no receipt");
      await pick("handoff");
      await see("#ticket-slip", "K7");
      await pick("delivered");
      await see("#ticket-feedback", "no delivery signature");
      await pick("trace");
      await see("#ticket-title", "stamp is yours");
      await snap(
        "stamp",
        "Transfer the rule to a parcel counter and earn Koko’s keeper stamp.",
      );
      assert.ok(
        await p
          .locator("#ticket-turns")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      await p.reload();
      await see("#ticket-title", "stamp is yours");
      await press('#ticket-sources a[href="field-note-105.html"]');
      await see("h1", "Three tickets, one agent");
      await p.locator('town-flow [data-step="3"]').click();
      await see(".flow-detail", "saved slip");
      const links = await p
        .locator("main a")
        .evaluateAll((els) => els.map((a) => a.href));
      for (const url of [
        "https://huggingface.co/learn/agents-course/en/unit1/what-are-agents",
        "https://arxiv.org/abs/2210.03629",
        "https://rdi.berkeley.edu/agentic-ai/f25",
      ])
        assert.ok(links.includes(url));
      await p.goto(new URL("school.html#roadmap", base).href);
      await press("#roadmap details:first-of-type summary");
      await press('#roadmap a[href="walk.html?lesson=tickets"]');
      await see("#ticket-title", "stamp is yours");
      await pick("replay");
      await see("#ticket-score", "0 / 3");
      await press("#ticket-turns form button");
      await p.locator("#ticket-turns").waitFor({ state: "hidden" });
      await p.waitForURL((url) => !url.searchParams.has("lesson"));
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
          path.join(__dirname, "ticket-turns.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        "px",
        phone ? "touch" : "keyboard",
        "first street, checked proposal, persisted clue, three decisions, incomplete case, transfer, stamp, replay, lecture links and curriculum return.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
