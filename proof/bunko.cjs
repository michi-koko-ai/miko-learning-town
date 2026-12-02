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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "bunko-")),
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
              "bunko-" + (phone ? "phone-" : "") + name + ".jpg",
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
        page.setDefaultTimeout(16000);
        await page.goto(base);
        await see("#learn-title", "What is an AI agent");
        await act("#breakfast-start");
        await see(".heading", "An agent is a program");
        await q("#preview-tray:enabled").waitFor();
        for (const [value, answer] of [
          ["dear", "before spending"],
          ["empty", "another shop"],
          ["ready", "can afford"],
        ]) {
          await q("#preview-tray").selectOption(value);
          await see("#preview-turn", answer);
        }
        await shot("bakery", ".heading");
        await page.goto(base);
        await act("#first-walk-start");
        await act('a[href="bunko.html#canal"]');
        await see(".intro", "You’ll learn");
        await q(".map img").evaluate((img) => img.decode());
        await shot("arrival", "#canal");
        await act('a[href="#play"]');
        assert(await q('[data-room="1"]').isDisabled());
        await act("#write");
        if (phone) await act('[data-dock="west"]');
        else {
          await q('[data-dock="station"]').focus();
          await page.keyboard.press("ArrowLeft");
        }
        assert.equal(await q("#cat").evaluate((e) => e.style.left), "17%");
        await act("#read");
        await see("#receipt", "Willow from West boat page 1");
        await q("#own").check();
        await act("#read");
        await see("#receipt", "needs 2");
        await shot("pending", "#walk");
        await act("#copy");
        await act("#read");
        await see("#receipt", "Maple from West boat page 2");
        await act("#next");
        await act("#read");
        await act('[data-walk="west"]');
        await act("#read");
        await see("#receipt", "Maple from West");
        await q("#seen").check();
        await act("#read");
        await see("#receipt", "needs 3");
        await act("#forward");
        await act("#other");
        await act('[data-walk="east"]');
        await act("#read");
        await see("#receipt", "Lotus from East");
        await see("#shelves", "Pine");
        await act('[data-walk="station"]');
        await act("#read");
        await see("#receipt", "Pine from Station");
        await act("#next");
        await act("#pack");
        await act("#switch-clerk");
        await act("#read");
        await see("#receipt", "Willow from West");
        await page.reload();
        await see("#title", "right bookmark");
        await act("#restore");
        await act("#read");
        await see("#receipt", "needs 2");
        await act("#forward");
        await see("#receipt", "Maple from Station");
        await q("#book").selectOption("ribbon");
        await act("#read");
        await see("#receipt", "Gold");
        await see("#receipt", "requested minimum 0");
        await q("#guest").selectOption("michi");
        await q("#book").selectOption("route");
        await act("#read");
        await see("#receipt", "Willow");
        await see("#receipt", "requested minimum 0");
        await act("#next");
        await act('[data-packet="stub"]');
        await see("#packet-news", "before a dependency");
        await act("#race");
        await see("#score", "4 / 24");
        await act("#award");
        await see("#award-news", "Show an early failure");
        await q("#label-wire").check();
        await q("#stub-wire").check();
        for (const k of ["stub", "label", "label", "poem"])
          await act('[data-packet="' + k + '"]');
        await see("#queue", "Print stub, Pickup label");
        await see("#visible", "Plum poem");
        await shot("dock", "#freight");
        await act('[data-packet="route"]');
        await act("#race");
        await see("#score", "24 / 24");
        await act("#award");
        await see("#gifts", "Moon Heron bookmark earned");
        await file("#souvenir", "bookmarks.png");
        const png = fs.readFileSync(path.join(dir, "bookmarks.png"));
        assert.equal(png.readUInt32BE(16), 1080);
        assert.equal(png.readUInt32BE(20), 520);
        await file("#save", "shift.json");
        await file('a[href="examples/bunko.mjs"]', "bunko.mjs");
        await file('a[href="examples/bunko_boats.py"]', "bunko_boats.py");
        const run = (program, args) =>
          execFileSync(program, args, { cwd: dir, encoding: "utf8" });
        assert.match(
          run(process.execPath, ["bunko.mjs", "shift.json"]),
          /24 arrival orders/,
        );
        assert.match(
          run("python3", ["bunko_boats.py", "shift.json"]),
          /independent packet replay/,
        );
        const changed = JSON.parse(
          fs.readFileSync(path.join(dir, "shift.json")),
        );
        changed.quay.visible = [];
        fs.writeFileSync(
          path.join(dir, "changed.json"),
          JSON.stringify(changed),
        );
        for (const [cmd, script] of [
          [process.execPath, "bunko.mjs"],
          ["python3", "bunko_boats.py"],
        ]) {
          assert.notEqual(
            spawnSync(cmd, [script, "changed.json"], { cwd: dir }).status,
            0,
          );
        }
        await act("#workshop > summary");
        await see("#native", "Willow");
        await q("#mode").selectOption("1");
        await see("#native", "Maple");
        await shot("thread", "#workshop");
        await file('a[href="examples/bunko-graph.json"]', "runs.json");
        await file('a[href="examples/bunko_thread.py"]', "bunko_thread.py");
        const native = run(
          process.env.BUNKO_PYTHON || process.env.HIBIKI_PYTHON || "python3",
          ["bunko_thread.py"],
        )
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line));
        assert.deepEqual(
          native,
          JSON.parse(fs.readFileSync(path.join(dir, "runs.json"))),
        );
        await page.reload();
        await see("#gifts", "Moon Heron bookmark earned");
        await act('[data-room="0"]');
        await act("#reset");
        assert.equal(await q("#collection .earned").count(), 3);
        await page.goto(base + "walk.html#at/bunko.html%23canal");
        await see("#door-name", "Bunko Canal Bookboats");
        await act("#door-enter");
        await see(".lesson-purpose", "send her to Willow");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Bunko Canal Bookboats");
        await page.goto(base + "pocket-map.html");
        const course = page.getByRole("link", {
          name: "Carry Koko’s memory bookmark across the bookboats",
          includeHidden: true,
        });
        await course.locator("xpath=ancestor::details[1]/summary").click();
        await course.click();
        assert(page.url().includes("study=route-05"));
        await page.goto(base + "surimono.html");
        await act('a[href="bunko.html#canal"]');
        await act('a[href="field-note-183.html"]');
        await see("h1", "The page on the other boat");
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
            path.join(__dirname, "bunko.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "Town, bakery model loop, three memory crossings, handoff, two books and threads, Moon Heron, native replays, PNG, and street and curriculum doors.",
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
