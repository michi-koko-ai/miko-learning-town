const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 },
        film = capture && width === 1120,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ensoku-"));
      const ctx = await browser.newContext({
        viewport,
        hasTouch: width < 500,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film ? { recordVideo: { dir: tmp, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.url() + " " + r.status());
      });
      const see = (sel, text) =>
        p.locator(sel).filter({ hasText: text }).first().waitFor();
      const hit = async (sel) => {
        const a = p.locator(sel);
        if (width < 500) await a.tap();
        else await a.press("Enter");
        if (film) await p.waitForTimeout(165);
      };
      const fit = async () =>
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "room must fit " + width,
        );
      const shot = async (name, sel) => {
        await p.locator(sel).scrollIntoViewIfNeeded();
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(__dirname, "ensoku-" + width + "-" + name + ".jpg"),
            quality: 84,
          });
        if (film) await p.waitForTimeout(900);
      };
      const visit = async (index) => {
        await hit("#signs button:nth-child(" + (index + 1) + ")");
      };
      const choose = async (index) => hit('[data-option="' + index + '"]');
      const check = async () => {
        await visit(3);
        await hit("#verify");
      };
      await p.goto(base);
      await see("#learn-title", "What is an AI agent");
      await hit("#first-agent-parts summary");
      for (const [id, phrase] of [
        ["taste", "already told"],
        ["limit", "two-coin limit"],
        ["fact", "missing fact"],
      ]) {
        await p.locator('label[for="clue-' + id + '"]').click();
        await see(".clue-reply:visible", phrase);
        assert.equal(await p.locator(".clue-reply:visible").count(), 1);
      }
      await shot("bakery", ".order-clues");
      await hit("#first-agent-parts summary");
      await p
        .getByText("More practice on Bakery Lane", { exact: true })
        .click();
      await p
        .getByRole("link", { name: "Walk to Ensoku Picnic Pass", exact: true })
        .click();
      await see("#door-name", "Ensoku Picnic Pass");
      await hit("#door-enter");
      await p.locator("#controls:enabled").waitFor();
      await see(".lesson-purpose", "guest’s budget and deadline");
      await p.locator(".hero img").evaluate((im) => im.decode());
      await fit();
      await shot("arrival", ".hero");
      assert.equal(await p.locator("#order option:disabled").count(), 2);
      await visit(3);
      await hit("#ask");
      await see("#reply", "still unread");
      await visit(0);
      await hit("#use");
      await choose(0);
      if (width >= 500) {
        await p.locator("#scene").focus();
        await p.keyboard.press("ArrowRight");
        await p.keyboard.press("e");
      } else {
        await hit("#east");
        await hit("#use");
      }
      await see("#position", "Lunch stall");
      await see("#f2", "returns 3 choices");
      await choose(0);
      await visit(2);
      await hit("#use");
      await choose(0);
      await check();
      await see("#reply", "earn more hearts");
      await hit("#ask");
      await see("#reply", "fit the current limits");
      await visit(0);
      await choose(2);
      await visit(1);
      await choose(2);
      await visit(2);
      await choose(1);
      await check();
      await see("#math", "over");
      await see("#reply", "gate closed");
      if (width === 375) {
        await visit(1);
        await choose(0);
      } else {
        await visit(0);
        await choose(0);
        await visit(1);
        await choose(1);
      }
      await visit(2);
      await shot("platform", "#scene");
      await check();
      await see("#charms", "1 / 3");
      await see("#reply", "2 tickets earn");
      await shot("ticket", "#math");
      await hit("#next");
      await see("#limits", "6 coins · 5 bells");
      await hit("#verify");
      await see("#math", "8 bells · limit 5 · over");
      await visit(0);
      await choose(1);
      await visit(1);
      await choose(1);
      await visit(2);
      await choose(0);
      await check();
      await see("#charms", "2 / 3");
      await hit("#next");
      await see("#limits", "6 coins · 4 bells");
      await hit("#verify");
      await see("#math", "5 bells · limit 4 · over");
      await hit("#ask");
      await see("#math", "All 27 combinations");
      await see("#charms", "3 / 3");
      await shot("bell", "#reply");
      await hit("#next");
      await p.waitForURL((url) => url.hash === "#office");
      await hit('[data-claim="full-best"]');
      await see("#scope-feedback", "Which part");
      await hit('[data-claim="partial-best"]');
      await see("#audit", "10 hearts");
      await see("#ribbons", "1 / 3");
      await p.locator("#case").selectOption("hidden");
      await see("#answer", "no outing");
      await hit('[data-claim="partial-empty"]');
      await see("#audit", "6 hearts");
      await see("#ribbons", "2 / 3");
      await shot("inspector", "#audit");
      await p.locator("#case").selectOption("proof");
      await hit('[data-claim="full-empty"]');
      await see("#audit", "no feasible outing");
      await see("#ribbons", "3 / 3");
      await p.locator("#deadline").selectOption("8");
      assert.equal(await p.locator("#case").inputValue(), "custom");
      await hit('[data-claim="full-best"]');
      await see("#audit", "10 hearts");
      await fit();
      await hit("#run-clerk");
      await see("#clerk-log", "0 / 3");
      await see("#clerk-log", "More menu rows");
      await p.locator("#clerk-depth").selectOption("3");
      await p.locator("#strategy").selectOption("favorite");
      await hit("#run-clerk");
      await see("#clerk-log", "Harness blocked");
      await see("#clerk-log", "0 / 3");
      await p.locator("#strategy").selectOption("first");
      await hit("#run-clerk");
      await see("#clerk-log", "1 / 3");
      await p.locator("#strategy").selectOption("rank");
      await hit("#run-clerk");
      await see("#clerk-log", "3 / 3");
      await see("#clerk-pin", "Conductor’s pin collected");
      assert.ok(
        await p
          .locator("#strategy")
          .evaluate(
            (el) =>
              el.getBoundingClientRect().right <=
              el.closest("fieldset").getBoundingClientRect().right + 1,
          ),
        "the proposal rule fits inside the phone workbench",
      );
      await shot("clerk", "#clerk-log");
      await p.reload();
      await see("#clerk-pin", "Conductor’s pin collected");
      await see("#charms", "3 / 3");
      await see("#ribbons", "3 / 3");
      assert.equal(await p.locator("#order option:disabled").count(), 0);
      await p.goto(base + "school.html#unit/route-13");
      await p
        .locator('a[href="ensoku.html?study=route-13#office"]')
        .first()
        .click();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-13",
      );
      const zip = await p.request.get(base + "examples/ensoku-workshop.zip");
      assert.equal(zip.status(), 200);
      assert.equal((await zip.body()).readUInt16LE(), 0x4b50);
      await p.goto(base + "field-note-199.html");
      await p.locator("town-flow").waitFor();
      assert.deepEqual(errors, []);
      const recording = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await recording.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "ensoku.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "bakery missing fact, town door, walking, all three stall observations, hard constraints, preference score, tied optimum, revised deadline, impossible ticket, three inspector reports, custom settings, reload, course and workshop.",
      );
    }
    const ns = await browser.newContext({ javaScriptEnabled: false });
    const n = await ns.newPage();
    await n.goto(base + "ensoku.html");
    await n.locator("noscript p").filter({ hasText: "10 hearts" }).waitFor();
    assert.ok(await n.locator("#order").isDisabled());
    await ns.close();
    const priv = await browser.newPage();
    await priv.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("blocked");
      };
    });
    await priv.goto(base + "ensoku.html#office");
    await priv.locator('[data-claim="partial-best"]').click();
    await priv.locator("#ribbons").filter({ hasText: "1 / 3" }).waitFor();
    console.log(
      "PASS no-script worked ticket and storage-blocked in-session reward.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
