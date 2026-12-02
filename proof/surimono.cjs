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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "surimono-")),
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
              "surimono-" + (phone ? "phone-" : "") + name + ".jpg",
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
        await see(".welcome-copy", "Learning goal");
        await act("#first-walk-start");
        await act('a[href="surimono.html#press"]');
        await see("h1", "Surimono Print House");
        await see(".hero", "You’ll learn");
        await q(".hero img").evaluate((img) => img.decode());
        await shot("arrival", "#press");
        await act('a[href="#worktable"]');
        // First ring too early, then deliberately try the same order with late ink.
        await act("#bell");
        await act("#step");
        await act("#read");
        await see("#receipt", "Empty · tool idle");
        assert(await q('[data-room="1"]').isDisabled());
        await act("#restart");
        await act("#step");
        await see("#rack", "INK-P17");
        await see("#tool", "Waiting");
        await act("#bell");
        await see("#turn", "stopping");
        await act("#step");
        await see("#turn", "interrupted");
        await see("#tool", "error");
        await act("#read");
        await see("#receipt", "INK-P17");
        await shot("late", "#hands");
        await act("#next");
        await q("#pick").selectOption("1");
        await act("#bell");
        await see("#hint", "Reset this run");
        await act("#restart");
        await act("#bell");
        await act("#step");
        await q("#pick").selectOption("1");
        await act("#step");
        await page.reload();
        assert.equal(await q("#pick").inputValue(), "1");
        await see("#rack", "INK-P18");
        await act("#step");
        await q("#pick").selectOption("0");
        await act("#read");
        await see("#rewards", "1 / 3");
        await shot("sparrow", "#hands");
        await act("#next");
        await act("#bell");
        await act("#step");
        await act("#step");
        await act("#read");
        await see("#receipt", "INK-P17");
        await act("#repair");
        await act("#bell");
        await act("#step");
        await act("#read");
        await see("#receipt", "Empty · tool idle");
        await see("#rewards", "2 / 3");
        await shot("turtle", "#hands");
        await act("#next");
        await act("#deploy");
        assert(!(await q("#score").innerText()).includes("7 / 7"));
        for (const id of ["checkTray", "matchOrder", "waitIdle"])
          await q("#" + id).check();
        assert(await q("#save").isDisabled());
        await act("#deploy");
        await see("#score", "7 / 7");
        await q("#case").selectOption("3");
        await q("#exhibit").selectOption("INK-P17");
        await act("#claim");
        assert(await q("#postcard").isHidden());
        await q("#exhibit").selectOption("INK-P18");
        await act("#claim");
        await see("#rewards", "Pressed-flower pin earned");
        await shot("moon", "#night");
        await file("#postcard", "album.png");
        const png = fs.readFileSync(path.join(dir, "album.png"));
        assert.equal(png.readUInt32BE(16), 1080);
        assert.equal(png.readUInt32BE(20), 620);
        await file("#save", "shift.json");
        await file('a[href="examples/surimono.mjs"]', "surimono.mjs");
        await file('a[href="examples/surimono_press.py"]', "surimono_press.py");
        const ticket = JSON.parse(
          fs.readFileSync(path.join(dir, "shift.json")),
        );
        assert.equal(Object.keys(ticket.evidence).length, 5);
        ticket.results[0].answer = "printed";
        fs.writeFileSync(path.join(dir, "bad.json"), JSON.stringify(ticket));
        for (const [cmd, name] of [
          [process.execPath, "surimono.mjs"],
          ["python3", "surimono_press.py"],
        ]) {
          execFileSync(cmd, [name, "shift.json"], { cwd: dir });
          assert.notEqual(
            spawnSync(cmd, [name, "bad.json"], { cwd: dir }).status,
            0,
          );
        }
        await act("#lab > summary");
        await see(
          "#native-note",
          "1 physical card. Final message: assistant aborted",
        );
        await q("#timing").selectOption("before-print");
        await see("#native-note", "0 physical cards");
        await q("#before").uncheck();
        await see("#native-note", "1 physical card");
        await see("#tape", "Tool returned an error");
        await shot("pi", "#lab");
        await file('a[href="examples/surimono-pi.mjs"]', "surimono-pi.mjs");
        await file('a[href="examples/surimono-pi.json"]', "pi.json");
        const piProject =
          process.env.PI_PROJECT ||
          (process.env.PI_AGENT_ENTRY
            ? path.resolve(path.dirname(process.env.PI_AGENT_ENTRY), "..")
            : process.cwd());
        const rows = execFileSync(
          process.execPath,
          ["surimono-pi.mjs", piProject],
          { cwd: dir, encoding: "utf8" },
        )
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line));
        assert.deepEqual(
          rows,
          JSON.parse(fs.readFileSync(path.join(dir, "pi.json"))),
        );
        assert.equal(rows.length, 12);
        await page.reload();
        await see("#rewards", "Pressed-flower pin earned");
        await act('[data-room="0"]');
        await act("#restart");
        assert.equal(await q(".album .earned").count(), 3);
        await see("#rack", "No cards");
        await page.goto(base + "walk.html#at/surimono.html%23press");
        await see("#door-name", "Surimono Print House");
        await act("#door-enter");
        await see(".lesson-purpose", "Was her plum card already printed");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Surimono Print House");
        await page.goto(base + "pocket-map.html");
        const course = page.getByRole("link", {
          name: "Reconcile interrupted print jobs against the physical ledger",
          includeHidden: true,
        });
        await course.locator("xpath=ancestor::details[1]/summary").click();
        await course.click();
        assert(page.url().includes("study=route-10"));
        await page.goto(base + "komichi.html");
        await act('a[href="surimono.html#press"]');
        await act('a[href="field-note-182.html"]');
        await see("h1", "The bell that rang after the ink");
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
            path.join(__dirname, "surimono.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "Fresh town, two stop timings, two Koko orders, saved focus, repaired print check, seven service cases, earned PNG album, native Pi replay, SQLite ledger, permanent gift and physical street and course doors.",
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
