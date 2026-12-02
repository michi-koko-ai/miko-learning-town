const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
const python = process.env.NASHI_PYTHON || "python3";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const phone = width < 500,
        size = { width, height: phone ? 812 : 820 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-nashi-"));
      const film = capture && !phone,
        ctx = await browser.newContext({
          viewport: size,
          hasTouch: phone,
          isMobile: phone,
          reducedMotion: "reduce",
          ...(film ? { recordVideo: { dir, size } } : {}),
        });
      try {
        const p = await ctx.newPage(),
          q = (sel) => p.locator(sel),
          errors = [],
          video = p.video();
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("response", (r) => {
          if (r.url().startsWith(base) && r.status() >= 400)
            errors.push(r.status() + " " + r.url());
        });
        const tap = async (loc) => (phone ? loc.tap() : loc.press("Enter")),
          act = async (id) => tap(q("#" + id)),
          see = async (sel, t) =>
            q(sel).filter({ hasText: t }).first().waitFor();
        const shot = async (name, sel) => {
          if (capture) {
            await q(sel).evaluate((el) =>
              el.scrollIntoView({ block: "start" }),
            );
            await p.screenshot({
              path: path.join(
                __dirname,
                "nashi-" + (phone ? "phone-" : "") + name + ".jpg",
              ),
              quality: 83,
            });
            if (film) await p.waitForTimeout(2300);
          }
        };
        await p.goto(base);
        await see("#learn-title", "What is an AI agent");
        await see(".welcome-copy", "yesterday’s price");
        await act("breakfast-start");
        await see("#first-recipe", "How will my agent find out?");
        assert.deepEqual(await q(".counter-recipe b").allTextContents(), [
          "Model",
          "Harness",
          "Tool",
          "Runtime",
        ]);
        await tap(q(".counter-intro summary"));
        await see(".counter-intro", "missing parcel");
        await shot("recipe", ".heading");
        const gate = q("details").filter({ has: q("#orchard-street") });
        await tap(gate.locator("summary"));
        await act("orchard-street");
        await see("#door-enter", "Enter");
        await act("door-enter");
        await see("h1", "Nashi Pear School");
        await see(
          ".lesson-purpose",
          "Can Michi learn when to check the scale?",
        );
        await see("#lesson-ticket", "First basket");
        assert(await q("#lab").isHidden());
        await shot("orchard", "h1");
        await tap(q(".primer summary"));
        assert.equal(await q(".primer-flow li").count(), 5);
        await tap(q(".primer summary"));
        const [download] = await Promise.all([
          p.waitForEvent("download"),
          tap(q('a[download][href="examples/nashi-pear-school.py"]')),
        ]);
        const src = path.join(dir, "orchard.py");
        await download.saveAs(src);
        assert(
          fs
            .readFileSync(src)
            .equals(
              fs.readFileSync(
                path.join(__dirname, "../dist/examples/nashi-pear-school.py"),
              ),
            ),
        );
        const book = JSON.parse(
          execFileSync(python, [src], { maxBuffer: 2_000_000 }),
        );
        assert.deepEqual(
          JSON.parse(await q("#trees").textContent()),
          book.fits,
        );
        const observed = await p.evaluate(
          (runs) =>
            runs.map((r) => {
              const state = baseOrder(r),
                f = model(r.mask, r.seed);
              while (state.outcome === "running")
                runMove(state, getProposal(state, f));
              return Object.fromEntries(
                [
                  "trace",
                  "outcome",
                  "amount",
                  "grounded",
                  "correct",
                  "affordable",
                ].map((k) => [k, state[k]]),
              );
            }),
          book.runs,
        );
        assert.deepEqual(
          observed,
          book.runs.map((r) =>
            Object.fromEntries(
              [
                "trace",
                "outcome",
                "amount",
                "grounded",
                "correct",
                "affordable",
              ].map((k) => [k, r[k]]),
            ),
          ),
        );
        async function tutor() {
          await act("teach-read");
          await see("#lesson-reply", "already answers");
          await act("teach-quote");
          await p.reload();
          await see("#lesson-ticket", "Second basket");
          await act("teach-quote");
          await see("#lesson-reply", "may have changed");
          await act("teach-read");
          await see("#fork-root", "Is the ribbon red");
          await act("fork-right");
          await see("#fork-answer", "Look at the test ticket");
          await act("fork-left");
          await see("#fork-answer", "color rule trusts");
          await shot("fork", "#fork");
          await p.reload();
          await see("#other-tree", "second tree");
          await act("other-tree");
          await see("#fork-root", "yesterday");
          await act("fork-left");
          await see("#fork-answer", "Look at the test ticket");
          await act("fork-right");
          await see("#fork-answer", "date rule asks");
          await see("#training", "8 / 8");
          await see("#moth-name", "orchard bell");
        }
        await tutor();
        async function run({
          age = "1",
          red = "0",
          price = "3",
          rule = "open",
          result,
          turns,
        }) {
          if (await q("#again").isVisible()) await act("again");
          for (const [id, value] of Object.entries({ age, red, price, rule }))
            await q("#" + id).selectOption(value);
          await act("start");
          for (let i = 0; i < turns; i++) {
            await act("propose");
            await see("#turn-msg", "Model proposes");
            assert.equal(await q("#lab .path.active").count(), 1);
            await act("execute");
          }
          await see("#turn-msg", result);
          assert.equal(await q("#trace li").count(), turns);
          await see("#cmd", "--trial");
        }
        await run({ result: "wrong price", turns: 1 });
        await run({ price: "1", result: "happened to match", turns: 1 });
        await run({ rule: "fresh", result: "more than her purse", turns: 2 });
        await shot("counter", "#order");
        await run({
          age: "0",
          red: "1",
          price: "2",
          rule: "fresh",
          result: "Clerk stamp",
          turns: 2,
        });
        await see("#badges", "3 / 3");
        await act("again");
        await tap(q('[data-bit="1"]'));
        await see("#tree-question", "ribbon");
        await see("#training", "9 / 9");
        await tap(q('[data-bit="2"]'));
        await see("#tree-question", "yesterday");
        await see("#training", "10 / 10");
        await see("#training", "4 / 4");
        await run({ result: "more than her purse", turns: 2 });
        await act("again");
        await q("#seed").selectOption("2");
        await run({ red: "1", price: "2", result: "can afford", turns: 2 });
        async function round(turns, wrong, right, msg) {
          for (let i = 0; i < turns; i++) await act("moth-run");
          await tap(q('[data-verdict="' + wrong + '"]'));
          assert(await q("#moth-choices").isVisible());
          await tap(q('[data-verdict="' + right + '"]'));
          await see("#moth-msg", msg);
        }
        await act("moth-start");
        await round(1, "buy", "refer", "Yesterday’s slip");
        await act("moth-reset");
        await q("#moth-rule").selectOption("fresh");
        await act("moth-start");
        await round(2, "buy", "leave", "Purse saved");
        await act("moth-next");
        await round(2, "buy", "refer", "kept following");
        await act("moth-reset");
        await q("#moth-seed").selectOption("2");
        await shot("moth", "#moth-den");
        await act("moth-start");
        await round(2, "buy", "leave", "Purse saved");
        await act("moth-next");
        await round(1, "leave", "buy", "One pear packed");
        await act("moth-next");
        await round(2, "leave", "buy", "Orchard bell earned");
        await shot("bell", "#moth-den");
        assert.equal(await q('.moth-track [data-served="true"]').count(), 3);
        await p.reload();
        await see("#moth-msg", "Orchard bell earned");
        await see("#badges", "3 / 3");
        await see("#training", "10 / 10");
        assert.equal(
          await q('[data-bit="2"]').getAttribute("aria-pressed"),
          "true",
        );
        await act("replay-lesson");
        await see("#lesson-ticket", "First basket");
        assert(await q("#moth-den").isHidden());
        await act("teach-quote");
        await act("teach-read");
        await act("fork-left");
        await act("other-tree");
        await act("fork-right");
        await see("#badges", "3 / 3");
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "no horizontal overflow",
        );
        await tap(q('footer a[href="field-note-172.html"]'));
        await see("h1", "The pear with the wrong ribbon");
        await q("town-flow").waitFor();
        await p.goto(base + "pocket-map.html#beginner");
        const unitDetails = q("details").filter({
          has: q('a[href="nashi.html?study=route-01#orchard"]'),
        });
        await tap(unitDetails.locator("summary"));
        await tap(
          unitDetails.locator('a[href="nashi.html?study=route-01#orchard"]'),
        );
        await p.waitForURL("**/nashi.html?study=route-01#orchard");
        await see("h1", "Nashi Pear School");
        await tap(q('footer a[href*="walk"]'));
        await see("#door-enter", "Enter");
        assert.deepEqual(errors, []);
        if (film) {
          await p.close();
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
            path.join(__dirname, "nashi.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "town, bakery recipe, street entry, 16 native fits, 384 native orders, both tree paths, six counter runs, three moth loadouts, stamps, bell, saved progress, replay and curriculum links.",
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
