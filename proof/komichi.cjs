const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync, spawnSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const phone = width === 375,
        viewport = { width, height: phone ? 812 : 820 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "komichi-")),
        film = capture && !phone;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size: viewport } } : {}),
      });
      try {
        const page = await ctx.newPage(),
          q = (s) => page.locator(s),
          errors = [],
          video = page.video();
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("response", (r) => {
          if (r.url().startsWith(base) && r.status() >= 400)
            errors.push(r.status() + " " + r.url());
        });
        async function act(s) {
          const b = q(s).and(q(":not(:disabled)"));
          await b.waitFor();
          if (phone) await b.tap();
          else await b.press("Enter");
        }
        const see = async (s, t) => {
          try {
            await q(s).filter({ hasText: t }).first().waitFor();
          } catch (e) {
            throw Error(page.url() + " " + s + " " + t + " " + e);
          }
        };
        async function shot(name, anchor) {
          if (!capture) return;
          await q(anchor).evaluate((e) => e.scrollIntoView({ block: "start" }));
          assert(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          await page.screenshot({
            path: path.join(
              __dirname,
              "komichi-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 84,
          });
          if (film) await page.waitForTimeout(1400);
        }
        async function file(s, name) {
          const event = page.waitForEvent("download");
          await act(s);
          await (await event).saveAs(path.join(dir, name));
        }
        page.setDefaultTimeout(14000);
        const dirMove = async (n) => act('[data-dir="' + n + '"]');
        await page.goto(base);
        await see("#learn-title", "What is an AI agent?");
        await act('a[href="first-walk.html#study-order"]');
        await see("#study-order", "What will I learn in this town?");
        assert.equal(await q("#study-order + p + ol > li").count(), 4);
        await shot("study-route", "#study-order");
        await page.goto(base);
        await act("#first-walk-start");
        await act('a[href="komichi.html#crossing"]');
        await see("h1", "Komichi Bridge Couriers");
        await see(".hero", "You’ll learn");
        await q(".hero img").evaluate((img) => img.decode());
        await shot("arrival", "#crossing");
        await act('a[href="#play"]');
        await q("#board .tile").first().waitFor();
        assert.equal(await q("#board .tile").count(), 35);
        await dirMove(1);
        await see("#positions", "Koko F1 · Paper G1 · Real deliveries 0");
        await see("#r-runtime", "No physical delivery");
        await shot("draw", "#play");
        await act("#real");
        if (phone) await dirMove(1);
        else {
          await q("#board").focus();
          await page.keyboard.press("ArrowRight");
        }
        await see("#positions", "Real deliveries 1");
        await act("#next");
        const route = [0, 1, 1, 0, 0, 0, 1];
        await act("#real");
        for (const n of route) await dirMove(n);
        await see("#hint", "Replay this crossing");
        assert(await q('[data-room="2"]').isDisabled());
        await act("#reset");
        for (const n of route) await dirMove(n);
        await act("#real");
        for (const n of route) await dirMove(n);
        await see("#badges", "1 / 3");
        await act("#next");
        await dirMove(0);
        await see("#last", "Blocked");
        await act("#bell");
        await act("#paper");
        await dirMove(0);
        await see("#last", "F4 → F4");
        await act("#real");
        await dirMove(0);
        await see("#last", "F4 → F3");
        await shot("kappa", "#play");
        await act("#fold");
        await act("#paper");
        await dirMove(0);
        await see("#last", "F4 → F3");
        await act("#real");
        for (const n of [0, 0, 1]) await dirMove(n);
        await see("#badges", "2 / 3");
        await act("#next");
        await act("#dispatch");
        assert(!(await q("#service").innerText()).includes("7 / 7"));
        await q("#probe").check();
        await q("#repair").check();
        await act("#dispatch");
        await see("#service", "7 / 7");
        await act("#claim");
        await see("#claim-result", "Both positions agree");
        await q("#guest").selectOption("1");
        const mismatch = await q("#receipt option")
          .filter({ hasText: "mismatch" })
          .first()
          .getAttribute("value");
        await q("#receipt").selectOption(mismatch);
        await act("#claim");
        await see("#badges", "Moon Courier pin earned");
        await shot("moon", "#dispatcher");
        await page.reload();
        await see("#badges", "Moon Courier pin earned");
        await act('[data-room="1"]');
        await act("#reset");
        await see("#badges", "Moon Courier pin earned");
        await act("#workshop summary");
        for (let i = 0; i < 3; i++) await act("#backup");
        await see("#math", "0.0855. Real deliveries 1");
        await q("#change").selectOption("closure");
        await q("#seed").fill("11");
        await q("#backups").selectOption("5");
        await q("#bonus").selectOption("0.006");
        await act("#lab button");
        await see("#results", "Dyna-Q+");
        assert.equal(await q("#results tbody tr").count(), 5);
        await shot("workshop", "#workshop");
        await file("#download", "shift.json");
        await file('a[download][href="examples/komichi.mjs"]', "komichi.mjs");
        await file(
          'a[download][href="examples/komichi_courier.py"]',
          "komichi_courier.py",
        );
        const record = JSON.parse(
          fs.readFileSync(path.join(dir, "shift.json")),
        );
        assert.deepEqual(record.options, {
          change: "closure",
          seed: 11,
          backups: 5,
          bonus: 0.006,
        });
        assert.equal(record.race.plus.planning, 8000);
        record.race.plus.after++;
        fs.writeFileSync(
          path.join(dir, "altered.json"),
          JSON.stringify(record),
        );
        for (const [cmd, name] of [
          [process.execPath, "komichi.mjs"],
          ["python3", "komichi_courier.py"],
        ]) {
          execFileSync(cmd, [name, "shift.json"], { cwd: dir });
          assert.notEqual(
            spawnSync(cmd, [name, "altered.json"], { cwd: dir }).status,
            0,
          );
        }
        await q("#seed").fill("12");
        assert(await q("#download").isHidden());
        await page.goto(base + "walk.html#at/komichi.html%23crossing");
        await see("#door-name", "Komichi Bridge Couriers");
        await act("#door-enter");
        await see(".lesson-purpose", "deliver wafers");
        await see("#badges", "Moon Courier pin earned");
        await page.goto(base + "pocket-map.html");
        const course = q("a").filter({
          hasText: "Repair Koko’s route when the footbridge opens",
        });
        await course.locator("xpath=ancestor::details[1]/summary").click();
        await course.click();
        assert(page.url().includes("study=route-06"));
        await page.goto(base + "monaka.html");
        await act('a[href="komichi.html#crossing"]');
        await see("h1", "Komichi Bridge Couriers");
        await act('a[href="field-note-181.html"]');
        await see("h1", "The bridge on Koko’s paper map");
        await q("town-flow").waitFor();
        assert.deepEqual(errors, []);
        if (film) {
          await page.close();
          await ctx.close();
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
            "27",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path.join(__dirname, "komichi.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "Fresh town, prediction and receipt, three spirit gifts, changed bridge, seven guest routes, five learners, native JS and Python replay, persisted pin and street and course entries.",
        );
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
