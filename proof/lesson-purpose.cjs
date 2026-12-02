const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const path = require("node:path"),
  fs = require("node:fs");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const readCourse = (name) =>
  JSON.parse(
    fs.readFileSync(path.join(__dirname, "../src/school", name), "utf8"),
  );
const briefs = readCourse("briefs.json"),
  transfers = readCourse("transfers.json");
(async () => {
  const browser = await chromium.launch();
  try {
    const inventory = await browser.newPage();
    await inventory.goto(base + "walk.html");
    const lessons = await inventory.evaluate(() =>
      Object.entries(window.SchoolGuides.lessons),
    );
    assert.deepEqual(
      Object.fromEntries(lessons),
      briefs,
      "The served curriculum must match the room briefs in this checkout.",
    );
    await inventory.close();
    let completed = 0;
    async function read(lesson, ctx) {
      const [key, expected] = lesson,
        page = await ctx.newPage(),
        errors = [];
      page.setDefaultTimeout(12000);
      page.on("response", (res) => {
        if (res.url().startsWith(base) && res.status() >= 400)
          errors.push(res.status() + " " + res.url());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      try {
        const [file, anchor] = key.split("#");
        await page.goto(
          base + file + "?street=" + encodeURIComponent(key) + "#" + anchor,
        );
        const back = page.getByRole("link", {
          name: "Back to my street",
          exact: true,
        });
        await back.waitFor();
        assert.equal(
          await back.getAttribute("href"),
          "walk.html#at/" + encodeURIComponent(key),
        );
        if (file === "school.html")
          await page
            .locator("h1", { hasText: "Build your first AI agent" })
            .waitFor();
        else {
          const panel = page.locator(".lesson-purpose");
          await panel
            .locator(".learn-goal strong", { hasText: expected.goal })
            .waitFor();
          const text = await panel.innerText();
          for (const value of [
            expected.problem,
            expected.mechanism,
            expected.transfer || transfers[file].transfer,
          ])
            assert.ok(text.includes(value), key);
          await panel.locator("details summary").click();
          assert.ok(
            (await panel.locator("details").innerText()).includes(
              expected.example,
            ),
          );
          const wanted = await page.evaluate(
            (k) => "school.html#unit/" + window.SchoolGuides.units[k],
            key,
          );
          assert.equal(
            await panel.locator(".brief-nav a").first().getAttribute("href"),
            wanted,
          );
        }
        await page.waitForLoadState("networkidle");
        assert.deepEqual(errors, []);
      } catch (e) {
        throw Error(
          key +
            " | " +
            errors.join(", ") +
            " | " +
            String(e).split("\n").slice(0, 2).join(" "),
        );
      } finally {
        await page.close();
      }
    }
    async function pass(items, workers) {
      let i = 0;
      const retry = [];
      await Promise.all(
        Array.from({ length: workers }, async () => {
          const ctx = await browser.newContext();
          try {
            while (i < items.length) {
              const job = items[i++];
              try {
                await read(job, ctx);
                completed++;
                if (!(completed % 60)) console.log("verified", completed);
              } catch (e) {
                console.log("RETRY", e.message);
                retry.push(job);
              }
            }
          } finally {
            await ctx.close();
          }
        }),
      );
      return retry;
    }
    let pending = await pass(lessons, 3);
    for (let j = 0; pending.length && j < 3; j++)
      pending = await pass(pending, 1);
    assert.equal(pending.length, 0, pending.map((x) => x[0]).join(", "));
    console.log(
      "PASS",
      completed,
      "lesson destinations, study-unit links, examples and return tickets; each passed with zero first-party HTTP or browser errors in its successful visit.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
