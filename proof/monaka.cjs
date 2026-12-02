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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "monaka-")),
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
              "monaka-" + (phone ? "phone-" : "") + name + ".jpg",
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
        await page.goto(base);
        await act("#first-walk-start");
        await see("h1", "Koko’s first walk");
        await act('a[href="monaka.html#kitchen"]');
        await see("h1", "Monaka Wafer Kitchen");
        await see("#kitchen", "Which one can Koko finish");
        assert(
          await q(".hero img").evaluate(async (img) => {
            await img.decode();
            return img.naturalWidth === 1200;
          }),
        );
        await shot("arrival", "#kitchen");
        await act('a[href="#counter"]');
        await act('[data-step="1"]');
        await see("#demo", "Open shell · Waiting");
        await act('[data-step="2"]');
        await see("#demo", "Filled shell · Waiting");
        await act('[data-step="3"]');
        await see("#demo", "Finished wafer · Ready");
        await act('[data-action="press"]');
        await see("#lamp", "Ready");
        await see("#turn-flow", "Filled shell → Finished wafer");
        assert(await q('[data-action="fill"]').isDisabled());
        await q("#guest").selectOption("michi");
        await see("#lamp", "Waiting");
        await act('[data-action="press"]');
        await see("#turn-flow", "Open shell → Empty tray");
        await page.reload();
        await see("#turn-flow", "Open shell → Empty tray");
        await q("#guest").selectOption("koko");
        await see("#lamp", "Ready");
        await shot("order", "#counter");
        await act("#fresh");
        for (let i = 0; i < 6; i++) await act('[data-action="fill"]');
        await see("#counter-status", "six-move budget");
        assert(await q('[data-action="press"]').isDisabled());
        await act("#reset-order");
        await see("#journal", "Lay a shell → Add bean paste");
        assert(await q('[data-room="2"]').isDisabled());
        await act("#moth-test");
        await see("#judgment", "returned Waiting");
        await q("#last").selectOption("press");
        await act("#moth-test");
        await see("#judgment", "observation as your evidence");
        await q("#evidence").selectOption("receipt");
        await act("#moth-test");
        await see("#judgment", "Wafer Moth seal");
        await act("#deeper");
        await see("#spirit", "Bean Fox");
        await act('[data-probe="press"]');
        await act("#probe");
        await see("#judgment", "Both final lamps agree");
        await act("#clear");
        await act('[data-probe="fill"]');
        await act('[data-probe="press"]');
        await act("#probe");
        await see("#judgment", "Bean Fox seal");
        assert.equal(await q("#pair>div").count(), 2);
        await shot("fox", "#cellar");
        await page.reload();
        await see("#spirit", "Bean Fox");
        await act("#deeper");
        await see("#spirit", "Plum Crane");
        await act('a[href="#blueprint"]');
        await act("#check");
        await see("#verdict", "Lay a shell → Press the lid");
        await act("#trace");
        await see("#witness", "kitchen Waiting · diagram Ready");
        await q('[data-row="1"][data-edge="2"]').selectOption("0");
        await act("#check");
        await see(
          "#verdict",
          "Lay a shell → Add bean paste → Add bean paste → Press the lid",
        );
        await act("#trace");
        await see("#witness", "kitchen Ready · diagram Waiting");
        await shot("diagram", "#blueprint");
        await page.reload();
        assert.equal(
          await q('[data-row="1"][data-edge="2"]').inputValue(),
          "0",
        );
        await q('[data-row="2"][data-edge="1"]').selectOption("2");
        await act("#check");
        await see("#verdict", "4 pairs of states");
        await see("#trophy", "Plum Crane apron");
        await act('[data-lamp="ready"]');
        await see("#lesson-result", "different lamp");
        const nextQuery = await q("#lesson-query").innerText();
        await page.reload();
        await see("#lesson-query", nextQuery);
        while (await q('[data-lamp="waiting"]').isVisible())
          await act('[data-lamp="waiting"]');
        await act("#conjecture");
        await see(
          "#lesson-claims",
          "counterexample · Lay a shell → Add bean paste → Press the lid",
        );
        await act("#finish-learning");
        await see("#lesson-result", "31 distinct kitchen queries");
        await see(
          "#lesson-claims",
          "4-state diagram · every reachable pair agrees",
        );
        await shot("teacher", "#schoolhouse");
        await act("#use-learned");
        await see("#lesson-result", "Learned recipe installed");
        await act("#restart-learning");
        assert(await q("#use-learned").isDisabled());
        await act("#deploy");
        await see("#shift-result", "Still waiting");
        await see("#totals", "7 of 121 histories served · 228");
        await q("#recall").selectOption("true");
        await act("#deploy");
        await see("#shift-result", "Guest served");
        await see("#shift-tools", "Press the lid → kitchen Ready");
        await see("#totals", "65 of 121 histories served · 210");
        await shot("shift", "#shift");
        await file("#download", "monaka-shift.json");
        await act("#shift details summary");
        for (const n of ["monaka.mjs", "monaka_learn.py"])
          await file('a[href="examples/' + n + '"]', n);
        assert.match(
          execFileSync(process.execPath, ["monaka.mjs", "monaka-shift.json"], {
            cwd: dir,
            encoding: "utf8",
          }),
          /Verified 121/,
        );
        assert.match(
          execFileSync("python3", ["monaka_learn.py", "monaka-shift.json"], {
            cwd: dir,
            encoding: "utf8",
          }),
          /Verified the guest and 242 planner runs/,
        );
        assert.match(
          execFileSync("python3", ["monaka_learn.py"], {
            cwd: dir,
            encoding: "utf8",
          }),
          /4 membership queries: 31/,
        );
        const rep = JSON.parse(
          fs.readFileSync(path.join(dir, "monaka-shift.json")),
        );
        rep.panel[1].served += 1;
        fs.writeFileSync(path.join(dir, "bad.json"), JSON.stringify(rep));
        for (const [cmd, n] of [
          [process.execPath, "monaka.mjs"],
          ["python3", "monaka_learn.py"],
        ])
          assert.notEqual(
            spawnSync(cmd, [n, "bad.json"], { cwd: dir }).status,
            0,
          );
        await q("#budget").selectOption("3");
        await act("#deploy");
        await see("#totals", "121 of 121 histories served · 266");
        await q("#past").selectOption("current");
        await act("#deploy");
        await see("#shift-result", "Guest served");
        await act("#fresh");
        assert(await q("#download").isDisabled());
        await act("#replay-floors");
        await see("#spirit", "Wafer Moth");
        await see("#trophy", "Plum Crane apron");
        assert(await q('[data-room="1"]').isDisabled());
        await act('a[href="field-note-180.html"]:visible');
        await see("h1", "Two trays, one lamp");
        await q("town-flow").waitFor();
        await page.goto(base + "walk.html#at/monaka.html%23kitchen");
        await see("#door-name", "Monaka Wafer Kitchen");
        await act("#door-enter");
        await see(".lesson-purpose", "Two trays say Waiting");
        await see("#trophy", "Plum Crane apron");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Monaka Wafer Kitchen");
        await page.goto(base + "pocket-map.html");
        await act(
          '#intermediate li:has(a[href*="monaka.html"]) details summary',
        );
        await page
          .getByRole("link", {
            name: /Finish a wafer from its saved guest history/,
          })
          .click();
        await see("h1", "Monaka Wafer Kitchen");
        assert(page.url().includes("study=route-04"));
        await page.goto(base + "breakfast-order.html");
        await act('a[href="monaka.html#kitchen"]');
        await see("h1", "Monaka Wafer Kitchen");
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
            path.join(__dirname, "monaka.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "town, illustrated recipe, separate guests, interruption, move budget, three pantry spirits, failed experiments, witnessed repairs, deployed planner, independent downloaded Python replay, course link and return to street.",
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
