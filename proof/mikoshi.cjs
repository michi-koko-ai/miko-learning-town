const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
const captions = {
  hall: "One job per worker. Each agent bids with its own capabilities and estimate.",
  bids: "Michi is quickest on two jobs. Tie her ribbon to the job where the next worker loses the most time.",
  greedy: "Job-order awards cost 16 cat-minutes. Koko spends 12 on the bell.",
  crew: "Switch the first two ribbons. The same board now costs 7 and finishes at minute 3.",
  shortage:
    "Two jobs have just one eligible worker. A fourth unqualified worker would leave this conflict in place.",
  clocks:
    "Three bids of 4 finish together. Paying 12 cat-minutes can open the gate earlier.",
  rain: "Minute 3 was Koko’s promise. The rain spirit kept her on the road. Wait for the actual receipt.",
  reward:
    "Six shifts signed. The final crew promised 7 cat-minutes and actually worked 10.",
};
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1140, height: 820 },
        film = !phone && !live,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-guild-"));
      const ctx = await browser.newContext({
          viewport: size,
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: "reduce",
          ...(film ? { recordVideo: { dir: tmp, size } } : {}),
        }),
        p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (v) => p.goto(new URL(v, base).href);
      const press = async (s) => {
        const el = p.locator(s);
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
      };
      const act = (v, extra = "") => press('[data-move="' + v + '"]' + extra);
      const see = (s, t) =>
        p.locator(s).filter({ hasText: t }).first().waitFor();
      const bind = async (j, c) => {
        await act("pick", '[data-cat="' + c + '"]');
        await act("tie", '[data-job="' + j + '"]');
      };
      const sign = async (w, t) => {
        await p.locator('[name="work"]').fill(String(w));
        await p.locator('[name="last"]').fill(String(t));
        await press("#ledger button");
      };
      const shot = async (name, sel) => {
        const el = p.locator(sel).first();
        await el.evaluate((e) => e.scrollIntoView({ block: "center" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name,
        );
        if (live) return;
        await p.screenshot({
          path: path.join(
            __dirname,
            "mikoshi-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 83,
        });
        if (film) {
          await p.evaluate((line) => {
            const note = document.createElement("div");
            note.id = "caption";
            note.textContent = line;
            note.style.cssText =
              "position:fixed;bottom:9px;left:4%;width:92%;z-index:99;padding:11px;border-radius:8px;background:#254a44;color:#fff4d2;text-align:center;font:bold 17px/1.3 system-ui;pointer-events:none";
            document.body.append(note);
          }, captions[name]);
          await p.waitForTimeout(2400);
          await p.locator("#caption").evaluate((e) => e.remove());
        }
      };
      const ticks = async () => {
        for (
          let i = 0;
          i < 8 && (await p.locator("[data-move=tick]").count());
          i++
        )
          await act("tick");
        await p.locator("#ledger").waitFor();
      };
      const cold = await ctx.newPage();
      let release;
      const gate = new Promise((r) => (release = r));
      await cold.route("**/mikoshi.mjs*", async (route) => {
        await gate;
        await route.continue();
      });
      try {
        await cold.goto(new URL("mikoshi.html#hall", base).href, {
          waitUntil: "commit",
        });
        await cold.locator(".primer li").last().waitFor();
        assert.equal(await cold.locator(".primer li").count(), 4);
        assert.match(
          await cold.locator(".hero").innerText(),
          /agent team assigns work/,
        );
      } finally {
        release();
      }
      await cold.locator("[data-move=post]").waitFor();
      await cold.close();
      await go("");
      await see("#street-name", "Bakery Lane");
      await press("#open-map");
      await p.locator("#street-search").fill("Mikoshi Ribbon Guild");
      await press('[data-door="mikoshi.html#hall"]');
      await see("#door-name", "Mikoshi Ribbon Guild");
      await press("#door-enter");
      await p.locator(".hero img").evaluate((im) => im.decode());
      await shot("hall", ".hero");
      assert.equal(await p.locator("#shift").inputValue(), "first");
      await press("#start-shift");
      await act("post");
      await bind(0, 2);
      await see("#message", "no bid");
      await act("award");
      await see("#message", "Every job");
      if (phone) await bind(0, 1);
      else
        await p
          .locator('[data-move=pick][data-cat="1"]')
          .dragTo(p.locator('[data-move=tie][data-job="0"]'));
      await see(".job", "Koko holds");
      await act("award");
      await see(".receipts", "On the road");
      await ticks();
      await sign(4, 2);
      await see("#message", "actual receipt");
      await sign(2, 2);
      await see(".sealed", "1 / 6");
      await act("next");
      await act("post");
      await act("greedy");
      await shot("bids", ".crew");
      await act("award");
      await ticks();
      await sign(16, 12);
      await shot("greedy", ".award");
      await press(".award-table summary");
      assert.equal(await p.locator(".award-table tbody tr").count(), 6);
      await see(".award-table tr", "(your crew)");
      await act("retry");
      await bind(0, 1);
      await see("#message", "already has a ribbon");
      await act("untie", '[data-job="1"]');
      await bind(0, 1);
      await bind(1, 0);
      await act("award");
      await act("tick");
      await p.reload();
      await see("#stage", "minute 2");
      await ticks();
      await sign(7, 3);
      await see(".sealed", "2 / 6");
      await shot("crew", ".sealed");
      await act("next");
      await act("post");
      await act("mark", '[data-job="2"]');
      await act("report");
      await see("#message", "Select jobs that outnumber");
      await act("mark", '[data-job="2"]');
      await act("mark", '[data-job="0"]');
      await act("mark", '[data-job="1"]');
      await see(".shortage", "2 selected jobs · 1 possible worker");
      await shot("shortage", ".shortage");
      await act("report");
      await see(".sealed", "3 / 6");
      await act("next");
      await see("#name", "overtime");
      assert.equal(new URL(p.url()).hash, "#bells");
      await see(
        ".lesson-purpose .learn-goal",
        "Choose an award for its stated objective",
      );
      await act("post");
      for (let i = 0; i < 3; i++) await bind(i, i);
      await act("award");
      await ticks();
      await sign(9, 7);
      await see(".sealed", "4 / 6");
      await act("next");
      await act("post");
      for (let i = 0; i < 3; i++) await bind(i, (i + 1) % 3);
      await act("award");
      await ticks();
      await sign(12, 4);
      await see(".sealed", "5 / 6");
      await press(".award-table summary");
      await see(".award-table tr", "Earliest finish");
      assert.equal(
        await p
          .locator(".award-table tr")
          .filter({ hasText: "(your crew)" })
          .locator("td")
          .nth(2)
          .innerText(),
        "4",
      );
      await shot("clocks", ".award-table");
      await act("next");
      await act("post");
      for (const [i, c] of [1, 0, 2].entries()) await bind(i, c);
      await act("award");
      await act("tick");
      await act("tick");
      await see("#message", "not arrived");
      await see(".receipts", "Bid due");
      assert.deepEqual(await p.locator('.runner.cat0').evaluate(e=>[getComputedStyle(e).backgroundSize,getComputedStyle(e).backgroundRepeat]),["300% 200%","no-repeat"]);
      await shot("rain", ".receipts");
      await p.reload();
      await see(".receipts", "Bid due");
      await ticks();
      await sign(7, 3);
      await see("#message", "actual receipt");
      await sign(10, 6);
      await see(".sealed", "6 / 6");
      await see(".sealed", "Actual labor 10");
      await shot("reward", ".sealed");
      const save = p.waitForEvent("download");
      await press(".sealed a[download]");
      const print = await save;
      assert.equal(print.suggestedFilename(), "michi-koko-guild-print.webp");
      await print.saveAs(path.join(tmp, "guild.webp"));
      assert.equal(
        fs.readFileSync(path.join(tmp, "guild.webp")).toString("ascii", 0, 4),
        "RIFF",
      );
      const py = p.waitForEvent("download");
      await press("footer a[download]");
      const download = await py;
      const file = path.join(tmp, "solver.py");
      await download.saveAs(file);
      const native = execFileSync(
        process.env.SCIPY_PYTHON || "python3",
        [file],
        { encoding: "utf8" },
      );
      assert.match(native, /"work": 9.0, "last": 4.0/);
      const messages = JSON.parse(
        execFileSync(process.env.SCIPY_PYTHON || "python3", [file, "--crew"], {
          encoding: "utf8",
        }),
      );
      assert.equal(messages.bids.length, 3);
      assert.deepEqual(
        messages.receipts.map((r) => r.finish),
        [2, 2, 6],
      );
      await go("walk.html#at/mikoshi.html%23bells");
      await see("#door-name", "Mikoshi Clock Tower");
      await press("#door-enter");
      await see(".sealed", "6 / 6");
      await press('footer a[href="field-note-103.html"]');
      await see("h1", "Three ribbons and two clocks");
      await go("mikoshi.html#hall");
      await p.locator("#shift").selectOption("first");
      await act("reset");
      await see("#name", "The first lantern");
      await act("post");
      await bind(0, 1);
      await act("award");
      await ticks();
      await sign(2, 2);
      await see(".sealed", "6 / 6");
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
          path.join(__dirname, "mikoshi.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px " +
          (phone ? "touch" : "keyboard and drag") +
          " · cold example, both street doors, six shifts, ineligible and busy workers, greedy retry, shortage proof, both clocks, overdue bid, resume, reward, downloaded SciPy solver and earned-seal replay.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
