const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os"),
  fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
const { chromium } = require("playwright");
const cases = require("../src/school/satchel.json");
(async () => {
  const b = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 };
      const filming = capture && width === 1120;
      const ctx = await b.newContext({
          viewport,
          reducedMotion: "reduce",
          ...(filming
            ? {
                recordVideo: {
                  dir: fs.mkdtempSync(path.join(os.tmpdir(), "miko-satchel-")),
                  size: viewport,
                },
              }
            : {}),
        }),
        p = await ctx.newPage();
      const shot = async (label) => {
        if (capture && width !== 320)
          await p.screenshot({
            path: path.join(
              __dirname,
              "satchel-" + width + "-" + label + ".jpg",
            ),
            quality: 82,
          });
        if (filming) await p.waitForTimeout(1850);
      };
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      await p.goto(base + "pocket-map.html");
      await p
        .getByRole("link", { name: "Open Koko’s study satchel" })
        .press("Enter");
      await p.locator(".hero img").evaluate((i) => i.decode());
      await shot("opening");
      await p.locator(".cta").click();
      let done = 0;
      for (const [i, unit] of cases.entries()) {
        assert.equal(await p.locator("#lesson").inputValue(), String(i));
        for (const [t, order] of unit.tickets.entries()) {
          assert.equal(
            await p
              .locator("[data-ticket='" + t + "']")
              .getAttribute("aria-pressed"),
            "true",
          );
          await p
            .locator("#moves button[data-choice='" + (1 - order.answer) + "']")
            .press("Enter");
          assert.equal(await p.locator("#support").isVisible(), false);
          await p
            .locator("#moves button[data-choice='" + order.answer + "']")
            .press("Enter");
          await p
            .locator(
              "#witnesses button[data-choice='" + (1 - order.answer) + "']",
            )
            .press("Enter");
          assert.match(await p.locator("#note").innerText(), /other order/);
          if (i === 0 && t === 1) {
            await p.locator("#support").scrollIntoViewIfNeeded();
            await shot("clue");
          }
          assert.equal(await p.locator("#explain").isVisible(), false);
          await p
            .locator("#witnesses button[data-choice='" + order.answer + "']")
            .press("Enter");
          assert.equal(await p.locator("#why").innerText(), order.why);
          if ((i === 0 && t === 1) || (i === 10 && t === 0)) {
            await p.locator("#explain").scrollIntoViewIfNeeded();
            await shot(i === 0 ? "pair" : "diagnosis");
          }
          assert.equal(
            await p.locator("#flow li").count(),
            order.flow.split(" → ").length,
          );
          done++;
          assert.match(
            await p.locator("#tally").innerText(),
            new RegExp("^" + done + " of 26"),
          );
          assert.equal(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            true,
          );
          await p.locator("#next").press("Enter");
        }
      }
      await p.reload();
      assert.match(
        await p.locator("#tally").innerText(),
        /26 of 26 orders · 13 of 13 paired seals/,
      );
      await p.getByText("Open my seal album", { exact: true }).click();
      assert.equal(await p.locator("#album [data-complete=true]").count(), 13);
      await p.locator("#album").scrollIntoViewIfNeeded();
      await shot("album");
      await p.getByRole("button", { name: /^Open unit 11\./ }).click();
      assert.equal(await p.locator("#lesson").inputValue(), "10");
      await p.locator("#lesson-links summary").click();
      assert.match(
        await p.locator("#reading").getAttribute("href"),
        /docs.vllm.ai/,
      );
      assert.equal(
        await p.locator("#unit").getAttribute("href"),
        "school.html#unit/route-11",
      );
      await p.getByRole("link", { name: "Play this unit’s town game" }).click();
      assert.match(p.url(), /tenbin.html\?study=route-11#kitchens/);
      await p.goto(base + "satchel.html#route-10");
      assert.equal(await p.locator("#lesson").inputValue(), "9");
      const started = await p.locator("#desk").boundingBox();
      assert.ok(started.y < 80);
      assert.deepEqual(errors, []);
      const movie = p.video();
      await ctx.close();
      if (filming)
        execFileSync("ffmpeg", [
          "-loglevel",
          "error",
          "-y",
          "-i",
          await movie.path(),
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "26",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "satchel.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "26 contrasting orders, wrong actions, wrong evidence, 26 explanations, 13 paired seals, layout and saved progress.",
      );
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
