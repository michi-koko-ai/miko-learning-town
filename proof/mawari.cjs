const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 },
        film = width === 1120 && capture;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: width < 500,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "mawari-film-")),
                size: viewport,
              },
            }
          : {}),
      });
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
        if (width < 500) await n.tap();
        else await n.press("Enter");
        if (film) await p.waitForTimeout(150);
      };
      const see = (selector, str) =>
        p.locator(selector).filter({ hasText: str }).first().waitFor();
      const shot = async (name, selector) => {
        await p
          .locator(selector)
          .evaluate((n) =>
            n.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "fits " + width + " " + name,
        );
        if (film) await p.waitForTimeout(1500);
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(__dirname, "mawari-" + width + "-" + name + ".jpg"),
            quality: 82,
          });
      };
      await p.goto(base);
      await see(".welcome-copy", "Koko has two coins");
      await hit("#breakfast-start");
      await hit("#first-call-ticket > summary");
      await hit("#first-call-ticket details:first-of-type summary");
      await see("#first-call-ticket details[open]", "previous lookup");
      await hit("#first-call-ticket details:nth-of-type(2) summary");
      await see("#first-call-ticket details[open]", "runtime appends");
      await hit("#first-call-ticket a");
      await see("#door-name", "Mawari Lantern Carousel");
      await hit("#door-enter");
      await see(".learn-goal", "order of words");
      assert.match(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        /route-01/,
      );
      await p.locator('#square[aria-busy="false"]').waitFor();
      await p.locator("#square").focus();
      await p.keyboard.press("ArrowRight");
      await see("#place", "Boat seats");
      await hit('[data-stop="2"]');
      await see("#place", "Music organ");
      await hit('[data-stop="0"]');
      await p.waitForFunction(
        () => document.querySelector("#square img").naturalWidth >= 1000,
      );
      await hit('[data-cat="Michi"]');
      await see("#seat-result", "other cat");
      await hit('[data-cat="Koko"]');
      await see("#seat-result", "Koko rides in the front");
      assert.equal(
        await p.locator("#koko").evaluate((n) => n.style.left),
        "31%",
      );
      await shot("boats", "#square");
      await hit("#next");
      await hit('[data-cat="Michi"]');
      await hit("#next");
      await hit('[data-cat="Koko"]');
      await see("#passport", "parade ribbon");
      for (const key of ["bun", "blue"]) {
        await hit('[data-slip="stale"]');
        await see("#trace-result", "preceding call");
        for (const action of ["proposal", "call", "current", "answer"])
          await hit('[data-slip="' + action + '"]');
        assert.equal(await p.locator("#history li").count(), 4);
        if (key === "bun") {
          await see("#trace-result", "three-coin price");
          await shot("trace", "#conductor");
          await hit("#change-job");
        } else await see("#trace-result", "Conductor’s bell earned");
      }
      await hit("#ring");
      await see("#chord-result", "both point west");
      await hit("#both");
      await hit("#both");
      await see("#score", "+1");
      await hit("#ring");
      await hit("#turn-k");
      await see("#score", "Alignment 0");
      await hit("#ring");
      await hit("#turn-q");
      await hit("#turn-q");
      for (let i = 0; i < 3; i++) await hit("#turn-k");
      await see("#score", "-1");
      await hit("#ring");
      await see("#chord-result", "brass feather");
      await shot("wren", "#organ");
      await hit("#studio-pass");
      await hit("#load");
      for (const [i, answer] of ["1", "3", "5"].entries()) {
        await p.locator("#record").selectOption(String(i));
        await p.locator("#count").fill("0");
        await hit("#check");
        await see("#receipt", "first difference");
        await p.locator("#count").fill(answer);
        await hit("#check");
        await see("#receipt", "ticket stamped");
        assert.equal(
          await p.locator("#prefix-rows .matched").count(),
          2 * Number(answer),
        );
        assert.equal(await p.locator("#measured .metrics div").count(), 3);
      }
      await shot("model", "#measured");
      await hit("#turns >> xpath=../summary");
      await see("#transcript", "Cedar");
      await see("#turns", "read_gate");
      await see("#ticket-clue", "111 tokens");
      await p.locator("#blocks").fill("28");
      await hit("#file");
      await see("#file-result", "last 3");
      await p.locator("#blocks").fill("27");
      await hit("#file");
      await see("#file-result", "108 tokens");
      for (const [w, r, hitOrMiss] of [
        ["gate", "gate", "Miss"],
        ["gate", "menu", "Miss"],
        ["menu", "gate", "Miss"],
        ["menu", "menu", "Hit"],
      ]) {
        await p.locator("#write-mark").selectOption(w);
        await p.locator("#read-mark").selectOption(r);
        await hit("#redeem");
        await see("#checkpoint-result", hitOrMiss + " ·");
      }
      await see("#passport", "keeper’s stamp");
      await shot("endpoints", "#checkpoint-result");
      await p.reload();
      for (const reward of [
        "conductor’s bell",
        "keeper’s stamp",
        "wren feather",
        "parade ribbon",
      ])
        await see("#passport", reward);
      await hit("#load");
      await see("#receipt", "stamped this order");
      await hit(
        p.getByRole("link", { name: "Back to my street", exact: true }),
      );
      await see("#door-name", "Mawari Lantern Carousel");
      await p.goto(base + "walk.html#at/mawari.html%23studio");
      await see("#door-name", "Carousel Cache Workshop");
      await hit("#door-enter");
      await see(".learn-goal", "ordered prefix");
      assert.match(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        /route-11/,
      );
      const z = await p.request.get(base + "examples/mawari-workshop.zip");
      assert.equal(z.status(), 200);
      assert.equal((await z.body()).readUInt16LE(), 0x4b50);
      await p.goto(base + "field-note-203.html");
      await p.locator("town-flow").waitFor();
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
          "-an",
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "mawari.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "bakery, two town doors, walking, three tickets, both receipt histories, three organ chords, three native cache trims, template, four checkpoint choices, four saved prizes, return and download.",
      );
    }
    const delayed = await browser.newContext();
    const slow = await delayed.newPage();
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await slow.route("**/mawari.mjs*", async (route) => {
      await gate;
      await route.continue();
    });
    await slow.goto(base + "mawari.html", { waitUntil: "commit" });
    await slow.locator("#boarding-status").waitFor();
    assert.ok(await slow.locator("[data-cat]").first().isDisabled());
    assert.equal(await slow.locator("#square").getAttribute("tabindex"), "-1");
    release();
    await slow.locator('#square[aria-busy="false"]').waitFor();
    await slow.locator("#square").press("ArrowRight");
    assert.equal(await slow.locator("#place").innerText(), "Boat seats");
    assert.ok(await slow.locator("#boarding-status").isHidden());
    await delayed.close();
    const nojs = await browser.newContext({ javaScriptEnabled: false });
    const a = await nojs.newPage();
    await a.goto(base + "breakfast-order.html#first-call-ticket");
    await a.locator("#first-call-ticket > summary").click();
    await a
      .locator("#first-call-ticket details:nth-of-type(2) summary")
      .click();
    assert.ok(await a.locator("#first-call-ticket details[open]").isVisible());
    await nojs.close();
    const unavailable = await browser.newContext();
    await unavailable.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw Error("unavailable");
      };
    });
    const b = await unavailable.newPage();
    await b.route("**/examples/mawari/positions.json", (r) => r.abort(), {
      times: 1,
    });
    await b.goto(base + "mawari.html#studio");
    await b.locator("#load").click();
    await b.getByRole("button", { name: "Retry the model recordings" }).click();
    await b.locator("#count").fill("1");
    await b.locator("#check").click();
    assert.match(await b.locator("#receipt").innerText(), /ticket stamped/);
    await unavailable.close();
    console.log(
      "PASS delayed controls and first keyboard move, no-script bakery, storage-free session and recording retry.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
