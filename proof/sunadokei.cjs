const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const { execFileSync } = require("node:child_process"),
  { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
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
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "miko-hourglass-")),
                size: viewport,
              },
            }
          : {}),
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(15000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const enter = async (l) => {
        if (width < 500) await l.tap();
        else await l.press("Enter");
      };
      const hit = (sel) => enter(p.locator(sel));
      const see = (sel, txt) =>
        p.locator(sel).filter({ hasText: txt }).first().waitFor();
      const pause = async () => {
        if (film) await p.waitForTimeout(850);
      };
      const shot = async (label, sel) => {
        await p.locator(sel).scrollIntoViewIfNeeded();
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(
              __dirname,
              "sunadokei-" + width + "-" + label + ".jpg",
            ),
            quality: 84,
          });
        if (film) await p.waitForTimeout(1550);
      };
      let strideCaptured = false;
      const walk = async (sel, cell) => {
        await hit(sel + ' [data-cell="' + cell + '"]');
        if (film && !strideCaptured) {
          await p.locator("#cat.moving").waitFor();
          assert.equal(
            await p
              .locator("#cat")
              .evaluate((cat) => getComputedStyle(cat).backgroundSize),
            "300% 200%",
          );
          await p
            .locator("#board")
            .screenshot({
              path: path.join(__dirname, "sunadokei-1120-walking.jpg"),
              quality: 86,
            });
          strideCaptured = true;
        }
        await p.waitForFunction(
          (n) =>
            Number(document.querySelector("#board").dataset.position) === n &&
            !document.querySelector("#cat").classList.contains("moving"),
          cell,
        );
      };
      const stand = (i) => walk("#clue-buttons", [19, 25][i]);
      const gate = (i) => walk("#gate-buttons", [2, 4, 6][i]);
      const clues = async () => {
        await stand(0);
        await stand(1);
        assert.equal(await p.locator("#clue-book li").count(), 2);
      };
      const fits = async () =>
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "fits " + width,
        );
      await p.goto(base);
      await see("#door-name", /.+/);
      await hit("#first-agent-parts summary");
      await see("#first-agent-lab-title", "Ring the shift bell");
      for (const [part, expectedSteps, result] of [
        ["model", 1, "No proposal"],
        ["harness", 1, "Only a proposal"],
        ["tool", 3, "Price unknown"],
        ["runtime", 4, "read and then lost"],
        ["complete", 5, "Koko can buy one"],
      ]) {
        await p.locator("#first-agent-build").selectOption(part);
        await hit("#first-agent-run");
        await see("#first-agent-result", result);
        assert.equal(
          await p.locator("#first-agent-trace li").count(),
          expectedSteps,
        );
      }
      await p.locator("#today-three").check();
      await see("#first-agent-result", "Ready");
      assert.equal(await p.locator("#first-agent-trace li").count(), 0);
      await hit("#first-agent-run");
      await see("#first-agent-result", "Ask Koko");
      await fits();
      await shot("first-bell", "#first-agent-lab");
      await hit("#first-agent-parts summary");
      await p
        .getByText("More practice on Bakery Lane", { exact: true })
        .click();
      await p
        .getByRole("link", {
          name: "Walk to Sunadokei Hourglass Dungeon",
          exact: true,
        })
        .click();
      await see("#door-name", "Sunadokei Hourglass Dungeon");
      await hit("#door-enter");
      await see(".learn-goal", "human task length");
      await p.locator(".hero img").evaluate((img) => img.decode());
      await fits();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-07",
      );
      await p.locator("#play:enabled").waitFor();
      assert.equal(await p.locator("#floor option:disabled").count(), 3);
      await shot("opening", ".hero");
      await p.locator("#board").focus();
      await p.keyboard.press("ArrowUp");
      assert.equal(
        await p.locator("#board").getAttribute("data-position"),
        "31",
      );
      await p.keyboard.press("ArrowRight");
      await see("#keeper-note", "blocks this step");
      assert.equal(
        await p.locator("#board").getAttribute("data-position"),
        "31",
      );
      await gate(1);
      await see("#keeper-note", "both clues");
      await clues();
      await gate(0);
      await see("#keeper-note", "reference expert");
      await shot("clocks", "#board");
      await gate(1);
      await see("#award", "Bronze whisker");
      await pause();
      await hit("#next");
      await see("#floor-title", "lantern count");
      await clues();
      await see("#clue-book", "88 successful");
      await gate(2);
      await see("#keeper-note", "all attempts");
      await gate(0);
      await see("#keeper-note", "76.5%");
      await hit("#next");
      await see("#floor-title", "tilted scale");
      await clues();
      await gate(0);
      await see("#keeper-note", "different rule");
      await p.locator("#dial").selectOption("tasks");
      await gate(0);
      await see("#keeper-note", "pool every attempt");
      await gate(1);
      await see("#keeper-note", "82.1%");
      await shot("scale", "#keeper-note");
      await hit("#next");
      await clues();
      await gate(2);
      await see("#keeper-note", "requested reliability");
      await gate(1);
      await see("#award", "First moon seal");
      await hit("#next");
      await see("#goal", "80% predicted");
      await clues();
      await gate(0);
      await see("#keeper-note", "different rule");
      await p.locator("#dial").selectOption("0.8");
      await gate(0);
      await see("#award", "Moon hourglass");
      await see("#treasures", "4 / 4");
      await shot("moon", "#board");
      await hit("#next");
      await p.waitForURL((url) => url.hash === "#observatory");
      assert.equal(new URL(p.url()).hash, "#observatory");
      await p.locator("#model").selectOption("GPT-4o (Inspect)");
      await see("#crossing", "8.2");
      await see("#rows tr:first-child", "86.2%");
      await p.locator("#weight").selectOption("tasks");
      await see("#rows tr:first-child", "82.1%");
      await p.locator("#target").selectOption("0.8");
      await hit("#pin");
      await see("#review-note", "different duration");
      await hit('[data-pick="0"]');
      await see("#review-note", "Pin both");
      for (const [i, correct] of [2, 0, 3].entries()) {
        await hit("#set-ticket");
        await p.locator("#model").selectOption("GPT-4o (Inspect)");
        await hit("#pin");
        await p.locator("#model").selectOption("Claude 3.7 Sonnet (Inspect)");
        await hit("#pin");
        assert.equal(await p.locator("#pins li").count(), 2);
        await hit('[data-pick="' + ((correct + 1) % 4) + '"]');
        await see("#review-note", "Compare each pinned");
        await hit('[data-pick="' + correct + '"]');
        await see("#review-note", "Review seal earned");
        await see("#review-progress", i + 1 + " / 3");
        if (i === 1) await shot("curve", "#plot");
        if (i < 2) await hit("#review-next");
      }
      await fits();
      await p.reload();
      await see("#treasures", "4 / 4");
      await see("#review-progress", "3 / 3");
      await p.goto(base + "school.html#unit/route-13");
      await p
        .locator('a[href="sunadokei.html?study=route-13#observatory"]')
        .first()
        .click();
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-13",
      );
      const zip = await p.request.get(base + "examples/sunadokei-workshop.zip");
      assert.equal(zip.status(), 200);
      assert.equal((await zip.body()).readUInt16LE(), 0x4b50);
      await p.goto(base + "field-note-196.html");
      await p.locator("town-flow").waitFor();
      await p.evaluate(() =>
        localStorage.setItem("miko-agent-school-v1/graduated", "true"),
      );
      await p.goto(base + "breakfast-order.html#first-recipe");
      await hit('a[href="walk.html#first-agent-parts"]');
      await see("#street-name", "Bakery Lane");
      await see("#first-agent-lab-title", "Ring the shift bell");
      await hit("#first-agent-run");
      await see("#first-agent-result", "Koko can buy one");
      assert.deepEqual(errors, []);
      const movie = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await movie.path(),
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "sunadokei.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "bakery component experiment, real town entrance, collisions, five seals, locked and unlocked stairs, measured ledgers, two-agent review desk, persisted rewards, graduate return to Bakery Lane, course routes and workshop download.",
      );
    }
    const ns = await browser.newContext({ javaScriptEnabled: false }),
      np = await ns.newPage();
    await np.goto(base + "sunadokei.html#keep");
    assert.ok(await np.locator("#floor").isDisabled());
    assert.match(await np.locator(".flow").innerText(), /50% or 80%/);
    await ns.close();
    const blocked = await browser.newContext({ reducedMotion: "reduce" });
    await blocked.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("disabled");
      };
    });
    const p = await blocked.newPage();
    await p.goto(base + "sunadokei.html#keep");
    for (const [sel, cell] of [
      ["#clue-buttons", 19],
      ["#clue-buttons", 25],
      ["#gate-buttons", 4],
    ])
      await p.locator(sel + ' [data-cell="' + cell + '"]').click();
    await p
      .locator("#award")
      .filter({ hasText: "lasts for this visit" })
      .waitFor();
    await p.locator("#next").click();
    assert.equal(await p.locator("#floor").inputValue(), "1");
    await blocked.close();
    console.log(
      "PASS printable route without JavaScript and storage-independent in-session progression.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
