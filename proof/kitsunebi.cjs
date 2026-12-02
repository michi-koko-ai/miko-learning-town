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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "kitsunebi-")),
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
              "kitsunebi-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 84,
          });
          if (film) await page.waitForTimeout(1400);
        }
        async function file(s, name) {
          await q(s).and(q(":not(:disabled)")).waitFor();
          try {
            const [download] = await Promise.all([
              page.waitForEvent("download", { timeout: 45000 }),
              act(s),
            ]);
            await download.saveAs(path.join(dir, name));
          } catch (cause) {
            throw new Error(
              "Could not download " + name + " from " + page.url(),
              { cause },
            );
          }
        }
        page.setDefaultTimeout(16000);
        await page.goto(base);
        await see("#learn-title", "What is an AI agent");
        await act("#first-walk-start");
        await see("#bag", "The harness is the code");
        await act('a[href="kitsunebi.html#shrine"]');
        await see(".hero", "Safety means one ticket must never issue twice.");
        await see(".hero", "Liveness means Koko must eventually collect.");
        await q(".scene img").evaluate((i) => i.decode());
        await shot("arrival", "#shrine");
        assert(await q('[data-chapter="3"]').isDisabled());
        assert(await q("#satchel").isHidden());
        if (phone) {
          await act('[data-spot="turn"]');
          await act('[data-spot="issue"]');
        } else {
          await q('[data-spot="issue"]:enabled').press("ArrowRight");
          assert.equal(
            await q('[data-spot="turn"]').getAttribute("aria-pressed"),
            "true",
          );
          await q('[data-spot="turn"]').press("ArrowLeft");
        }
        const a = (k) => act('[data-a="' + k + '"]'),
          answer = (k) => act('[data-j="' + k + '"]'),
          d = (k) => act('[data-desk="' + k + '"]'),
          f = (k) => act('[data-duel="' + k + '"]');
        await act('[data-spot="issue"]');
        await see("#coins", "1 issued");
        await a("issue");
        await answer("prefix");
        await see("#reply", "Count the tool");
        await answer("bad");
        await see("#stars", "1 / 3");
        await act("#next");
        await a("issue");
        assert(await q('[data-a="issue"]').isDisabled());
        await a("wait");
        await a("wait");
        await page.reload();
        await a("wait");
        await answer("prefix");
        assert(await q("#next").isHidden());
        await a("pickup");
        await see("#guest", "Collected");
        await act("#next");
        await a("issue");
        await a("turn");
        assert(await q('[data-a="pickup"]').isDisabled());
        await a("turn");
        await answer("cycle");
        await see("#stars", "3 / 3");
        await shot("cycle", "#play");
        await act("#next");
        await act('[data-predict="no"]');
        await see("#diagnosis", "Rehearse this outcome");
        assert(await q("#satchel").isHidden());
        for (const [m, sky, moves, res] of [
          ["moment", "blink", ["issue", "turn", "turn"], "no"],
          ["scan", "blink", ["turn", "issue", "turn", "turn"], "no"],
          ["atomic", "blink", ["issue", "turn", "pickup"], "yes"],
          ["atomic", "closed", ["issue", "inspect"], "no"],
        ]) {
          await q("#method").selectOption(m);
          await q("#sky").selectOption(sky);
          for (const move of moves) await d(move);
          if (m === "scan") {
            await page.reload();
            await see("#desk-state", "no invitation");
          }
          if (m === "atomic" && sky === "blink") {
            await see("#desk-state", "Dark");
            await see("#desk-state", "Koko collected");
            await shot("invitation", "#expert");
          }
          await act('[data-predict="' + res + '"]');
          await see("#diagnosis", "Witness recorded");
        }
        await see("#final-charm", "seal earned");
        await see("#guard-title", "twin-call mirror");
        for (let hit = 0; hit < 3; hit++) await f("twins");
        await see("#vitals", "0 / 3");
        await see("#guard-title", "Rest");
        await act("#camp");
        await f("twins");
        await f("seal");
        await f("twins");
        await see("#spent", "#1 × 2 / #2 × 1");
        await f("ribbon");
        await f("flash");
        await f("claim");
        await f("listen");
        await f("beat");
        await page.reload();
        await see("#vitals", "2 / 3");
        await f("beat");
        await f("refer");
        await see("#guard-title", "foxfire charm");
        await see("#duel-log", "unresolved ticket");
        await shot("duel", "#duel");
        await file("#book", "book.json");
        await file("#print", "seal.png");
        const png = fs.readFileSync(path.join(dir, "seal.png"));
        assert.equal(png.readUInt32BE(16), 1000);
        assert.equal(png.readUInt32BE(20), 680);
        await act("#lab > summary");
        await q("#seal:enabled").selectOption("true");
        await q("#blinks").selectOption("true");
        await q("#duty").selectOption("weak");
        await q("#which").selectOption("live");
        await see("#checks", "collect · violated");
        while (await q("#step").isEnabled()) await act("#step");
        await see("#loop", "repeat forever");
        assert((await q("#trace li").count()) >= 3);
        await shot("checker", "#lab");
        for (const seal of ["false", "true"])
          for (const blinks of ["false", "true"])
            for (const duty of ["none", "weak", "strong"]) {
              await q("#seal").selectOption(seal);
              await q("#blinks").selectOption(blinks);
              await q("#duty").selectOption(duty);
              assert.equal(
                await q("#checks").innerText(),
                "At most one coin · " +
                  (seal === "true" ? "holds" : "violated") +
                  " | Eventually collect · " +
                  (duty === "strong" || (duty === "weak" && blinks === "false")
                    ? "holds"
                    : "violated"),
              );
            }
        await act("#pi > summary");
        for (const mode of ["parallel", "sequential"])
          for (const rule of ["after", "before", "key"]) {
            await q("#p-mode:enabled").selectOption(mode);
            await q("#p-rule").selectOption(rule);
            const count =
              rule === "after"
                ? 3
                : rule === "before" && mode === "parallel"
                  ? 2
                  : 1;
            await see("#p-restart", count + " in ledger");
          }
        await shot("pi", "#pi");
        await file('a[href="examples/kitsunebi/shrine.mjs"]', "shrine.mjs");
        await file('a[href="examples/kitsunebi-workshop.zip"]', "workshop.zip");
        // The workshop is one user download. Verify every member against its individual public link.
        const members = execFileSync("unzip", ["-Z1", "workshop.zip"], {
          cwd: dir,
          encoding: "utf8",
        })
          .trim()
          .split("\n");
        assert.deepEqual(members, [
          "FoxfireInvite.tla",
          "Kitsunebi.tla",
          "README.md",
          "invite-checks.json",
          "pi-coins.json",
          "pi-coins.mjs",
          "results.json",
          "shrine.mjs",
          "verify.py",
          "verify_invites.py",
        ]);
        for (const name of members) {
          const bytes = execFileSync("unzip", ["-p", "workshop.zip", name], {
            cwd: dir,
          });
          const response = await page.request.get(
            new URL("examples/kitsunebi/" + name, base).href,
          );
          assert(response.ok(), name);
          assert((await response.body()).equals(bytes), name);
          if (name === "shrine.mjs")
            assert(fs.readFileSync(path.join(dir, name)).equals(bytes));
          else fs.writeFileSync(path.join(dir, name), bytes);
        }
        const read = (name) =>
          JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
        assert.match(
          execFileSync(process.execPath, ["shrine.mjs", "book.json"], {
            cwd: dir,
            encoding: "utf8",
          }),
          /four witnessed/,
        );
        const changed = read("book.json");
        assert.equal(changed.fox.final.floor, 3);
        changed.fox.final.coins = 8;
        fs.writeFileSync(path.join(dir, "fake.json"), JSON.stringify(changed));
        assert.notEqual(
          spawnSync(process.execPath, ["shrine.mjs", "fake.json"], { cwd: dir })
            .status,
          0,
        );
        const source = process.env.PI_AGENT_ENTRY
          ? path.dirname(path.dirname(process.env.PI_AGENT_ENTRY))
          : process.env.PI_PACKAGE_ROOT;
        const native = JSON.parse(
          execFileSync(process.execPath, ["pi-coins.mjs", source], {
            cwd: dir,
            encoding: "utf8",
          }),
        );
        assert.deepEqual(native, read("pi-coins.json"));
        if (!phone) {
          const originals = read("results.json"),
            invites = read("invite-checks.json");
          for (const n of ["verify.py", "verify_invites.py"])
            assert.match(
              execFileSync("python3", [n], {
                cwd: dir,
                encoding: "utf8",
                timeout: 150000,
              }),
              /PASS/,
            );
          assert.deepEqual(read("invite-checks.json"), invites);
          const fresh = read("results.json");
          assert.equal(fresh.length, 12);
          // Different valid counterexamples may be produced by TLC builds. Check the promises and witness shape.
          for (const [i, row] of fresh.entries())
            for (const k of ["safe", "live"]) {
              assert.equal(row[k].pass, originals[i][k].pass);
              if (!row[k].pass) assert(row[k].trace.length > 0);
            }
        }
        await page.reload();
        await see("#guard-title", "foxfire charm");
        await act("#camp");
        await file("#book", "again.json");
        assert.deepEqual(read("again.json"), read("book.json"));
        await page.goto(base + "walk.html#at/kitsunebi.html%23shrine");
        await see("#door-name", "Kitsunebi Promise Shrine");
        await act("#door-enter");
        await see(".lesson-purpose", "Which receipts prove a duplicate");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Kitsunebi Promise Shrine");
        await page.goto(base + "pocket-map.html");
        const link = page.getByRole("link", {
          name: "Repair eventual pickup at Kitsunebi Promise Shrine",
          includeHidden: true,
        });
        await link.locator("xpath=ancestor::details[1]/summary").click();
        await link.click();
        assert(page.url().includes("study=route-10"));
        await page.goto(base + "kumade.html");
        await act('a[href="kitsunebi.html#shrine"]');
        await act('a[href="field-note-186.html"]');
        await see("h1", "The coin that could still arrive");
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
            path.join(__dirname, "kitsunebi.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "Town entry, three wishes, four witnessed expert schedules, fox defeat and retry, archive and Pi checks, book, seal, study and street return.",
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
