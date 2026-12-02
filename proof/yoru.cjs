const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
const lab = path.resolve(__dirname, "../dist/examples/yoru-crew.mjs"),
  kit = fs.readFileSync(
    path.resolve(__dirname, "../dist/examples/yoru-workers.zip"),
  );
const runs = {};
for (const [r, args] of [
  ["cross", []],
  ["rejoin", ["--rejoin"]],
])
  runs[r] = JSON.parse(execFileSync(process.execPath, [lab, ...args]));
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 860 },
    film = capture && !phone,
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "yoru-watch-"));
  const ctx = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: film ? "no-preference" : "reduce",
    ...(film ? { recordVideo: { dir, size } } : {}),
  });
  const page = await ctx.newPage(),
    errors = [],
    workers = [];
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("worker", (w) => workers.push(w.url()));
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const go = (u) => page.goto(new URL(u, base).href),
    see = (sel, t) =>
      page.locator(sel).filter({ hasText: t }).first().waitFor();
  const press = async (l) => {
    await l.waitFor({ state: "visible" });
    if (phone) await l.tap();
    else await l.press("Enter");
  };
  const cmd = (c) =>
    press(page.locator('[data-go="' + c + '"]:visible').first());
  const hold = async (ms = 2400) => {
    if (film) await page.waitForTimeout(ms);
  };
  async function shot(name, sel) {
    if (sel) await page.locator(sel).first().scrollIntoViewIfNeeded();
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          "yoru-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 80,
      });
    await hold();
  }
  const street = "walk.html#at/yoru.html%23quay";
  let gate, release;
  if (phone) {
    await go("school.html#unit/route-10");
    await press(
      page.locator('#unit-route-10 a[href*="yoru.html?study=route-10#quay"]'),
    );
  } else {
    gate = new Promise((ok) =>
      page.route(
        "**/yoru.mjs*",
        async (r) => {
          ok();
          await new Promise((res) => (release = res));
          await r.continue();
        },
        { times: 1 },
      ),
    );
    await go(street);
    await see("#door-name", "Yoru Bell Quay");
    await page.locator("#door-enter").press("Enter", { noWaitAfter: true });
    await gate;
    assert.ok(
      await page.getByRole("button", { name: "Opening the quay" }).isDisabled(),
    );
    assert.equal(new URL(page.url()).hash, "#quay");
    release();
  }
  await see(".learn-goal", "Distinguish idle workers");
  assert.equal(
    await page.locator("[data-study-return]").getAttribute("href"),
    "school.html#unit/" + (phone ? "route-10" : "route-08"),
  );
  assert.ok(
    await page.locator(".welcome img").evaluate(async (e) => {
      await e.decode();
      return e.naturalWidth === 1080 && e.naturalHeight === 720;
    }),
  );
  await page.getByRole("button", { name: "Take the night watch" }).waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    scrollTo(0, 0);
  });
  await shot("arrival");
  await press(page.locator("#start"));
  await cmd("look-koko");
  await see("#message", "0 local orders");
  await cmd("ring");
  await see("#message", "unfinished local order");
  await cmd("run-start");
  await see(".summary", "0 local orders");
  await see(".summary", "1 work crane in transit");
  await cmd("ring");
  await see("#message", "Work can still be queued");
  await shot("crane", ".map");
  await cmd("work-shrine");
  await cmd("run-shrine");
  await cmd("ring");
  await see("#message", "proof is still crossing");
  await shot("ribbon", ".map");
  await page.reload();
  await see(".summary", "1 return ribbon in transit");
  await cmd("ack-shrine");
  await cmd("ring");
  await see("#title", "over the bridge");
  await cmd("swap");
  await see("#message", "discard an obligation");
  await shot("crossing", ".challenge");
  await cmd("keep");
  await see("#message", "first parent still covers");
  await page.locator(".ledger summary").click();
  await see(".ledger li", "parent Bell keeper (mill)");
  await see(".ledger li", "mill, bridge");
  await cmd("ack-bridge");
  // A second order was acknowledged while it was still queued.
  await see(".ledger li", "jobs mill, bridge");
  await shot("receipts", ".ledger");
  await cmd("run-mill");
  await cmd("run-bridge");
  await cmd("work-ferry");
  await cmd("run-ferry");
  while (await page.locator(".ledger [data-go^=ack-]").count())
    await press(page.locator(".ledger [data-go^=ack-]").first());
  await cmd("ring");
  await see("#title", "keeper’s desk");
  assert.equal(await page.locator(".map").count(), 0);
  await cmd("ringB");
  await see("#message", "cannot distinguish");
  await shot("fog", ".fog");
  await cmd("wait");
  await cmd("clock");
  await see(".fog", "2 due");
  await cmd("clock");
  await see(".fog", "2 due");
  await cmd("ring");
  await see("#message", "fog hides");
  await cmd("clock");
  await see(".fog", "1 due");
  await page.reload();
  await see(".fog", "1 due");
  await cmd("clock");
  await see(".fog", "0 due");
  await cmd("ring");
  await see("#title", "rain wisp");
  await cmd("timeout");
  await see("#message", "no evidence");
  await cmd("ring");
  await see("#message", "cannot clear");
  await cmd("old-copy");
  await cmd("receive");
  await see("#message", "previous night");
  await cmd("receive");
  await cmd("new-copy");
  await cmd("receive");
  await see("#message", "cleared once");
  await page.reload();
  await see(".figures", "Applied tonight · 1");
  await cmd("receive");
  await see("#message", "Already applied");
  await shot("wisp", ".wisp");
  await cmd("ring");
  await see("#title", "charm earned");
  for (const [id, n, wait] of [
    ["keeper", 93, 0],
    ["desks", 20, 0],
    ["ribbons", 0, 12],
  ]) {
    await cmd("rule-" + id);
    await see(".numbers div", n + "early-close states");
    await see(".numbers div", wait + "quiet states still waiting");
    await see(".policyResult", "3,018");
    if (id === "ribbons") await shot("atlas", ".atlas");
    else await hold(600);
  }
  for (const route of ["cross", "rejoin"]) {
    await cmd("route-" + route);
    await cmd("launch");
    await see(".worker-receipt", "3 browser module workers");
    assert.equal(await page.locator("#receipt option").count(), 13);
    for (const [i, r] of runs[route].receipts.entries()) {
      await page.selectOption("#receipt", String(i));
      await see(
        ".trace",
        "Application quiet · " +
          (r.applicationQuiet ? "yes" : "no") +
          " · Keeper may close · " +
          (r.keeperMayClose ? "yes" : "no"),
      );
      const cards = await page.locator(".receiptdesk").innerText();
      for (const [n, name] of Object.entries({
        bell: "Bell keeper",
        michi: "Michi’s shrine",
        koko: "Koko’s mill",
      })) {
        const d = r.desks[n],
          parents = {
            shrine: "Bell keeper",
            mill: "Bell keeper",
            bridge: "Michi’s shrine",
            ferry: "Koko’s mill",
          };
        assert.ok(
          cards.includes(
            name +
              ": parent " +
              (parents[d.parent] || "none") +
              ", awaits " +
              (d.owed.join(", ") || "none"),
          ),
        );
      }
    }
    await page.selectOption("#receipt", route === "cross" ? "8" : "9");
    if (route === "rejoin") await shot("workers", ".experiment");
  }
  assert.equal(workers.filter((u) => u.includes("yoru-worker.mjs")).length, 6);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".guide summary").click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("link", { name: "Download the three-worker lab" })
    .click();
  assert.deepEqual(fs.readFileSync(await (await download).path()), kit);
  await cmd("replay");
  await see("#title", "one ribbon home");
  await go(street);
  await see("#door-name", "Yoru Bell Quay");
  assert.ok(
    await page.evaluate(() =>
      TownTrail.collect(
        JSON.parse(document.getElementById("trail-quests").textContent),
      )
        .find((e) => e.url === "yoru.html#quay")
        .done(),
    ),
  );
  await go("field-note-138.html");
  await see("h1", "crane after closing");
  assert.equal(await page.locator("town-flow svg [role=button]").count(), 4);
  assert.deepEqual(errors, []);
  const movie = film && page.video();
  await ctx.close();
  if (film)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      await movie.path(),
      "-c:v",
      "libx264",
      "-crf",
      "27",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path.join(__dirname, "yoru.mp4"),
    ]);
  console.log(
    "PASS",
    size.width,
    "crane and ribbon map, crossed orders, hidden keeper evidence, rain-wisp retries and stale and duplicate keys, three closing rules, six real workers across two schedules, 26 browser/native receipt comparisons, reload, charm, kit and active course.",
  );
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
