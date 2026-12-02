const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
async function play(browser, phone) {
  const size = phone
      ? { width: 375, height: 812 }
      : { width: 1120, height: 820 },
    film = capture && !phone,
    temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-tegami-"));
  const ctx = await browser.newContext({
    viewport: size,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir: temp, size } } : {}),
  });
  const page = await ctx.newPage(),
    video = page.video(),
    errors = [];
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  const q = (s) => page.locator(s),
    go = (u) => page.goto(new URL(u, base).href),
    press = async (l) => (phone ? l.tap() : l.press("Enter")),
    tap = (id) => press(q("#" + id));
  const see = (s, t) => q(s).filter({ hasText: t }).first().waitFor();
  const frame = async (name, sel) => {
    if (sel) await q(sel).scrollIntoViewIfNeeded();
    if (capture)
      await page.screenshot({
        path: path.join(
          __dirname,
          "tegami-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 83,
      });
    if (film) await page.waitForTimeout(2300);
  };

  const choose = (id, v) => q("#" + id).selectOption(v);
  const seq = async (ids) => {
    for (const x of ids) await tap(x);
  };
  const packet = async () => JSON.parse(await q("#payload").textContent());
  const fit = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  const wind = () => seq(["wind", "wind", "wind", "seal"]);
  async function captureReceipt() {
    const dl = page.waitForEvent("download");
    await press(q("#finish a[download]"));
    const file = path.join(temp, "mail.json");
    const record = await dl;
    assert.equal(record.suggestedFilename(), "tegami-mail.json");
    await record.saveAs(file);
    for (const name of ["tegami.mjs", "tegami-pi.mjs"]) {
      const link = await q(
        'a[download][href="examples/' + name + '"]',
      ).getAttribute("href");
      const resp = await ctx.request.get(new URL(link, base).href);
      assert.equal(resp.status(), 200);
      fs.writeFileSync(path.join(temp, name), await resp.body());
    }
    const pi = JSON.parse(
      execFileSync(process.execPath, [path.join(temp, "tegami-pi.mjs"), file], {
        encoding: "utf8",
      }),
    );
    const bag = JSON.parse(fs.readFileSync(file, "utf8"));
    assert.equal(pi.version, "0.79.3");
    assert.deepEqual(pi.review, bag.review);
    return { pi, bag };
  }
  try {
    await go("");
    await see("#learn-title", "What is an AI agent");
    await press(q(".welcome-copy a").filter({ hasText: "Pocket curriculum" }));
    const unit = q("#intermediate .units li").filter({
      hasText: "Can the harness run half of a tool call?",
    });
    await press(unit.locator("summary"));
    await press(unit.locator('a[href*="tegami.html"]'));
    await see(".cover", "You’ll learn");
    await q(".cover img").evaluate((im) => im.decode());
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-04",
    );
    await fit();
    await frame("post", ".cover");
    await press(q(".cover .go"));
    await tap("koko-hint");
    await see("#hint-text", "model window");
    await tap("window-2");
    await see("#reply", "actual tool observation");
    await tap("ask");
    await tap("guess");
    await see("#reply", "yesterday");
    if (phone) {
      const map = q("#room");
      const b = await map.boundingBox();
      await map.tap({
        position: {
          x: Math.floor(b.width * 0.5),
          y: Math.floor(b.height * 0.68),
        },
      });
    } else await tap("lookup");
    await see("#ledger", "Observed register reply · Locker 3");
    await tap("return-result");
    await see("#reply", "lookup is finished");
    await tap("next");
    await tap("slot-0");
    await see("#reply", "Lift an incoming letter");
    await seq(["letter-0", "slot-0", "letter-1", "slot-1", "stamp-bag"]);
    await see("#review", "Michi · K17 receives “Pier 2”");
    await see("#review", "Pass · Provider format");
    await see("#review", "Retry · Guest sees expected answer");
    await frame("wrong-slot", phone ? "#review" : ".postgrid");
    await seq(["letter-0", "slot-1", "letter-1", "slot-0", "stamp-bag"]);
    await see("#review", "Koko · M22 receives “Pier 2” ✓");
    assert.deepEqual(
      (await packet())
        .filter((x) => x.type === "function_call_output")
        .map((x) => x.call_id),
      ["call_ink", "call_peach"],
    );
    await tap("next");
    await wind();
    await see("#reply", "final piece had no seal");
    await tap("rewind");
    await choose("retain", "keep");
    await choose("bind", "reply");
    await wind();
    await see("#reply", "seal landed");
    assert.ok((await packet()).at(-1).parts[0].thoughtSignature);
    await tap("rewind");
    await choose("bind", "call");
    await seq(["wind", "wind", "wind"]);
    await see("#ledger", "Piece 3");
    await see("#parlor", "Original seal held");
    await tap("seal");
    const gp = await packet();
    assert.ok(gp[1].parts[0].thoughtSignature);
    assert.ok(gp[1].parts[1].thoughtSignature);
    assert.notEqual(
      gp[1].parts[0].thoughtSignature,
      gp[1].parts[1].thoughtSignature,
    );
    await frame("spool", phone ? "#ledger" : ".postgrid");
    await page.reload();
    await see("#title", "paper tanuki");
    await tap("night-openai");
    await see("#review", "Retry · Guest sees expected answer");
    await choose("join", "id");
    await tap("night-google");
    await see("#review", "Retry · Returned metadata");
    await choose("memory", "keep");
    await choose("layout", "text");
    await tap("night-anthropic");
    await see("#review", "Retry · Provider format");
    await choose("layout", "native");
    await tap("night-anthropic");
    await see(
      "#review",
      "Hana · H11 receives “Counter closed; ask the clerk” ✓",
    );
    const ant = await packet();
    assert.equal(ant.at(-1).content[0].is_error, true);
    assert.equal(ant.at(-1).content[0].tool_use_id, "call_ink");
    await seq(["night-google", "night-openai"]);
    await see("#ledger", "3 of 3");
    await see("#badge", "Plum lantern postmark earned");
    await frame("postmark", phone ? "#finish" : ".postgrid");
    await tap("next");
    await choose("provider", "anthropic");
    await choose("first", "R08");
    await choose("second", "H11");
    await page.reload();
    await see("#title", "My mailbag");
    assert.equal(await q("#provider").inputValue(), "anthropic");
    assert.equal(await q("#first").inputValue(), "R08");
    await choose("join", "position");
    await tap("deliver");
    await see("#review", "Retry · Guest sees expected answer");
    const mistaken = await captureReceipt();
    assert.equal(mistaken.pi.review.ok, false);
    assert.notDeepEqual(mistaken.pi.packet, mistaken.bag.packet);
    await choose("join", "id");
    await tap("deliver");
    const accepted = await captureReceipt();
    assert.deepEqual(accepted.pi.packet, accepted.bag.packet);
    assert.equal(accepted.pi.review.ok, true);
    await choose("provider", "google");
    await choose("stream", "absent");
    await choose("memory", "overwrite");
    await tap("deliver");
    await see("#review", "Pass · Returned metadata");
    await press(q("#wire summary"));
    await see("#payload", "Tea Shelf");
    await frame("wire", "#wire");
    await fit();
    await tap("twins");
    await see("#review", "Pass · Guest sees expected answer");
    await see("#review", "Retry · Original receipt binding");
    await see("#review", "Received call_ink → filed call_peach");
    await frame("same-locker", "#review");
    const hiddenSwap = await captureReceipt();
    assert.equal(hiddenSwap.pi.review.matched, true);
    assert.equal(hiddenSwap.pi.review.provenance, false);
    await choose("join", "id");
    await tap("deliver");
    await see("#review", "Pass · Original receipt binding");
    await see("#review", "Sora · S14 receives “Locker 3” ✓");
    await go("walk.html#at/tegami.html%23post");
    await see("#door-name", "Tegami Lantern Post");
    await press(q("#door-enter"));
    await see(".lesson-purpose", "provider-specific");
    await press(
      page.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await see("#door-name", "Tegami Lantern Post");
    await go("school.html#unit/route-12");
    await press(q('#unit-route-12 a[href*="tegami.html?study=route-12#post"]'));
    assert.equal(
      await q("[data-study-return]").getAttribute("href"),
      "school.html#unit/route-12",
    );
    await see("[data-study-return]", "Coding-agent engineering");
    await go("field-note-156.html");
    await see("h1", "letter that reached the other cat");
    await see("main", "Join two replies");
    await fit();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      size.width,
      "town and study entry, illustrated windows, stale-card retry, reverse replies and repair, lost and misplaced seals, three tanuki routes, saved custom order and reward, wrong and right downloaded histories independently replayed through Pi, course returns and field letter.",
    );
  } finally {
    await ctx.close();
  }
  if (film)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      await video.path(),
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
      path.join(__dirname, "tegami.mp4"),
    ]);
}
(async () => {
  const browser = await chromium.launch();
  try {
    await play(browser, false);
    await play(browser, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
