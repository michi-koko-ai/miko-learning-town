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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "komon-")),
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
        const see = (s, txt) => q(s).filter({ hasText: txt }).first().waitFor();
        async function shot(name, anchor) {
          if (!capture) return;
          await q(anchor).evaluate((e) => e.scrollIntoView({ block: "start" }));
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          await p.screenshot({
            path: path.join(
              __dirname,
              "komon-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 84,
          });
          if (film) await p.waitForTimeout(1500);
        }
        const ask = async (id) => {
            await act('#tickets [data-id="' + id + '"]');
            await act("#ask");
          },
          query = (id) => act('#questions [data-id="' + id + '"]');
        await p.goto(base);
        await act("#first-walk-start");
        await act(".ferry-link");
        await act('a[href="ferry-dojo.html#school"]');
        await act('a[href="komon.html#house"]');
        await see("h1", "Komon Sorting House");
        assert(
          await q(".hero img").evaluate(async (e) => {
            await e.decode();
            return e.naturalWidth === 1200 && e.naturalHeight === 676;
          }),
        );
        await shot("arrival", "#house");
        await act("a.go");
        await act('[data-send="regular"]');
        await see("#dock-trace", "miss departure by 8 minutes");
        await act('[data-send="specialist"]');
        await see("#dock-paws", "1 / 2");
        await act('[data-seed="1"]');
        await act('[data-send="specialist"]');
        await see("#dock-msg", "table was used");
        await act('[data-send="regular"]');
        await see("#dock-paws", "2 / 2");
        await shot("dock", "#manual");
        await act('a[href="#rack"]');
        await act("#rack details:first-of-type summary");
        await see("#rack .flow", "Cutoffs 10 and 12");
        await act('#tickets [data-id="aki"]');
        await see("#votes", "3 regular votes · 2 specialist votes");
        assert.equal(await q("#flags li").count(), 5);
        await shot("rack", "#bench");
        await act("#ask");
        await see("#ask-msg", "from 5 to 2");
        assert(await q("#ask").isDisabled());
        await p.reload();
        await see("#budget", "2 / 3 stamps left · 2");
        await ask("momo");
        await see("#budget", "1 / 3 stamps left · 1");
        await act("#run");
        await see("#score", "19 / 24 correct");
        await q("#inspect").selectOption("23");
        await see("#run-trace", "no glass padding");
        await act("#market > summary");
        await act('[data-guess="night"]');
        await see("#market-result", "Your prediction fits");
        await see("#market-result", "43 / 48. Lantern night scored 33 / 48");
        await ask("ori");
        await see("#votes", "No candidate");
        await act("#run");
        await see("#score", "24 held for review");
        await see("#run-trace", "No packing tool called");
        await shot("empty", "#score");
        await q("#glass").check();
        await see("#budget", "0 / 3 stamps left · 1");
        await act("#run");
        await see("#seal", "Glass wind-chime seal");
        await see("#score", "24 / 24 correct");
        await act('[data-guess="same"]');
        await see("#market-result", "48 / 48. Lantern night scored 48 / 48");
        await act("#shift details:has(#race) > summary");
        await act("#race");
        await see("#races", "Cargo coverage · 22 / 24");
        await shot("shift", "#score");
        async function get(selector, file) {
          const [d] = await Promise.all([
            p.waitForEvent("download"),
            act(selector),
          ]);
          await d.saveAs(path.join(dir, file));
        }
        await get("#download", "komon-shift.json");
        await get(
          'a[download][href="examples/komon-dispatch.mjs"]',
          "komon-dispatch.mjs",
        );
        assert(
          fs
            .readFileSync(path.join(dir, "komon-dispatch.mjs"))
            .equals(
              fs.readFileSync(
                path.join(__dirname, "../dist/examples/komon-dispatch.mjs"),
              ),
            ),
        );
        const run = () =>
          execFileSync(
            process.execPath,
            ["komon-dispatch.mjs", "komon-shift.json"],
            { cwd: dir, stdio: "pipe", encoding: "utf8" },
          );
        assert.match(run(), /24 correct routes/);
        const card = JSON.parse(
          fs.readFileSync(path.join(dir, "komon-shift.json")),
        );
        card.receipts[0].packing.readyIn = 77;
        fs.writeFileSync(
          path.join(dir, "komon-shift.json"),
          JSON.stringify(card),
        );
        assert.throws(run, /differs/);
        await act('a[href="#rafters"]');
        await act("#audit-room > summary");
        await act("#audit");
        assert.equal(await q("#audit-results details").count(), 2);
        await act("#audit-results details:first-of-type > summary");
        await see("#audit-results details[open]", "Your card");
        await act("#enter");
        await act("#name-rule");
        await see("#advice", "Several rules");
        await act("#hint");
        await see("#advice", "answer every available ticket alike");
        for (const id of ["wai", "ivy", "nori", "ori"]) await query(id);
        await see("#duel-state", "heron keeps its mask");
        assert(await q("#hint").isDisabled());
        await q("#minutes").selectOption("4");
        await q("#material").selectOption("glass");
        await see("#split", "9 / 10");
        await q("#material").selectOption("plain");
        await see("#split", "10 / 10");
        await act("#audit");
        assert.equal(await q("#audit-results details").count(), 10);
        await see("#audit-results", "4 questions");
        await act("#audit-room > summary");
        await act("#enter");
        await act("#hint");
        await see("#advice", "Try Sumi");
        await query("sumi");
        await query("aki");
        await p.reload();
        await see("#duel-state", "2 / 4 questions left");
        await shot("duel", "#rafters");
        await query("momo");
        await query("ori");
        await see("#duel-state", "1 possible rule");
        assert.equal(await q('#remaining li[data-active="true"]').count(), 1);
        assert.equal(await q('#remaining li[data-active="false"]').count(), 9);
        await act("#name-rule");
        await see("#advice", "conflicts");
        await q("#cutoff").selectOption("10");
        await act("#name-rule");
        await see("#heron-prize", "Copper feather");
        await see("#duel-state", "Feather earned");
        await p.reload();
        await see("#duel-state", "Feather earned");
        assert(await q("#questions").isHidden());
        assert(await q("#claim").isHidden());
        await shot("feather", "#duel-state");
        await act("#enter");
        await p.reload();
        await see("#heron-prize", "Copper feather");
        await see("#duel-state", "4 / 4 questions left");
        await act("#fresh");
        await see("#budget", "3 / 3 stamps");
        await see("#seal", "Glass wind-chime seal");
        await act('a[href="field-note-176.html"]');
        await see("h1", "glass crate nobody asked about");
        await q("town-flow").waitFor();
        await p.goto(base + "walk.html#at/komon.html%23house");
        await see("#door-name", "Komon Sorting House");
        await act("#door-enter");
        await see(".lesson-purpose", "Michi can ask about three crates");
        await see("#heron-prize", "Copper feather");
        await p
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Komon");
        await p.goto(base + "pocket-map.html");
        await act(
          '#intermediate li:has(a[href*="komon.html"]) details summary',
        );
        await act('a[href*="komon.html"]');
        await see("h1", "Komon");
        assert(p.url().includes("study=route-07"));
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
            path.join(__dirname, "komon.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "full town to dock, both crews and tool outcomes, three stamps, empty and refitted committees, traffic shift, races and receipts, native replay, synthetic question, ten masks, both duel outcomes, resume, persistent rewards, field letter and study routes.",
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
