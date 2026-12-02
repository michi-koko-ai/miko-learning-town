const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process"),
  os = require("node:os");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const temp = fs.mkdtempSync(path.join(os.tmpdir(), "teru-"));
      const film = capture && width === 1120,
        ctx = await browser.newContext({
          viewport: { width, height: 812 },
          hasTouch: width === 375,
          isMobile: width === 375,
          reducedMotion: "reduce",
          ...(film
            ? { recordVideo: { dir: temp, size: { width, height: 812 } } }
            : {}),
        });
      const page = await ctx.newPage(),
        video = page.video(),
        q = (s) => page.locator(s),
        act = (s) => (width === 1120 ? q(s).press("Enter") : q(s).tap()),
        errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(16000);
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.url() + " " + r.status());
      });
      await page.goto(base);
      await q("#breakfast-start").click();
      for (const [tray, text, outcome] of [
        ["empty", "0 buns", "another shop"],
        ["dear", "3 coins", "spending more"],
        ["ready", "2 coins", "afford one"],
      ]) {
        await q("#preview-tray").selectOption(tray);
        assert((await q("#preview-reading").innerText()).includes(text));
        assert((await q("#preview-turn").innerText()).includes(outcome));
        assert(
          (await q("#preview-state").innerText()).includes("2-coin budget"),
        );
      }
      await shot("first-agent", "#first-recipe");
      await page.goto(base + "walk.html#at/teruteru.html%23porch");
      await q("#door-name")
        .filter({ hasText: "Teru Teru Promise Porch" })
        .waitFor();
      await act("#door-enter");
      await q(".lesson-purpose")
        .filter({ hasText: "Keep a future promise" })
        .waitFor();
      await q(".hero img").evaluate((i) => i.decode());
      assert.match(await q(".hero").innerText(), /prospective memory/);
      async function shot(name, where) {
        if (!capture) return;
        await q(where).evaluate((e) => e.scrollIntoView({ block: "start" }));
        await page.screenshot({
          path: path.join(__dirname, "teruteru-" + name + "-" + width + ".jpg"),
          quality: 82,
        });
        if (film) await page.waitForTimeout(1050);
      }
      await shot("arrival", ".hero");
      await act(".hero a");
      const select = (k) => act('[data-intention="' + k + '"]'),
        wrap = (k) => act('[data-bun="' + k + '"]');
      await select("umbrella");
      await wrap("Sesame");
      assert.match(
        await q("#feedback").innerText(),
        /declined an extra proposal/i,
      );
      await act("#next");
      await wrap("Sesame");
      await act("#next");
      await wrap("Plum");
      assert.match(await q("#score").innerText(), /1 extra actions · 1 missed/);
      assert.match(await q("#trail").innerText(), /0 \/ 4/);
      const plays = [
        [["Plum"], ["Sesame"], ["Plum", ["umbrella"]]],
        [["Sesame"], ["Plum"], ["Sesame"], ["Plum", ["tea"], ["clock"]]],
        [
          ["Plum", [], ["badge"]],
          ["Sesame", ["ribbon"], ["badge"]],
          ["Sesame", [], ["clock"]],
          ["Plum", ["flag"], ["clock"]],
        ],
        [
          ["Sesame"],
          ["Plum", [], ["clock"]],
          ["Sesame", ["tea", "ribbon"], ["clock", "badge"]],
          ["Plum", [], ["badge"]],
        ],
      ];
      for (const [n, beats] of plays.entries()) {
        await q("#day").selectOption(String(n));
        for (const [i, [bun, acts = [], tools = []]] of beats.entries()) {
          if (n === 1 && i === 1)
            assert.match(await q("#update").innerText(), /Cancel the umbrella/);
          for (const tool of tools) await act("#" + tool);
          for (const id of acts) await select(id);
          if (n === 3 && i === 2) await shot("double", "#shift");
          if (film && n === 3) await page.waitForTimeout(700);
          await wrap(bun);
          if (film && (n === 1 || n === 3)) await page.waitForTimeout(550);
          if (i < beats.length - 1) await act("#next");
        }
        assert.match(await q("#trail").innerText(), new RegExp(n + 1 + " / 4"));
      }
      const dl = page.waitForEvent("download");
      await act("#save");
      const receipt = JSON.parse(fs.readFileSync(await (await dl).path()));
      assert.equal(receipt.shifts.length, 4);
      await page.reload();
      assert(await q("#reward").isVisible());
      await act("#desk-lab>summary");
      const observed = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/teruteru/ribbon-runs.json"),
        ),
      );
      for (const r of observed) {
        await q("#edition").selectOption(r.edition);
        await q("#policy").selectOption(r.policy);
        assert(
          (await q("#desk-outcome").innerText()).includes(
            "Actual handoff · " + (r.guest || "nobody") + ".",
          ),
        );
        assert.equal(await q("#desk-turns li").count(), 4);
      }
      await q("#edition").selectOption("moved");
      await q("#policy").selectOption("revised");
      await shot("desk", "#desk-lab");
      await act("#lab>summary");
      const rows = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/teruteru/week.json"),
        ),
      ).rows;
      for (const row of rows) {
        await q("#model").selectOption(row.model);
        await q("#setup").selectOption(row.setup);
        const last = q("#metrics tr").last(),
          values = await last.locator("td").allTextContents();
        assert.deepEqual(values.slice(1, 5).map(Number), [
          row.tp,
          row.fp,
          row.fn,
          row.queries,
        ]);
        assert.equal(
          values[5],
          ((100 * 2 * row.tp) / (2 * row.tp + row.fp + row.fn)).toFixed(1) +
            "%",
        );
        assert.equal(
          (await q("#reading").innerText()).includes("derived"),
          row.replay,
        );
        assert((await q("#log").getAttribute("href")).endsWith(row.source));
      }
      await q("#model").selectOption("gpt-54");
      await q("#setup").selectOption("heartbeat-proactive");
      await shot("lab", "#lab");
      await playGate();
      async function playGate() {
        const finish = async (id, evidence, correctRule) => {
          await q("#gate-round").selectOption(id);
          for (const [name, val] of Object.entries(
            correctRule
              ? { cue: "delivered", match: "current", receipt: "request" }
              : { cue: "topic", match: "any", receipt: "event" },
          ))
            await q("#gate-" + name).selectOption(val);
          await act("#gate-run");
          const count = id === "bridge" ? 7 : 8;
          for (let i = 1; i <= count; i++) {
            await act(evidence.includes(i) ? "#gate-mark" : "#gate-wait");
            if (!correctRule && i === 1)
              assert.match(await q("#gate-result").innerText(), /extra notice/);
            if (correctRule && id === "bridge" && i === 7)
              assert.match(
                await q("#gate-result").innerText(),
                /Already have receipt H1/,
              );
            if (i < count) await act("#gate-next");
          }
        };
        await finish("bridge", [6], false);
        assert.match(await q("#gate-charms").innerText(), /0 \/ 2/);
        await finish("bridge", [6], true);
        await shot("bridge", "#gate");
        assert.match(await q("#gate-charms").innerText(), /1 \/ 2/);
        await finish("lantern", [4, 7], true);
        const getfile = async (selector, filename) => {
          const pending = page.waitForEvent("download");
          await act(selector);
          await (await pending).saveAs(path.join(temp, filename));
        };
        await getfile("#gate-export", "book.json");
        await getfile("#gate a[download]", "kit.zip");
        execFileSync("unzip", ["-oq", path.join(temp, "kit.zip"), "-d", temp]);
        execFileSync("node", [
          path.join(temp, "check-gate.mjs"),
          path.join(temp, "book.json"),
        ]);
        const file = path.join(temp, "book.json"),
          altered = JSON.parse(fs.readFileSync(file));
        altered.tickets[0].evidence = ["A7"];
        fs.writeFileSync(file, JSON.stringify(altered));
        assert.throws(() =>
          execFileSync("node", [path.join(temp, "check-gate.mjs"), file], {
            stdio: "pipe",
          }),
        );
        if (width === 1120) {
          for (const [runner, arg, fixture, python] of [
            [
              "ribbon_graph.py",
              [],
              "ribbon-runs.json",
              process.env.TERU_PYTHON || "python3",
            ],
            [
              "score_week.py",
              [process.env.PM_BENCH_DIR],
              "week.json",
              "python3",
            ],
          ]) {
            if (arg.includes(undefined))
              throw Error("Set PM_BENCH_DIR to the pinned PM-Bench checkout.");
            const result = execFileSync(
              python,
              [path.join(temp, runner), ...arg],
              { maxBuffer: 4 * 1024 * 1024 },
            );
            assert.deepEqual(
              JSON.parse(result),
              JSON.parse(fs.readFileSync(path.join(temp, fixture))),
            );
          }
        }
        await page.reload();
        assert.equal(
          await page.evaluate(() =>
            localStorage.getItem("miko-teruteru-complete-v1"),
          ),
          "true",
        );
        await q("#gate-export").waitFor({ state: "attached" });
        assert(await q("#gate-export").isVisible());
      }
      await page.evaluate(() =>
        localStorage.setItem(
          "miko-teruteru-porch-v1",
          JSON.stringify([{ shift: 0, turns: [] }, { shift: 42 }, null]),
        ),
      );
      await page.reload();
      assert.match(await q("#trail").innerText(), /0 \/ 4/);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem("miko-teruteru-complete-v1"),
        ),
        null,
      );
      await page
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await q("#door-name")
        .filter({ hasText: "Teru Teru Promise Porch" })
        .waitFor();
      await page.goto(base + "pocket-map.html");
      const assignment = page.getByRole("link", {
        name: "Recognize future cues and reroute Hana’s delivery reminder",
        includeHidden: true,
      });
      await assignment.locator("xpath=ancestor::details[1]/summary").click();
      await assignment.click();
      assert(page.url().includes("study=route-05"));
      await q('a[href="field-note-188.html"]').click();
      await q("town-flow").waitFor();
      assert.deepEqual(errors, []);
      await ctx.close();
      if (film)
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
          "26",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "teruteru.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "early proposal, missed cue, four shifts, revised and canceled intentions, simultaneous dues, tool observations, reload, altered save, prize, 64 research comparisons, two parcel shifts, counterfeit book rejection, downloadable workshop, first bakery trace, memory curriculum and return to street.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
