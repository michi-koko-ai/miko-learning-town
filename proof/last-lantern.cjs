const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "last-lantern-show-"));
  try {
    for (const phone of [false, true]) {
      const size = phone
          ? { width: 375, height: 812 }
          : { width: 1160, height: 840 },
        film = capture && !phone,
        first = phone ? "Koko" : "Michi",
        other = phone ? "Michi" : "Koko";
      const ctx = await browser.newContext({
        viewport: size,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (route) => p.goto(new URL(route, base).href),
        has = (sel, str) =>
          p.locator(sel).filter({ hasText: str }).first().waitFor();
      const hit = async (sel) => {
        const el = p.locator(sel).first();
        if (phone) await el.tap();
        else {
          await el.focus();
          await p.keyboard.press("Enter");
        }
        if (film) await p.waitForTimeout(190);
      };
      const click = (a, v, kind = "act") =>
        hit(
          `[data-${kind}="${a}"]` + (v === undefined ? "" : `[data-v="${v}"]`),
        );
      const snap = async (n, sel) => {
        await p.locator(sel).first().scrollIntoViewIfNeeded();
        if (film) await p.waitForTimeout(450);
        if (capture)
          await p.screenshot({
            path: path.join(
              __dirname,
              "last-lantern-" + (phone ? "phone-" : "") + n + ".jpg",
            ),
            quality: 84,
          });
      };
      const board = () => p.locator("#board").innerText(),
        entries = () => p.locator("#events li").allTextContents();
      const local = (k) =>
        p.evaluate(
          (k) => localStorage.getItem("miko-hoshi-last-lantern-v1/" + k),
          k,
        );
      const street = "walk.html#at/hoshipost.html%23office",
        unit = phone ? "route-04" : "route-10";
      if (phone) {
        await go("school.html#unit/route-04");
        await hit(
          '#unit-route-04 a[href*="hoshipost.html?study=route-04#office"]',
        );
      } else {
        await go(street);
        await has("#door-name", "Last Lantern");
        await hit("#door-enter");
      }
      await has(".learn-goal", "inspect or change an agent run");
      await has("#task", "peek");
      await p.locator(".scene img").evaluate((img) => img.decode());
      for (const sel of [".brief-nav a", "#unit"])
        assert.equal(
          await p.locator(sel).first().getAttribute("href"),
          "school.html#unit/" + unit,
        );
      await snap("office", ".scene");
      await click("update");
      await has("#status", "leaves its stock");
      await click("query");
      await click("sleep");
      await click("query");
      await has("#status", "needs a worker");
      await click("signal");
      await has("#shutter", "1 waiting");
      assert.match(await board(), /blue/);
      await click("claim-evidence", "changed");
      await has("#status", "shutter");
      await p.reload();
      await has("#shutter", "1 waiting");
      await click("claim-evidence", "recorded");
      await click("wake");
      await click("query");
      assert.match(await board(), /coral/);
      await click("first", first);
      await click("signal");
      await has("#status", "tracked claim");
      await click("update");
      await click("collect");
      await has("#status", "no printed ticket");
      await click("query");
      await click("rival");
      await has("#status", "rejected ticket-" + other);
      assert.deepEqual(await entries(), [
        "Signal recorded · hang_ribbon",
        "Update accepted · ticket-" + first,
      ]);
      await snap("race", ".books");
      await click("ruling", "finished");
      await has("#status", "refuse");
      await click("ruling", "rejected");
      await click("ink");
      await p.reload();
      await click("retry", "fresh");
      await has("#status", "rejected new-");
      await click("retry", "same");
      await has("#status", "Retrieved STAR-1/" + first);
      await click("event", "Signal/deliver_ink");
      await has("#status", "worker accepted");
      await click("event", "Accepted/ticket-" + first);
      await click("event", "Accepted/ticket-" + first);
      assert.equal(await local("charm"), null);
      await click("event", "Completed/ticket-" + first);
      assert.equal(await local("charm"), "true");
      await has("#task", "Charm earned");
      const lab = (a, v) => click(a, v, "lab");
      await lab("audit");
      await has("#lab-result", "shutters were closed");
      await lab("sleep");
      await lab("signal", "coral");
      await lab("signal", "blue");
      await lab("wake");
      await lab("query");
      await lab("signal", "ink");
      await p.reload();
      await p.locator("#lab-guest").selectOption("Koko");
      await lab("update", "Koko");
      await lab("audit");
      await has("#lab-result", "Twin Ribbon Pin earned");
      assert.equal(await local("mirror"), "true");
      await snap("mirror", ".lab");
      await hit("#native summary");
      await hit('[data-trace="' + other + '"]');
      await has("#native-view", "STAR-1/" + other);
      await hit('[data-trace="Mirror"]');
      await has("#native-view", "coral then blue");
      await hit(".notes:not(#native) summary");
      await has(".flow", "harness returns");
      const download = p.waitForEvent("download");
      await hit("a[download]");
      assert.deepEqual(
        fs.readFileSync(await (await download).path()),
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/last_lantern.py"),
        ),
      );
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await click("restart");
      await has("#task", "peek");
      assert.equal(await local("mirror"), "true");
      assert.equal(await local("charm"), "true");
      await hit("#unit");
      await p.waitForURL("**/school.html#unit/" + unit);
      await go(street);
      await has("#door-name", "Last Lantern");
      assert.ok(
        await p.evaluate(() =>
          TownTrail.collect(
            JSON.parse(document.getElementById("trail-quests").textContent),
          )
            .find((e) => e.url === "hoshipost.html#office")
            .done(),
        ),
      );
      await hit("#door-enter");
      await has("#task", "peek");
      await hit('a[href^="walk.html#at/"]');
      await has("#door-name", "Last Lantern");
      await go("hoshi.html#grove");
      await hit('a[href="hoshipost.html#office"]');
      await hit('.mast a[href="field-note-129.html"]');
      await has("h1", "ink that came");
      await hit('town-flow [data-step="2"]');
      await has(".flow-detail", "blank receipt");
      assert.deepEqual(errors, []);
      if (capture && !phone) {
        const r = await ctx.newPage(),
          pat = "**/last-lantern-runs.json";
        await r.route(pat, (route) => route.abort());
        await r.goto(new URL("hoshipost.html#office", base).href);
        await r.locator("#native summary").click();
        await r.locator("#retry-native").waitFor();
        await r.unroute(pat);
        await r.locator("#retry-native").click();
        await r.locator("button[data-trace=Mirror]").click();
        await r.getByText(/The resting worker received/).waitFor();
        await r.close();
      }
      const video = p.video();
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-y",
          "-v",
          "error",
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
          path.join(__dirname, "last-lantern.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          "px " +
          (phone ? "touch" : "keyboard") +
          " · " +
          first +
          " first, sleeping-worker signal, rejected rival, same-ID receipt, both pins, mirror evidence, downloads, field diagram and street return.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
