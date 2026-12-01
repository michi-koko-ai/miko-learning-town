const { chromium } = require("playwright"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live"),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ribbon-proof-"));
const data = require("../dist/examples/ribbon-runs.json");
(async () => {
  const browser = await chromium.launch(),
    lines = [];
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1200, height: 840 },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1000, height: 700 } } }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(8500);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.url() + " " + r.status());
      });
      const has = (s, t) =>
        p.locator(s).filter({ hasText: t }).first().waitFor();
      const click = async (s) => {
        const el = typeof s === "string" ? p.locator(s).first() : s;
        if (phone) await el.tap();
        else await el.click();
      };
      const act = async (a) => {
        const el = p.locator('[data-action="' + a + '"]');
        if (!phone && a === "ring") {
          await el.focus();
          await p.keyboard.press("Enter");
        } else await click(el);
      };
      const goto = (u) => p.goto(new URL(u, base).href);
      async function shot(tag, selector) {
        if (live) return;
        await p
          .locator(selector)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({
          path: path.join(
            __dirname,
            "ribbon-" + (phone ? "phone-" : "") + tag + ".png",
          ),
        });
        if (film) await p.waitForTimeout(2400);
      }
      const steps = async () => {
        for (
          let n = 0;
          n < 12 && (await p.locator('[data-action="step"]').count());
          n++
        )
          await act("step");
      };
      const ring = async (dest) => {
        await act("predict-" + dest);
        await act("ring");
        await steps();
      };
      await goto("");
      await has("h1", "Bakery Lane");
      await click('[data-role-demo="harness"]');
      await click('#harness-stall a[href*="ribbon"]');
      await has("#door-name", "Ribbon Bell Post");
      await click("#door-enter");
      await has("h1", "Ribbon Bell Post");
      await p.locator(".post-art img").evaluate((i) => i.decode());
      await shot("night", ".opening");
      await click(".opening a");
      await act("queue-steer");
      await act("predict-Willow");
      await act("ring");
      await act("step");
      await act("step");
      await act("step");
      await has("#note-position", "Queued");
      await has("#box-position", "Willow r1");
      await shot("race", ".receipt");
      await steps();
      await has("#evidence", "R1 reached Willow");
      await has("#message", "fresh decision point");
      await act("layout-split");
      await act("predict-Maple");
      await act("ring");
      await act("step");
      await p.reload();
      await has("#diagram", "Read slip");
      await steps();
      await act("first-parcel");
      await has("#message", "Compare");
      await act("first-note");
      await act("next");
      await ring("Willow");
      await has("#message", "stale ticket");
      await act("gate-checked");
      await act("queue-steer");
      await ring("Maple");
      await has("#diagram", "Stale slip held");
      await shot("checked", ".receipt");
      await act("first-note");
      await has("#bench", "Late bell");
      await p.reload();
      await has("#bench", "Late bell");
      await ring("Willow");
      await act("first-parcel");
      await act("next");
      await act("interrupt");
      await has("#evidence pre", "turn/interrupt");
      await has("#message", "stop work");
      await act("original");
      await has("#message", "intended live turn");
      await act("card-next");
      await act("retag");
      await has("#message", "another guest");
      await act("original");
      await has("#evidence pre", '"expectedTurnId": "turn-7"');
      await has("#message", "Rejected");
      await shot("turn", ".receipt");
      await act("return-note");
      await has("#bench", "No active turn");
      await act("original");
      await act("return-note");
      await act("next");
      await act("forward");
      await has("#message", "needs R1");
      await act("restore-both");
      await act("forward");
      await has("#message", "Reopen the case");
      await act("restart");
      await act("restore-code");
      await p.reload();
      await has("#evidence", "Maple authorized");
      await act("forward");
      await has("#evidence", "F1 · R1 forwarded to Maple");
      await has("#stamp-count", "4 / 4");
      await shot("depot", ".receipt");
      await act("drawer");
      await p.reload();
      await has("#name", "All sixteen");
      const exercise = live
        ? data.runs.filter((_, i) => i === 0 || i === 15)
        : data.runs;
      for (const r of exercise) {
        for (const k of ["layout", "queue", "gate", "timing"])
          await act(k + "-" + r[k]);
        await ring(r.ledger[0].desk);
        await has("#evidence", "R1 reached " + r.ledger[0].desk);
        await has("#evidence", r.decisions.length + " model calls");
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      const download = p.waitForEvent("download");
      await click('a[download][href*="ribbon_counter"]');
      const file = await download;
      const dst = path.join(tmp, phone ? "phone.mjs" : "desktop.mjs");
      await file.saveAs(dst);
      assert.equal(
        fs.readFileSync(dst, "utf8"),
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/ribbon_counter.mjs"),
          "utf8",
        ),
      );
      assert.deepEqual(
        JSON.parse(
          execFileSync(
            process.execPath,
            [
              dst,
              "/opt/homebrew/lib/node_modules/@earendil-works/pi-coding-agent",
            ],
            { encoding: "utf8" },
          ),
        ),
        data,
      );
      await goto("school.html#unit/route-12");
      await click('#unit-route-12 a[href*="ribbon"]');
      await has(".brief-nav", "Coding-agent engineering");
      await click(".brief-nav a");
      await p.locator("#unit-route-12[open]").waitFor();
      await goto("walk.html#at/ribbon.html%23post");
      await has("#door-place", "Stamp earned");
      await goto("field-note-83.html");
      await click('town-flow [data-step="2"]');
      await has(".flow-detail", "stale revision");
      assert.deepEqual(errors, []);
      const filmfile = film && p.video();
      await ctx.close();
      if (filmfile)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await filmfile.path(),
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "ribbon.mp4"),
        ]);
      lines.push(
        "PASS " +
          (phone ? "Touch" : "Keyboard and pointer") +
          " played four shifts, distinguished queued and injected input, checked early/late receipts, tested Codex stale and idle turns, restored a label and forwarded one parcel, recovered state after reload and reproduced the archive with the downloaded native experiment.",
      );
      console.log(lines.at(-1));
    }
    if (!live) {
      const ctx = await browser.newContext();
      const p = await ctx.newPage();
      await p.route(
        "**/ribbon-runs.json",
        (r) => r.fulfill({ status: 503, body: "cold" }),
        { times: 1 },
      );
      await p.goto(new URL("ribbon.html#post", base).href);
      await p.locator('[data-action="retry"]').click();
      await p.locator('[data-action="ring"]').waitFor();
      await ctx.close();
      lines.push("PASS recovered a failed archive request.");
      fs.writeFileSync(
        path.join(__dirname, "ribbon-verification.txt"),
        lines.join("\n") + "\n",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
