const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const root = path.join(__dirname, "../dist");
const cases = JSON.parse(
  fs.readFileSync(path.join(root, "examples/noren-cases.json")),
);
const nativeSource = fs.readFileSync(
  path.join(root, "examples/noren_counter.py"),
  "utf8",
);
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
(async () => {
  const { score } = await import("../dist/noren-engine.mjs");
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-noren-"));
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1140, height: 820 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1140, height: 820 } } }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const hit = (q) => (phone ? p.locator(q).tap() : p.locator(q).click());
      const see = (q, t) =>
        p.locator(q).filter({ hasText: t }).first().waitFor();
      const act = (k) => hit('[data-action="' + k + '"]'),
        row = (n) => hit('[data-row="' + n + '"]'),
        field = (g, k) => hit('[data-group="' + g + '"][value="' + k + '"]');
      const caption = async (text) => {
        if (!film) return;
        await p.evaluate((text) => {
          const note = document.createElement("div");
          note.id = "film-note";
          note.textContent = text;
          note.style.cssText =
            "position:fixed;inset:auto 3% 1.2rem;padding:.65rem 1rem;background:#30364e;color:#fff6e2;border-radius:.6rem;text-align:center;font:800 17px/1.3 Nunito,sans-serif;z-index:99;pointer-events:none";
          document.body.append(note);
        }, text);
        await p.waitForTimeout(2900);
        await p.locator("#film-note").evaluate((el) => el.remove());
      };
      const snap = async (name, selector) => {
        await p.locator(selector).first().scrollIntoViewIfNeeded();
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        if (!live)
          await p.screenshot({
            path: path.join(
              __dirname,
              "noren-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
        await caption(
          {
            stall:
              "Koko names a plum wrap and a swallow charm. Build the tool that can find her lunch.",
            position:
              "The clip named tray three. The belt turned, and that position now holds the wrong box.",
            turn: "This time Michi clipped box S3. Its reference still works from tray one.",
            keeper:
              "The keeper handles six pickups and two holds. Open one receipt to see exactly why.",
          }[name],
        );
      };
      await p.goto(base);
      await hit("#open-map");
      await p.locator("#street-search").fill("Noren");
      await hit('[data-door="noren.html#stall"]');
      await see("#door-name", "Noren Lunchbox Carousel");
      await hit("#door-enter");
      await see("h1", "Noren Lunchbox Carousel");
      await snap("stall", "#stall");
      await hit(".mast .primary");
      await act("scan");
      await see("#play", "2 matching rows");
      await caption(
        "One printed field leaves two plum boxes looking identical.",
      );
      await row(2);
      await act("slot");
      await act("pickup");
      await see("#play", "happens to match");
      await see("#charms", "0 / 5");
      await act("retry");
      await field("manual", "mark");
      await act("scan");
      await see("#play", "1 matching row");
      await caption(
        "Print the charm drawing. Only one plum box now matches the swallow.",
      );
      await row(2);
      await act("slot");
      await act("pickup");
      await see("#play", "Swallow charm earned");
      await act("next");
      await field("manual", "mark");
      await field("manual", "ref");
      await act("scan");
      await row(3);
      await act("slot");
      await act("pickup");
      await see("#play", "wrong box");
      await see(".receipt", "Box S2");
      await snap("position", "#play");
      await act("retry");
      await field("manual", "mark");
      await field("manual", "ref");
      await act("scan");
      await row(3);
      await act("ref");
      await snap("turn", "#play");
      await p.reload();
      await see("#play", "box reference S3");
      await act("pickup");
      await see("#play", "Carousel coin earned");
      await act("next");
      await field("manual", "mark");
      await field("manual", "ref");
      await act("scan");
      await act("ask");
      await see("#play", "counterfoil · M1");
      await caption(
        "Both boxes have the same charm. Koko’s counterfoil supplies the missing reference.",
      );
      await p.reload();
      await see("#play", "counterfoil · M1");
      await row(1);
      await act("ref");
      await act("pickup");
      await see("#play", "Twin-knot seal earned");
      await act("next");
      await field("manual", "mark");
      await field("manual", "ref");
      await act("scan");
      await row(2);
      await act("ref");
      await act("pickup");
      await see("#play", "Empty cradle bell earned");
      await caption(
        "The reference is gone. The staging table stays empty and Koko gets a truthful receipt.",
      );
      await see("#charms", "4 / 5");
      await hit("#policy button");
      await see("#audit", "6 wrong pickups");
      await see("#audit", "613 list bytes");
      await field("policy", "mark");
      await field("policy", "ref");
      await p.selectOption("#tie", "ask");
      await p.selectOption("#clip", "ref");
      await see("#audit", "controls have changed");
      await hit("#policy button");
      await see("#audit", "6 correct pickups");
      await see("#audit", "2 safe holds");
      await see("#audit", "1227 list bytes");
      await see("#charms", "5 / 5");
      await p.selectOption("#trace", "4");
      await see("#inspect", "no counterfoil");
      await snap("keeper", "#audit");
      await field("policy", "memo");
      await hit("#policy button");
      await see("#audit", "2499 list bytes");
      await see("#audit", "1227 list bytes");
      await p.selectOption("#trace", "5");
      await see("#inspect", "absent");
      await p.reload();
      await see("#inspect", "absent");
      await see("#charms", "5 / 5");
      const download = p.waitForEvent("download");
      await hit("#download");
      const file = await (await download).path();
      const policy = {
        mark: true,
        ref: true,
        memo: true,
        tie: "ask",
        clip: "ref",
      };
      const embed = (v) =>
        "json.loads(" + JSON.stringify(JSON.stringify(v)) + ")";
      assert.equal(
        fs.readFileSync(file, "utf8"),
        nativeSource
          .replace("CASES = None", "CASES = " + embed(cases))
          .replace("CONFIG = None", "CONFIG = " + embed(policy)),
      );
      assert.deepEqual(
        JSON.parse(execFileSync("python3", [file], { encoding: "utf8" })),
        score(cases.audit, policy),
      );
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-name", "Noren Lunchbox Carousel");
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await hit('a[href="field-note-92.html"]');
      await see("h1", "The box that changed trays");
      await see("main", "2,499 bytes");
      await p.goto(new URL("school.html#unit/route-02", base).href);
      await p
        .locator('a[href="noren.html#stall"]')
        .first()
        .waitFor({ state: "attached" });
      await p.goto(new URL("noren.html?study=route-07#stall", base).href);
      await p
        .locator('.brief-nav a[href="school.html#unit/route-07"]')
        .waitFor();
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
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "noren.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop") +
          " · real town door, all four practice orders, unsupported lucky catch, moved tray, stable reference, counterfoil, absent target, reload, five charms, three keeper policies, exact Python download/SQLite execution, research letter and unit routing.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
