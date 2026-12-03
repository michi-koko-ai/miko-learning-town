const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync, spawnSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 },
        film = capture && width === 1120,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sugoroku-"));
      const ctx = await browser.newContext({
        viewport,
        hasTouch: width < 500,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film ? { recordVideo: { dir: tmp, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const see = (sel, txt) =>
        p.locator(sel).filter({ hasText: txt }).first().waitFor();
      const hit = async (sel) => {
        const l = p.locator(sel);
        if (width < 500) await l.tap();
        else await l.press("Enter");
        if (film) await p.waitForTimeout(220);
      };
      const shot = async (name, sel) => {
        await p.locator(sel).scrollIntoViewIfNeeded();
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(
              __dirname,
              "sugoroku-" + width + "-" + name + ".jpg",
            ),
            quality: 84,
          });
        if (film) await p.waitForTimeout(1450);
      };
      const fit = async () =>
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      const move = async (a) => {
        if (width >= 500) {
          await p.locator("#map").focus();
          await p.keyboard.press(
            ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"][a],
          );
          if (film) await p.waitForTimeout(280);
        } else await hit('[data-a="' + a + '"]');
      };
      await p.goto(base);
      await see("#learn-title", "What is an AI agent");
      await hit("#first-agent-parts summary");
      await hit("#first-agent-run");
      await hit("#recall-receipt");
      await see("#recall-result", "Saved 2-coin receipt → offer the bun");
      await p.locator("#today-three").check();
      assert.equal(await p.locator("#two-notebooks").isVisible(), false);
      await hit("#first-agent-run");
      await hit("#recall-receipt");
      await see("#recall-result", "Saved 3-coin receipt → ask Koko");
      await hit("#train-footsteps");
      await see("#footsteps-result", "station only → ends at Blue cottage");
      await see("#footsteps-result", "Stone steps → Pond gate → Red mailbox");
      await shot("bakery", "#two-notebooks");
      await fit();
      await p.locator("#first-agent-build").selectOption("runtime");
      await hit("#first-agent-run");
      await see("#first-agent-result", "price was read and then lost");
      assert.equal(await p.locator("#two-notebooks").isVisible(), false);
      await hit("#first-agent-parts summary");
      await p
        .getByText("More practice on Bakery Lane", { exact: true })
        .click();
      await p
        .getByRole("link", {
          name: "Walk to Sugoroku Delivery Courtyard",
          exact: true,
        })
        .click();
      await see("#door-name", "Sugoroku Delivery Courtyard");
      await hit("#door-enter");
      await p.locator("#play:enabled").waitFor();
      await see(".learn-goal", "achieved destination");
      await p.locator(".art img").evaluate((i) => i.decode());
      await fit();
      await shot("arrival", ".hero");
      assert.equal(await p.locator("#order option:disabled").count(), 2);
      await p.locator('#map [data-cell="10"]').click();
      await see("#note", "neighboring");
      assert.equal(await p.locator("#trail li").count(), 0);
      await move(0);
      await see("#trail", "blocked");
      await hit("#restart");
      await p.locator('#map [data-cell="5"]').click();
      await move(2);
      await see("#trail", "Ink shop");
      await shot("walk", "#map");
      await hit('[data-outcome="1"]');
      await see("#note", "guest’s address");
      await hit('[data-outcome="0"]');
      await see("#sealed", "Missed (0)");
      await p.locator("#move-index").selectOption("1");
      await p.locator("#practice-goal").selectOption("3");
      await hit('[data-score="0"]');
      await see("#note", "did not reach");
      await p.locator("#practice-goal").selectOption("10");
      await hit('[data-score="0"]');
      await see("#note", "immediate reward");
      await hit('[data-score="1"]');
      await see("#medals", "1 / 3");
      await see("#sealed", "Missed (0)");
      await shot("receipt", "#sealed");
      const [save] = await Promise.all([
        p.waitForEvent("download"),
        p.locator("#postcard").click(),
      ]);
      const file = path.join(tmp, "ticket.json");
      await save.saveAs(file);
      const checker = path.join(
        __dirname,
        "../dist/examples/sugoroku/check_ticket.py",
      );
      assert.deepEqual(
        JSON.parse(
          execFileSync("python3", ["-B", checker, file], { encoding: "utf8" }),
        ),
        { delivered: false, practiceReward: 1 },
      );
      const altered = JSON.parse(fs.readFileSync(file));
      altered.delivered = true;
      fs.writeFileSync(file, JSON.stringify(altered));
      assert.notEqual(spawnSync("python3", ["-B", checker, file]).status, 0);
      await hit("#next");
      for (const a of [1, 1, 1]) await move(a);
      await hit('[data-outcome="1"]');
      await see("#sealed", "Delivered (1)");
      await p.locator("#practice-goal").selectOption("1");
      await hit('[data-score="1"]');
      await see("#note", "later destination");
      await p.locator("#practice-goal").selectOption("2");
      await hit('[data-score="0"]');
      await see("#medals", "2 / 3");
      await hit("#next");
      for (const a of [2, 2, 3, 3]) await move(a);
      await hit('[data-outcome="1"]');
      await p.locator("#move-index").selectOption("2");
      await p.locator("#practice-goal").selectOption("18");
      await hit('[data-score="1"]');
      await hit("#train");
      await see("#personal-results", "Missed the mailbox");
      await see("#personal-results", "Reached the mailbox");
      await see("#medals", "3 / 3");
      await shot("apprentice", "#personal-results");
      await hit("#next");
      await p.waitForURL((u) => u.hash === "#dojo");
      await see("#stats", "1244");
      await hit('[data-pick="future"]');
      await see("#race-reply", "to the bell");
      await hit("#single");
      await see("#race-status", "Move 1");
      await shot("race", "#race-board");
      await hit("#all");
      await see("#race-status", "Race finished");
      await hit('[data-pick="original"]');
      await see("#race-reply", "Compare");
      await hit('[data-pick="future"]');
      await see("#race-medals", "1 / 2");
      await hit('[data-race="station"]');
      await hit("#all");
      await see("#race-status", "Race finished");
      await hit('[data-pick="original"]');
      await see("#race-medals", "2 / 2");
      await p.locator("#episodes").selectOption("20");
      await p.locator("#seed").selectOption("4");
      await p.locator("#from").selectOption("0");
      await p.locator("#to").selectOption("3");
      await hit("#single");
      assert.equal(await p.locator("#race-log li").count(), 1);
      await hit("#reset-race");
      assert.equal(await p.locator("#race-log li").count(), 0);
      await see("#chart", "46.8%");
      await shot("scores", "#chart");
      await fit();
      await p.reload();
      await see("#medals", "3 / 3");
      await see("#race-medals", "2 / 2");
      await p.goto(base + "school.html#unit/route-13");
      await p
        .locator('a[href="sugoroku.html?study=route-13#dojo"]')
        .first()
        .click();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-13",
      );
      const zip = await p.request.get(base + "examples/sugoroku-workshop.zip");
      assert.equal(zip.status(), 200);
      assert.equal((await zip.body()).readUInt16LE(), 0x4b50);
      await p.goto(base + "field-note-198.html");
      await p.locator("town-flow").waitFor();
      assert.deepEqual(errors, []);
      const filmPath = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await filmPath.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "sugoroku.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "town door, real grid movement, walls, three delivery lessons, wrong and legal future goals, two reward computations, validated and altered postcard, trained apprentice, opposite race winners, persistent charms, workshop and course returns.",
      );
    }
    const ns = await browser.newContext({ javaScriptEnabled: false });
    const n = await ns.newPage();
    await n.goto(base + "sugoroku.html");
    assert.ok(await n.locator("#order").isDisabled());
    await n.locator("noscript p").filter({ hasText: "earns one" }).waitFor();
    await ns.close();
    const priv = await browser.newPage();
    await priv.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("blocked");
      };
    });
    await priv.goto(base + "sugoroku.html");
    await priv.locator("#play:enabled").waitFor();
    await priv.locator('[data-a="2"]').click();
    await priv.locator('[data-a="2"]').click();
    await priv.locator('[data-outcome="0"]').click();
    await priv.locator("#practice-goal").selectOption("5");
    await priv.locator('[data-score="1"]').click();
    await priv
      .locator("#note")
      .filter({ hasText: "lasts for this visit" })
      .waitFor();
    await priv.locator("#next").click();
    assert.equal(await priv.locator("#order").inputValue(), "bridge");
    await priv.close();
    console.log(
      "PASS no-script illustrated case and storage-blocked in-session rewards.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
