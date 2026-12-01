const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
(async () => {
  const engine = await import("../dist/katazome-engine.mjs"),
    fixture = require("../dist/examples/katazome_receipts.json");
  for (const [reader, expected] of Object.entries(fixture.accepts))
    assert.deepEqual(
      fixture.tickets.map(
        (s) => engine.inspectTicket(fixture.schemas[reader], s).ok,
      ),
      expected,
    );
  for (const [w, r, n] of [
    ["old", "desk", 4],
    ["desk", "old", 4],
    ["desk", "open", 12],
    ["old", "required", 0],
    ["night", "open", 4],
  ])
    assert.equal(engine.batchTest(fixture, w, r).passed, n);
  assert.equal(
    engine.auditRollout(fixture, ["writer-desk", "reader-desk"]).ready,
    false,
  );
  assert.equal(
    engine.auditRollout(fixture, ["reader-desk", "writer-desk"]).ready,
    true,
  );
  assert.equal(
    engine.auditRollout(fixture, [
      "reader-desk",
      "writer-desk",
      "reader-required",
    ]).broken.archive.passed,
    0,
  );
  for (const w of ["bare", "tagged"])
    for (const r of ["minutes", "seconds", "versioned"])
      assert.equal(
        engine.runClocks(w, r).ready,
        w === "tagged" && r === "versioned",
      );
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        film = !live && !phone;
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-stencil-proof-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href);
      const press = async (sel) => {
        const el = p.locator(sel).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
      };
      const op = (id) => press('[data-op="' + id + '"]');
      const see = (sel, t) =>
        p.locator(sel).filter({ hasText: t }).first().waitFor();
      const choose = (id, v) => p.locator("#" + id).selectOption(v);
      const shot = async (name, sel, line) => {
        await p
          .locator(sel)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: "center" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " overflow",
        );
        if (live) return;
        await p.screenshot({
          path: path.join(
            __dirname,
            "katazome-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
        if (film) {
          await p.evaluate((str) => {
            const e = document.createElement("aside");
            e.id = "demo-caption";
            e.style.cssText =
              "position:fixed;bottom:7px;left:5%;width:90%;padding:10px;background:#303951;color:#fff6dd;text-align:center;border-radius:6px;z-index:99;pointer-events:none";
            e.textContent = str;
            document.body.append(e);
          }, line);
          await p.waitForTimeout(2100);
          await p.locator("#demo-caption").evaluate((e) => e.remove());
        }
      };
      // Hold all interactivity and check the first explanation is already available.
      const cold = await ctx.newPage();
      await cold.route("**/katazome.mjs", (r) => r.abort());
      await cold.goto(new URL("katazome.html#press", base).href);
      await seeCold();
      async function seeCold() {
        assert.match(
          await cold.locator(".primer").innerText(),
          /older, closed stencil/,
        );
        assert.equal(await cold.locator(".primer li").count(), 4);
      }
      await cold.close();
      await go("");
      await see("#street-name", "Bakery Lane");
      await press("#open-map");
      await p.locator("#street-search").fill("Katazome Stencil House");
      await press('[data-door="katazome.html#press"]');
      await see("#door-name", "Katazome Stencil House");
      await press("#door-enter");
      await p.locator(".hero img").evaluate((i) => i.decode());
      await shot(
        "arrival",
        ".hero",
        "Koko’s updated bakery tool prints a pickup desk. Will her old agent read the ticket?",
      );
      await press("#enter");
      await see(".lesson-purpose", "both writer-to-reader directions");
      await op("tear");
      await see("#result", "Try the other stamp");
      await see("#seals", "0 / 6");
      if (phone) await op("fit");
      else await p.locator("#cloth").dragTo(p.locator('[data-drop="fit"]'));
      await see("#seals", "1 / 6");
      await op("next");
      await choose("writer", "desk");
      await choose("ticket", "0");
      await op("fit");
      await choose("ticket", "1");
      await op("fit");
      await see("#result", "extra field");
      await op("tear");
      await see("#seals", "2 / 6");
      await op("audit");
      await see(".batch-result", "4 / 12");
      await shot(
        "desk",
        ".benches",
        "Extra desk A breaks a closed reader. Four of twelve tickets still fit.",
      );
      await press(".specs summary");
      await see(".specs pre", "DeskTicket");
      await press(".research summary");
      await see("#source", "def print_desk");
      await press(".research summary");
      await op("next");
      await choose("writer", "old");
      await choose("reader", "desk");
      await op("audit");
      await see("#seals", "2 / 6");
      await op("fit");
      await op("audit");
      await see("#seals", "3 / 6");
      await see(".batch-result", "4 / 4");
      await shot(
        "reverse",
        ".batch-result",
        "Turn the stencil around. All four old slips pass the new reader.",
      );
      await op("next");
      await choose("writer", "desk");
      await choose("reader", "open");
      await choose("ticket", "1");
      await op("fit");
      await p.reload();
      await see("#chapter-title", "moth with a new name");
      await choose("writer", "night");
      await choose("ticket", "6");
      await op("fit");
      await see("#result", "investigating");
      await op("tear");
      await see("#seals", "4 / 6");
      await shot(
        "enum",
        ".benches",
        "The open reader admits a new key. Its status field still rejects investigating.",
      );
      await op("next");
      await see("#chapter-title", "archive under");
      await see(".learn-goal", "archived receipts");
      await op("writer-desk");
      await op("reader-desk");
      await op("launch");
      await see("#result", "lost tickets");
      await see(".witness", "extra field");
      await shot(
        "outage",
        "table",
        "Updating the writer first loses eight live slips during the first shift.",
      );
      await op("reset");
      await op("reader-desk");
      await op("writer-desk");
      await op("reader-required");
      await see(".witness", "missing");
      assert.match(await p.locator("tbody tr:last-child").innerText(), /0\/4/);
      await op("launch");
      await see("#seals", "4 / 6");
      await op("reset");
      await op("reader-desk");
      await p.reload();
      await see("table", "Fit the optional-desk reader");
      await op("writer-desk");
      await op("launch");
      await see("#seals", "5 / 6");
      await shot(
        "archive",
        "table",
        "Upgrade the reader first. The live batch and all four stored receipts survive each change.",
      );
      await op("next");
      await op("strike");
      await see("#result", "new ping 300");
      await choose("clockReader", "seconds");
      await op("strike");
      await see("#result", "Saved return 5 s");
      await choose("clockReader", "versioned");
      await choose("clockWriter", "tagged");
      await op("strike");
      await see("#seals", "6 / 6");
      await shot(
        "clock",
        ".moth",
        "Keep legacy minutes and tag new seconds. The two clocks now read 300 s and 5 s.",
      );
      await shot(
        "prize",
        ".prize",
        "Six cloth seals earn the Indigo Stencil Keeper pattern card.",
      );
      const card = p.waitForEvent("download");
      await press(".pattern-download");
      const downloadedCard = await card;
      assert.equal(
        downloadedCard.suggestedFilename(),
        "koko-indigo-stencil-keeper.png",
      );
      const pixels = fs.readFileSync(await downloadedCard.path());
      assert.equal(pixels.readUInt32BE(16), 900);
      assert.equal(pixels.readUInt32BE(20), 600);
      assert.equal(pixels[0], 0x89);
      assert.ok(pixels.length > 18000);
      await press(".research summary");
      const fetchDownload = async (sel) => {
        const handle = p.waitForEvent("download");
        await press(sel);
        return (await handle).path();
      };
      const pyPath = await fetchDownload('a[download][href$=".py"]'),
        bookPath = await fetchDownload('a[download][href$=".json"]');
      assert.deepEqual(JSON.parse(fs.readFileSync(bookPath, "utf8")), fixture);
      const rerun = execFileSync(
        process.env.MCP_PYTHON || "python3",
        [pyPath],
        { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
      );
      assert.deepEqual(JSON.parse(rerun), fixture);
      await go("walk.html#at/katazome.html%23vault");
      await see("#door-name", "Katazome Night Vault");
      await press("#door-enter");
      await see(".prize", "Indigo Stencil Keeper");
      await see(".lesson-purpose", "archived receipts");
      await press('nav a[href*="walk.html#at/"]');
      await see("#door-name", "Katazome Night Vault");
      await go("field-note-106.html");
      await see("h1", "extra flower");
      await press('town-flow [data-step="3"]');
      await see(".flow-detail", "four of twelve");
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
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "katazome.mp4"),
        ]);
      console.log(
        "PASS",
        size.width,
        phone ? "touch" : "keyboard and drag",
        "cold primer, two town doors, four stamp tasks, two rollout failures, archived checkpoint, semantic clock, six seals, retry, reload and downloaded MCP experiment.",
      );
    }
    const recovering = await browser.newPage();
    let first = true;
    await recovering.route("**/examples/katazome_receipts.json", (route) => {
      if (first) {
        first = false;
        return route.fulfill({ status: 503, body: "Closed today" });
      }
      return route.continue();
    });
    await recovering.goto(new URL("katazome.html#press", base).href);
    await recovering
      .getByRole("button", { name: "Try the receipt book again" })
      .click();
    await recovering.locator("#cloth").waitFor();
    await recovering.close();
    console.log("PASS a failed receipt book can be reloaded.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
