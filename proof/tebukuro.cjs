const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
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
        phone = width < 500,
        film = capture && width === 1120;
      const ctx = await browser.newContext({
        viewport,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "tebukuro-film-")),
                size: viewport,
              },
            }
          : {}),
      });
      try {
        const p = await ctx.newPage(),
          errors = [];
        p.setDefaultTimeout(15000);
        p.on("pageerror", (err) => errors.push(err.message));
        p.on("response", (r) => {
          if (r.url().startsWith(base) && r.status() >= 400)
            errors.push(r.status() + " " + r.url());
        });
        const see = (s, words) =>
          p.locator(s).filter({ hasText: words }).first().waitFor();
        const hit = async (s) => {
          const n = typeof s === "string" ? p.locator(s) : s;
          if (phone) await n.tap();
          else await n.press("Enter");
          if (film) await p.waitForTimeout(110);
        };
        const shot = async (name, target) => {
          await p
            .locator(target)
            .evaluate((n) =>
              n.scrollIntoView({ behavior: "instant", block: "center" }),
            );
          assert.ok(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            name + " width " + width,
          );
          if (film) await p.waitForTimeout(1600);
          if (capture && width !== 320)
            await p.screenshot({
              path: path.join(
                __dirname,
                "tebukuro-" + width + "-" + name + ".jpg",
              ),
              quality: 82,
            });
        };
        await p.goto(base);
        await see("#learn-title", "What is an AI agent");
        await hit("#breakfast-start");
        await hit("#who-chooses > summary");
        await see("#who-chooses", "model picks plum");
        await hit("#who-chooses a");
        await see("#door-name", "Tebukuro Mitten Station");
        await hit("#door-enter");
        await see(".learn-goal", "information a model supplies");
        assert.match(
          await p.locator(".brief-nav a").first().getAttribute("href"),
          /route-02/,
        );
        await p.locator('#platform[aria-busy="false"]').waitFor();
        await p.locator("#platform").focus();
        await p.keyboard.press("ArrowRight");
        await see("#where", "Stamp desk");
        await p.keyboard.press("Enter");
        assert.equal(
          await p
            .locator("#stamp-title")
            .evaluate((n) => document.activeElement === n),
          true,
        );
        await hit('[data-stop="0"]');
        await p.waitForFunction(
          () => document.querySelector("#platform img").naturalWidth === 1200,
        );
        for (const [index, who, answer, other] of [
          [0, "Koko", "plum wool", "sesame cotton"],
          [1, "Michi", "sesame cotton", "plum wool"],
        ]) {
          await hit('[data-guest="' + index + '"]');
          await see("#badge", who);
          assert.ok(
            !(await p.locator("#instruction").innerText()).includes(who),
          );
          await hit('[data-mittens="' + answer + '"]');
          await see("#order-result", "Ring the tool");
          await hit("#look");
          await see("#order-result", "returned " + answer);
          await hit('[data-mittens="' + other + '"]');
          await see("#order-result", "Read the receipt");
          await hit('[data-mittens="' + answer + '"]');
          await see("#order-result", who + " received");
          assert.equal(await p.locator("#mitten-token").isVisible(), true);
          assert.equal(
            await p.locator("#mitten-token").getAttribute("data-yarn"),
            index === 0 ? "plum" : "sesame",
          );
          if (index === 0) await shot("station", "#platform");
        }
        await see("#prizes", "Plum mittens");
        await p.selectOption("#mode", "1");
        await see("#instruction", "The guest is Michi");
        await hit('[data-guest="0"]');
        await see("#instruction", "The guest is Koko");
        await hit("#evidence summary");
        await see("#wire-call", "mittens");
        await see("#wire-tool", "ribbon-17");
        await see("#wire-after", "plum wool");
        await shot("windows", "#evidence");
        for (let slip = 0; slip < 4; slip++) {
          const buttons = p.locator("#windows button");
          await hit(buttons.nth((slip + 1) % 4));
          assert.equal(await p.locator("#advance").isVisible(), false);
          await hit(buttons.nth(slip));
          assert.equal(await buttons.nth(slip).isDisabled(), true);
          if (slip < 3) await hit("#advance");
        }
        await see("#prizes", "Window seal");
        for (const [shelf, part, count] of [
          ["call", "fixed", 0],
          ["call", "order", 0],
          ["tag", "fixed", 1],
          ["tag", "order", 2],
        ]) {
          await p.selectOption("#shelf-bind", shelf);
          await p.selectOption("#part-bind", part);
          await hit("#bench-run");
          await see("#bench-result", count + " of 2 delivered");
          assert.equal(await p.locator("#bench-rows li").count(), 2);
        }
        await see("#prizes", "Maple thimble");
        await see("#signature", "ctx.context.shelf, compartment");
        await shot("toolmaker", "#loom");
        await hit('[data-stop="2"]');
        await see("#where", "Platform clock");
        const pressBeat = (k) => hit('[data-beat="' + k + '"]');
        assert.equal(await p.locator('[data-beat="m"]').isDisabled(), true);
        for (const k of "KMkm") await pressBeat(k);
        await see("#score", "1 of 2");
        await see("#bells li.missed", "sesame cotton");
        await shot("crossed", "#rush");
        await hit("#replay");
        await see("#score", "Station clock earned");
        await see("#score", "2 of 2");
        await shot("repaired", "#rush");
        for (const schedule of ["MKmk", "MKkm", "KMmk", "KkMm", "MmKk"]) {
          await hit("#reset-shift");
          await p.selectOption("#binding", "desk-board");
          for (const k of schedule) await pressBeat(k);
          await see(
            "#score",
            ["KkMm", "MmKk"].includes(schedule) ? "2 of 2" : "1 of 2",
          );
          await hit("#replay");
          await see("#score", "2 of 2");
        }
        assert.equal(await p.locator("#all-shifts tr").count(), 6);
        const inspect = p.locator("#inspect-choices");
        await hit(
          inspect.getByRole("button", { name: /Proposed compartment/ }),
        );
        await see("#inspect-result", "right compartment");
        for (const [i, shelf, material] of [
          [0, "ribbon-42", "sesame cotton"],
          [1, "ribbon-17", "plum wool"],
        ]) {
          await hit(
            inspect.getByRole("button", { name: /Shelf read locally/ }),
          );
          await see("#inspect-result", i === 0 ? "Michi’s tag" : "Koko’s tag");
          if (i === 0) await hit(p.locator("#sprite details summary"));
          await see("#pi-event", shelf);
          await see("#pi-wire", material);
          assert.doesNotMatch(
            await p.locator("#pi-wire").innerText(),
            /ribbon-/,
          );
          if (i === 0)
            await hit(inspect.getByRole("button", { name: /other arrival/ }));
        }
        await see("#prizes", "5 of 5");
        await shot("inspector", "#sprite");
        await p.reload();
        await see("#prizes", "5 of 5");
        await hit(
          p.getByRole("link", { name: "Back to my street", exact: true }),
        );
        await see("#door-name", "Tebukuro Mitten Station");
        await p.goto(base + "walk.html#at/tebukuro.html%23rush");
        await see("#door-name", "Tebukuro Last Train");
        await hit("#door-enter");
        await see(".learn-goal", "two agent runs overlap");
        assert.match(
          await p.locator(".brief-nav a").first().getAttribute("href"),
          /route-10/,
        );
        const z = await p.request.get(base + "examples/tebukuro-workshop.zip");
        assert.equal(z.status(), 200);
        assert.equal((await z.body()).readUInt16LE(), 0x4b50);
        await p.goto(base + "field-note-205.html");
        await p.locator("town-flow").waitFor();
        assert.deepEqual(errors, []);
        const video = p.video();
        await p.close();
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
            "26",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path.join(__dirname, "tebukuro.mp4"),
          ]);
        console.log(
          "PASS",
          width,
          "first bakery call, two town doors, two guests and instruction styles, four stamps, four tool signatures, six schedules and both bindings, two inspected wrong reads, five saved prizes, workshop, street and field letter.",
        );
      } finally {
        await ctx.close();
      }
    }
    const plain = await browser.newContext({ javaScriptEnabled: false }),
      p = await plain.newPage();
    await p.goto(base + "tebukuro.html");
    await p
      .locator("noscript p")
      .filter({ hasText: "Koko’s app supplies shelf" })
      .waitFor();
    await p.goto(base + "breakfast-order.html#who-chooses");
    await p.locator("#who-chooses summary").click();
    await p.locator("#who-chooses a").waitFor();
    await plain.close();
    const privateCtx = await browser.newContext();
    await privateCtx.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("unavailable");
        },
      }),
    );
    const v = await privateCtx.newPage();
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await v.route("**/tebukuro-clock.mjs", async (r) => {
      await gate;
      await r.continue();
    });
    await v.goto(base + "tebukuro.html", { waitUntil: "commit" });
    await v.locator('#platform[aria-busy="true"]').waitFor();
    assert.equal(await v.locator("#look").isDisabled(), true);
    assert.equal(await v.locator("#platform").getAttribute("tabindex"), "-1");
    release();
    await v.locator('#platform[aria-busy="false"]').waitFor();
    await v.locator("#platform").focus();
    await v.keyboard.press("ArrowRight");
    await v.locator("#where").filter({ hasText: "Stamp desk" }).waitFor();
    for (const [i, wool] of [
      [0, "plum wool"],
      [1, "sesame cotton"],
    ]) {
      await v.locator('[data-guest="' + i + '"]').click();
      await v.locator("#look").click();
      await v.locator('[data-mittens="' + wool + '"]').click();
    }
    await v.locator("#prizes").filter({ hasText: "Plum mittens" }).waitFor();
    await privateCtx.close();
    console.log(
      "PASS delayed module and first walk, no-script teaching examples and storage-free reward.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
