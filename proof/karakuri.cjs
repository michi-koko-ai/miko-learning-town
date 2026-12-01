const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
(async () => {
  const { good, audit } = await import("../dist/karakuri-engine.mjs"),
    browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const viewport = phone
          ? { width: 375, height: 812 }
          : { width: 1140, height: 820 },
        film = !live && !phone;
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-karakuri-"));
      const ctx = await browser.newContext({
        viewport,
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: tmp, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
      });
      p.setDefaultTimeout(14000);
      const hit = (q) => (phone ? p.locator(q).tap() : p.locator(q).click()),
        go = (h) => p.goto(new URL(h, base).href);
      const see = (q, t) =>
        p.locator(q).filter({ hasText: t }).first().waitFor();
      const move = (a) => hit('[data-bench="' + a + '"]'),
        slip = (a) => hit('[data-slip="' + a + '"]'),
        read = (a) => hit('[data-station="' + a + '"]');
      const diagnose = async (a, ev) => {
        await p.locator("#diagnosis").selectOption(a);
        await slip(ev);
        await hit("#sign");
      };
      async function shot(name, sel, caption) {
        await p
          .locator(sel)
          .evaluate((e) => e.scrollIntoView({ block: "start" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " overflows",
        );
        if (live) return;
        await p.screenshot({
          path: path.join(
            __dirname,
            "karakuri-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 85,
        });
        if (film) {
          await p.evaluate((msg) => {
            const el = document.createElement("div");
            el.id = "demo-caption";
            el.textContent = msg;
            Object.assign(el.style, {
              position: "fixed",
              left: "7%",
              right: "7%",
              bottom: "10px",
              zIndex: 9999,
              background: "#25464a",
              color: "white",
              font: "bold 18px/1.3 system-ui",
              padding: "10px",
              textAlign: "center",
              borderRadius: "8px",
              pointerEvents: "none",
            });
            document.body.append(el);
          }, caption);
          await p.waitForTimeout(2100);
          await p.locator("#demo-caption").evaluate((el) => el.remove());
        }
      }
      // A player can open the first example before the JavaScript module arrives.
      const cold = await ctx.newPage();
      let release;
      const held = new Promise((resolve) => {
        release = resolve;
      });
      await cold.route("**/karakuri.mjs*", async (route) => {
        await held;
        await route.continue();
      });
      try {
        await cold.goto(new URL("karakuri.html", base).href, {
          waitUntil: "commit",
        });
        await cold.locator(".primer summary").click();
        await cold
          .getByText("The press checks A12 and runs the lookup.", {
            exact: false,
          })
          .waitFor();
        assert.equal(await cold.locator("#example li").count(), 5);
        assert.ok(await cold.locator("#wind").isDisabled());
        assert.equal(await cold.locator("#repairs button").count(), 0);
      } finally {
        release();
      }
      await cold.locator("#repairs button").first().waitFor();
      assert.ok(await cold.locator("#wind").isEnabled());
      assert.equal(await cold.locator("#example li").count(), 5);
      await cold.close();
      await go("");
      await see("#street-name", "Bakery Lane");
      if (!phone) {
        await hit("#bench-start");
        for (const a of [
          "match",
          "propose",
          "scope",
          "run",
          "save",
          "bookshop",
          "close",
        ])
          await move(a);
        await hit('#shift-stage a[href="karakuri.html#bench"]');
      } else {
        await hit("#open-map");
        await p.locator("#street-search").fill("Karakuri");
        await hit('[data-door="karakuri.html#bench"]');
        await see("#door-name", "Karakuri Repair Shop");
        await hit("#door-enter");
      }
      await see("h1", "Karakuri Repair Shop");
      await see(".lead", "prove which part");
      await hit(".primer summary");
      assert.ok((await p.locator("#example li").count()) > 4);
      await hit(".primer summary");
      await shot(
        "bench",
        "#bench",
        "Wind the courier. The horn proposes, the press calls tools and the book saves a clue.",
      );
      if (phone) await hit("#wind");
      else {
        await p.locator("#wind").focus();
        await p.keyboard.press("Enter");
      }
      await see("#machine-status", "Slip 1");
      await hit("#wind");
      await see("#machine-status", "Yesterday".toLowerCase());
      await read("book");
      await see("#events", "No observed slip");
      await read("horn");
      await slip("old");
      await p.reload();
      await see("#pinned", "yesterday");
      await see("#trace-title", "Model horn");
      assert.equal(
        await p
          .locator('[data-part][aria-current="step"]')
          .getAttribute("data-part"),
        "model",
      );
      await hit("#all");
      await diagnose("model", "goal");
      await see("#diagnosis-note", "rule fits");
      await diagnose("model", "old");
      await see("#tuning", "Fit the gears");
      await hit("#settings button");
      await see("#results", "still misses");
      await p.locator("#gear-model").selectOption("lookup");
      await p.locator("#gear-memory").selectOption("drop");
      await hit("#settings button");
      await see("#results", "unrelated gears");
      await p.locator("#gear-memory").selectOption("save");
      await hit("#settings button");
      await see("#results", "needed a revision");
      await see("#seals", "1 / 7");
      await hit("#next");
      await see("#case-title", "paper echo");
      await hit("#all");
      await read("press");
      await see("#events", "invocations = 0");
      await hit("#hint");
      await diagnose("dispatch", "echo");
      await p.locator("#gear-dispatch").selectOption("run");
      await hit("#settings button");
      await see("#results", "Michi gave a hint");
      await see("#seals", "2 / 7");
      await hit("#next");
      await hit("#all");
      await read("book");
      await see("#events", "missing");
      await shot(
        "checkpoint",
        "#trace",
        "The lookup succeeded. After a shift change the casebook lost its drawer field.",
      );
      await diagnose("memory", "restore-empty");
      await p.locator("#gear-memory").selectOption("save");
      await hit("#settings button");
      await see("#results", "First diagnosis");
      await see("#seals", "3 / 7");
      await hit("#next");
      await hit("#all");
      await see("#outcome", "returned · F61");
      await diagnose("verify", "signed-paint");
      await hit("#settings button");
      await see("#results", "returned · L24");
      if (!phone) {
        const download = p.waitForEvent("download");
        await hit("#download");
        const file = await download;
        assert.equal(file.suggestedFilename(), "karakuri_courier.py");
        const dest = path.join(tmp, file.suggestedFilename());
        await file.saveAs(dest);
        const policy = { ...good, verify: "paint" },
          expected = Object.fromEntries(
            audit(policy).map(({ id, world, goal, pass }) => [
              id,
              { world, goal, pass },
            ]),
          );
        assert.deepEqual(
          JSON.parse(execFileSync("python3", [dest], { encoding: "utf8" })),
          { policy, tickets: expected },
        );
        assert.equal(
          fs.readFileSync(dest, "utf8"),
          fs
            .readFileSync(
              path.resolve(__dirname, "../dist/examples/karakuri_courier.py"),
              "utf8",
            )
            .replace(
              "SETTINGS = None",
              "SETTINGS = json.loads(" +
                JSON.stringify(JSON.stringify(policy)) +
                ")",
            ),
        );
      }
      await p.locator("#gear-verify").selectOption("tag");
      await hit("#settings button");
      await see("#results", "Fresh ticket · G44");
      await see("#seals", "4 / 7");
      await shot(
        "receipts",
        "#results",
        "The repaired press checks the serial. Both lookalike props stay in their drawers.",
      );
      await hit("#next");
      await hit("#all");
      await diagnose("intact", "unlisted");
      await hit("#settings button");
      await see("#seals", "5 / 7");
      await hit("#next");
      await hit("#one");
      await see("#night-note", "Try a ticket");
      await hit("#cabinet details summary >> nth=0");
      await see("#menu", "Shift change");
      const probe = (k) => hit('[data-probe="' + k + '"]');
      await probe("fan");
      await see("#candidates", "4 of 16");
      await hit("#many");
      await see("#night-note", "separate");
      await probe("drum");
      await see("#candidates", "2 of 16");
      await p.reload();
      await see("#candidates", "2 of 16");
      await probe("twin");
      await see("#candidates", "1 of 16");
      await hit("#one");
      await see("#seals", "6 / 7");
      await p.locator("#cabinet-name").selectOption("cicada");
      await probe("fan");
      await see("#candidates", "4 of 16");
      await hit("#one");
      await see("#night-note", "Several");
      await hit("#many");
      await see("#seals", "7 / 7");
      await shot(
        "cabinet",
        "#cabinet",
        "Four configurations remain. Every available ticket gives the same no-read outcome.",
      );
      await p.reload();
      await see("#seals", "7 / 7");
      await see("#candidates", "4 of 16");
      await hit("#clear");
      await see("#candidates", "16 of 16");
      await see("#seals", "7 / 7");
      await go("karakuri.html?study=route-07#bench");
      await see(".brief-nav", "Evaluation");
      await hit('footer a[href="field-note-99.html"]');
      await see("h1", "fan with the wrong number");
      await p.locator("town-flow").waitFor();
      await hit('a[href="field-note-98.html"]');
      await see("h1", "clue Koko kept");
      await go("walk.html#at/karakuri.html%23bench");
      await see("#door-place", "Stamp earned");
      await see("#door-name", "Karakuri Repair Shop");
      await hit("#door-enter");
      await see("#seals", "7 / 7");
      assert.deepEqual(errors, []);
      const vid = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await vid.path(),
          "-c:v",
          "libx264",
          "-crf",
          "26",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "karakuri.mp4"),
        ]);
      fs.rmSync(tmp, { recursive: true, force: true });
      console.log(
        "PASS " +
          (phone
            ? "375px touch and physical town door"
            : "1140px keyboard, first-agent graduation and actual downloaded SQLite courier") +
          " · five repair tickets, evidence pins and wrong changes, hint/first/revised diagnoses, changed ticket outcomes, two cabinets, replay persistence, seven seals, course and passport returns.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
