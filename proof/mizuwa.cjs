const { chromium } = require("playwright");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1160, height: 840 },
        film = capture && !phone;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-mizuwa-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(String(e)));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (x) => p.goto(new URL(x, base).href),
        see = (x, t) => p.locator(x).filter({ hasText: t }).first().waitFor();
      async function hit(sel) {
        const n = p.locator(sel).first();
        if (phone) await n.tap();
        else {
          await n.focus();
          await p.keyboard.press("Enter");
        }
        if (film) await p.waitForTimeout(250);
      }
      const act = (x) => hit('[data-cmd="' + x + '"]');
      async function snap(slug, sel) {
        await p.locator(sel).scrollIntoViewIfNeeded();
        if (film) await p.waitForTimeout(650);
        if (capture)
          await p.screenshot({
            path: path.join(
              __dirname,
              "mizuwa-" + (phone ? "phone-" : "") + slug + ".jpg",
            ),
            quality: 85,
          });
      }
      const street = "walk.html#at/mizuwa.html%23mill",
        route = phone ? "route-08" : "route-11";
      if (phone) {
        await go("school.html#unit/" + route);
        await hit('#unit-route-08 a[href*="mizuwa.html?study=route-08#mill"]');
      } else {
        await go(street);
        await see("#door-name", "Mizuwa");
        await see("#door-lesson", "drying racks");
        await hit("#door-enter");
      }
      await see(".learn-goal", "Schedule agent jobs");
      assert.equal(
        await p.locator("#unit").getAttribute("href"),
        "school.html#unit/" + route,
      );
      await p.locator(".cover img").evaluate((img) => img.decode());
      await snap("mill", ".cover");
      await hit(".play");
      await act("start0");
      await see("#news", "shares tie");
      await see(".meter", "9 of 9 CPU free");
      await act("start1");
      await act("start0");
      await act("start1");
      await see("#news", "Michi has the smaller");
      await p.reload();
      await see(".progress", "2. Michi");
      await act("start0");
      await act("start1");
      await act("start0");
      await see(".meter", "4 of 18 GB free");
      await act("start1");
      await see("#news", "short 3 CPU");
      await act("ram");
      await see("#news", "drying spaces");
      await act("cpu");
      await see("#bag", "Waterwheel pin");
      await snap("wheel", "#surface");
      await act("room-rain");
      for (const i of [1, 0, 1, 0]) await act("start" + i);
      await see("#receipt", "3 jobs started");
      await see("#news", "short 2 GB");
      await act("switch");
      for (const i of [1, 0, 1, 1]) await act("start" + i);
      await see("#receipt", "4 jobs started");
      await act("reason-count");
      await see("#news", "different fractions");
      await act("reason-share");
      await see("#bag", "Rain bell");
      await snap("rain", "#receipt");
      await act("room-gate");
      await act("stamp");
      await see("#news", "Lay both");
      await act("lay0");
      await act("lay0");
      await act("stamp");
      await see("#news", "separate benches");
      async function seat(which, where) {
        if (phone) {
          await act("pick" + which);
          await act("lay" + where);
        } else
          await p
            .locator('[data-slip="' + which + '"]')
            .dragTo(p.locator('[data-node="' + where + '"]'));
      }
      await seat(1, 1);
      await act("stamp");
      await see("#receipt", "0 CPU and 0 GB");
      await act("probe");
      await see("#receipt", "both test trays");
      await snap("pending", "#surface");
      await p.reload();
      await see("#receipt", "Probe receipt");
      await act("dry");
      await seat(0, 1);
      await seat(1, 0);
      await act("stamp");
      await see("#news", "Another seating fits");
      await seat(0, 0);
      await seat(1, 1);
      await act("stamp");
      await see("#receipt", "Worker receipts · 0/2");
      await act("dispatch1");
      await see("#receipt", "Seal proof signed at West");
      await p.reload();
      await see("#receipt", "1/2");
      await act("dispatch0");
      await act("return-pair");
      await see("#receipt", "Crane → East");
      await act("mirror");
      await seat(0, 1);
      await seat(1, 0);
      await act("stamp");
      await act("probe");
      await act("dry");
      await act("stamp");
      await act("dispatch0");
      await act("dispatch1");
      await act("return-pair");
      await see("#bag", "Twin-crane seal");
      await see("#receipt", "Crane → West");
      await snap("seal", "#receipt");
      await p.reload();
      await see("#bag", "Twin-crane seal");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await act("room-charter");
      for (const [boost, weight, want] of [
        ["cpu", 3, "3 sheets, 1 stamp"],
        ["ram", 2, "3 sheets, 2 stamps"],
        ["ram", 3, "4 sheets, 1 stamp"],
      ]) {
        await act("boost-" + boost);
        await act("weight-" + weight);
        for (let i = 0; i < 5; i++) await act("ring");
        await see("#receipt", want);
        if (boost === "cpu") await see("#receipt", "short 1 GB");
      }
      await see("#bag", "Golden paper fan");
      await snap("charter", "#receipt");
      await p.reload();
      await see("#receipt", "12/18");
      await p.selectOption("#room", "gate");
      const dl = p.waitForEvent("download");
      await hit("a[download]");
      assert.deepEqual(
        fs.readFileSync(await (await dl).path()),
        fs.readFileSync(path.join(__dirname, "../dist/examples/mizuwa_ray.py")),
      );
      const receipt = await (
        await p.request.get(new URL("mizuwa-native.json", base).href)
      ).json();
      assert.deepEqual(receipt.workerReceipts, ["East", "West"]);
      await hit("#rewind");
      await see("#room-title", "Kappa");
      await see("#surface", "Daylight order");
      await see("#bag", "Twin-crane seal");
      await hit("#unit");
      await p.waitForURL("**/school.html#unit/" + route);
      await go(street);
      await see("#door-name", "Mizuwa Paper Mill");
      assert.equal(
        await p.evaluate(() =>
          TownTrail.collect(
            JSON.parse(document.getElementById("trail-quests").textContent),
          )
            .find((x) => x.url === "mizuwa.html#mill")
            .done(),
        ),
        true,
      );
      await go("bento.html");
      await hit('footer a[href="mizuwa.html#mill"]');
      await hit('footer a[href="field-note-132.html"]');
      await see("h1", "silent wheel");
      await p.locator("town-flow").waitFor();
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-y",
          "-loglevel",
          "error",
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
          path.join(__dirname, "mizuwa.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        "street or course entrance, paper trace, rejected turns, rain replays, both kappa orders, wrong benches, full-slot probe, reload, all four pins, the five-bell charter, download, article and return path.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
