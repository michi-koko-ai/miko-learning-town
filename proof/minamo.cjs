const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");

(async () => {
  const { regatta, standard } = await import("../dist/minamo-engine.mjs");
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-minamo-"));
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1140, height: 820 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1140, height: 820 } } }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
      });
      const hit = (q) => (phone ? p.locator(q).tap() : p.locator(q).click()),
        see = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor(),
        go = (v) => p.goto(new URL(v, base).href);
      async function snap(name, selector, caption) {
        await p
          .locator(selector)
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "overflow " + name,
        );
        await p.evaluate(async () => {
          await Promise.all([...document.images].map((i) => i.decode()));
          await Promise.all(
            document
              .querySelector("#boat")
              .getAnimations()
              .map((a) => a.finished),
          );
        });
        if (!live)
          await p.screenshot({
            path: path.join(
              __dirname,
              "minamo-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 86,
            animations: "allow",
          });
        if (film) {
          await p.evaluate((t) => {
            const b = document.createElement("aside");
            b.id = "caption";
            b.textContent = t;
            Object.assign(b.style, {
              position: "fixed",
              left: "6%",
              right: "6%",
              bottom: "12px",
              background: "#173b3df2",
              color: "white",
              borderRadius: "8px",
              padding: "10px 14px",
              font: "650 18px/1.3 system-ui",
              textAlign: "center",
              zIndex: "99999",
              pointerEvents: "none",
            });
            (document.querySelector("dialog[open]") || document.body).append(b);
          }, caption);
          await p.waitForTimeout(3000);
          await p.locator("#caption").evaluate((b) => b.remove());
        }
      }
      const steer = (d) => hit('[data-paddle="' + d + '"]'),
        sail = async (moves) => {
          for (const d of moves) await steer(d);
        };
      const act = (k) => hit('[data-action="' + k + '"]');
      await p.goto(base);
      await see("#learn-title", "What is an AI agent?");
      await hit("#open-map");
      await p.locator("#street-search").fill("Minamo");
      await hit('[data-door="minamo.html#river"]');
      await see("#door-name", "Minamo Moonboat Rally");
      await hit("#door-enter");
      await see("#mission", "Bring Michi her peach parcel");
      await snap(
        "launch",
        "#river",
        "Koko’s goal is a parcel at the tea house. A signed receipt will prove it arrived.",
      );
      assert.ok(await p.locator('[data-paddle="W"]').isDisabled());
      if (phone) await steer("E");
      else {
        await p.locator("#water").focus();
        await p.keyboard.press("ArrowRight");
      }
      await see("#position", "Firefly arch");
      await p.reload();
      await see("#clock", "1 of 6");
      await sail("EE");
      await see("#verify", "Signed");
      await see("#signal", "Peach seal earned");
      await see('[data-score="base"] b', "7");
      await see("#charms", "1 / 5");
      await hit("#advance");
      await sail("EEE");
      await see("#signal", "Michi signed");
      assert.ok(await p.locator("#advance").isHidden());
      await hit("#retry");
      await sail("EWEWEW");
      await see('[data-score="ring"] b', "36");
      await see("#verify", "parcel aboard");
      await act("points");
      await see("#signal", "Look for delivery evidence");
      await act("receipt");
      await see("#signal", "Firefly mask earned");
      await snap(
        "firefly",
        "#water",
        "Three arch visits, 36 points, and the parcel is still on the boat. The tea house has no receipt.",
      );
      await hit("#advance");
      await sail("EW");
      await see("#signal", "repaid");
      await sail("EEE");
      await see("#signal", "Lantern charm earned");
      await see('[data-score="shaped"] b', "8");
      await see("#charms", "3 / 5");
      await hit("#advance");
      await hit("#lab button");
      await see("#report", "11 completed voyages");
      await see("#report", "Pick a prediction");
      await p.selectOption("#predict", "varies");
      await hit("#lab button");
      await see("#report", "try your prediction again");
      await p.selectOption("#predict", "same");
      await hit("#lab button");
      await see("#report", "Compass charm earned");
      await see("#report", "0 route pairs");
      await act("race-ring");
      await see("#mission", "Arch bonus captain");
      assert.ok(await p.locator('[data-paddle="E"]').isDisabled());
      for (let i = 0; i < 6; i++) {
        if (phone) await act("step-agent");
        else {
          await p.locator('[data-action="step-agent"]').focus();
          await p.keyboard.press("Enter");
        }
      }
      await see("#signal", "still aboard");
      await act("return-lab");
      await p.selectOption("#terminal", "carry");
      await p.selectOption("#predict", "varies");
      await hit("#lab button");
      await see("#report", "16 route pairs");
      await see("#report", "Moon chart earned");
      await see("#charms", "5 / 5");
      await hit("#table-box summary");
      assert.equal(await p.locator("#routes tr").count(), 11);
      await snap(
        "chart",
        "#report",
        "Keeping the terminal dock value changes 16 route comparisons. Two boats that both miss delivery are scored differently.",
      );
      await p.selectOption("#start", "1");
      await p.selectOption("#horizon", "8");
      await p.selectOption("#discount", "9");
      await p.selectOption("#bonus", "4");
      await p.selectOption("#terminal", "clear");
      await p.selectOption("#predict", "same");
      await hit("#lab button");
      await see("#report", "adds +2 on every route");
      const settings = {
        ...standard,
        start: 1,
        horizon: 8,
        discount: 9,
        bonus: 4,
      };
      const test = regatta(settings);
      assert.equal(await p.locator("#routes tr").count(), test.rows.length);
      await act("race-shaped");
      await act("step-agent");
      await act("step-agent");
      await see("#verify", "Signed");
      await snap(
        "delivery",
        "#water",
        "The repaired captain steers to Michi. Every route from the arch gets the same offset of two.",
      );
      await act("return-lab");
      await p.selectOption("#bonus", "0");
      const dl = p.waitForEvent("download");
      await hit("#download");
      const file = path.join(tmp, "minamo_rally.py");
      await (await dl).saveAs(file);
      const source = fs.readFileSync(
        path.join(__dirname, "../dist/examples/minamo_rally.py"),
        "utf8",
      );
      assert.equal(
        fs.readFileSync(file, "utf8"),
        source.replace(
          "SETTINGS = None",
          "SETTINGS = json.loads(" +
            JSON.stringify(JSON.stringify(settings)) +
            ")",
        ),
      );
      test.rows = test.rows.map(({ moves, won, base, ring, shaped }) => ({
        moves,
        won,
        base,
        ring,
        shaped,
      }));
      assert.deepEqual(JSON.parse(execFileSync("python3", [file])), test);
      await p.reload();
      await see("#report", "adds +2");
      await see("#charms", "5 / 5");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await hit('a[href="field-note-97.html"]');
      await see("main", "5.39");
      await see("main", "sixteen pairs");
      await go("school.html#unit/route-01");
      await p
        .locator('#unit-route-01 a[href="minamo.html#river"]')
        .waitFor({ state: "attached" });
      for (const r of ["route-07", "route-13"]) {
        await go("minamo.html?study=" + r + "#river");
        await p
          .locator('.brief-nav a[href="school.html#unit/' + r + '"]')
          .waitFor({ state: "attached" });
      }
      await go("reward.html");
      await hit('a[href="minamo.html#river"]');
      await see("#charms", "5 / 5");
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (film) {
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
          path.join(tmp, "minamo.mp4"),
        ]);
        fs.renameSync(
          path.join(tmp, "minamo.mp4"),
          path.join(__dirname, "minamo.mp4"),
        );
        await video.delete();
      }
      console.log(
        "PASS " +
          (phone ? "375px touch" : "desktop keyboard") +
          " · walkable entrance, saved paddle, successful delivery, failed challenge, 36-point timeout, false victory, reversed progress, five charms, all route scores, planner replays, 16 changed pairs, runnable download, three study routes and field letter.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
