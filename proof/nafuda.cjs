const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
const pierStreet = "walk.html#at/nafuda.html%23booth";

async function checkTools() {
  const { fields, shifts, readDeparture, testPlate, createRun, act } =
    await import("../dist/examples/nafuda-piers.mjs");
  for (let mask = 0; mask < 8; mask++) {
    const plate = fields.filter((_, i) => mask & (1 << i));
    const trials = testPlate(plate);
    assert.equal(trials.length, 4);
    for (const t of trials)
      assert.equal(
        t.usable,
        plate.includes("pier_id") && plate.includes("landmark"),
      );
  }
  const args = { pier_id: "SK-14", day: "today", direction: "outbound" };
  for (const invalid of [
    null,
    [],
    {},
    { ...args, other: 1 },
    { ...args, direction: "both" },
    { ...args, pier_id: 17 },
  ]) {
    assert.deepEqual(readDeparture(invalid, shifts[0]), {
      status: "invalid_args",
      executed: false,
    });
  }
  assert.equal(
    readDeparture({ ...args, pier_id: "Sakura Pier" }, shifts[0]).status,
    "unknown_pier",
  );
  assert.equal(readDeparture(args, shifts[2]).status, "service_suspended");
  const initial = createRun(0, fields);
  assert.equal(act(initial, "read:SK-14").state, initial);
  let current = initial;
  for (const move of ["search", "read:SK-14", "ask", "announce"])
    current = act(current, move).state;
  assert.equal(initial.receipt, null);
  assert.equal(current.done, true);
  assert.equal(current.reads, 1);
  assert.equal(act(current, "announce").state, current);
  console.log(
    "PASS eight plate designs across both destinations and both sort orders, schema rejection, lookup failure, suspension, terminal and immutable state.",
  );
}

async function visit(browser, phone) {
  const viewport = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const film = capture && !phone;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nafuda-"));
  const ctx = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir, size: viewport } } : {}),
  });
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(13000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (rel) => p.goto(new URL(rel, base).href);
  const see = (sel, txt) =>
    p.locator(sel).filter({ hasText: txt }).first().waitFor();
  const hit = async (selector) => {
    const b = p.locator(selector).first();
    if (phone) await b.tap();
    else {
      await b.scrollIntoViewIfNeeded();
      await b.focus();
      await p.keyboard.press("Enter");
    }
  };
  const booth = (k) => hit('[data-booth="' + k + '"]');
  const linger = () => (film ? p.waitForTimeout(1600) : Promise.resolve());
  const feedback = (t) => see("#feedback", t);
  async function shot(name, selector) {
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "fits width",
    );
    if (!capture) return;
    await p.locator(selector).scrollIntoViewIfNeeded();
    await p.screenshot({
      path: path.join(
        __dirname,
        "nafuda-" + (phone ? "phone-" : "") + name + ".jpg",
      ),
      quality: 84,
    });
    if (film) await p.waitForTimeout(2400);
  }
  try {
    await go("");
    await see("#learn-title", "What is an AI agent?");
    assert.deepEqual(await p.locator(".arrival-trace li b").allTextContents(), [
      "Model",
      "Harness",
      "Tool",
      "Runtime",
    ]);
    for (const [job, answer, flow] of [
      ["sign", "One model reply", "baker reads the sign"],
      ["labels", "A workflow", "record receipt"],
      ["delivery", "An agent", "ask the customer"],
    ]) {
      await p.locator("#bakery-job").selectOption(job);
      await see("#job-design strong", answer);
      await see("#job-design .job-flow", flow);
      await linger();
    }
    await shot("opening", ".bakery-jobs");
    await hit("#job-design a");
    await p.locator("#first-shift[open]").waitFor();
    await go(pierStreet);
    await see("#door-name", "Nafuda Pier Studio");
    await hit("#door-enter");
    await see(".learn-goal", "Build search results");
    const back = p.getByRole("link", {
      name: "Back to my street",
      exact: true,
    });
    assert.equal(await back.getAttribute("href"), pierStreet);

    await go(
      "index.html?study=route-02&street=index.html%23play%2Fq05#play/q05",
    );
    for (const i of [0, 1, 2]) await hit('[data-piece="' + i + '"]');
    await hit("#check");
    await hit("#next-round");
    await hit('[data-option="1"]');
    await hit("#next-round");
    await hit("#nafuda-practice");
    assert.equal(new URL(p.url()).searchParams.get("study"), "route-02");
    await p.locator("#enter").waitFor();
    await shot("wharf", ".arrival");
    await hit("#enter");
    await booth("paint");
    await booth("test");
    await feedback("cannot pick a dock");
    await linger();
    assert.equal(await p.locator("[data-booth=open]").count(), 0);
    await booth("pier_id");
    await booth("test");
    await feedback("cannot pick a dock");
    await booth("pier_id");
    await booth("landmark");
    await booth("test");
    await feedback("still needs its stable ID");
    await booth("paint");
    await p.reload();
    assert.equal(
      await p.locator("[data-booth=landmark]").getAttribute("aria-pressed"),
      "true",
    );
    await booth("pier_id");
    await booth("test");
    await feedback("counter is ready");
    assert.equal(await p.locator(".outcomes li").count(), 4);
    await shot("plates", "#work .panel");
    await booth("open");

    await see("#station-title", "Mari");
    await hit('summary:has-text("Try two broken calls")');
    await booth("missing");
    await feedback("zero work");
    await linger();
    await see(".ticket", "Envelopes rejected before execution 1");
    await booth("name");
    await feedback("No record");
    await linger();
    await see(".ticket", "Live timetable reads 1");
    await booth("search");
    await booth("read:SK-14");
    await booth("announce");
    await feedback("Ask which landmark");
    await shot("mari", ".ticket");
    await p.reload();
    await see(".ticket", "ok · 16:20");
    await see(".ticket", "Live timetable reads 2");
    await booth("ask");
    await feedback("bakery");
    await booth("announce");
    await booth("next");

    await see("#station-title", "Tama");
    await booth("ask");
    await feedback("already identified");
    await booth("search");
    assert.equal(
      await p.locator(".plate button").first().getAttribute("data-booth"),
      "read:SK-41",
    );
    await booth("read:SK-14");
    await booth("announce");
    await feedback("different pier");
    await linger();
    await booth("read:SK-41");
    await see(".ticket", "ok · 16:35");
    await booth("closed");
    await feedback("active departure");
    await booth("announce");
    await booth("next");

    await see("#station-title", "Nana");
    await booth("search");
    await booth("read:SK-41");
    await booth("announce");
    await feedback("different pier");
    await booth("read:SK-14");
    await booth("announce");
    await feedback("no departure time");
    await linger();
    await booth("closed");
    await booth("next");
    await see("#station-title", "Wharfkeeper stamp earned");
    await shot("album", "#station-title");
    const downloading = p.waitForEvent("download");
    await booth("export");
    const dl = await downloading;
    const saved = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
    assert.deepEqual(
      saved.traces.map((t) => t.receipt.result.time || t.receipt.result.status),
      ["16:20", "16:35", "service_suspended"],
    );
    assert.deepEqual(
      saved.traces.map((t) => t.done),
      [true, true, true],
    );
    assert.equal(saved.traces[0].rejected, 1);
    assert.equal(saved.traces[0].reads, 2);
    const signatures = await p.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("miko-nafuda-v1/ticket/"))
        .map((k) => localStorage[k])
        .sort(),
    );
    assert.equal(signatures.length, 3);
    const ticketUrl = p.url();
    await hit("#work .next");
    await p.waitForURL((u) => u.hash === "#theater/1");
    assert.equal(new URL(p.url()).searchParams.get("study"), "route-02");
    assert.equal(
      new URL(p.url()).searchParams.get("street"),
      "midway.html#theater/1",
    );
    await go(ticketUrl);
    await booth("practice");
    await booth("paint");
    await p.reload();
    await see("#station-title", "Wharfkeeper stamp earned");
    assert.deepEqual(
      await p.evaluate(() =>
        Object.keys(localStorage)
          .filter((k) => k.startsWith("miko-nafuda-v1/ticket/"))
          .map((k) => localStorage[k])
          .sort(),
      ),
      signatures,
    );
    await p
      .getByRole("link", { name: "Back to my street", exact: true })
      .click();
    await see("#door-place", "Stamp earned");
    await go("school.html#unit/route-02");
    await shot("study", '#unit-route-02 .assessment a[href*="nafuda"]');
    await hit('#unit-route-02 .assessment a[href*="nafuda"]');
    await see("#station-title", "Wharfkeeper stamp earned");
    assert.equal(new URL(p.url()).searchParams.get("study"), "route-02");
    await hit("#work .next");
    await p.waitForURL(u => u.hash === "#theater/1");
    assert.equal(new URL(p.url()).searchParams.get("study"), "route-02");
    assert.equal(new URL(p.url()).searchParams.has("street"), false);
    await shot("theater", ".learn-goal");
    await go("field-note-123.html");
    await see("h1", "When two piers share a name");
    assert.equal(await p.locator('a[href*="patil25a"]').count(), 1);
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
        "-an",
        "-c:v",
        "libx264",
        "-crf",
        "24",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "nafuda.mp4"),
      ]);
    console.log(
      "PASS " +
        viewport.width +
        "px · opening jobs, workshop, ferry street and quest entrances, three passengers, retries, resumed state, downloadable traces, stamp, replay and next lesson.",
    );
  } finally {
    await ctx.close();
  }
}

(async () => {
  await checkTools();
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
