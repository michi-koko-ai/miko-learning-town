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
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "narabikae-")),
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
              "narabikae-" + (phone ? "phone-" : "") + name + ".jpg",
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
        await see("#learn-title", "What is an AI agent?");
        await act("#first-walk-start");
        await see("h1", "Koko’s first walk");
        assert.equal(await q("#bag .flow li:visible").count(), 4);
        await act('a[href="narabikae.html#station"]');
        await see("h1", "Narabikae Ticket Windows");
        assert(
          await q(".hero img").evaluate(async (e) => {
            await e.decode();
            return e.naturalWidth === 1200;
          }),
        );
        await see("#station", "Why did her agent bring her a price?");
        await shot("arrival", "#station");
        await act('a[href="#counter"]');
        await act('[data-clerk="gate"]');
        await act("#send");
        await see("#counter-status", "fare is two coins");
        await see("#counter-flow", "Mapped B to fare");
        assert(await q("#stamp").isHidden());
        await act("#positions");
        await act("#send");
        await see("#counter-status", "fare is two coins");
        await act("#positions");
        await act("#badges");
        await act("#send");
        await see("#counter-status", "Pear Gate");
        await see("#stamp", "Station stamp");
        await shot("lookup", "#counter");
        await act("#wire summary");
        await see("#masses", "unrestricted token");
        await page.reload();
        await see("#stamp", "Station stamp");
        await see("#counter-status", "Pear Gate");
        await q("#board").selectOption({ index: 1 });
        await act("#send");
        await see("#counter-flow", "Willow Gate");
        await q("#guest").selectOption("coins");
        await act('[data-clerk="fare"]');
        await act("#send");
        await see("#counter-status", "four coins");
        assert(await q('[data-room="2"]').isDisabled());
        await q("#claim").selectOption("B");
        await act("#prove");
        await see("#judgment", "Too little evidence");
        await act('[data-card="1"]');
        await act("#prove");
        await see("#judgment", "Too little evidence");
        await act("#rewind");
        await act('[data-card="2"]');
        await act("#prove");
        await see("#judgment", "Seal earned");
        await act("#next-room");
        await see("#spirit", "Queue Fox");
        await act('[data-card="1"]');
        await q("#claim").selectOption("bottom");
        await act("#prove");
        await see("#judgment", "Seal earned");
        await shot("spirits", "#passage");
        await page.reload();
        await see("#spirit", "Queue Fox");
        await act("#next-room");
        await see("#spirit", "Mirror Tanuki");
        assert(await q("#present").isDisabled());
        await act("#practice");
        await see("#shift-status", "3 matching lookups");
        await act("#transfer");
        await see("#shift-status", "6 matching lookups");
        await q("#few").selectOption("1");
        await q("#blank").selectOption("dots");
        await act("#transfer");
        await see("#shift-status", "11 matching");
        await q("#threshold").selectOption("4");
        await act("#transfer");
        assert(
          !(await q("#shift-status").innerText()).includes("0 referrals."),
        );
        await q("#threshold").selectOption("0");
        await q("#blank").selectOption("empty");
        await act("#transfer");
        await see(
          "#shift-status",
          "10 matching lookups · 2 wrong clerk · 4 incomplete automatic dispatches · 0 referrals",
        );
        await q("#inspect").selectOption("amount");
        await see("#comparison", "Your rule · Fare clerk");
        await see("#shift-flow", "four coins");
        await shot("shift", "#workshop");
        await q("#helped").selectOption("amount");
        await q("#missed").selectOption("amount");
        await act("#present");
        await see("#mirror-result", "Check both receipts");
        await q("#missed").selectOption("last");
        await act("#present");
        await see("#trophy", "conductor’s pass");
        await shot("reward", "#mirror");
        await file("#download", "narabikae-shift.json");
        for (const n of ["narabikae.mjs", "narabikae-records.json"])
          await file('a[href="examples/' + n + '"]', n);
        assert.match(
          execFileSync(
            process.execPath,
            ["narabikae.mjs", "narabikae-shift.json"],
            { cwd: dir, encoding: "utf8" },
          ),
          /16 guests replayed · 10 matching lookups/,
        );
        const r = JSON.parse(
          fs.readFileSync(path.join(dir, "narabikae-shift.json")),
        );
        r.result.tickets[0].value = "wrong";
        fs.writeFileSync(path.join(dir, "altered.json"), JSON.stringify(r));
        assert.notEqual(
          spawnSync(process.execPath, ["narabikae.mjs", "altered.json"], {
            cwd: dir,
          }).status,
          0,
        );
        await act("#replay");
        await see("#spirit", "Badge Moth");
        await see("#trophy", "conductor’s pass");
        assert(await q('[data-room="2"]').isDisabled());
        await act('a[href="field-note-179.html"]');
        await see("h1", "letter that bought a fare");
        await q("town-flow").waitFor();
        await page.goto(base + "walk.html#at/narabikae.html%23station");
        await see("#door-name", "Narabikae Ticket Windows");
        await act("#door-enter");
        await see(".lesson-purpose", "Koko asks for the boarding gate");
        await see("#trophy", "conductor’s pass");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Narabikae");
        await page.goto(base + "pocket-map.html");
        await see("#study-questions", "Remember a guest");
        await act(
          '#beginner li:has(a[href*="narabikae.html"]) details summary',
        );
        await page.getByRole("link", { name: /Swap two ferry signs/ }).click();
        await see("h1", "Ticket Windows");
        assert(page.url().includes("study=route-02"));
        await page.goto(base + "breakfast-order.html");
        await act('a[href="narabikae.html#station"]');
        await see("h1", "Ticket Windows");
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
            path.join(__dirname, "narabikae.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "first walk, bakery and physical street, course route, wrong call, corrected lookup, evening tool, three spirit floors, calibrated transfer, referrals, downloadable replay, permanent trophy and field letter.",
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
