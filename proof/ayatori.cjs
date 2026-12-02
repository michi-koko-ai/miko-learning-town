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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "ayatori-")),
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
              "ayatori-" + (phone ? "phone-" : "") + name + ".jpg",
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
        await act("#first-walk-start");
        await act('a[href="ayatori.html#theatre"]');
        await see(".poster", "You’ll learn");
        await q(".poster img").evaluate((i) => i.decode());
        await shot("arrival", "#theatre");
        await act('a[href="#play"]');
        assert(await q('[data-act="2"]').isDisabled());
        assert(await q("#print").isHidden());
        // The nested call returns to the director only after the specialist finishes.
        await act("#michi");
        await see("#local", "PLUM-A17");
        await q("#envelope").selectOption("send-slip");
        await act("#keeper");
        await see("#owner", "Bellkeeper holds");
        await act("#ring");
        await see("#ledger", "PLUM-A17");
        await act("#michi");
        await see("#owner", "Michi holds");
        await see("#last", "returned");
        await shot("returned", "#rehearsal");
        await see("#michi-task", "Reply to guest");
        await act("#michi");
        await act('[data-answer="empty"]');
        await see("#feedback", "Look again");
        assert(await q('[data-act="1"]').isDisabled());
        await act('[data-answer="ready"]');
        await see("#feedback", "Sparrow");
        await act("#next");
        // First try the curtain edge. No specialist ran. Then wire it and pass a wrong slip.
        await q("#edge").selectOption("wire-curtain");
        await act("#lookup");
        await act("#send");
        await see("#last", "No bellkeeper ran");
        await act('[data-answer="empty"]');
        assert(await q('[data-act="2"]').isDisabled());
        await q("#order").selectOption("mint");
        await act("#restart");
        await act("#lookup");
        await q("#envelope").selectOption("send-other");
        await act("#send");
        await act("#ring");
        await see("#last", "could not verify");
        await see("#pocket", "PLUM-A17");
        await see("#guest", "Sora");
        await act("#finish");
        await act('[data-answer="empty"]');
        await see("#feedback", "New rehearsal");
        await page.reload();
        await see("#goal", "matching slip");
        await act("#restart");
        await act("#lookup");
        await q("#envelope").selectOption("send-slip");
        await act("#send");
        await act("#ring");
        await act("#ring");
        await see("#counts", "2 bell calls");
        await see("#ledger", "MINT-A71");
        await act("#finish");
        await act('[data-answer="ready"]');
        await see("#feedback", "Tanuki");
        await act("#next");
        // A handoff can keep bouncing even though none of the actors has a pickup receipt.
        await act("#send");
        await act("#back");
        await act("#send");
        await see("#owner", "Visit limit reached");
        await see("#ledger", "Empty");
        await act('[data-answer="capped"]');
        await shot("loop", "#rehearsal");
        await act("#restart");
        await act("#lookup");
        await q("#envelope").selectOption("send-slip");
        await act("#send");
        await act("#ring");
        await act("#finish");
        await act('[data-answer="ready"]');
        await see("#feedback", "Kitsune");
        await act("#next");
        await act("#tour");
        await see("#score", "1 / 6");
        await q("#cases details").first().locator("summary").click();
        await see("#cases details[open]", "Empty".toLowerCase());
        await shot("tour", "#festival");
        await q("#pack").selectOption("receipt");
        assert(await q("#bill").isHidden());
        await q("#mismatch").selectOption("return");
        await act("#tour");
        await see("#score", "5 / 6");
        await q("#existing").selectOption("inspect");
        await act("#tour");
        await see("#score", "6 / 6");
        await see("#prizes", "Moon performance ticket earned");
        assert.equal(await q("#album .earned").count(), 3);
        await file("#bill", "bill.json");
        await file("#print", "ticket.png");
        const png = fs.readFileSync(path.join(dir, "ticket.png"));
        assert.equal(png.readUInt32BE(16), 1000);
        assert.equal(png.readUInt32BE(20), 560);
        await act("#native > summary");
        for (const [mode, steps, summary] of [
          ["call", 5, "end_turn · Pickup ledger PLUM-A17"],
          ["graph", 4, "completed · Pickup ledger PLUM-A17"],
          ["empty", 4, "completed · Pickup ledger empty"],
          ["carry", 5, "completed · Pickup ledger PLUM-A17"],
          ["bounce", 6, "failed · Pickup ledger empty"],
        ]) {
          await q("#recording:enabled").selectOption(mode);
          await act("#advance");
          await act("#rewind");
          await see("#native-row", "shown 0");
          for (let j = 0; j < steps; j++) await act("#advance");
          await see("#native-result", summary);
          assert(await q("#advance").isDisabled());
        }
        await shot("recording", "#native");
        await file('a[href="examples/ayatori-strands.json"]', "archive.json");
        await file(
          'a[href="examples/ayatori_strands.py"]',
          "ayatori_strands.py",
        );
        await file('a[href="examples/ayatori.mjs"]', "ayatori.mjs");
        const rows = execFileSync(
          process.env.AYATORI_PYTHON || "python3",
          ["ayatori_strands.py"],
          { cwd: dir, encoding: "utf8" },
        )
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line));
        assert.deepEqual(
          rows,
          JSON.parse(fs.readFileSync(path.join(dir, "archive.json"))),
        );
        assert.match(
          execFileSync(process.execPath, ["ayatori.mjs", "bill.json"], {
            cwd: dir,
            encoding: "utf8",
          }),
          /six guest performances/,
        );
        const altered = JSON.parse(
          fs.readFileSync(path.join(dir, "bill.json")),
        );
        altered.performances[0].ledger = [];
        fs.writeFileSync(path.join(dir, "fake.json"), JSON.stringify(altered));
        assert.notEqual(
          spawnSync(process.execPath, ["ayatori.mjs", "fake.json"], {
            cwd: dir,
          }).status,
          0,
        );
        await page.reload();
        await see("#score", "6 / 6");
        await act('[data-act="0"]');
        await act("#restart");
        await see("#prizes", "Moon performance ticket earned");
        await page.goto(base + "walk.html#at/ayatori.html%23theatre");
        await see("#door-name", "Ayatori Thread Theatre");
        await act("#door-enter");
        await see(".lesson-purpose", "Koko holds the bell");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Ayatori Thread Theatre");
        await page.goto(base + "pocket-map.html");
        const l = page.getByRole("link", {
          name: "Compare specialist calls, graphs and swarms at Ayatori",
          includeHidden: true,
        });
        await l.locator("xpath=ancestor::details[1]/summary").click();
        await l.click();
        assert(page.url().includes("study=route-08"));
        await page.goto(base + "bunko.html");
        await act('a[href="ayatori.html#theatre"]');
        await act('a[href="field-note-184.html"]');
        await see("h1", "The string that stayed with Michi");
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
            path.join(__dirname, "ayatori.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "Town entry, call return, graph evidence, capped swarm, six guest repairs, five real SDK recordings, PNG ticket, playbill and physical course doors.",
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
