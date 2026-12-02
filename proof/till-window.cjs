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
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1120, height: 820 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "till-window-")),
        film = capture && !phone;
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const p = await ctx.newPage(),
        errs = [];
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errs.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errs.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href),
        see = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor();
      const hit = async (s) => {
        const b = p.locator(s).first();
        if (phone) await b.tap();
        else {
          await b.focus();
          await p.keyboard.press("Enter");
        }
      };
      const act = (k, v) =>
        hit(
          '[data-till="' +
            k +
            '"]' +
            (v === undefined ? "" : '[data-value="' + v + '"]'),
        );
      const test = async (i) => {
        await act("fixture", i);
        await act("attach");
      };
      const shot = async (n, s) => {
        if (!capture) return;
        await p.locator(s).first().scrollIntoViewIfNeeded();
        await p.screenshot({
          path: path.join(
            __dirname,
            "till-window-" + (phone ? "phone-" : "") + n + ".jpg",
          ),
          quality: 84,
        });
        if (film) await p.waitForTimeout(1450);
      };
      const download = async (s, n) => {
        const w = p.waitForEvent("download");
        await hit(s);
        const d = await w;
        assert.equal(d.suggestedFilename(), n);
        const fn = path.join(dir, n);
        await d.saveAs(fn);
        return fn;
      };
      await go("walk.html");
      await hit("#find-components");
      await hit('[data-role-demo="harness"]');
      await hit('#harness-stall a[href="school.html#harness-window"]');
      await see("#till-window h1", "Michi");
      await shot("start", ".till-head");
      await act("bench");
      await see("#till-code", "unit + count");
      await act("lens", "pi");
      await act("string");
      await see("#till-status", "rejected");
      assert.equal(await p.locator('[data-till="attach"]').count(), 0);
      await shot("pi", "#till-lenses");
      await act("fixture", 1);
      await act("old");
      await see("#till-status", "no matching request");
      await p.reload();
      await see("#till-pending", "till-1");
      await act("attach");
      await see('[data-mark="FAIL"]', "5 at r1");
      await act("propose", "six");
      await see("#till-draft", "return 6");
      await see("#till-code", "unit + count");
      await act("finish");
      await see("#till-status", "holds the release");
      await act("apply");
      await see("#till-code", "return 6");
      await test(1);
      await test(2);
      await see('[data-mark="FAIL"]', "6 at r2");
      await act("lens", "claude");
      await act("finish");
      await see("#till-status", "holds the release");
      await shot("regression", ".till-grid");
      await act("propose", "multiply");
      await act("apply");
      await see('[data-mark="OLD"]', "at r2");
      await act("finish");
      await see("#till-status", "holds the release");
      await act("fixture", 1);
      await act("lens", "codex");
      await see("#till-pending", "till-4");
      await act("old");
      await shot("pending", "#till-pending");
      await act("attach");
      await test(2);
      await test(3);
      await act("finish");
      await see(".till-seal", "Clockwork baker");
      await p.reload();
      await see(".till-seal", "Clockwork baker");
      await shot("seal", ".till-seal");
      const record = await download(
          '[data-till="download"]',
          "clockwork-till-repair.json",
        ),
        program = await download(
          'a[download][href="examples/till-repair.mjs"]',
          "till-repair.mjs",
        );
      const json = JSON.parse(fs.readFileSync(record, "utf8")),
        native = JSON.parse(
          execFileSync(process.execPath, [program, record], {
            encoding: "utf8",
          }),
        );
      assert.equal(json.ticket, "TILL-r3");
      assert.deepEqual(native.tests, json.tests);
      assert.equal(native.done, true);
      assert.deepEqual(
        native.tests.map((r) => r.actual),
        [6, 12, 0],
      );
      await go("school.html#unit/route-04");
      await p
        .getByRole("link", {
          name: "Repair the clockwork till with three harness lenses →",
        })
        .first()
        .click();
      await see(".till-seal", "Clockwork baker");
      await hit('#till-window a[href="field-note-115.html"]');
      await hit('[data-step="2"]');
      assert.equal(
        await p.locator('[data-step="2"]').getAttribute("aria-pressed"),
        "true",
      );
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.deepEqual(errs, []);
      const v = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await v.path(),
          "-vf",
          "setpts=2.5*PTS",
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "25",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "till-window.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px: opening harness tab, all three source lenses, invalid typed input, wrong call ID, pending call reload, failed initial test, constant patch regression, stale evidence, checked multiplication, signed receipt, Node parity, syllabus and letter.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
