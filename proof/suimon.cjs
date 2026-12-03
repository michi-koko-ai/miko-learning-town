const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 },
        film = capture && width === 1120;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: width < 500,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "suimon-film-")),
                size: viewport,
              },
            }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const see = (selector, str) =>
        p.locator(selector).filter({ hasText: str }).first().waitFor();
      const hit = async (n) => {
        if (typeof n === "string") n = p.locator(n);
        if (width < 500) await n.tap();
        else await n.press("Enter");
        if (film) await p.waitForTimeout(160);
      };
      const action = (name) =>
        hit(p.getByRole("button", { name, exact: true }));
      const shot = async (name, selector) => {
        const el = p.locator(selector);
        await el.evaluate((n) =>
          n.scrollIntoView({ block: "center", behavior: "instant" }),
        );
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "room fits width " + width,
        );
        if (film) await p.waitForTimeout(1850);
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(__dirname, "suimon-" + width + "-" + name + ".jpg"),
            quality: 83,
          });
      };
      await p.goto(base);
      await see(".welcome-copy", "runtime");
      await see(".welcome-copy", "Koko has two coins");
      await hit("#breakfast-start");
      await hit("#first-model-clue > summary");
      await hit("#first-model-clue details:first-of-type summary");
      await see(
        "#first-model-clue details[open]",
        "Today’s price is still missing",
      );
      await hit("#first-model-clue details:nth-of-type(2) summary");
      await see("#first-model-clue details[open]", "3 coins");
      await hit("#first-model-clue a");
      await see("#door-name", "Suimon Firefly Locks");
      await hit("#door-enter");
      await see(".learn-goal", "Predict which clues");
      await see("#task", "Michi’s amber ferry");
      for (const sprite of await p.locator(".sprite").all()) {
        const box = await sprite.boundingBox();
        assert.ok(
          box && box.width >= 45 && Math.abs(box.height - box.width) < 2,
        );
      }
      await shot("dock", "#waterside");
      assert.ok(await p.locator('[data-floor="1"]').isDisabled());
      await action("Launch boat");
      await see("#feedback", "exactly four");
      for (const [amber, blue] of [
        [3, 1],
        [1, 3],
        [4, 0],
      ]) {
        for (let i = 0; i < amber; i++) await action("＋ Amber");
        for (let i = 0; i < blue; i++) await action("＋ Blue");
        await action("Launch boat");
      }
      await shot("call", "#order");
      await action("Reweigh the same two jars");
      await see("#feedback", "zero blue");
      await action("Read the keeper’s live tray");
      await see("#feedback", "1 amber and 3 blue");
      await action("Climb to the waterwheels →");
      await see("#location", "Waterwheels");
      await action("Turn the wheels");
      await see("#feedback", "query 1");
      for (const stores of [
        [0, 1, 2, 3],
        [0, 0, 1, 1],
        [0, 0, 0, 0],
      ]) {
        for (let i = 0; i < 4; i++)
          await p.locator("#wire" + i).selectOption(String(stores[i]));
        if (stores[1] === 0 && stores[2] === 1) await shot("wheels", "#order");
        await action("Turn the wheels");
      }
      await see("#feedback", "11,264");
      await action("Climb to the moon gate →");
      await see("#location", "Moon gate");
      await action("Open the moon gate");
      await see("#feedback", "Position 1 is available");
      for (let row = 4; row <= 5; row++)
        for (let col = 1; col <= row; col++)
          await action("Token " + row + " reads position " + col);
      await action("Token 4 reads position 5");
      await action("Open the moon gate");
      await see("#feedback", "future");
      await action("Token 4 reads position 5");
      await action("Open the moon gate");
      await see("#seals", "Firefly charm earned");
      await see("#wings", "2 of 2 wings glowing");
      await shot("moon", "#order");
      await action("Open the recorded model layer →");
      await see("#kv", "11,264");
      assert.equal(await p.locator("#weights .bar").count(), 11);
      const initial = await p.locator("#weights").innerText();
      await p.locator("#head").selectOption("1");
      assert.notEqual(await p.locator("#weights").innerText(), initial);
      await p.locator("#prompt").selectOption("2");
      await see("#kv", "14,336");
      await p.locator("#position").selectOption("0");
      await see("#weights", "100.00%");
      await p.locator("#position").selectOption("13");
      await p.locator("#head").selectOption("3");
      await action("Test my prediction");
      await see("#lens", "Multiply");
      await p.locator("#prediction").fill("8192");
      await p.locator("#range").selectOption("1–8");
      await action("Test my prediction");
      await see("#lens", "future");
      await p.locator("#range").selectOption("1–7");
      await action("Test my prediction");
      await see("#lens", "Keeper’s lens earned");
      await shot("observatory", "#capture");
      await p.reload();
      await see("#seals", "Firefly charm earned");
      await hit("#load");
      await see("#lens", "Keeper’s lens earned");
      await p.locator("#waterside").focus();
      await p.keyboard.press("ArrowRight");
      await see("#location", "Waterwheels");
      await hit(
        p.getByRole("link", { name: "Back to my street", exact: true }),
      );
      await see("#door-name", "Suimon Firefly Locks");
      await p.goto(base + "walk.html#at/suimon.html%23observatory");
      await see("#door-name", "Firefly Model Observatory");
      await hit("#door-enter");
      await see(".learn-goal", "Trace distinct query heads");
      assert.match(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        /route-11/,
      );
      const zip = await p.request.get(base + "examples/suimon-workshop.zip");
      assert.equal(zip.status(), 200);
      assert.equal((await zip.body()).readUInt16LE(), 0x4b50);
      await p.goto(base + "field-note-202.html");
      await p.locator("town-flow").waitFor();
      assert.deepEqual(errors, []);
      const vid = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await vid.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "suimon.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "fresh learning goal, bakery clue, both street doors, all three boat mixtures, live tool receipt, wheel plans, future mask, both rewards, model records, persistence and return.",
      );
    }
    const plain = await browser.newContext({ javaScriptEnabled: false }),
      pp = await plain.newPage();
    await pp.goto(base + "breakfast-order.html#first-model-clue");
    await pp.locator("#first-model-clue > summary").click();
    await pp
      .locator("#first-model-clue details:nth-of-type(2) summary")
      .click();
    assert.ok(
      await pp
        .getByText("Today → 3 coins.", { exact: false })
        .first()
        .isVisible(),
    );
    await plain.close();
    const priv = await browser.newContext();
    await priv.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("blocked");
      };
    });
    const page = await priv.newPage();
    await page.route("**/examples/suimon/heads.json", (r) => r.abort(), {
      times: 1,
    });
    await page.goto(base + "suimon.html#observatory");
    await page.locator("#load").click();
    await page.getByRole("button", { name: "Retry the recording" }).click();
    await page.locator("#prediction").fill("8192");
    await page.locator("#range").selectOption("1–7");
    await page.locator("#verify").click();
    assert.match(await page.locator("#lens").innerText(), /earned/);
    await priv.close();
    console.log(
      "PASS native first-lesson example, private-session reward and recording retry.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
