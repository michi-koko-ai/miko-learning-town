const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const url = new URL("kakehashi.html", base).href;
const proof = process.argv.includes("--live") ? null : __dirname;
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375, 320]) {
      const viewport = { width, height: 812 };
      const filming = proof && width === 1120;
      const context = await browser.newContext({
        viewport,
        reducedMotion: "reduce",
        ...(filming
          ? {
              recordVideo: {
                dir: fs.mkdtempSync(path.join(os.tmpdir(), "bridge-film-")),
                size: viewport,
              },
            }
          : {}),
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const q = (s) => page.locator(s);
      const see = async (s, t) => {
        await q(s).filter({ hasText: t }).waitFor();
      };
      const press = async (s) => {
        await q(s).press("Enter");
      };
      const shot = async (name) => {
        if (!proof || width === 320) return;
        await page.screenshot({
          path: path.join(proof, "kakehashi-" + width + "-" + name + ".jpg"),
          quality: 83,
        });
        if (filming) await page.waitForTimeout(1950);
      };
      if (filming) {
        await page.goto(base);
        await q("#breakfast-start").waitFor();
        await page.waitForTimeout(1700);
        await q("#breakfast-start").click();
        await page
          .getByRole("link", { name: "Take Koko’s first order" })
          .click();
        await page
          .getByRole("button", { name: "Ask the model about breakfast" })
          .click();
        await page.waitForTimeout(1700);
      }
      await page.goto(url);
      await page.locator(".hero img").evaluate((img) => img.decode());
      await shot("bridge");
      await press(".hero .go");
      for (const receiver of ["messages", "responses"]) {
        await q("#receiver").selectOption(receiver);
        const first = q("#calls button").first(),
          next = q("#calls button").last();
        const backwards = q("#results button").first(),
          last = q("#results button").last();
        await backwards.click();
        await see("#pair-note", "First pick");
        await first.click();
        await backwards.click();
        await see("#pair-note", "different tickets");
        await last.click();
        await see("#pair-note", "Koko goes to Gate 4");
        assert.equal(await first.isDisabled(), true);
        await next.click();
        await backwards.click();
        await see("#pair-note", "Hana goes to Gate 2");
        assert.match(
          await q("#wire").textContent(),
          receiver === "messages" ? /tool_use_id/ : /function_call_output/,
        );
      }
      await q("#pair").scrollIntoViewIfNeeded();
      await shot("pairs");
      await press("#handover");
      await see("#ledger-note", "Open the register first");
      await press("#fresh");
      await see("#registry", "2 passes");
      await see("#ledger-note", "second pass");
      await shot("duplicate");
      await press("#again");
      await press("#assume");
      await see("#registry", "recovered no receipt");
      await press("#again");
      await press("#inspect");
      await see("#registry", "already has pass #1");
      await press("#handover");
      await see("#ledger-note", "existing pass");
      await q("#shift").selectOption("unissued");
      await see("#placeholder", "No result provided");
      await press("#inspect");
      await see("#registry", "no pass");
      await press("#handover");
      await see("#ledger-note", "register is empty");
      await press("#same");
      await see("#registry", "1 pass in the register.");
      await q("#cap").selectOption("textOnly");
      await see("#attachment", "model does not support images");
      await press("#paw");
      await see("#stamp-note", "received no pixels");
      await press("#seek");
      await see("#stamp-note", "P17 carries a paw");
      await press("#paw");
      await see("#stamp-note", "register supports");
      await q("#cap").selectOption("vision");
      await q("#attachment img").evaluate((img) => img.decode());
      await press("#flower");
      await see("#stamp-note", "Look again");
      await press("#paw");
      await see("#seals", "6 of 6");
      await shot("seals");
      await page.reload();
      await see("#seals", "6 of 6");
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        true,
      );
      assert.deepEqual(errors, []);
      const movie = page.video();
      await context.close();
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
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(proof, "kakehashi.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "both adapters, wrong pairs, lost tool reply, duplicate prevention, evidence-based stamp recovery, six seals and reload.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
