const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync } = require("node:child_process"),
  { pathToFileURL } = require("node:url");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const phone = width === 375,
        viewport = { width, height: phone ? 812 : 820 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-first-walk-")),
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
          errors = [],
          q = (s) => p.locator(s);
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("response", (r) => {
          if (r.url().startsWith(base) && r.status() >= 400)
            errors.push(r.status() + " " + r.url());
        });
        const hit = async (l) => {
            await l
              .and(p.locator(":not(:disabled)"))
              .waitFor({ state: "visible" });
            if (phone) await l.tap();
            else await l.press("Enter");
          },
          act = (s) => hit(q(s)),
          button = (n) => hit(p.getByRole("button", { name: n, exact: true })),
          see = async (sel, txt) =>
            q(sel).filter({ hasText: txt }).first().waitFor(),
          current = async (text) => see("#route-count", text);
        const shot = async (name, sel) => {
          if (!capture) return;
          await q(sel).evaluate((el) => el.scrollIntoView({ block: "start" }));
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          await p.screenshot({
            path: path.join(
              __dirname,
              "first-walk-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 84,
          });
          if (film) await p.waitForTimeout(1850);
        };
        await p.goto(base);
        await act("#first-walk-start");
        await current("0 of 3");
        await shot("passport", "#route");
        assert(await q("#bag").evaluate((el) => el.open));
        await see("#bag .flow", "two plum buns");
        assert.equal(await q("#bag .flow li:visible").count(), 4);
        await shot("bag", "#bag");
        await act("#bag summary");
        await act("#route-next");
        await see("[data-first-stop]", "Earn this stamp");
        await act("[data-first-stop] a");
        await current("0 of 3");
        await act("#route-next");
        for (const n of [
          "Ask the model about breakfast",
          "Give the helper a way to look",
          "Attach the tray reader",
          "Run readTray(plum)",
          "Put the slip in the case",
          "File the order and tray slip",
          "Ring the shift bell",
          "Tell the guest it fits the purse",
        ])
          await button(n);
        await see("[data-first-stop]", "stamp earned");
        await shot("tray", "[data-first-stop]");
        await act("[data-first-stop] a");
        await current("1 of 3");
        await see("#route-next", "Two tree paths");
        await act("#route-next");
        await act("#teach-quote");
        await act("#teach-read");
        await act("#fork-left");
        await act("#other-tree");
        await act("#fork-right");
        await see("[data-first-stop]", "stamp earned");
        await act("[data-first-stop] a");
        await current("2 of 3");
        await act("#route-next");
        await act("#ledger");
        await act('[data-shop="4"]');
        await see("#intro-msg", "no receipt");
        assert.equal(
          await q("[data-first-stop]").getAttribute("data-earned"),
          "false",
        );
        await act('[data-shop="0"]');
        await see("[data-first-stop]", "stamp earned");
        await act("[data-first-stop] a");
        await current("3 of 3");
        await p.reload();
        await current("3 of 3");
        await act("#route-next");
        assert(p.url().endsWith("#pier"));
        const [download] = await Promise.all([
          p.waitForEvent("download"),
          act('.study a[download][href="examples/first-walk-ferry.mjs"]'),
        ]);
        const file = path.join(dir, "release.mjs");
        await download.saveAs(file);
        assert(
          fs
            .readFileSync(file)
            .equals(
              fs.readFileSync(
                path.join(__dirname, "../dist/examples/first-walk-ferry.mjs"),
              ),
            ),
        );
        const engine = await import(pathToFileURL(file).href);
        const caseBtn = (id) => act('[data-id="' + id + '"]'),
          move = (m) => act('[data-move="' + m + '"]');
        await act(".lesson-example summary");
        await see(".lesson-example .flow", "Runtime");
        await shot("lesson", "#pier");
        await act(".lesson-example summary");
        await caseBtn("morning");
        await move("ride");
        await see("#ferry-message", "needs a current board");
        assert.equal(
          await q("#ferry-marks").textContent(),
          "0 / 4 passenger seals",
        );
        await act("#reset-ticket");
        for (const id of ["locate", "East", "ride"]) await move(id);
        await see("#ferry-marks", "1 / 4");
        await caseBtn("moved");
        await move("locate");
        await move("East");
        await see("#ferry-message", "names West");
        await move("West");
        await see("#board-slip", "3 coins");
        await move("ride");
        await see("#ferry-message", "compare");
        await move("save");
        await see("#ferry-marks", "2 / 4");
        await caseBtn("closed");
        for (let i = 0; i < 6; i++) await move("West");
        await see("#ferry-message", "six-turn budget");
        assert(await q("#ferry-actions").evaluate((group) => group.disabled));
        assert(await q('[data-move="locate"]').isDisabled());
        await act("#reset-ticket");
        for (const id of ["locate", "East", "closed"]) await move(id);
        await caseBtn("tide");
        await move("locate");
        await move("East");
        await see("#ferry-message", "Cargo");
        await act("#turn-inspector summary");
        await see("#inspect-tool", "Cargo at East");
        await see("#inspect-runtime", "Cleared the aged");
        await q("#inspect-turn").selectOption("0");
        await see("#inspect-tool", "Bell → East");
        await see("#inspect-runtime", "Keeps East");
        await q("#inspect-turn").selectOption("1");
        await shot("inspector", "#turn-inspector");
        await act("#turn-inspector summary");
        await shot("tide", "#ticket");
        await p.reload();
        await see("#turn-count", "2 / 6");
        await see("#route-slip", "No current");
        await move("locate");
        await move("West");
        await move("ride");
        await see("#ferry-marks", "Harbor bell");
        assert.equal(await q('[data-sealed="true"]').count(), 4);
        await shot("bell", "#ticket");
        await act(".comparison summary");
        for (const t of engine.tickets) {
          await caseBtn(t.id);
          await act("#race");
          const cards = q("#race-traces article");
          assert.equal(await cards.count(), 2);
          for (const [i, policy] of ["printed", "observed"].entries()) {
            const expected = engine.automate(t, policy);
            assert.equal(
              await cards.nth(i).locator("li").count(),
              expected.turns.length,
            );
            for (const [j, e] of expected.turns.entries())
              assert(
                (await cards.nth(i).locator("li").nth(j).innerText()).includes(
                  e.message,
                ),
              );
          }
        }
        await shot("race", ".comparison");
        for (const pier of ["printed", "directory"])
          for (const mismatch of ["clerk", "refresh"])
            for (const answer of ["fare", "boarding"]) {
              const wiring = { pier, mismatch, answer };
              for (const [part, val] of Object.entries(wiring))
                await q('#wiring select[name="' + part + '"]').selectOption(
                  val,
                );
              await act('#wiring button[type="submit"]');
              const score =
                pier === "printed"
                  ? 1
                  : 2 +
                    Number(mismatch === "refresh") +
                    Number(answer === "boarding");
              await see("#launch-msg", score + " / 4");
              assert.equal(await q("#fleet details").count(), 4);
              for (const [i, run] of engine
                .buildPostcard(wiring)
                .passengers.entries()) {
                assert.match(
                  await q("#fleet summary").nth(i).textContent(),
                  run.status === "served" ? /answered/ : /clerk takes over/,
                );
              }
            }
        await act("#fleet details:last-child summary");
        await shot("workshop", "#workshop");
        await see("#launch-msg", "engineer seal earned");
        const [savedCard] = await Promise.all([
          p.waitForEvent("download"),
          act("#postcard"),
        ]);
        const json = path.join(dir, "hotaru-postcard.json");
        await savedCard.saveAs(json);
        assert.match(
          execFileSync(process.execPath, [file, json], { encoding: "utf8" }),
          /Verified all four/,
        );
        const altered = JSON.parse(fs.readFileSync(json));
        altered.passengers[0].turns[0].message = "Sailed without checking.";
        const wrong = path.join(dir, "altered.json");
        fs.writeFileSync(wrong, JSON.stringify(altered));
        assert.throws(
          () =>
            execFileSync(process.execPath, [file, wrong], { stdio: "pipe" }),
          /differs from the replay/,
        );
        await p.reload();
        await see("#launch-msg", "engineer seal earned");
        await q('#wiring select[name="mismatch"]').selectOption("clerk");
        assert(await q("#postcard").isDisabled());
        await p.reload();
        await see("#engineer-seal", "Harbor engineer seal");
        assert(await q("#postcard").isDisabled());
        assert.equal(
          await q('#wiring select[name="mismatch"]').inputValue(),
          "clerk",
        );

        await act("#reset-ticket");
        await p.reload();
        await see("#ferry-marks", "Harbor bell");
        await see("#turn-count", "0 / 6");
        await act(".study a[href='field-note-174.html']");
        await see("h1", "The ferry that moved");
        await q("town-flow").waitFor();
        await p.goto(base + "walk.html#at/first-walk.html%23pier");
        await see("#door-name", "Hotaru");
        await act("#door-enter");
        await see(".lesson-purpose", "Which board");
        await see("#ferry-marks", "Harbor bell");
        await p
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Hotaru");
        await p.goto(base + "pocket-map.html");
        await act('a[href="first-walk.html#route"]');
        await current("3 of 3");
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
            path.join(__dirname, "first-walk.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "town entry, empty visits, three actual game receipts and returns, resumed tour, four ferry seals, denied and wrong proposals, turn cap, tide recovery across reload, eight policy traces, eight learner wirings, authentic and altered postcard replay, downloaded agent, live street, curriculum and field letter.",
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
