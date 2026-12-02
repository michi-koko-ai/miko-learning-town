const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const capture = !process.argv.includes("--live");
async function run(browser, phone) {
  const size = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const film = capture && !phone,
    temp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-parcel-desk-"));
  const ctx = await browser.newContext({
    viewport: size,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
    ...(film ? { recordVideo: { dir: temp, size } } : {}),
  });
  try {
    const page = await ctx.newPage(),
      movie = page.video(),
      errors = [];
    page.setDefaultTimeout(12000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.status() + " " + r.url());
    });
    const press = async (l) => {
      if (phone) await l.tap();
      else await l.press("Enter");
    };
    const role = async (r) => {
      const b = page.locator("button[data-part=" + r + "]");
      if ((await b.getAttribute("aria-expanded")) !== "true") await press(b);
    };
    const slip = (s) => page.locator('label[for="slip-' + s + '"]').click();
    const play = (id) => press(page.locator('[data-choice="' + id + '"]'));
    const see = (id, t) => page.locator(id).filter({ hasText: t }).waitFor();
    async function shot(name) {
      if (!capture) return;
      await page
        .locator("#parcel-desk")
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      await page.screenshot({
        path: path.join(
          __dirname,
          "parcel-desk-" + (phone ? "phone-" : "") + name + ".jpg",
        ),
        quality: 83,
      });
      if (film) await page.waitForTimeout(3200);
    }
    await page.goto(base);
    await see(".welcome-copy", "change the slip");
    await role("Model");
    await play("ask");
    await see("#desk-reply", "Look again");
    await play("follow");
    await see("#desk-marks", "1 of 4");
    await shot("model");
    await slip("blank");
    await play("follow");
    await see("#desk-reply", "no locker scan");
    await play("ask");
    await see("#desk-reply", "proposes");
    await slip("signed");
    await play("close");
    await see("#desk-marks", "1 of 4");
    await role("Harness");
    await play("K71");
    await see("#desk-reply", "Zero scanner reads");
    await play("K17");
    await see("#desk-reply", "One scanner read");
    await see("#desk-reply", "signed");
    await shot("harness");
    await role("Tool");
    await play("archive");
    await see("#desk-reply", "yesterday’s location");
    await play("today");
    await see("#desk-reply", "signed");
    await see("#desk-marks", "3 of 4");
    await role("Runtime");
    await play("ticket");
    await play("reopen");
    await see("#desk-reply", "no saved scan");
    await play("scan");
    await see("#desk-reply", "Packed K17");
    await page.reload();
    await role("Runtime");
    await slip("signed");
    await play("reopen");
    await see("#desk-reply", "Close Koko’s case");
    await see("#desk-marks", "4 of 4");
    await shot("handover");
    await press(page.locator("#desk-run"));
    await see("#desk-runlog", "Close Koko’s case");
    assert.equal(await page.locator("#desk-runlog li").count(), 5);
    await shot("team");
    await slip("ferry");
    assert.equal(await page.locator("#desk-runlog").isVisible(), false);
    await play("reopen");
    await see("#desk-reply", "no saved scan");
    for (const [s, answer] of [
      ["ferry", "Visit the scanned locker"],
      ["blank", "Ask the depot for a scan"],
    ]) {
      await slip(s);
      await press(page.locator("#desk-run"));
      await see("#desk-runlog", answer);
    }
    for (const [r, title] of [
      ["Model", "Token Teahouse"],
      ["Harness", "missing lunchbox"],
      ["Tool", "Potting Bench"],
      ["Runtime", "Taiyaki"],
    ]) {
      await role(r);
      const url = await page.locator("#desk-practice").getAttribute("href");
      const lab = await ctx.newPage();
      const res = await lab.goto(new URL(url, base).href);
      assert.ok(res.ok());
      assert.match(
        await lab.locator("h1").first().innerText(),
        new RegExp(title, "i"),
      );
      await lab.close();
    }
    await press(page.locator('#desk-finish a[href*="futaba.html"]'));
    await see("#door-name","Futaba Tea Table");
    await press(page.locator("#door-enter"));
    await see("#title","Tie two names");
    await page.evaluate(() => {
      localStorage.setItem("miko-agent-school-v1/graduated", "true");
      sessionStorage.setItem(
        "miko-street-v1",
        JSON.stringify({ door: "hoshipost.html#office" }),
      );
    });
    await page.goto(new URL("walk.html?lesson=parcel-desk", base).href);
    await see("#street-name", "Bakery Lane");
    await see("#desk-heading", "model");
    await see("#desk-marks", "4 of 4");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await page.goto(new URL("first-turn.html", base).href);
    await page.getByRole("link", {name: "Try the four jobs at Koko’s parcel desk"}).click();
    await see("#desk-heading","model");
    await page.goto(new URL("field-note-142.html", base).href);
    await see("main", "Four jobs for one parcel");
    await page.getByRole("link", { name: "Play the four jobs" }).click();
    await see("#desk-heading", "model");
    assert.deepEqual(errors, []);
    if (film) {
      await page.close();
      await movie.saveAs(path.join(temp, "desk-final.webm"));
      execFileSync("ffmpeg", [
        "-y",
        "-loglevel",
        "error",
        "-i",
        path.join(temp, "desk-final.webm"),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "parcel-desk.mp4"),
      ]);
    }
    console.log(
      "PASS " +
        size.width +
        " four roles from the town gate, three scans, blocked lookup, historical and current record, incomplete and recovered shift file, saved stamps, integrated five-step traces, four working labs and direct return by a graduate.",
    );
  } finally {
    await ctx.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
(async () => {
  const browser = await chromium.launch();
  try {
    await run(browser, false);
    await run(browser, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
