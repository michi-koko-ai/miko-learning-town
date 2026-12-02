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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "mizufusen-")),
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
        const pick = (i, a) =>
          act('[data-node="' + i + '"][data-arm="' + a + '"]');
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
              "mizufusen-" + (phone ? "phone-" : "") + name + ".jpg",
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
        await act('a[href="sensu.html#shop"]');
        await see("h1", "Sensu Fan Shop");
        await act('a[href="mizufusen.html#stall"]');
        await see("h1", "Balloon Pool");
        assert(
          await q(".hero img").evaluate(async (img) => {
            await img.decode();
            return img.naturalWidth === 1200;
          }),
        );
        await shot("arrival", "#stall");
        await act('a[href="#pond"]');
        await act('[data-hook="1"]');
        await act('[data-bob="0"]');
        await see("#reed-label", "66.7%");
        await see("#pool-result", "caught the balloon");
        await page.reload();
        await see("#pool-count", "1 of 2 tries left");
        await act('[data-bob="1"]');
        await see("#pool-result", "slipped off");
        await see("#pool-count", "1 caught");
        await shot("pool", "#pond");
        await act("#again");
        await act('[data-bob="2"]');
        await see("#reed-label", "66.7%");
        await act("#fresh");
        await act("#fresh");
        await act('[data-bob="0"]');
        await see("#reed-label", "33.3%");
        await act('[data-hook="0"]');
        await act('[data-bob="1"]');
        await see("#pool-result", "stays at 33.3%");
        await act("#math summary");
        await see("#math", "133/120");
        assert(await q('[data-room="2"]').isDisabled());
        await pick(0, 1);
        await act("#test-tree");
        await see("#tree-result", "Revisit");
        await pick(0, 0);
        await act("#test-tree");
        await see("#tree-result", "lights your way");
        await act("#deeper");
        await see("#floor-title", "Ribbon Newt");
        await pick(0, 1);
        await act("#test-tree");
        await see("#tree-result", "After catch");
        await pick(1, 1);
        await act("#test-tree");
        await see("#tree-result", "1.1083");
        await act("#pilot");
        await see("#crossing", "Take");
        assert.equal(await q("#crossing li").count(), 2);
        await act("#pilot-day");
        await shot("tree", "#grotto");
        await page.reload();
        await see("#floor-title", "Ribbon Newt");
        assert.equal(
          await q('[data-node="1"][data-arm="1"]').getAttribute("aria-pressed"),
          "true",
        );
        await act('[data-room="0"]');
        await see("#floor-title", "Bubble Snail");
        await act('[data-room="2"]');
        await see("#floor-title", "Moon Axolotl");
        await act("#test-tree");
        await see("#tree-result", "Revisit");
        for (const i of [0, 1, 3]) await pick(i, 1);
        await act("#test-tree");
        await see("#moon", "Moon-bubble");
        await act("#pilot");
        assert.equal(await q("#crossing li").count(), 3);
        await shot("pilot", ".pilot");
        await file("#plan-download", "mizufusen-plan.json");
        await file(
          'a[href="examples/mizufusen_exact.py"]',
          "mizufusen_exact.py",
        );
        assert.match(
          execFileSync(
            "python3",
            ["mizufusen_exact.py", "mizufusen-plan.json"],
            { cwd: dir, encoding: "utf8" },
          ),
          /128 plans checked/,
        );
        await page.reload();
        await see("#moon", "Moon-bubble");
        await act("#redo");
        await see("#floor-title", "Bubble Snail");
        await see("#moon", "Moon-bubble");
        await act("#one");
        await see("#trace", "F-1");
        await q("#policy").selectOption("ucb");
        await see("#shift-count", "0 / 80");
        await q("#weather").selectOption("turning");
        await act("#all");
        await see("#shift-count", "80 / 80");
        await see("#trace", "F-80");
        assert.equal(await q("#timeline span").count(), 80);
        await q("#inspect").selectOption("1");
        await see("#trace", "F-2");
        assert((await q("#trace").innerText()).includes("Dock runner"));
        const stale = await q("#timeline .stale").first().getAttribute("title");
        const number = Number(stale.match(/Guest (\d+)/)[1]);
        await q("#inspect").selectOption(String(number - 1));
        await see("#trace", "Old edition");
        await see("#trace", "Ask the harbor master");
        await shot("dispatch", "#shift-count");
        await act("#race");
        await see("#ranking", "Thompson");
        assert.equal(await q("#ranking tbody tr").count(), 4);
        await file("#download", "mizufusen-shift.json");
        await file('a[href="examples/mizufusen.mjs"]', "mizufusen.mjs");
        assert.match(
          execFileSync(
            process.execPath,
            ["mizufusen.mjs", "mizufusen-shift.json"],
            { cwd: dir, encoding: "utf8" },
          ),
          /Replayed 80 tool calls/,
        );
        const r = JSON.parse(
          fs.readFileSync(path.join(dir, "mizufusen-shift.json")),
        );
        r.run.receipts[0].accepted = !r.run.receipts[0].accepted;
        fs.writeFileSync(path.join(dir, "changed.json"), JSON.stringify(r));
        assert.notEqual(
          spawnSync(process.execPath, ["mizufusen.mjs", "changed.json"], {
            cwd: dir,
          }).status,
          0,
        );
        for (const pol of ["window", "posterior"]) {
          await q("#policy").selectOption(pol);
          await act("#one");
          await see("#shift-count", "1 / 80");
        }
        await q("#weather").selectOption("calm");
        await act("#day");
        await see("#shift-count", "Day 18");
        await act("#race");
        await shot("race", "#ranking");
        await act('a[href="field-note-178.html"]');
        await see("h1", "hook worth a second try");
        await q("town-flow").waitFor();
        await page.goto(base + "walk.html#at/mizufusen.html%23stall");
        await see("#door-name", "Mizufusen Balloon Pool");
        await act("#door-enter");
        await see(".lesson-purpose", "Koko has two tries");
        await see("#moon", "Moon-bubble");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Mizufusen");
        await page.goto(base + "pocket-map.html");
        await act(
          '#intermediate li:has(a[href*="mizufusen.html"]) details summary',
        );
        await page
          .getByRole("link", { name: /Try an unfamiliar hook/ })
          .click();
        await see("h1", "Balloon Pool");
        assert(page.url().includes("study=route-06"));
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
            path.join(__dirname, "mizufusen.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "normal town and school entry, catch and slip, posterior, deterministic replay, three spirit floors and revisit, actual branch deployment, Python grader download, four routers, stale referral, native replay, two races, persistent reward and street return.",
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
