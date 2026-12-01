const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const fixture = require("../dist/examples/yoriai-shows.json");
const native = fs.readFileSync(
  path.join(__dirname, "../dist/examples/yoriai_council.py"),
  "utf8",
);
(async () => {
  const { audit } = await import("../dist/yoriai-engine.mjs");
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-yoriai-"));
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1140, height: 820 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1140, height: 820 } } }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const hit = (q) => (phone ? p.locator(q).tap() : p.locator(q).click());
      const see = (q, t) =>
        p.locator(q).filter({ hasText: t }).first().waitFor();
      const ask = (i, k) => hit('[data-ask="' + i + "-" + k + '"]'),
        decide = (v) => hit('[data-decide="' + v + '"]');
      const shot = async (name, q, caption) => {
        await p
          .locator(q)
          .evaluate((n) => n.scrollIntoView({ block: "start" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "horizontal overflow " + name,
        );
        if (!live)
          await p.screenshot({
            path: path.join(
              __dirname,
              "yoriai-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
        if (film) {
          await p.evaluate((t) => {
            const box = document.createElement("aside");
            box.id = "film-caption";
            box.textContent = t;
            Object.assign(box.style, {
              position: "fixed",
              bottom: "12px",
              left: "8%",
              right: "8%",
              padding: "11px 16px",
              background: "#25263ded",
              color: "white",
              font: "600 18px/1.4 system-ui",
              borderRadius: "12px",
              zIndex: "999999",
              textAlign: "center",
              pointerEvents: "none",
            });
            document.body.append(box);
          }, caption);
          await p.waitForTimeout(2600);
          await p.locator("#film-caption").evaluate((n) => n.remove());
        }
      };
      await p.goto(base);
      await hit("#first-shift-start");
      await see(".shift-prologue", "Why build an agent?");
      await hit(".shift-prologue summary");
      await see(".shift-prologue ol", "Runtime");
      await shot(
        "parcel",
        ".shift-prologue",
        "Start with one job. A parcel scan changes what the agent should do next.",
      );
      await hit("#first-shift form button");
      await hit("#open-map");
      await p.locator("#street-search").fill("Yoriai");
      await hit('[data-door="yoriai.html#council"]');
      await see("#door-name", "Yoriai Lantern Council");
      await hit("#door-enter");
      await see("#brief", "The first curtain");
      await shot(
        "council",
        "#council",
        "At the orchard, each scout has only one field inspection. Koko chooses what they send.",
      );
      await ask(0, "slip");
      await decide("reed");
      await see(".receipt", "Sound bell earned");
      await hit("[data-next]");
      await hit('[data-group="votes"]');
      await see("#notebook", "27 possible assignments");
      assert.equal(await p.locator("#notebook li").count(), 3);
      await hit("#world-detail summary");
      await see("#worlds", "Moon Pier");
      await shot(
        "votes",
        ".evidence",
        "Three votes favor Plum. All 27 assignments still fit those votes.",
      );
      await decide("plum");
      await see(".receipt", "wrong result");
      await hit("[data-restart]");
      await ask(0, "slip");
      await p.reload();
      await see("#notebook", "Michi");
      assert.ok(await p.locator('[data-ask="0-slip"]').isDisabled());
      await ask(1, "slip");
      await ask(2, "slip");
      await decide("reed");
      await see(".receipt", "Plum fan earned");
      await see(".receipt", "4 / 7 / 0");
      await shot(
        "pooled",
        "#choice",
        "Sound, shade and seats all award Reed two points. Reed wins 7–4.",
      );
      await hit("[data-next]");
      await ask(0, "slip");
      const before = await p.locator("#board").innerText();
      await ask(1, "slip");
      assert.equal(await p.locator("#board").innerText(), before);
      await ask(2, "slip");
      await decide("reed");
      await see(".receipt", "Seal ribbon earned");
      await hit("[data-next]");
      await ask(0, "slip");
      assert.ok(await p.locator('[data-ask="1-slip"]').isDisabled());
      await decide("defer");
      await see(".receipt", "Curtain held");
      await hit("[data-restart]");
      await hit("[data-guide]");
      await see("#choice", "at most 1 more slip");
      await ask(1, "slip");
      await decide("moon");
      await see(".receipt", "Moon lantern earned");
      const simulate = async (mode, budget) => {
        await p.selectOption("#mode", mode);
        await p.selectOption("#budget", String(budget));
        await hit("#experiment button");
      };
      await simulate("vote", 3);
      await see("#report", "3 wrong");
      await simulate("copies", 3);
      await see("#report .metrics", "2 wrong");
      await simulate("adaptive", 1);
      const small = audit(fixture.audit, "adaptive", 1);
      await see("#report .metrics", small.counts.deferred + " held");
      await simulate("ledger", 3);
      await see("#report", "24 replies");
      await simulate("adaptive", 3);
      await see("#report", "14 replies");
      await see("#report", "Previous run · Check originals in seat order");
      await see("#stamps", "5 / 5");
      await shot(
        "festival",
        "#festival",
        "Changing the question order proves all eight outcomes with 14 replies instead of 24.",
      );
      await hit("#report summary");
      await see("#report", "Jury tie");
      const downloading = p.waitForEvent("download");
      await hit("#download");
      const download = await downloading,
        file = path.join(tmp, "yoriai_council.py");
      await download.saveAs(file);
      assert.equal(
        fs.readFileSync(file, "utf8"),
        native
          .replace(
            "SHOWS = None",
            "SHOWS = json.loads(" +
              JSON.stringify(JSON.stringify(fixture.audit)) +
              ")",
          )
          .replace("CONFIG = None", 'CONFIG = ["adaptive",3]'),
      );
      assert.deepEqual(
        JSON.parse(execFileSync("python3", [file])),
        audit(fixture.audit, "adaptive", 3),
      );
      await p.reload();
      await see("#stamps", "5 / 5");
      await see(".receipt", "Moon lantern earned");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await hit('a[href="field-note-93.html"]');
      await see("h1", "The stage that lost every vote");
      await see("main", "14 replies");
      await p.goto(new URL("school.html#unit/route-08", base).href);
      await p
        .locator('#unit-route-08 a[href="yoriai.html#council"]')
        .waitFor({ state: "attached" });
      await p.goto(new URL("yoriai.html?study=route-08#council", base).href);
      await p
        .locator('.brief-nav a[href="school.html#unit/route-08"]')
        .waitFor();
      await p.goto(new URL("orchard.html#board", base).href);
      await hit('a[href="yoriai.html#council"]');
      await see("#stamps", "5 / 5");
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
          path.join(__dirname, "yoriai.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop") +
          " · first-shift parcel diagram, physical door, all four rehearsals, compatible worlds, wrong vote, duplicate original, budget, checkpoint reload, five charms, prior policy, eight traces, exact native download and execution, research letter, unit and street returns.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
