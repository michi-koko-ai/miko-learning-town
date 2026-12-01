const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const fixture = require("../dist/examples/pipepost-wire.json");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
(async () => {
  const b = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        film = capture && !phone;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-pipepost-"));
      const ctx = await b.newContext({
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
      const go = (url) => p.goto(new URL(url, base).href);
      const see = (sel, txt) =>
        p.locator(sel).filter({ hasText: txt }).first().waitFor();
      const press = async (sel) => {
        let el = p.locator(sel).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
      };
      const op = (id) => press('[data-op="' + id + '"]'),
        note = (txt) => see("#message", txt);
      const shot = async (name, selector) => {
        await p
          .locator(selector)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: "center" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " overflows",
        );
        if (capture) {
          await p.screenshot({
            path: path.join(
              __dirname,
              "pipepost-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 83,
          });
          if (film) await p.waitForTimeout(2700);
        }
      };
      await go("walk.html");
      await press("#agent-transfer summary");
      await see("#agent-transfer", "A customer asks where a parcel went");
      await go("walk.html#at/pipepost.html%23counter");
      await see("#door-name", "Kudagitsune Pipe Post");
      await press("#door-enter");
      await see("h1", "Pipe Post");
      await see(".learn-goal", "Carry tool calls");
      await shot("station", ".arrival");
      await press(".start");
      await op("turn");
      await op("pump");
      await note("into the server");
      await shot("tubes", "#board");
      await op("turn");
      await op("turn");
      await op("pump");
      await op("turn");
      await op("pump");
      await op("turn");
      await op("pump");
      await op("turn");
      await op("pump");
      await note("Four delivered");
      await op("next");
      await op("feed");
      await op("open");
      await note("E7 is only");
      await p.reload();
      await see(".capsule", "1 of 4");
      await shot("reader", "#board");
      await op("feed");
      await op("feed");
      await op("open");
      await note("final LF");
      await op("feed");
      await op("open");
      await note("reply, ID 3");
      await op("next");
      await op("print");
      await note("physical LF");
      await op("cut");
      await op("print");
      await note("Decode the backslash");
      await op("fold");
      await op("print");
      assert.equal(
        await p.locator("#board pre").textContent(),
        fixture.printed,
      );
      await shot("printer", "#board");
      await op("next");
      await op("launch");
      await see(".capsule", "#41 · Ferry");
      await op("give40");
      await note("would send Ferry to Michi");
      await shot("race", "#board");
      if (phone) await op("give41");
      else await p.locator(".capsule").dragTo(p.locator('[data-op="give41"]'));
      await p.reload();
      await see(".capsule", "#40 · Bookshop");
      await op("give40");
      await note("Both deliveries match");
      await op("next");
      await op("slot1");
      await note("no request ID");
      await shot("night-mail", "#board");
      await op("slot2");
      await op("slot0");
      await note("Read the reply ID");
      await op("slot1");
      await op("slot0");
      await see("#score", "5 / 5");
      await see("#board", "Koko → lookup failed");
      await shot("fox", "#board");
      let event = p.waitForEvent("download");
      await op("award");
      let award = await event;
      assert.equal(award.suggestedFilename(), "Koko-fox-postmark.png");
      const png = fs.readFileSync(await award.path());
      assert.equal(png.readUInt32BE(16), 960);
      assert.equal(png.readUInt32BE(20), 680);
      await p.reload();
      await see("#score", "5 / 5");
      await see("#board", "Dispatch ledger");
      await press(".manual summary");
      await see("#trace", fixture.testedWidths + "");
      event = p.waitForEvent("download");
      await press('a[download][href="examples/pipepost.py"]');
      const py = await event;
      const file = path.join(dir, "pipepost.py");
      await py.saveAs(file);
      const rerun = JSON.parse(
        execFileSync(process.env.MCP_PYTHON || "python3", [file], {
          encoding: "utf8",
        }),
      );
      assert.deepEqual(rerun, fixture);
      await go("walk.html#at/pipepost.html%23switchyard");
      await see("#door-name", "Pipe Fox Switchyard");
      await press("#door-enter");
      await see(".learn-goal", "Dispatch concurrent");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Pipe Fox Switchyard");
      await go("field-note-109.html");
      await see("h1", "The ticket that overtook");
      await press('town-flow [data-step="2"]');
      await see(".flow-detail", "physical line feed");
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
          "-crf",
          "25",
          "-movflags",
          "+faststart",
          path.join(__dirname, "pipepost.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        phone ? "touch" : "keyboard",
        "both town doors, practical agent example, five shifts, wrong turns, partial reader and race restored on reload, 960×680 postmark, native MCP capture reproduced from download, reading diagram and return ticket.",
      );
    }
    const p = await b.newPage();
    let first = true;
    await p.route("**/examples/pipepost-wire.json", (r) => {
      if (first) {
        first = false;
        return r.fulfill({ status: 503, body: "closed" });
      }
      return r.continue();
    });
    await p.goto(base + "pipepost.html#switchyard");
    await p.getByRole("button", { name: "Fetch the mail again" }).click();
    await p.locator('[data-op="launch"]').waitFor();
    await p.locator('[data-op="stage4"]').click();
    for (const i of [2, 1, 0])
      await p.locator('[data-op="slot' + i + '"]').click();
    assert.equal(await p.locator('[data-op="award"]').count(), 0);
    await p.locator('[data-op="missing"]').click();
    await seeStage(p, "Aim the bamboo tubes");
    await p.close();
    console.log(
      "PASS first-fetch recovery, direct expert entry and five-seal reward gate.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
async function seeStage(page, name) {
  await page.getByRole("heading", { name, exact: true }).waitFor();
}
