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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "kumade-")),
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
              "kumade-" + (phone ? "phone-" : "") + name + ".jpg",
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
        await see("#bag", "The harness is the code around the model");
        await act('a[href="kumade.html#fair"]');
        await see(".invitation", "You’ll learn when an agent can combine");
        await q(".map img").evaluate((i) => i.decode());
        await shot("arrival", "#fair");
        const go = (k) => act('.lane [data-place="' + k + '"]');
        const answer = (k) => act('[data-answer="' + k + '"]');
        async function get(k) {
          await go(k);
          for (let j = 0; j < (k === "fan" ? 1 : 3); j++) await act("#work");
        }
        async function nextTicket() {
          await q("#join").selectOption("selected");
          await act("#reset");
        }
        await see("#level", "Beginner");
        assert(await q('[data-round="3"]').isDisabled());
        if (phone) await act('#stalls [data-place="fan"]');
        else await q('#stalls [data-place="wrap"]:enabled').press("ArrowRight");
        await see("#location", "fan stall");
        await act("#work");
        await go("wrap");
        assert.equal(await q("#ledger li").count(), 0);
        await answer("one");
        await see("#feedback", "Check the ticket");
        await answer("waiting");
        await see("#feedback", "unrequested crane");
        await nextTicket();
        await get("fan");
        await go("wrap");
        await answer("one");
        await see("#awards", "1 / 3");
        await act("#next");
        await see("#level", "Intermediate");
        await get("fan");
        await go("crane");
        await act("#work");
        await act("#work");
        await see("#crane-state", "Drying");
        await see("#wrap-state", "1 wrapped");
        await shot("branches", "#play");
        await act("#work");
        await go("wrap");
        assert.equal(await q("#ledger li").count(), 2);
        await answer("extra");
        await nextTicket();
        await go("crane");
        await act("#work");
        await page.reload();
        await see("#crane-state", "Folded");
        await act("#work");
        await act("#work");
        await get("fan");
        await go("wrap");
        assert.equal(await q("#ledger li").count(), 1);
        await see("#ledger", "crane and fan");
        await answer("one");
        await act("#next");
        const sequence = [
          "archive",
          "T08",
          "K12",
          "K12",
          "archive",
          "K12",
          "K12",
          "K12",
        ];
        await act('[data-file="K12"]');
        await see("#letter-count", "1 / 8");
        await see("#filing", "Read both issue numbers");
        for (const [i, k] of sequence.entries()) {
          await act('[data-file="' + k + '"]');
          if (i === 5) {
            await see("#racks", "Awaiting retry for crane");
            await shot("night", "#post");
          }
        }
        await see("#filing", "Already recorded");
        assert.equal(
          await q("#racks .rack").filter({ hasText: "Wrapped 1." }).count(),
          2,
        );
        await act("#to-parade");
        await act("#run");
        await see("#score", "2 / 7");
        await q("#results details").nth(1).locator("summary").click();
        await see("#results details[open]", "First mismatch");
        await shot("parade", "#parade");
        for (const [id, v] of [
          ["scope", "issue"],
          ["gate", "selected"],
          ["failure", "hold"],
          ["seal", "once"],
        ])
          await q("#" + id).selectOption(v);
        assert(await q("#save").isHidden());
        await act("#run");
        await see("#score", "7 / 7");
        await see("#awards", "Moon-fair postcard earned");
        await file("#save", "ledger.json");
        await file("#souvenir", "rake.png");
        const png = fs.readFileSync(path.join(dir, "rake.png"));
        assert.equal(png.readUInt32BE(16), 1000);
        assert.equal(png.readUInt32BE(20), 660);
        await act("#native > summary");
        await q("#lab-rule:enabled").selectOption("any");
        await see("#strands", "#1 fan / #2 crane + fan");
        await see("#langgraph", "#1 fan / #2 crane + fan");
        await q("#lab-ticket").selectOption("fan");
        await q("#lab-rule").selectOption("all");
        await see("#langgraph", "Packages: none");
        await q("#lab-rule").selectOption("fixed");
        await see("#strands", "Selected-branch check");
        await see("#langgraph", "Deferred wrap");
        await see("#music", "step 7");
        await shot("workshop", "#native");
        await file('a[href="examples/kumade.mjs"]', "kumade.mjs");
        await file('a[href="examples/kumade-runs.json"]', "runs.json");
        for (const [lib, key, len] of [
          ["strands", "KUMADE_STRANDS_PYTHON", 12],
          ["langgraph", "KUMADE_LANGGRAPH_PYTHON", 14],
        ]) {
          const name = "kumade_" + lib + ".py";
          await file('a[href="examples/' + name + '"]', name);
          const rows = execFileSync(process.env[key] || "python3", [name], {
            cwd: dir,
            encoding: "utf8",
          })
            .trim()
            .split("\n")
            .map((line) => JSON.parse(line));
          assert.equal(rows.length, len);
          assert.deepEqual(
            rows,
            JSON.parse(fs.readFileSync(path.join(dir, "runs.json")))[lib],
          );
        }
        assert.match(
          execFileSync(process.execPath, ["kumade.mjs", "ledger.json"], {
            cwd: dir,
            encoding: "utf8",
          }),
          /eight night envelopes/,
        );
        const altered = JSON.parse(
          fs.readFileSync(path.join(dir, "ledger.json")),
        );
        altered.performances[0].wraps.T08 = [];
        fs.writeFileSync(path.join(dir, "fake.json"), JSON.stringify(altered));
        assert.notEqual(
          spawnSync(process.execPath, ["kumade.mjs", "fake.json"], { cwd: dir })
            .status,
          0,
        );
        await page.reload();
        await see("#score", "7 / 7");
        await act('[data-round="0"]');
        assert(await q("#souvenir").isVisible());
        await page.goto(base + "walk.html#at/kumade.html%23fair");
        await see("#door-name", "Kumade Lucky Rake Fair");
        await act("#door-enter");
        await see(".lesson-purpose", "nobody requested");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Kumade Lucky Rake Fair");
        await page.goto(base + "pocket-map.html");
        const link = page.getByRole("link", {
          name: "Join the selected helpers at Kumade Lucky Rake Fair",
          includeHidden: true,
        });
        await link.locator("xpath=ancestor::details[1]/summary").click();
        await link.click();
        assert(page.url().includes("study=route-08"));
        await page.goto(base + "ayatori.html");
        await act('a[href="kumade.html#fair"]');
        await act('a[href="field-note-185.html"]');
        await see("h1", "The rake that waited for a crane");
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
            path.join(__dirname, "kumade.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "Town entry, map controls, four rounds, delivery branches, eight slips, seven schedules, 26 reproducible SDK runs, postcard, ledger and course doors.",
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
