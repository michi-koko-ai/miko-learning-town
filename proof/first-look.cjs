const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1120, height: 820 };
      const film = capture && !phone,
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-first-look-"));
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(11000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      await page.goto(base);
      await page
        .locator("#street-name")
        .filter({ hasText: "Bakery Lane" })
        .waitFor();
      await page.locator(".picnic-banner").waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(
        await page.locator(".arrival-trace li b").allTextContents(),
        ["Model", "Harness", "Tool", "Runtime"],
      );
      const spot = await page.locator(".arrival-trace").boundingBox(),
        launch = await page.locator("#bench-start").boundingBox();
      assert.ok(
        spot.y >= 0 && spot.y + spot.height <= size.height,
        "all roles and the first outcome fit before scrolling",
      );
      assert.ok(
        launch.y + launch.height <= size.height,
        "first play button is in the viewport",
      );
      const frame = page.locator("#street-frame");
      const street = await frame.boundingBox();
      assert.ok(street.y >= 0 && street.y + street.height <= size.height, "the entire live street fits on arrival");
      const cats = await Promise.all(["#michi", "#koko"].map(id => page.locator(id).boundingBox()));
      assert.ok(Math.abs(cats[0].x - cats[1].x) > cats[1].width * 0.65, "both cat sprites are distinguishable");
      const travel = async (slot) => {
        const sign = page.locator('#door-signs [data-slot="' + slot + '"]');
        if (phone) await sign.tap();
        else { await sign.focus(); await page.keyboard.press("Enter"); }
        await page.waitForFunction(i => document.querySelector('#door-signs [data-slot="' + i + '"]').getAttribute("aria-pressed") === "true", slot);
      };
      const startX = Number(await frame.getAttribute("data-x"));
      await travel(1);
      assert.ok(Number(await frame.getAttribute("data-x")) > startX + 15);
      if (film) await page.waitForTimeout(550);
      await travel(0);
      assert.equal(Number(await frame.getAttribute("data-x")), startX);
      assert.equal(await page.evaluate(() => scrollY), 0);
      const check = async (blank) => {
        assert.equal(await page.locator("#ferry-result").isVisible(), !blank);
        assert.equal(await page.locator("#blank-result").isVisible(), blank);
        assert.equal(
          await page.locator(blank ? "#slip-blank" : "#slip-ferry").isChecked(),
          true,
        );
      };
      const shot = async (step) => {
        if (!capture) return;
        await page.screenshot({
          path: path.join(
            __dirname,
            "first-look-" + (phone ? "phone-" : "") + step + ".jpg",
          ),
          quality: 85,
        });
        if (film) await page.waitForTimeout(2600);
      };
      await check(false);
      await shot("ferry");
      if (phone) await page.locator('label[for="slip-blank"]').tap();
      else {
        await page.locator("#slip-ferry").focus();
        await page.keyboard.press("ArrowRight");
      }
      await check(true);
      await shot("blank");
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      const roleButton = name => page.getByRole("button", { name: "Trace the " + name + " on this slip" });
      const selected = page.locator("#arrival-inspector");
      for (const name of ["model", "harness", "tool", "runtime"]) {
        const btn = roleButton(name);
        if (phone) await btn.tap();
        else { await btn.focus(); await page.keyboard.press("Enter"); }
        for (const [slip, clue] of [["ferry", "ferry"], ["blank", name === "runtime" ? "missing lead" : "No keeper"], ["signed", name === "runtime" ? "closed" : "Koko signed"]]) {
          await page.locator('label[for="slip-' + slip + '"]').click();
          assert.ok((await selected.innerText()).toLowerCase().includes(clue.toLowerCase()));
          assert.ok((await page.locator("#arrival-flow").innerText()).includes("→"));
        }
        if (name === "harness") { await selected.scrollIntoViewIfNeeded(); await shot("harness"); }
      }
      await page.locator("#arrival-close").click();
      assert.equal(await selected.isVisible(), false);
      assert.equal(await roleButton("runtime").evaluate(btn => btn === document.activeElement), true);
      const parcel = page.locator("#agent-transfer");
      await parcel.locator(":scope > summary").click();
      const stops = parcel.locator(".parcel-stop");
      const flowTerms = ["harness calls tool", "save observation", "original receipt", "inspect final bookings"];
      for (let i = 0; i < flowTerms.length; i++) {
        const stop = stops.nth(i);
        await stop.locator("summary").click();
        await stop.locator(".parcel-flow").filter({ hasText: flowTerms[i] }).waitFor();
        for (let n = 0; n < 2; n++) {
          await stop.locator("label").nth(n).click();
          assert.ok(await stop.locator(".parcel-feedback").nth(n).isVisible());
          assert.equal(await stop.locator(".parcel-feedback").nth(1 - n).isVisible(), false);
        }
        if (i === 2) {
          await stop.scrollIntoViewIfNeeded();
          await shot("parcel");
        }
      }
      await parcel.locator(":scope > summary").click();
      await page.locator("#ticket-launch").click();
      await page.locator("#ticket-turns[open]").waitFor();
      await page
        .locator("#ticket-aim")
        .filter({ hasText: "fresh clue" })
        .waitFor();
      await shot("ticket");
      await page.getByRole("button", { name: "Close ticket window" }).click();
      await page.locator("#bench-start").click();
      await page.locator("#first-shift[open]").waitFor();
      await page.evaluate(() => {
        localStorage.setItem("miko-agent-school-v1/graduated", "true");
        sessionStorage.setItem("miko-street-v1", JSON.stringify({door:"hoshipost.html#office"}));
      });
      await page.goto(new URL("walk.html?lesson=parcel-case", base).href);
      assert.ok(await parcel.isVisible());
      assert.equal(await parcel.getAttribute("open"), "");
      await page.locator("#street-name").filter({ hasText: "Bakery Lane" }).waitFor();
      await stops.nth(2).locator("summary").click();
      await stops.nth(2).locator("a").click();
      await page.locator("#task").filter({ hasText: "peek" }).waitFor();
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
          path.join(__dirname, "first-look.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        "Two distinct cats walked between visible houses, four role definitions and playable worked example above the fold, both outcomes, ticket game, builder, eight parcel decisions and direct expert revisit.",
      );
    }
    const offline = await browser.newContext({ javaScriptEnabled: false });
    const p = await offline.newPage();
    await p.goto(new URL("walk.html", base).href);
    await p.locator('label[for="slip-blank"]').click();
    assert.ok(await p.locator("#blank-result").isVisible());
    assert.equal(await p.locator("#ferry-result").isVisible(), false);
    await p.locator("#agent-transfer > summary").click();
    await p.locator(".parcel-stop summary").first().click();
    await p.locator(".parcel-stop label").nth(1).click();
    assert.ok(await p.locator("#parcel-feedback-0-1").isVisible());
    await offline.close();
    console.log(
      "PASS the worked example can be operated before JavaScript runs.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
