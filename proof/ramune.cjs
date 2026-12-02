const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const viewport = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        film = capture && !phone,
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "ramune-school-"));
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(11000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href),
        see = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const hit = async (s) => {
        const e = p.locator(s).first();
        if (phone) await e.tap();
        else {
          await e.focus();
          await p.keyboard.press("Enter");
        }
      };
      const act = (k) => hit('[data-act="' + k + '"]'),
        game = (k) => hit('#game [data-act="' + k + '"]');
      const read = () =>
        p.evaluate(() =>
          JSON.parse(localStorage.getItem("miko-ramune-school-v1")),
        );
      const shot = async (n, s) => {
        if (!capture) return;
        await p.locator(s).first().scrollIntoViewIfNeeded();
        await p.screenshot({
          path: path.join(
            __dirname,
            "ramune-" + (phone ? "phone-" : "") + n + ".jpg",
          ),
          quality: 83,
        });
        if (film) await p.waitForTimeout(1600);
      };
      const download = async (s) => {
        const pending = p.waitForEvent("download");
        await hit(s);
        const d = await pending;
        const f = path.join(dir, d.suggestedFilename());
        await d.saveAs(f);
        return f;
      };
      await go("walk.html?lesson=compass");
      await see("#compass-title", "Script or scout?");
      await hit("#compass-enter");
      await hit('[data-option="0"]');
      await hit("#next-round");
      for (const i of [0, 1, 2, 3]) await hit('[data-piece="' + i + '"]');
      await hit("#check");
      await hit("#next-round");
      await see(".finish", "A fixed workflow can branch");
      await hit("#ramune-practice");
      await see(".shop", "who picks the next tool");
      await p.locator(".shop-art").evaluate((i) => i.decode());
      const entry = await p.locator("#serve").boundingBox();
      assert.ok(entry.y >= 0 && entry.y + entry.height <= viewport.height);
      await shot("shop", ".shop");
      await hit("#serve");
      await act("draft-yuzu-4");
      await see("#feedback", "both facts");
      await act("draft-yuzu-3");
      await game("stage-1");
      await act("crank");
      await see("#game", "known ticket missed");
      await act("plug-blue-icebox");
      assert.equal(await p.locator(".belt").count(), 0);
      await act("crank");
      await see("#game", "Both shelves matched");
      await shot("wires", ".belt");
      const wired = (await read()).wired;
      const program = await download("a[download]");
      assert.deepEqual(
        JSON.parse(
          execFileSync(process.execPath, [program], { encoding: "utf8" }),
        ).slice(0, 3),
        wired,
      );
      await game("stage-2");
      await act("read-desk");
      await p.reload();
      await see("#game", "2 reads remain");
      await act("read-icebox");
      await see("#game", "matching receipt");
      await act("case-moved");
      await act("read-cart");
      await see("#game", "correct guess");
      assert.ok(!(await read()).scouts.moved);
      await act("retry");
      await act("read-desk");
      await act("read-pier");
      await see(".current-clue", "melon seller");
      await shot("scout", ".stops");
      await act("read-cart");
      await see("#game", "matching receipt");
      assert.ok((await read()).scouts.moved);
      await act("case-missing");
      await act("read-desk");
      await act("read-pier");
      await act("read-cart");
      await see("#game", "R50");
      await see("#game", "stopped after three reads");
      await game("stage-3");
      await act("guess-wire");
      await see("#feedback", "same two tool calls");
      assert.equal(await p.locator(".pair").count(), 0);
      await act("guess-either");
      await see(".pair", "Route table");
      await see(".pair", "Scout proposal");
      await shot("pair", ".pair");
      await act("design-2");
      await see("#feedback", "supplied every fact");
      await act("design-0");
      await act("design-1");
      await act("design-2");
      await see("#game", "Soda Sensei marble earned");
      assert.deepEqual((await read()).transfer, [0, 1, 2]);
      const note =
        "My wire used its blue-to-icebox table. My scout chose after the R12 observation. I stop at a matching tag. <b>My note</b>";
      await p.locator("#ramune-note").fill(note);
      await act("fold");
      await see("#game", "Michi’s example");
      await p.reload();
      assert.equal(await p.locator("#ramune-note").inputValue(), note);
      await shot("card", "#ramune-note");
      const card = fs.readFileSync(
        await download('[data-act="download"]'),
        "utf8",
      );
      assert.ok(
        card.includes(note) &&
          card.includes("Route table picked") &&
          card.includes("Scout proposal picked"),
      );
      await act("stage-1");
      await act("plug-blue-pantry");
      await act("stage-3");
      assert.equal(await p.locator("#ramune-note").inputValue(), note);
      await see("#progress", "4 / 4");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Ramune Switchboard");
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await see(".learn-goal", "identify who selected");
      await go("school.html#unit/route-01");
      await p.locator('#unit-route-01 .assessment a[href*="ramune"]').click();
      await see("#title", "Write the soda sign");
      await go("field-note-119.html");
      await hit('[data-step="2"]');
      assert.equal(
        await p.locator('[data-step="2"]').getAttribute("aria-pressed"),
        "true",
      );
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-vf",
          "setpts=2*PTS",
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "ramune.mp4"),
        ]);
      console.log(
        "PASS " +
          viewport.width +
          "px · fresh compass and first-quest reward, model draft, bad and repaired wiring, exact native receipts, clue-driven scout, lucky guess, held state on reload, unresolved wrong tag, matching trace attribution, three transfer jobs, local teach-back and export, saved stamp, school and field diagram.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
