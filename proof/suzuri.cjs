const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "suzuri-ink-")),
    film = capture && !phone;
  const ctx = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  try {
    const p = await ctx.newPage(),
      video = p.video(),
      errors = [];
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const go = (f) => p.goto(new URL(f, base).href),
      press = (l) => (phone ? l.tap() : l.press("Enter")),
      sel = (k, v) => p.locator("[data-" + k + '="' + v + '"]'),
      cmd = (a) => press(sel("act", a)),
      wait = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor(),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("miko-suzuri-v1")));
    async function shot(id, sel) {
      if (!capture) return;
      if (sel)
        await p
          .locator(sel)
          .first()
          .evaluate((e) =>
            e.scrollIntoView({ block: "center", behavior: "instant" }),
          );
      else await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({
        path: path.join(
          __dirname,
          "suzuri-" + (phone ? "phone-" : "") + id + ".jpg",
        ),
        quality: 84,
      });
      if (film) await p.waitForTimeout(2300);
    }
    if (phone) {
      await go("school.html#unit/route-12");
      await press(
        p.locator('#unit-route-12 a[href*="suzuri.html?study=route-12#loft"]'),
      );
    } else {
      await go("");
      await wait("#learn-title", "What is an AI agent?");
      await press(
        p.getByText("What will I build from beginner to expert?", {
          exact: true,
        }),
      );
      await press(
        p.getByRole("link", { name: "Fold a session at the ink loft" }),
      );
      await wait("#door-name", "Suzuri Ink Loft");
      await press(p.locator("#door-enter"));
    }
    await wait("h1", "Suzuri Ink Loft");
    await wait(".intro", "You’ll learn");
    await wait(".legend", "A tool reads the file as it is now.");
    assert.equal(
      await p.locator("[data-study-return]").getAttribute("href"),
      "school.html#unit/" + (phone ? "route-12" : "route-05"),
    );
    assert.equal(
      await p.locator(".cover img").evaluate(async (el) => {
        await el.decode();
        return el.naturalWidth;
      }),
      1080,
    );
    await shot("arrival");
    const pick = (k, v) => press(sel(k, v)),
      report = (t) => wait("#report", t),
      next = async (n, t) => {
        await cmd("next");
        await wait("#title", t);
        assert.equal((await state()).floor, n);
      };
    await pick("inspect", "b3");
    await wait(".inkcard", "r1 · glaze=plum");
    await pick("glaze", "matcha");
    await report("Check the receipt");
    await pick("glaze", "plum");
    await pick("trial", "tea");
    await pick("inspect", "c0");
    await wait(".inkcard", "Its parent on the tea ribbon is Michi’s plan");
    await pick("inspect", "c3");
    await wait(".inkcard", "r2 · glaze=matcha");
    await shot("ribbons", ".rails");
    await pick("glaze", "matcha");
    await pick("fresh", "history");
    await report("The old receipt stays old");
    await pick("fresh", "file");
    await report("First seal lit");
    await next(1, "Fit a fold");
    await pick("cut", "c3");
    await cmd("test-fold");
    await report("Keep the tool call");
    await pick("cut", "c2");
    await pick("stamp", "lantern");
    await cmd("test-fold");
    await report("no supporting card");
    await pick("stamp", "lantern");
    await pick("cut", phone ? "c1" : "c2");
    await pick("stamp", "count");
    await pick("stamp", "wrap");
    if (!phone) await pick("stamp", "tray");
    await p.reload();
    await cmd("test-fold");
    await report("Your fold is sealed");
    await wait(".board", "6 / 6 wells used");
    await shot("fold", ".meter");
    await next(2, "Face the ink squid");
    await pick("inspect", "d4");
    await wait(".inkcard", "First raw card kept: Tea verdict");
    await pick("place", "e1");
    await cmd("shine");
    await report("newest compaction on this branch");
    await cmd("undo");
    for (const k of ["d4", "c4", "d1"]) await pick("place", k);
    await cmd("shine");
    await report("no second summary");
    await cmd("undo");
    if (phone) {
      await pick("place", "d2");
      await pick("lift", "d2");
      await pick("place", "d2");
      await p.reload();
      await pick("place", "d3");
    } else {
      await pick("place", "d3");
      await p.reload();
      await p
        .locator("#reading-rail")
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      await sel("place", "d2").dragTo(sel("lift", "d3"), { steps: 12 });
    }
    assert.deepEqual((await state()).hand, ["d4", "c4", "d2", "d3"]);
    await cmd("shine");
    await report("tea seal glows");
    await shot("squid", ".jaw");
    if (!phone) await shot("rail", "#reading-rail");
    await pick("duel", "plum");
    for (const k of ["e1", "b2", "b3", "b4"]) await pick("place", k);
    await cmd("shine");
    await report("Both leaves now project");
    await next(3, "Label tonight");
    await pick("leaf", "e1");
    await cmd("label");
    await report("no gold-bell request");
    await pick("leaf", "d4");
    await cmd("label");
    await report("Call the file tool");
    await cmd("read");
    await report("yuzu at r3");
    await cmd("label");
    await report("superseded the read");
    await p.reload();
    await wait(".machine", "r4 · sesame");
    await shot("stale", ".machine");
    await cmd("read");
    await report("sesame at r4");
    await cmd("label");
    await report("Gold bell label verified");
    await wait(".machine", "BELL-3 · r4 · sesame");
    await next(4, "Open your ink desk");
    await p.reload();
    await wait("#score", "Golden Bookmark");
    await pick("leaf", "e1");
    await wait(".machine", "BELL-3 · r4 · sesame");
    await cmd("read");
    const guest = phone
      ? "Keep the blue ink only."
      : "Save <cedar> & the gold bell.";
    await p.locator("#guest-note").fill(guest);
    await cmd("append");
    await report("Guest note clipped");
    await p.reload();
    await press(p.getByText("Read the projected messages", { exact: true }));
    await wait(".board .case", guest);
    await shot("workshop", ".board");
    const dl = p.waitForEvent("download");
    await cmd("download");
    const file = await dl;
    assert.equal(file.suggestedFilename(), "suzuri-branch.jsonl");
    const dump = fs
      .readFileSync(await file.path(), "utf8")
      .trim()
      .split("\n")
      .map(JSON.parse);
    assert.equal(dump[0].version, 3);
    assert.equal(dump.at(-1).message.content[0].text, guest);
    assert.ok(dump.some((e) => e.id === "000000b3"));
    assert.ok(!dump.some((e) => e.id === "000000d4"));
    assert.ok(!dump.some((e) => e.ticket === "BELL-3"));
    const localFile = path.join(dir, "desk.jsonl");
    fs.writeFileSync(
      localFile,
      dump.map((e) => JSON.stringify(e)).join("\n") + "\n",
    );
    const reader = path.join(__dirname, "../dist/examples/suzuri.mjs");
    const parsed = JSON.parse(
      execFileSync(process.execPath, [reader, "--inspect", localFile]),
    );
    assert.equal(parsed.projected.at(-1).text, guest);
    if (process.env.PI_SESSION_READER) {
      const { SessionManager } = await import(
        require("node:url").pathToFileURL(process.env.PI_SESSION_READER).href
      );
      const session = SessionManager.open(localFile, dir, dir);
      assert.equal(session.getLeafId(), dump.at(-1).id);
      assert.deepEqual(
        session.buildSessionContext().messages.at(-1).content[0].text,
        guest,
      );
    }
    await cmd("jar");
    await wait(".machine", "r5 · plum");
    await pick("leaf", "d4");
    assert.equal(
      await p.locator(".board .case").filter({ hasText: guest }).count(),
      0,
    );
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const download = await p.request.get(
      new URL("examples/suzuri.mjs", base).href,
    );
    assert.deepEqual(await download.body(), fs.readFileSync(reader));
    await go("field-note-151.html");
    await wait("h1", "The recipe outside the ribbon");
    await p.locator("town-flow").waitFor();
    assert.equal(
      await p
        .locator('a[href="https://openreview.net/forum?id=wIonk5yTDq"]')
        .count(),
      1,
    );
    await go("cinema.html#splice");
    await press(
      p.getByRole("link", { name: "Fold your session at Suzuri Ink Loft" }),
    );
    await wait("#door-name", "Suzuri Ink Loft");
    assert.deepEqual(errors, []);
    await p.close();
    await ctx.close();
    if (film) {
      await video.saveAs(path.join(dir, "play.webm"));
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
        "-i",
        path.join(dir, "play.webm"),
        "-c:v",
        "libx264",
        "-crf",
        "25",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "suzuri.mp4"),
      ]);
    }
    console.log(
      "PASS",
      size.width,
      "town and coding course, branch receipts, six-well budget, two compaction seals, stale labels, user note, downloaded JSONL, cinema entrance and field letter.",
    );
  } finally {
    await ctx.close();
    fs.rmSync(dir, { force: true, recursive: true });
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    await play(b, false);
    await play(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
