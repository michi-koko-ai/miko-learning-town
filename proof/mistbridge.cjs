const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const live = process.argv.includes("--live"),
  base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mistbell-"));
(async () => {
  const browser = await chromium.launch(),
    lines = [];
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live;
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1190, height: 845 },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1060, height: 750 } } }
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
      const go = (u) => p.goto(new URL(u, base).href);
      const hit = async (s) => {
        const t = typeof s === "string" ? p.locator(s).first() : s;
        if (phone) await t.tap();
        else await t.click();
      };
      const has = (s, text) =>
        p.locator(s).filter({ hasText: text }).first().waitFor();
      const move = async (name) => {
        const b = p.locator('[data-move="' + name + '"]');
        if (phone) await b.tap();
        else {
          await b.focus();
          await p.keyboard.press("Enter");
        }
      };
      const pick = async (key) =>
        hit(
          p
            .locator(".branch")
            .filter({ has: p.locator(":scope > button") })
            .locator('xpath=self::*[@data-key="' + key + '"]/button'),
        );
      const snap = async (name, sel) => {
        if (live) return;
        await p
          .locator(sel)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: "start" }));
        await p.screenshot({
          path: path.join(
            __dirname,
            "mistbridge-" + (phone ? "phone-" : "") + name + ".png",
          ),
        });
        if (film) await p.waitForTimeout(2100);
      };
      const tour = async (n) => {
        for (let j = 0; j < n; j++) {
          await hit(p.getByRole("button", { name: "Walk next move" }));
          if (film) await p.waitForTimeout(500);
        }
      };
      const repair = () => hit(p.locator("#verdict button"));
      const stamp = async (n) => {
        await hit(p.getByRole("button", { name: /Collect / }));
        await has("#count", n + " / 5");
        if (n < 5) await hit(p.getByRole("button", { name: "Next festival" }));
      };
      // Construct the human's conditional rule. Use visible observations to decide each next move.
      async function conditional(first) {
        await move(first);
        for (let k = 0; k < 12 && (await p.locator("#judge").isHidden()); k++) {
          const line = (
            await p.locator("#turn-label").innerText()
          ).toLowerCase();
          if (line.includes("west-only")) {
            await move("west");
            continue;
          }
          const map = line.includes("reads straight")
            ? "straight"
            : line.includes("reads mirror")
              ? "mirror"
              : "";
          const color = line.includes("reads peach")
            ? "peach"
            : line.includes("reads mint")
              ? "mint"
              : "";
          if (!map) await move("map");
          else if (!color) await move("flag");
          else
            await move(
              (map === "straight") === (color === "peach") ? "west" : "east",
            );
        }
        assert.ok(await p.locator("#judge").isVisible());
      }
      await go("");
      await p.locator("#delivery-start").waitFor();
      await hit(".town-syllabus summary");
      await hit('.town-syllabus a[href*="mistbridge"]');
      await has("#door-name", "Mistbell Bridge");
      await hit("#door-enter");
      await has("h1", "Mistbell Bridge");
      await p.locator(".view").evaluate((e) => e.decode());
      await snap("arrival", ".heading");
      await hit("#hints summary");
      await has("#real", "delivery helper");
      await hit("#hints summary");
      await move("west");
      await hit("#judge");
      await has("#verdict", "Your plan earns 1 shell");
      await tour(1);
      assert.equal(
        await p.getByRole("button", { name: /Collect / }).count(),
        0,
      );
      await repair();
      await move("flag");
      await move("west");
      await p.reload();
      await has("#turn-label", "mint");
      await move("east");
      await hit("#judge");
      await tour(2);
      await stamp(1);
      await conditional(phone ? "flag" : "map");
      await hit("#judge");
      await has("#verdict", "earns 8 shells");
      await tour(1);
      await p.reload();
      await has("#walk", "Tolls paid so far: 1 shell");
      await tour(2);
      await snap("mirror", ".scene");
      await stamp(2);
      await conditional("flag");
      await hit("#judge");
      await has("#verdict", "earns 8 shells");
      await repair();
      await conditional("map");
      await hit("#judge");
      await has("#verdict", "8.5 shells");
      await tour(3);
      await stamp(3);
      await conditional("map");
      await hit("#judge");
      await tour(3);
      await has("#walk", "ends at −10".replace("−", "-"));
      await has("#verdict", "3.5 shells");
      await has("#purses", "12 nights at +8");
      await has("#purses", "4 nights at -10");
      await snap("mist", ".scene");
      await stamp(4);
      await conditional("map");
      await hit("#judge");
      await has("#verdict", "2.5 shells");
      await repair();
      await move("path");
      await hit("#judge");
      await tour(1);
      await stamp(5);
      await has("#walk", "Silver ferry pass earned");
      await hit(p.getByRole("button", { name: /Mirror Market/ }));
      // Redraw only one terminal. Its sibling must survive, and the complete policy must be graded again.
      const first = phone ? "flag" : "map",
        a = phone ? "peach" : "straight",
        second = phone ? "map" : "flag",
        b = phone ? "straight" : "peach";
      const key = "gate/" + first + "=" + a + "/" + second + "=" + b;
      const before = await p.locator("#scroll .branch").count();
      await pick(key);
      await move("east");
      assert.equal(await p.locator("#scroll .branch").count(), before);
      await hit("#judge");
      await has("#verdict", "Try another route");
      await p.reload();
      await has("#count", "5 / 5");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await go("school.html#unit/route-06");
      await hit('#unit-route-06 a[href*="mistbridge"]');
      await has(".brief-nav", "Planning, feedback");
      await hit(".brief-nav a");
      await p.locator("#unit-route-06[open]").waitFor();
      await go("walk.html#at/mistbridge.html%23gate");
      await has("#door-place", "Stamp earned");
      await go("field-note-82.html");
      await hit('town-flow [data-step="2"]');
      await has(".flow-detail", "east-gate");
      assert.deepEqual(errors, []);
      const video = film && p.video();
      await ctx.close();
      if (video)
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
          path.join(__dirname, "mistbridge.mp4"),
        ]);
      lines.push(
        "PASS " +
          (phone ? "Phone touch" : "Desktop keyboard and pointer") +
          " walked from town, drew five conditional policies, compared both valid tool orders, repaired a single branch, resumed a partial scroll and a walk, saw a losing night under a winning policy, earned five charms and returned to the planning unit.",
      );
      console.log(lines.at(-1));
    }
    if (!live)
      fs.writeFileSync(
        path.join(__dirname, "mistbridge-verification.txt"),
        lines.join("\n") + "\n",
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
