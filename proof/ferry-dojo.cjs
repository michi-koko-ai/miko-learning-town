const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const phone = width === 375,
        viewport = { width, height: phone ? 812 : 820 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "hotaru-dojo-")),
        film = capture && !phone;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size: viewport } } : {}),
      });
      try {
        const p = await ctx.newPage(),
          video = p.video(),
          q = (s) => p.locator(s),
          errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("response", (r) => {
          if (r.url().startsWith(base) && r.status() >= 400)
            errors.push(r.status() + " " + r.url());
        });
        async function act(s) {
          const l = q(s).and(q(":not(:disabled)"));
          await l.waitFor();
          if (phone) await l.tap();
          else await l.press("Enter");
        }
        const see = (sel, text) =>
          q(sel).filter({ hasText: text }).first().waitFor();
        const move = (m) => act('[data-move="' + m + '"]');
        async function shot(name, anchor) {
          if (!capture) return;
          await q(anchor).evaluate((el) =>
            el.scrollIntoView({ block: "start" }),
          );
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          await p.screenshot({
            path: path.join(
              __dirname,
              "ferry-dojo-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 84,
          });
          if (film) await p.waitForTimeout(1650);
        }
        await p.goto(base);
        await act("#first-walk-start");
        await act(".ferry-link");
        await act('a[href="ferry-dojo.html#school"]');
        await see("h1", "Apprentice Dojo");
        assert(
          await q(".hero img").evaluate(async (e) => {
            await e.decode();
            return e.naturalWidth === 1200 && e.naturalHeight === 676;
          }),
        );
        await shot("arrival", "#school");
        await act("a.cta");
        await act("#teacher details:first-of-type summary");
        await see("#teacher .flow", "open and costs two coins");
        await act("#teacher details:first-of-type summary");
        assert(await q("#launch").isDisabled());
        await move("ride");
        await see("#teacher-receipt", "needs a current board");
        await move("clerk");
        assert(await q("#file").isDisabled());
        await act("#retry");
        for (const m of ["locate", "East", "ride"]) await move(m);
        await act("#file");
        await see("#file-count", "3 example pairs");
        assert(await q("#actions").isHidden());
        await shot("trip", "#studio");
        await act("#next-lesson");
        await see("#teacher-order", "Yuzu");
        await move("locate");
        await p.reload();
        await see("#teacher-view", "directory says East");
        await see("#dock-line [aria-current=step]", "Read East");
        for (const m of ["East", "closed"]) await move(m);
        await act("#file");
        await see("#file-count", "6 example pairs");
        await act("#teacher details:last-of-type summary");
        await see("#rows", "Yuzu · boarding closed");
        await shot("book", "#file-count");
        await act("#next-lesson");
        await act("#next-turn");
        await see("#race-msg", "goes to a clerk");
        await see("#race-turns", "unseen key");
        await act("#launch");
        await see("#exam-result", "0 / 4");
        await q('input[value="slip"]').check();
        for (let i = 0; i < 3; i++) await act("#next-turn");
        await see("#race-msg", "Hana boards");
        await see("#race-stamp", "Stranger stamp");
        await shot("votes", "#race-msg");
        await act("#launch");
        await see("#exam-result", "1 / 4");
        await act("#fleet details:nth-child(2) summary");
        await see(
          "#fleet details:nth-child(2) .trace:last-child",
          "open over budget",
        );
        await shot("gap", "#fleet details:nth-child(2)");
        await act("#correct");
        await see("#teacher-order", "Koko");
        for (const m of ["locate", "West", "ride", "save"]) await move(m);
        await act("#file");
        await act("#next-lesson");
        await act("#launch");
        await see("#exam-result", "3 / 4");
        await act("#fleet details:nth-child(2) summary");
        await see("#fleet details:nth-child(2) .trace:last-child", "tied vote");
        await act("#correct");
        await act("#retry");
        for (const m of ["locate", "West", "save"]) await move(m);
        await act("#file");
        await see("#file-count", "9 example pairs");
        await act("#next-lesson");
        await act("#launch");
        await see("#exam-result", "4 / 4");
        await see("#pin", "Harbor teacher pin");
        const get = async (selector, name) => {
          const [download] = await Promise.all([
            p.waitForEvent("download"),
            act(selector),
          ]);
          await download.saveAs(path.join(dir, name));
        };
        await get("#download", "hotaru-notebook.json");
        await act("#exam > details > summary");
        for (const file of ["ferry-dojo.mjs", "first-walk-ferry.mjs"]) {
          await get('#exam a[download][href="examples/' + file + '"]', file);
          assert(
            fs
              .readFileSync(path.join(dir, file))
              .equals(
                fs.readFileSync(path.join(__dirname, "../dist/examples", file)),
              ),
          );
        }
        const run = () =>
          execFileSync(
            process.execPath,
            ["ferry-dojo.mjs", "hotaru-notebook.json"],
            { cwd: dir, encoding: "utf8", stdio: "pipe" },
          );
        assert.match(run(), /Verified 4\/4/);
        const outfile = path.join(dir, "hotaru-notebook.json"),
          forged = JSON.parse(fs.readFileSync(outfile));
        forged.runs[0].turns[0].observation.pier = "Invented";
        fs.writeFileSync(outfile, JSON.stringify(forged));
        assert.throws(run, /differs/);
        await act("#moth-link");
        await see("#moth-score", "3 / 4 guests");
        await act("#moth-fleet details:nth-child(2) summary");
        await see(
          "#moth-fleet details:nth-child(2) .trace:last-child",
          "six-turn budget",
        );
        const patch = async (row, m) => {
          await q("#moth-row").selectOption(String(row));
          await q("#moth-move").selectOption(m);
          await act("#patch");
        };
        await patch(8, "save");
        await see("#moth-score", "1 / 2 lanterns");
        await act("#climb");
        await see("#moth-score", "2 / 4 guests");
        await patch(0, "clerk");
        await see("#moth-score", "2 / 4");
        await patch(1, "clerk");
        await see("#moth-score", "0 / 4");
        await act("#unfold");
        await see("#moth-score", "2 / 4");
        await patch(7, "West");
        await see("#moth-score", "3 / 4");
        await act("#moth-fleet details:nth-child(3) summary");
        await see(
          "#moth-fleet details:nth-child(3) .trace:last-child",
          "boarding closed",
        );
        await shot("dungeon", "#moth");
        await p.reload();
        await see("#moth-score", "3 / 4");
        await patch(5, "closed");
        await see("#moth-prize", "Origami ferry moth");
        await see("#moth-score", "2 / 2 lanterns");
        assert.equal(await q(".lantern.on").count(), 2);
        await shot("lanterns", "#moth");
        await act("#rematch");
        await see("#moth-score", "0 / 2 lanterns");
        await see("#moth-prize", "Origami");
        await p.reload();
        await see("#moth-score", "3 / 4 guests");
        await see("#moth-prize", "Origami");
        await act('a[href="field-note-175.html"]');
        await see("h1", "kitten who had never met Hana");
        await q("town-flow").waitFor();
        await p.goto(base + "walk.html#at/ferry-dojo.html%23school");
        await see("#door-name", "Apprentice Dojo");
        await act("#door-enter");
        await see(".lesson-purpose", "Michi remembers Miso");
        await see("#moth-prize", "Origami");
        await p
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Apprentice Dojo");
        await p.goto(base + "pocket-map.html");
        await act(
          '#beginner li:has(a[href*="ferry-dojo.html"]) details summary',
        );
        await act('a[href*="ferry-dojo.html"]');
        await see("h1", "Hotaru Apprentice");
        await see("#pin", "teacher pin");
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
            path.join(__dirname, "ferry-dojo.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "town entry, three real demonstrations, failure and reload, name vs slip, unknown and tied votes, four guests, portable replay, altered notebook rejection, both moth floors, earned pin, street, pocket and field letter.",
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
