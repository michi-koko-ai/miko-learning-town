const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
const { night } = require("../dist/examples/suirin-orders.json");
(async () => {
  const { audit } = await import("../dist/suirin-engine.mjs");
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-suirin-"));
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
      const move = (a) => hit('[data-move="' + a + '"]'),
        turns = async (n) => {
          for (let i = 0; i < n; i++) await move("step");
        };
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
        });
        if (!live)
          await p.screenshot({
            path: path.join(
              __dirname,
              "suirin-" + (phone ? "phone-" : "") + name + ".jpg",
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
      await p.goto(base);
      await see("#learn-title", "What is an AI agent?");
      await hit("#first-shift-start");
      await hit("#parcel-blueprint summary");
      for (const [i, text] of [
        "Give the goal",
        "Send the proposed",
        "Run the carrier",
        "Checkpoint",
        "Reopen B17",
        "Trace the parcel again",
      ].entries()) {
        await see("#parcel-trace button", text);
        if (i === 3)
          await snap(
            "parcel",
            "#parcel-blueprint",
            "Beginner · Trace Koko’s parcel from a model proposal to a real observation.",
          );
        await hit("#parcel-trace button");
      }
      await see("#parcel-observation", "Goal");
      await hit("#first-shift header button");
      await hit("#open-map");
      await p.locator("#street-search").fill("Suirin");
      await hit('[data-door="suirin.html#lift"]');
      await see("#door-name", "Suirin Tile Lift");
      await hit("#door-enter");
      await see("#order-title", "Four blue tiles");
      await snap(
        "mill",
        "#lift",
        "At the tile lift, measure whether each tool call moved the order closer to delivery.",
      );
      assert.ok(await p.locator('[data-move="wait"]').isDisabled());
      if (phone) await turns(2);
      else {
        await p.locator(".wheel-action").focus();
        await p.keyboard.press("Space");
        await p.keyboard.press("Enter");
      }
      await see("#rack-count", "2 / 4");
      await see('#lamps [data-on="true"]', "Repeated call");
      assert.equal(await p.locator(".tile.filled").count(), 2);
      await snap(
        "crank",
        ".millboard",
        "Two identical crank calls. Two different tiles. The repeated-call bell is already ringing.",
      );
      await turns(2);
      await see("#signal", "Enamel tile earned");
      await hit("#advance");
      await turns(2);
      await see('#lamps [data-on="true"]', "Repeated call and observation");
      await move("switch");
      await turns(3);
      await hit("#advance");
      await turns(3);
      await p.reload();
      await see("#clock", "3 / 10");
      await turns(1);
      await see(
        '#lamps [data-on="true"]',
        "Repeated one- or two-step sequence",
      );
      await move("switch");
      await turns(3);
      await hit("#advance");
      await turns(2);
      await see("#position", "Tile aligned");
      assert.equal(await p.locator('#lamps [data-on="true"]').count(), 1);
      await see('#lamps [data-on="true"]', "No new finished tile");
      await snap(
        "press",
        ".millboard",
        "An unfinished tile can advance. The press has lifted and aligned it while the finished rack still reads zero.",
      );
      await turns(4);
      await hit("#advance");
      await turns(5);
      await see("#signal", "Decision budget spent");
      await hit("#retry");
      await turns(1);
      await move("wait");
      await see("#clock", "4 / 8");
      await turns(3);
      await hit("#advance");
      await move("hand");
      await see("#signal", "Keeper took the order");
      await see("#charms", "5 / 7");
      await hit("#retry");
      await turns(1);
      await see("#ticket", "due 13");
      await move("hand");
      await see("#charms", "6 / 7");
      await hit("#advance");
      await hit("#rulebook button");
      await see("#audit", "3 deliveries");
      await p.selectOption("#detector", "rank");
      await hit("#rulebook button");
      await see("#audit", "Brass wheel earned");
      await see("#audit", "6 deliveries · 2 necessary handoffs");
      await see("#audit", "Previous shift");
      assert.equal(await p.locator("#audit details").count(), 8);
      await hit("#audit details:nth-of-type(6) summary");
      await see("#audit details[open]", "Keeper received");
      await see("#charms", "7 / 7");
      await snap(
        "night",
        "#audit",
        "One rule handles eight unseen orders. Six arrive. Two go to the keeper before time runs out.",
      );
      const dl = p.waitForEvent("download");
      await hit("#download");
      const target = path.join(tmp, "suirin_wheel.py");
      await (await dl).saveAs(target);
      const settings = {
        detector: "rank",
        patience: 2,
        response: "repair",
        wait: "fit",
      };
      const embed = (x) =>
        "json.loads(" + JSON.stringify(JSON.stringify(x)) + ")";
      const native = fs.readFileSync(
        path.join(__dirname, "../dist/examples/suirin_wheel.py"),
        "utf8",
      );
      assert.equal(
        fs.readFileSync(target, "utf8"),
        native
          .replace("ORDERS = None", "ORDERS = " + embed(night))
          .replace("SETTINGS = None", "SETTINGS = " + embed(settings)),
      );
      assert.deepEqual(
        JSON.parse(execFileSync("python3", [target])),
        audit(night, settings),
      );
      await p.reload();
      await see("#audit", "Brass wheel earned");
      await see("#charms", "7 / 7");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await hit('a[href="field-note-96.html"]');
      await see("main", "40 decisions");
      await go("school.html#unit/route-04");
      await p
        .locator('#unit-route-04 a[href="suirin.html#lift"]')
        .waitFor({ state: "attached" });
      await go("suirin.html?study=route-07#lift");
      await p
        .locator('.brief-nav a[href="school.html#unit/route-07"]')
        .waitFor({ state: "attached" });
      await go("mill.html");
      await hit('a[href="suirin.html#lift"]');
      await see("#charms", "7 / 7");
      await go("walk.html?lesson=first-shift&example=parcel");
      await see("#parcel-blueprint[open] #parcel-observation", "Koko asks");
      await hit('[data-shift="write"]');
      assert.equal(await p.locator("#parcel-blueprint").count(), 0);
      assert.equal(new URL(p.url()).searchParams.has("example"), false);
      await go("walk.html?lesson=first-shift&example=parcel");
      await see("#parcel-blueprint[open] #parcel-observation", "Koko asks");
      await hit("#first-shift header button");
      await p.waitForFunction(
        () => !new URL(location.href).searchParams.has("example"),
      );
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (film) {
        const raw = await video.path();
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          raw,
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "suirin.mp4"),
        ]);
        await video.delete();
      }
      console.log(
        "PASS " +
          (phone ? "375px touch" : "desktop keyboard") +
          " · six-step beginner parcel trace, street door, all six mill orders, alarm lamps, failed polling and retry, saved mid-cycle, seven rewards, eight night receipts, exported Python, course and field letter.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
