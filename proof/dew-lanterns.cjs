const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");

async function verifyRules() {
  const { rounds, readDesk, move, restore, start, trace, answers } =
    await import("../dist/examples/dew-ledger.mjs");
  let cases = 0;
  for (const [name, round] of Object.entries(rounds)) {
    const available = [
      ...round.slips.map((id) => ["trace", id]),
      ...Object.keys(round.rigs).map((id) => ["test", id]),
    ];
    for (let mask = 0; mask < 2 ** available.length; mask++) {
      const selected = available.filter((_, i) => mask & (2 ** i));
      const play = (seq) =>
        seq.reduce(
          (s, [action, key]) => move(round, s, action, key).state,
          start(),
        );
      const initial = play(selected),
        board = readDesk(round, initial);
      assert.deepEqual(
        readDesk(round, play(selected.toReversed())).receipts,
        board.receipts,
      );
      const want = new Set();
      if (name === "dusk") {
        if (round.slips.some((id) => initial.opened.includes(id)))
          want.add("H7");
        if (initial.sampled.includes("mist")) want.add("H11");
      } else {
        if (
          initial.opened.includes("ribbon") ||
          initial.opened.includes("roundup")
        )
          want.add("H9");
        if (initial.opened.includes("roundup")) want.add("H10");
        if (initial.opened.includes("late")) want.add("H12");
      }
      assert.deepEqual(new Set(Object.keys(board.receipts)), want);
      const expected =
        initial.opened.length === round.slips.length &&
        (name === "dawn" || initial.sampled.includes("mist"))
          ? name === "dawn"
            ? "mixed"
            : "stuck"
          : null;
      for (const verdict of Object.keys(answers)) {
        const outcome = move(round, initial, "report", verdict).state;
        assert.equal(outcome.verdict, expected === verdict ? verdict : null);
        assert.deepEqual(restore(round, outcome), outcome);
        if (outcome.verdict)
          assert.equal(
            move(round, outcome, "trace", round.slips[0]).state,
            outcome,
          );
      }
      assert.deepEqual(
        restore(round, {
          ...initial,
          opened: [...initial.opened, "__proto__"],
          verdict: "unknown",
        }),
        initial,
      );
      cases++;
    }
  }
  for (const order of [
    ["ribbon", "roundup"],
    ["roundup", "ribbon"],
  ]) {
    let s = start();
    for (const id of order) {
      s = move(rounds.dawn, s, "guess", "1").state;
      s = move(rounds.dawn, s, "trace", id).state;
    }
    const gains = order.map((id) => s.marks[id].lit.length);
    assert.deepEqual(gains, order[0] === "ribbon" ? [1, 1] : [2, 0]);
    const saved = structuredClone(s);
    saved.marks[order[0]].lit = ["FAKE"];
    assert.deepEqual(restore(rounds.dawn, saved), s);
    const again = move(rounds.dawn, s, "trace", order[0]).state;
    assert.equal(again, s);
  }
  assert.equal(
    trace("x", { x: { parents: ["y"] }, y: { parents: ["x"] } }, {})[0].warning,
    "circular citation",
  );
  assert.equal(trace("missing", {}, {})[0].warning, "missing source");
  console.log(
    "PASS " +
      cases +
      " sealed-desk evidence subsets, both opening orders, all verdicts, finite citation cycles, bad pointer, canonical restore and terminal state.",
  );
}

async function visit(browser, phone) {
  const viewport = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dew-ledger-"));
  const ctx = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size: viewport } } : {}),
  });
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (rel) => p.goto(new URL(rel, base).href);
  const wait = (sel, text) =>
    p.locator(sel).filter({ hasText: text }).first().waitFor();
  const hit = async (sel) => {
    const b = p.locator(sel).first();
    if (phone) await b.tap();
    else {
      await b.scrollIntoViewIfNeeded();
      await b.focus();
      await p.keyboard.press("Enter");
    }
  };
  const dew = (action, id) =>
    hit('[data-dew="' + action + '"][data-value="' + id + '"]');
  const act = (action, id = "") =>
    hit('[data-act="' + action + '"][data-val="' + id + '"]');
  const onStudy = (hash, street) => {
    const u = new URL(p.url());
    assert.equal(u.hash, hash);
    assert.equal(u.searchParams.get("study"), "route-05");
    assert.equal(u.searchParams.get("street"), street);
  };
  const feedback = (t) => wait(".dew-feedback", t);
  const shot = async (name, sel) => {
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    if (!capture) return;
    await p
      .locator(sel)
      .first()
      .evaluate((el) => el.scrollIntoView({ block: "start" }));
    await p.screenshot({
      path: path.join(
        __dirname,
        "dew-" + (phone ? "phone-" : "") + name + ".jpg",
      ),
      quality: 84,
    });
    if (film) await p.waitForTimeout(2050);
  };
  const linger = () => (film ? p.waitForTimeout(1150) : Promise.resolve());
  try {
    await go("walk.html#at/dream.html%23ledger%2F1");
    await wait("#door-name", "Two desks, one hinge");
    await hit("#door-enter");
    await wait(".learn-goal", "another agent can trace");
    await go("school.html#unit/route-05");
    await hit('#unit-route-05 .stops a[href*="ledger/1"]');
    await wait("dew-lanterns summary", "Dew Lantern");
    onStudy("#ledger/1", null);
    await go(
      "dream.html?study=route-05&street=dream.html%23ledger%2F1#ledger/1",
    );
    await hit(".dew-box>summary");
    await wait(".dew-room h2", "three signatures");
    await p.locator(".dew-prologue img").evaluate((img) => img.decode());
    await shot("moth", ".dew-prologue");
    await dew("guess", "1");
    await p.reload();
    assert.equal(
      await p
        .locator('[data-dew=guess][data-value="1"]')
        .getAttribute("aria-pressed"),
      "true",
    );
    await shot("prediction", ".dew-riddle");
    await dew("trace", "lantern");
    await feedback("A dewdrop");
    await linger();
    await wait(".dew-paths", "Crew minutes → H7");
    await dew("guess", "1");
    await dew("trace", "sketch");
    await feedback("You predicted 1. New lanterns: 0");
    await linger();
    assert.equal(await p.locator(".dew-light").count(), 1);
    await dew("guess", "0");
    await dew("trace", "basket");
    await wait(".dew-score", "2 / 3");
    await wait(".dew-paths", "D2");
    await wait(".dew-paths", "dry");
    await dew("report", "stuck");
    await feedback("second wet East trial");
    await shot("threads", ".dew-lamps");
    await dew("test", "shade");
    await wait(".dew-paths", "D8");
    await p.reload();
    await wait(".dew-box[open] .dew-count", "1 matching signed test");
    await dew("test", "mist");
    await linger();
    await dew("test", "mist");
    assert.equal(await p.locator(".dew-light").count(), 2);
    await dew("report", "free");
    await feedback("Check each matching lantern");
    await linger();
    await dew("report", "stuck");
    await wait(".dew-report h3", "Lantern seal earned");
    assert.equal(
      await p.locator('.dew-links a:has-text("Next lesson")').count(),
      0,
    );
    assert.equal(
      await p
        .locator('.dew-links a:has-text("Finish the shared-memory lesson")')
        .count(),
      1,
    );
    await hit('.dew-links a:has-text("after the repair")');
    await wait(".dew-room h2", "morning bell");
    onStudy("#ledger/2", "dream.html#ledger/2");
    await dew("guess", "1");
    await dew("trace", "ribbon");
    await dew("guess", "1");
    await dew("trace", "roundup");
    await wait(".dew-count", "2 matching signed tests");
    await dew("report", "free");
    await feedback("remaining slips");
    await dew("trace", "lost");
    await wait(".dew-paths", "missing source");
    await linger();
    await dew("trace", "late");
    await dew("report", "free");
    await feedback("single verdict would hide");
    await shot("late", ".dew-lamps");
    await dew("report", "mixed");
    await wait(".dew-report h3", "Dew Scribe stamp earned");
    await shot("stamp", ".dew-report");
    const downloading = p.waitForEvent("download");
    await hit(".dew-links a[download]");
    const file = await downloading,
      saved = JSON.parse(fs.readFileSync(await file.path(), "utf8"));
    assert.deepEqual(saved.predictions, {
      ribbon: { guess: 1, lit: ["H9"] },
      roundup: { guess: 1, lit: ["H10"] },
    });
    assert.deepEqual(saved.matchingTrials, {
      H9: "free",
      H10: "free",
      H12: "stuck",
    });
    assert.equal(saved.crewReport, "mixed");
    assert.ok(saved.paths.some((p) => p.warning === "missing source"));
    assert.ok(
      saved.paths.some(
        (p) => p.origin === "H7" && p.observation.period === "before oiling",
      ),
    );
    await hit("[data-dew=replay]");
    await dew("trace", "late");
    await p.reload();
    await wait(".dew-report h3", "Dew Scribe");
    await hit('.dew-links a:has-text("Finish the shared-memory lesson")');
    await p.waitForURL(
      (u) => u.hash === "#ledger/1" && !u.searchParams.has("lab"),
    );
    await wait("#station h2", "private desk");
    await act("select", "test");
    await act("cite");
    await act("scope", "crew");
    await act("publish");
    await act("read", "koko");
    await wait("#station h2", "Moonseed earned");
    await hit("[data-dew-open]");
    await wait(".dew-box[open] .dew-links", "Next lesson");
    await hit('.dew-links a:has-text("Next lesson")');
    await wait("#station h2", "two-slot summary");
    onStudy("#suitcase/1", "dream.html#suitcase/1");
    for (const [n, choice] of [
      [1, "inspect"],
      [2, "reed"],
    ]) {
      await act("pack", "goal");
      await act("pack", "ptr");
      await act("compact");
      await act("lookup");
      await act("finish", choice);
      await wait("#dream-next-study", "Next lesson");
      await p.reload();
      await wait("#dream-next-study", "Next lesson");
      await hit("#dream-next-study");
      if (n === 1) {
        await wait(".learn-goal", "corrected source");
        onStudy("#suitcase/2", "dream.html#suitcase/2");
      } else {
        await p.waitForURL((u) => u.pathname.endsWith("/archive.html"));
        onStudy("#regatta", "archive.html#regatta");
      }
    }
    await go("field-note-124.html");
    await wait("h1", "Three cats, one wet hinge");
    await hit('town-flow [data-step="2"]');
    await wait(".flow-detail", "H7 counts once");
    assert.deepEqual(errors, []);
    const movie = p.video();
    await ctx.close();
    if (film)
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
        "-i",
        await movie.path(),
        "-vf",
        "setpts=1.3*PTS",
        "-an",
        "-c:v",
        "libx264",
        "-crf",
        "24",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "dew-lanterns.mp4"),
      ]);
    console.log(
      "PASS " +
        viewport.width +
        "px street and school entrances, two moth rounds, duplicate and missing sources, fresh tests, premature and mixed reports, reload, signed JSON, saved seals, three course handoffs and field diagram.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  await verifyRules();
  const browser = await chromium.launch();
  try {
    await visit(browser, false);
    await visit(browser, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
