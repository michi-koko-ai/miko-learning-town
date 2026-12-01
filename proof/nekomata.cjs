const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const fixture = require("../dist/examples/nekomata-streets.json");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        film = capture && !phone;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-nekomata-")),
        ctx = await browser.newContext({
          viewport: size,
          hasTouch: phone,
          isMobile: phone,
          reducedMotion: "reduce",
          ...(film ? { recordVideo: { dir, size } } : {}),
        });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href),
        see = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const press = async (s) => {
        const el = p.locator(s).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
      };
      const op = (n) => press('[data-act="' + n + '"]'),
        fb = (t) => see("#feedback", t);
      const shot = async (name, sel) => {
        await p
          .locator(sel)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: "center" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " overflow",
        );
        if (capture) {
          await p.screenshot({
            path: path.join(
              __dirname,
              "nekomata-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 84,
          });
          if (film) await p.waitForTimeout(2400);
        }
      };
      await go("walk.html#at/nekomata.html%23platform");
      await see("#door-name", "Nekomata Catbus Depot");
      await press("#door-enter");
      await see(".learn-goal", "action mask");
      await see("h1", "Catbus Depot");
      await shot("depot", ".arrival");
      await press("#start");
      await see("#ticket", "Koko at Red Bakery");
      assert.equal(await p.locator("#map .square").count(), 25);
      await op("board");
      await fb("ten bells");
      await op("east");
      await fb("road is blocked");
      await shot("platform", phone ? "#map" : ".cockpit");
      if (phone) await p.locator('[data-square="0"]').tap();
      else await p.keyboard.press("ArrowLeft");
      await see(".mask .lit", "Board 1");
      await op("board");
      await fb("Koko is aboard");
      await op("next");
      await op("east");
      await fb("road is blocked");
      await op("hint");
      await fb("South");
      await op("south");
      await p.reload();
      await see("#ticket", "Row 2, column 2");
      await op("south");
      await op("east");
      await op("north");
      await op("north");
      await shot("detour", phone ? "#map" : ".cockpit");
      await op("east");
      await op("east");
      await op("alight");
      await fb("signed Green Tea House");
      await see("#stamps", "2 / 5");
      await op("next");
      await op("probe0");
      await fb("+20");
      await see("#ticket", "Signed arrival · Red Bakery");
      await op("probe1");
      await fb("undelivered");
      await see("#ticket", "Koko at Red Bakery");
      await op("trial");
      await fb("wrong pier");
      await see("#ticket", "Koko at Blue Pier");
      await shot("tickets", phone ? "#controls" : ".cockpit");
      await op("rule");
      await op("trial");
      await fb("Yellow ticket stayed aboard");
      await see("#ticket", "Koko aboard. Ticket for Yellow Inn");
      await op("next");
      await op("step");
      await see("#meter", "Turn 1 / 18");
      await op("watch");
      await see("#meter", "Turn 2 / 18");
      await op("watch");
      const paused = await p.locator("#meter").textContent();
      await p.waitForTimeout(550);
      assert.equal(await p.locator("#meter").textContent(), paused);
      await op("finish");
      await fb("ran out of turns");
      await op("driver1");
      await op("finish");
      await fb("ran out of turns");
      await op("driver2");
      await op("step");
      await see("#meter", "Turn 1 / 18");
      await shot("drivers", phone ? "#lesson" : ".cockpit");
      await op("finish");
      await fb("after 8 moves");
      await op("next");
      await op("driver1");
      await op("budget18");
      await op("audit");
      await see(".result", "152 / 300");
      await op("driver2");
      await op("budget17");
      await op("audit");
      await see(".result", "292 / 300");
      await see(".result", "18 moves");
      await op("fwd");
      await see("#meter", "Replay 1");
      await p.reload();
      await see("#meter", "Replay 1");
      await op("prev");
      await see("#meter", "Replay 0");
      await shot("miss", phone ? ".result" : ".cockpit");
      await op("budget24");
      await op("audit");
      await fb("spare turns");
      await op("budget18");
      await op("audit");
      await see("#stamps", "5 / 5");
      await see(".result", "300 / 300");
      await shot("license", phone ? "#next" : ".cockpit");
      const awardEvent = p.waitForEvent("download");
      await op("award");
      const award = await awardEvent;
      assert.equal(
        award.suggestedFilename(),
        "Michi-Koko-conductor-ticket.png",
      );
      const png = fs.readFileSync(await award.path());
      assert.equal(png.readUInt32BE(16), 960);
      assert.equal(png.readUInt32BE(20), 660);
      await press(".manual summary");
      const dl = p.waitForEvent("download");
      await press('a[download][href="examples/nekomata_depot.py"]');
      const py = await dl;
      const file = path.join(dir, "nekomata_depot.py");
      await py.saveAs(file);
      assert.deepEqual(
        JSON.parse(
          execFileSync(process.env.GYM_PYTHON || "python3", [file], {
            encoding: "utf8",
          }),
        ),
        fixture,
      );
      await go("walk.html#at/nekomata.html%23inspector");
      await see("#door-name", "Nekomata Night Inspector");
      await press("#door-enter");
      await see(".learn-goal", "full-map planning");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Nekomata Night Inspector");
      await go("field-note-110.html");
      await see("h1", "Two tickets at the same stop");
      await press('town-flow [data-step="3"]');
      await see(".flow-detail", "+20");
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
          "-pix_fmt",
          "yuv420p",
          "-crf",
          "25",
          "-movflags",
          "+faststart",
          path.join(__dirname, "nekomata.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        phone ? "touch" : "keyboard",
        "five shifts, live movement mask and wrong stop, blocked move and saved detour, twin tickets, three drivers, paused replay, night timetable, PNG reward, complete native reproduction, linked field letter and return to street.",
      );
    }
    const p = await browser.newPage();
    let fail = true;
    await p.route("**/examples/nekomata-streets.json", (r) => {
      if (fail) {
        fail = false;
        return r.fulfill({ status: 503, body: "depot closed" });
      }
      return r.continue();
    });
    await p.goto(base + "nekomata.html#inspector");
    await p.getByRole("button", { name: "Fetch the street book" }).click();
    const op = (n) => p.locator('[data-act="' + n + '"]').click();
    await op("stage4");
    for (const [i, k] of ["beeline", "masked", "planner"].entries()) {
      await op("driver" + i);
      for (const n of [12, 17, 18, 24]) {
        await op("budget" + n);
        await op("audit");
        await p
          .locator(".result", {
            hasText: fixture.audits[k][n].solved + " / 300",
          })
          .waitFor();
      }
    }
    await op("budget18");
    await op("audit");
    assert.equal(await p.locator('[data-act="award"]').count(), 0);
    await op("missing");
    await p.getByRole("heading", { name: "Meet Koko at Red Bakery" }).waitFor();
    await p.close();
    console.log(
      "PASS first-fixture retry, all twelve simulator audits, direct expert practice and five-punch award gate.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
