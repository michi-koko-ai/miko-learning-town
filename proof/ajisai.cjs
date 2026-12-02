const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync, spawnSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
const python = process.env.AJISAI_PYTHON || "python3";
async function run(browser, phone) {
  const viewport = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ajisai-arcade-"));
  const ctx = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: phone ? "reduce" : "no-preference",
    ...(!phone && capture ? { recordVideo: { dir, size: viewport } } : {}),
  });
  try {
    const p = await ctx.newPage(),
      video = p.video(),
      errors = [];
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.url() + " " + r.status());
    });
    const q = (s) => p.locator(s),
      go = (url) => p.goto(new URL(url, base).href),
      see = (sel, txt) => q(sel).filter({ hasText: txt }).first().waitFor();
    const click = async (b) => {
      if (phone) await b.tap();
      else await b.press("Enter");
      if (video) await p.waitForTimeout(125);
    };
    const shot = async (name, region) => {
      await q(region).scrollIntoViewIfNeeded();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      if (capture)
        await p.screenshot({
          path: path.join(
            __dirname,
            "ajisai-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 85,
        });
      if (video) await p.waitForTimeout(1600);
    };
    const dl = async (locator) => {
      const event = p.waitForEvent("download");
      await click(locator);
      const receipt = await event,
        file = path.join(dir, receipt.suggestedFilename());
      await receipt.saveAs(file);
      return file;
    };
    const hit = (s) => click(q(s));
    await go("");
    await see("#street-name", "Bakery Lane");
    await see("#learn-title", "What is an AI agent");
    let releaseStyle;
    const styleBarrier = new Promise((resolve) => {
      releaseStyle = resolve;
    });
    await p.route("**/breakfast-order.css", async (route) => {
      await styleBarrier;
      await route.continue().catch(() => {});
    });
    let heldCounter;
    const holdCounter = new Promise((resolve) => {
      heldCounter = resolve;
    });
    let heldRequest = false;
    await p.route("**/breakfast-order.mjs", async (route) => {
      heldRequest = true;
      await holdCounter;
      await route.continue().catch(() => {});
    });
    await p.route("**/bakery-blueprint.mjs", (route) => route.abort("failed"));
    // The starting script of the separate breakfast counter is deliberately held.
    // Enter via the real bakery link without waiting for that pending request.
    if (phone) {
      const start = await q("#breakfast-start").boundingBox();
      await p.touchscreen.tap(
        start.x + start.width / 2,
        start.y + start.height / 2,
      );
    } else {
      await q("#breakfast-start").focus();
      await p.keyboard.press("Enter");
    }
    await q("#bp-gate").waitFor({ state: "attached" });
    assert(await q("#bp-tray").isDisabled());
    assert(await q("#bp-choices button").first().isDisabled());
    releaseStyle();
    await p.waitForFunction(
      () => document.getElementById("bp-gate")?.disabled === false,
    );
    await p.unroute("**/breakfast-order.css");
    await see("#blueprint-title", "Pack Michi");
    await hit('a[href="#blueprint"]');
    await see("#blueprint-title", "Pack Michi");
    const role = (r) =>
      click(q("#bp-choices").getByRole("button", { name: r, exact: true }));
    let firstTray = true;
    for (const [tray, answer] of [
      ["three", "only two"],
      ["two", "can afford"],
      ["empty", "no plum buns"],
    ]) {
      await q("#bp-tray").selectOption(tray);
      await role("Tool");
      await see("#bp-answer", "Try another");
      if (firstTray) {
        await p.waitForFunction(() => document.readyState !== "loading");
        assert.equal(heldRequest, true);
        heldCounter();
        await p.unroute("**/breakfast-order.mjs");
        firstTray = false;
      }
      for (const part of ["Model", "Harness", "Tool", "Runtime"])
        await role(part);
      await p.reload();
      await see("#bp-task", "shift is over");
      await hit("#bp-shift");
      await role("Model");
      await see("#bp-trace", answer);
      if (tray === "three") await shot("blueprint", "#bp-trace");
      await hit("#bp-reset");
    }
    await p.unroute("**/bakery-blueprint.mjs");
    await go("walk.html#at/ajisai.html%23arcade");
    await see("#door-enter", "Enter");
    let openArcade;
    const arcadeBarrier = new Promise((resolve) => {
      openArcade = resolve;
    });
    await p.route("**/ajisai.mjs", async (route) => {
      await arcadeBarrier;
      await route.continue().catch(() => {});
    });
    const door = q("#door-enter");
    if (phone) {
      await door.scrollIntoViewIfNeeded();
      const box = await door.boundingBox();
      await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    } else {
      await door.focus();
      await p.keyboard.press("Enter");
    }
    await q("#grade").waitFor({ state: "attached" });
    assert(await q("#grade").isDisabled());
    assert(await q("#wins").isDisabled());
    openArcade();
    await q("#fans .fan").first().waitFor();
    await p.unroute("**/ajisai.mjs");
    await see("h1", "Ajisai Tanuki Arcade");
    await see(".lesson-purpose", "A support agent");
    await shot("arrival", "h1");
    await hit("#grade");
    await see("#lesson-msg", "every practice fan");
    for (let i = 1; i <= 8; i++) {
      await hit("#fans button:nth-child(" + i + ")");
      if (i === 3) {
        await p.reload();
        assert.equal(await q("#fans .open,#fans .miss").count(), 3);
      }
    }
    await q("#wins").selectOption("8");
    await hit("#grade");
    await see("#lesson-msg", "One of these eight");
    await q("#wins").selectOption("7");
    await hit("#grade");
    await see("#mapping", "87.5%");
    for (const [venue, mode, expected, bad, risk] of [
      ["clear", "raw", 8, 1, "12.5%"],
      ["rain", "raw", 8, 5, "62.5%"],
      ["rain", "fitted", 0, 0, "undefined"],
      ["clear", "fitted", 16, 3, "18.8%"],
    ]) {
      await q("#venue").selectOption(venue);
      await q("#mode").selectOption(mode);
      await q("#cut").selectOption(expected === 16 ? "0.75" : "0.9");
      await hit("#roll");
      assert(await q("#rest").isDisabled());
      await hit("#auto");
      await see("#clue", "falls below");
      await hit("#manual");
      await hit(expected === 16 ? "#auto" : "#manual");
      if (venue === "rain" && mode === "raw") {
        await p.reload();
        await see("#guest", "3 of 24");
      }
      await hit(expected === 0 ? "#manual" : "#auto");
      await hit("#rest");
      await see(
        "#result",
        expected + " of 24 routed automatically · " + bad + " wrong",
      );
      await see("#rates", risk);
      assert.equal(await q("#chart-deck").inputValue(), venue);
      assert.equal(
        await q("#bands .band").nth(2).locator(".lit").count(),
        venue === "rain" ? 3 : 7,
      );
      await click(
        p.getByRole("button", {
          name: new RegExp("Inspect " + venue + "-2-0"),
        }),
      );
      await see("#ticket-trace", "Model proposed Wave at 95%");
      await see("#ticket-trace code", "--score " + mode);
      const caption = await q("#puppet-caption").innerText();
      assert.match(caption, /Ticket 24/);
      const last = await p
        .locator("#archive")
        .evaluate(
          (el, shift) => JSON.parse(el.textContent).decks[shift].at(-1),
          venue,
        );
      assert.equal(
        await q("#guest-token").getAttribute("data-booth"),
        last.actual,
      );
      assert.equal(
        await q("#escort-token").getAttribute("data-booth"),
        expected === 0 ? last.actual : last.proposed,
      );
      assert.equal(await q(".strip .wrong").count(), bad);
      assert.equal(await q(".strip .clerk").count(), 24 - expected);
      if (venue === "rain" && mode === "raw") {
        await see("#ticket-trace", "Guest appeared at Plum");
        await shot("parade", "#receipt");
      }
      await hit("#again");
    }
    await hit("#predict-auto");
    await see("#feedback", "Try the other booth");
    await hit("#predict-clerk");
    await see("#pools", "8 correct / 16 guests");
    await q("#rehearsal").selectOption("short");
    await q("#studio-cut").selectOption("0.58");
    await hit("#predict-auto");
    await see("#pools", "7 correct / 12 guests");
    await see("#studio-run", "24 / 24");
    await q("#studio-cut").selectOption("0.6");
    await hit("#predict-clerk");
    await see("#studio-run", "8 / 24");
    await shot("studio", "#studio-receipt");
    const file = await dl(q("#journal")),
      nativeFile = await dl(q('a[download][href="examples/ajisai.py"]'));
    assert.deepEqual(
      fs.readFileSync(nativeFile),
      fs.readFileSync(path.resolve(__dirname, "../dist/examples/ajisai.py")),
    );
    const checked = JSON.parse(
      execFileSync(python, [nativeFile, "--journal", file]),
    );
    assert.deepEqual(checked, {
      verified: 24,
      fitted: [7 / 12, 7 / 12, 7 / 8],
      venue: "rain",
    });
    const data = JSON.parse(fs.readFileSync(file));
    data.tickets[2].gate = "altered";
    const forged = path.join(dir, "altered.json");
    fs.writeFileSync(forged, JSON.stringify(data));
    assert.notEqual(
      spawnSync(python, [nativeFile, "--journal", forged]).status,
      0,
    );
    await q("#benches input").first().fill("0");
    await p.reload();
    assert.equal(await q("#benches input").first().inputValue(), "0");
    await see("#badge", "2 / 2");
    await click(
      p.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await p.waitForURL("**/walk.html#at/ajisai.html%23arcade");
    await go("pocket-map.html#intermediate");
    const elective = q("details").filter({ has: q('a[href*="ajisai.html"]') });
    await click(elective.locator("summary"));
    await click(elective.locator('a[href*="ajisai.html"]'));
    for (const unit of ["route-06", "route-07"]) {
      await go("school.html#unit/" + unit);
      await click(
        q('a[href="ajisai.html?study=' + unit + '#arcade"]:visible').first(),
      );
      await see("h1", "Ajisai");
    }
    await hit('a[href="field-note-170.html"]');
    await see("h1", "Seven guests");
    assert.equal(await q("town-flow").count(), 1);
    assert.deepEqual(errors, []);
    if (video) {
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
        "26",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "ajisai.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "bakery and street entry, three live breakfast observations, component decisions, shift recovery, eight practice fans, four parades, custom weighted fits, native journal replay, reward and study returns.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    for (const p of [false, true]) await run(b, p);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
