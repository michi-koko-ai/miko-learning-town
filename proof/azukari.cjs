const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 },
        phone = width < 500,
        film = capture && width === 1120;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "azukari-film-")),
                size: viewport,
              },
            }
          : {}),
      });
      try {
        const p = await ctx.newPage(),
          errors = [];
        p.setDefaultTimeout(15000);
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("response", (r) => {
          if (r.url().startsWith(base) && r.status() >= 400)
            errors.push(r.status() + " " + r.url());
        });
        const hit = async (s) => {
          const n = typeof s === "string" ? p.locator(s) : s;
          if (phone) await n.tap();
          else await n.press("Enter");
          if (film) await p.waitForTimeout(175);
        };
        const see = (s, txt) =>
          p.locator(s).filter({ hasText: txt }).first().waitFor();
        const shot = async (label, s) => {
          await p
            .locator(s)
            .evaluate((el) =>
              el.scrollIntoView({ block: "center", behavior: "instant" }),
            );
          assert.ok(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            label + " fits " + width,
          );
          if (film) await p.waitForTimeout(2050);
          if (capture && width !== 320)
            await p.screenshot({
              path: path.join(
                __dirname,
                "azukari-" + width + "-" + label + ".jpg",
              ),
              quality: 82,
            });
        };
        await p.goto(base);
        await see(".welcome-copy", "two coins and yesterday");
        await hit("#breakfast-start");
        await hit("#usual-order > summary");
        await see("#usual-order", "Michi has a separate guest record");
        await hit("#usual-order a");
        await see("#guest", "Koko likes plum");
        await p.goto(base + "walk.html#at/azukari.html%23hall");
        await see("#door-name", "Azukari Ribbon Hall");
        await hit("#door-enter");
        await see(".learn-goal", "who can see");
        assert.match(
          await p.locator(".brief-nav a").first().getAttribute("href"),
          /route-01/,
        );
        await p.locator('#room[aria-busy="false"]').waitFor();
        await p.locator("#room").focus();
        await p.keyboard.press("ArrowRight");
        await see("#place-sign", "Shift bell");
        await p.keyboard.press("Enter");
        assert.equal(
          await p
            .locator("#bell-title")
            .evaluate((n) => n === document.activeElement),
          true,
        );
        await hit('[data-station="0"]');
        await see("#place-sign", "Ribbon pegs");
        await p.waitForFunction(
          () => document.querySelector("#room img").naturalWidth === 1200,
        );
        const pegs = p.locator("#pegs button");
        await hit(pegs.nth(2));
        await see("#result", "all guests");
        for (let i = 0; i < 4; i++) {
          await hit(pegs.nth(i));
          assert.equal(await pegs.nth(i).isDisabled(), true);
          if (i === 0) await shot("ribbons", "#room");
          if (i < 3) await hit("#next");
        }
        await see("#prizes", "Guest rosette");
        await hit('[data-station="1"]');
        await hit("#deliver");
        await see("#delivery", "reopened service");
        await p.selectOption("#moment", "afterPartial");
        await see("#read", "None of the four");
        await p.selectOption("#moment", "afterRestart");
        await p.selectOption("#view", "new-order");
        await hit("#deliver");
        await see("#delivery", "lost the session");
        await p.selectOption("#service", "sqlite");
        await see("#read", "plum");
        await hit("#deliver");
        await see("#delivery", "earned the bell charm");
        await p.selectOption("#view", "other-guest");
        await see("#read", "six bells");
        assert.doesNotMatch(await p.locator("#read").innerText(), /plum/);
        await shot("reopen", "#bell");
        await p.selectOption("#view", "other-house");
        await see("#read", "None of the four");
        await hit('[data-station="2"]');
        await see("#place-sign", "Night ledger");
        assert.doesNotMatch(await p.locator("#request").innerText(), /plum/);
        await p.selectOption("#prompt", "1");
        await see("#request", "flavor [plum]");
        await shot("request", "#memory .lab-grid");
        await p.selectOption("#prompt", "2");
        await see("#request", "flavor []");
        for (const [key, ans] of Object.entries({
          stateOnly: "no",
          beforeIndex: "no",
          afterIndex: "yes",
          repeatIndex: "yes",
          differentGuest: "no",
          differentHouse: "no",
          stateWordAfterIndex: "no",
        })) {
          await p.selectOption("#query", key);
          await hit('[data-predict="' + ans + '"]');
          await see("#found", "Correct.");
        }
        const choices = p.locator("#moth-options button");
        for (const [i, right] of [1, 0, 2].entries()) {
          await hit(choices.nth((right + 1) % 3));
          assert.ok((await p.locator("#moth-result").innerText()).length > 15);
          assert.equal(await p.locator("#moth-next").isVisible(), false);
          await hit(choices.nth(right));
          if (i !== 2) await hit("#moth-next");
        }
        await see("#prizes", "Moon ribbon");
        await shot("moth", ".moth-case");
        const stubs = p.locator("#graph-tickets button");
        for (const [i, why] of [
          "old parcel",
          "Check where",
          "Delivered.",
        ].entries()) {
          await hit(stubs.nth(i));
          await see("#graph-feedback", why);
        }
        assert.equal(await p.locator("#visits li").count(), 6);
        await see("#prizes", "4 of 4");
        await shot("clerk", "#graph");
        await p.reload();
        await see("#prizes", "4 of 4");
        await hit(
          p.getByRole("link", { name: "Back to my street", exact: true }),
        );
        await see("#door-name", "Azukari Ribbon Hall");
        await p.goto(base + "walk.html#at/azukari.html%23memory");
        await see("#door-name", "Ribbon Hall Night Ledger");
        await hit("#door-enter");
        await see(".learn-goal", "stored fact through retrieval");
        assert.match(
          await p.locator(".brief-nav a").first().getAttribute("href"),
          /route-05/,
        );
        const z = await p.request.get(base + "examples/azukari-workshop.zip");
        assert.equal(z.status(), 200);
        assert.equal((await z.body()).readUInt16LE(), 0x4b50);
        await p.goto(base + "field-note-204.html");
        await p.locator("town-flow").waitFor();
        assert.deepEqual(errors, []);
        const vid = p.video();
        await p.close();
        await ctx.close();
        if (film)
          execFileSync("ffmpeg", [
            "-loglevel",
            "error",
            "-y",
            "-i",
            await vid.path(),
            "-an",
            "-c:v",
            "libx264",
            "-crf",
            "26",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path.join(__dirname, "azukari.mp4"),
          ]);
        console.log(
          "PASS",
          width,
          "bakery, two town doors, four pegs, reopened receipts, three model inputs, seven searches, three moth rounds, six graph visits, four saved rewards, street return and workshop.",
        );
      } finally {
        await ctx.close();
      }
    }
    const plain = await browser.newContext({ javaScriptEnabled: false }),
      p = await plain.newPage();
    await p.goto(base + "azukari.html");
    await p.locator("noscript p").filter({ hasText: "Hang “plum”" }).waitFor();
    await p.goto(base + "breakfast-order.html#usual-order");
    await p.locator("#usual-order summary").click();
    await p.locator("#usual-order a").waitFor();
    await plain.close();
    const privateCtx = await browser.newContext();
    await privateCtx.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("unavailable");
        },
      });
    });
    const v = await privateCtx.newPage();
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await v.route("**/azukari.mjs", async (r) => {
      await gate;
      await r.continue();
    });
    await v.goto(base + "azukari.html", { waitUntil: "commit" });
    await v.locator('#room[aria-busy="true"]').waitFor();
    assert.equal(await v.locator("#room").getAttribute("tabindex"), "-1");
    assert.equal(await v.locator("#deliver").isDisabled(), true);
    release();
    await v.locator('#room[aria-busy="false"]').waitFor();
    await v.locator("#room").focus();
    await v.keyboard.press("ArrowRight");
    await v.locator("#place-sign").filter({ hasText: "Shift bell" }).waitFor();
    await v.locator('#graph-tickets button[value="3"]').click();
    await v.locator("#prizes").filter({ hasText: "Plum seal" }).waitFor();
    await privateCtx.close();
    console.log(
      "PASS delayed launch, first keyboard move, unavailable storage and no-script worked examples.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
