const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const record = !process.argv.includes("--live");
const jobs = [
  ["support", ["P17", "P18"], ["Willow Desk", "both blank"], "Willow Parcel"],
  [
    "research",
    ["F24", "F25"],
    ["signed by", "unsigned draft"],
    "Harbor Lantern",
  ],
  ["coding", ["B31", "B32"], ["revision m42", "revision m41"], "Double Bell"],
];
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const size = phone
        ? { width: 375, height: 812 }
        : { width: 1120, height: 820 };
      const film = record && !phone,
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "miko-commissions-"));
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
      const page = await ctx.newPage(),
        errors = [];
      page.setDefaultTimeout(12000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      async function hit(selector) {
        const el = page.locator(selector);
        if (phone) await el.tap();
        else {
          await el.focus();
          await page.keyboard.press("Enter");
        }
      }
      async function shot(name, selector) {
        if (!record) return;
        await page.locator(selector).scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(
            __dirname,
            "commissions-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
        if (film) await page.waitForTimeout(1200);
      }
      await page.goto(base);
      await page
        .getByRole("link", { name: "Try a real-world job", exact: true })
        .click();
      await page.locator("#commission h2").waitFor();
      for (const [id, ids, clues, charm] of jobs) {
        await hit('[data-case="' + id + '"]');
        assert.equal(new URL(page.url()).hash, "#commission/" + id);
        for (let n = 0; n < 2; n++) {
          const act = (v) => '[data-desk="' + v + '"]';
          if (n === 1) await hit(act("next"));
          assert.match(
            await page.locator(".desk-paper small").first().innerText(),
            new RegExp(ids[n]),
          );
          assert.equal(await page.locator(".desk-slip").count(), 0);
          assert.equal(
            await page.locator(".desk-flow li[aria-current]").innerText(),
            "Model proposes",
          );
          if (id === "support" && n === 0) await shot("counter", ".desk-intro");
          await hit(act("foreign"));
          assert.ok(
            (await page.locator(".desk-feedback").innerText()).includes(ids[n]),
          );
          assert.equal(await page.locator(".desk-slip").count(), 0);
          await hit(act("read"));
          assert.ok(
            (await page.locator(".desk-slip").innerText()).includes(clues[n]),
          );
          assert.equal(
            await page.locator(".desk-flow li[aria-current]").innerText(),
            "Tool returns evidence",
          );
          await hit(".desk-wire summary");
          const wire = JSON.parse(
            await page.locator(".desk-wire pre").innerText(),
          );
          assert.equal(wire.arguments.ticket, ids[n]);
          assert.equal(wire.savedObservation.id, ids[n]);
          assert.ok(wire.savedObservation.text.includes(clues[n]));
          if (id === "research" && n === 1)
            await shot("receipt", ".desk-wire pre");
          if (n === 0) {
            await page.reload();
            await page.locator(".desk-slip").waitFor();
            assert.ok(
              (await page.locator(".desk-slip").innerText()).includes(clues[n]),
            );
            await hit(".desk-wire summary");
            assert.deepEqual(
              JSON.parse(await page.locator(".desk-wire pre").innerText()),
              wire,
            );
            await hit(".desk-wire summary");
            await shot(id, ".desk-paper");
          }
          await hit(act("decide-" + (1 - n)));
          assert.equal(await page.locator(".desk-win").count(), 0);
          assert.ok(
            (await page.locator(".desk-feedback").innerText()).length > 20,
          );
          if (film) await page.waitForTimeout(800);
          await hit(act("decide-" + n));
          if (film) await page.waitForTimeout(850);
          if (id === "support" && n === 1) await shot("charm", ".desk-win");
          assert.ok(
            (await page.locator(".desk-win").innerText()).includes(
              "Ticket stamped",
            ),
          );
          assert.ok(
            (await page.locator(".desk-runtime").innerText()).includes(
              n + 1 + " of 2",
            ),
          );
          assert.ok(
            (await page.locator(".desk-path").getAttribute("open")) !== null,
          );
        }
        assert.ok(
          (await page.locator(".desk-charm").innerText()).includes(charm),
        );
        const links = await page
          .locator(".desk-path li a")
          .evaluateAll((els) => els.map((a) => a.href));
        assert.deepEqual(
          await page.locator(".desk-path li b").allTextContents(),
          ["Beginner", "Intermediate", "Advanced", "Expert"],
        );
        assert.equal(new Set(links).size, 4);
        if (id === "research") await shot("route", ".desk-path");
        for (const index of phone ? [2] : [0, 1, 2, 3]) {
          await page.locator(".desk-path li a").nth(index).click();
          await page.waitForURL(links[index]);
          await page.locator(".lesson-purpose .learn-goal").waitFor();
          await page.waitForLoadState("networkidle");
          await page
            .getByRole("link", { name: "Back to my commission", exact: true })
            .click();
          await page.locator(".desk-charm").waitFor();
          assert.equal(new URL(page.url()).hash, "#commission/" + id);
          assert.ok(
            (await page.locator(".desk-charm").innerText()).includes(charm),
          );
        }
        await hit('[data-desk="replay"]');
        assert.equal(await page.locator(".desk-slip").count(), 0);
        assert.ok(
          (await page.locator(".desk-charm").innerText()).includes(charm),
        );
      }
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await page.goto(new URL("field-note-112.html", base).href);
      await page.locator('[data-step="3"]').click();
      assert.equal(
        await page.locator('[data-step="3"]').getAttribute("aria-pressed"),
        "true",
      );
      assert.deepEqual(errors, []);
      const video = page.video();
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
          path.join(__dirname, "commissions.mp4"),
        ]);
      console.log(
        "PASS " +
          size.width +
          " town entrance, three jobs, six changed records, scoped reads, twelve decision outcomes, interrupted turns, three persistent charms, level links, course returns and field-letter diagram.",
      );
    }
    const tab = await browser.newPage();
    await tab.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("Storage disabled for this test");
        },
      });
    });
    await tab.goto(new URL("school.html#commission/coding", base).href);
    await tab.locator('[data-desk="read"]').click();
    await tab.locator('[data-case="research"]').click();
    await tab.locator('[data-case="coding"]').click();
    assert.ok((await tab.locator(".desk-slip").innerText()).includes("m42"));
    assert.ok(
      (await tab.locator(".desk-runtime").innerText()).includes(
        "for this visit",
      ),
    );
    await tab.close();
    console.log(
      "PASS a storage-disabled player kept the read receipt while switching commissions during the visit.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
