const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const site = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
const source = fs.readFileSync(
    path.join(__dirname, "../dist/examples/kasane_notebook.py"),
    "utf8",
  ),
  { floors } = require("../dist/examples/kasane-floors.json");
(async () => {
  const { journey } = await import("../dist/kasane-engine.mjs");
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-kasane-"));
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1140, height: 820 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film
          ? { recordVideo: { dir: tmp, size: { width: 1140, height: 820 } } }
          : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(site) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const hit = (q) => (phone ? p.locator(q).tap() : p.locator(q).click()),
        see = (q, t) => p.locator(q).filter({ hasText: t }).first().waitFor();
      const act = (k, v) => hit("[data-" + k + '="' + v + '"]'),
        move = (v) => act("move", v),
        bind = (v) => act("bind", v),
        land = (i) => hit('#steps [data-travel="' + i + '"]');
      const snap = async (name, q, caption) => {
        await p
          .locator(q)
          .evaluate((n) => n.scrollIntoView({ block: "start" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "overflow at " + name,
        );
        await p.evaluate(async () => {
          await Promise.all([...document.images].map((img) => img.decode()));
          await Promise.all(
            [...document.querySelectorAll(".walker")].flatMap((n) =>
              n.getAnimations().map((a) => a.finished),
            ),
          );
        });
        if (!live)
          await p.screenshot({
            path: path.join(
              __dirname,
              "kasane-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
        if (film) {
          await p.evaluate((t) => {
            const b = document.createElement("aside");
            b.id = "film-caption";
            b.textContent = t;
            Object.assign(b.style, {
              position: "fixed",
              left: "6%",
              right: "6%",
              bottom: "12px",
              background: "#173b3df2",
              color: "#fff5dc",
              borderRadius: "10px",
              padding: "11px 16px",
              font: "650 18px/1.35 system-ui",
              textAlign: "center",
              zIndex: "99999",
              pointerEvents: "none",
            });
            document.body.append(b);
          }, caption);
          await p.waitForTimeout(2800);
          await p.locator("#film-caption").evaluate((n) => n.remove());
        }
      };
      await p.goto(site);
      await hit("#open-map");
      await p.locator("#street-search").fill("Kasane");
      await hit('[data-door="kasane.html#stair"]');
      await see("#door-name", "Kasane Echo Stair");
      await hit("#door-enter");
      await see("#arena", "Lantern moth");
      await snap(
        "shrine",
        "#stair",
        "Climb with Michi and Koko. Each lesson changes the notebook the agent will carry back downstairs.",
      );
      assert.ok(await p.locator('#steps [data-travel="1"]').isDisabled());
      await move("fan");
      await see("#signal", "stays alert");
      await move("notebook");
      await p.reload();
      await see("#arena", "1 / 2");
      await move("fan");
      await see("#arena", "Memory forge");
      await bind("shared");
      await see("#signal", "Silk lantern charm earned");
      await see("#arena", "Walk to Mossbell Bridge");
      if (phone) await land(1);
      else {
        await p.locator("#shrine-map").focus();
        await p.keyboard.press("ArrowRight");
      }
      await see("#arena", "Moss spirit");
      await move("notebook");
      await see("#signal", "stays alert");
      await move("fan");
      await move("notebook");
      await bind("shared");
      await see("#signal", "4 / 4 / 0");
      await land(0);
      await see("#arena", "4 / 4");
      await hit("#arena .ledger summary");
      await see("#arena .marks", "Nami");
      await land(2);
      await see("#arena", "Moon fox");
      await snap(
        "fox",
        "#shrine-map",
        "The moths and moss spirits share a custom. Foxes use the same marks differently.",
      );
      await move("fan");
      await move("bell");
      await move("bell");
      await bind("shared");
      await see("#arena", "Echo Gate");
      await act("return", "moth");
      await see("#arena .ledger", "0 / 4");
      await see("#signal", "still closed");
      await act("cell", "3-0");
      await see("#sample", "Backward transfer · -75 pp");
      await see("#sample", "Forward transfer · 0 pp");
      await snap(
        "forgotten",
        "#matrix",
        "The fox scores 4/4. Both earlier floors have fallen to zero. Read each note to find out why.",
      );
      await hit("#arena .rewind summary");
      await act("rewind", "2");
      await see("#arena", "Memory forge");
      await bind("layered");
      await act("return", "moth");
      await see("#arena .ledger", "4 / 4");
      await act("return", "moss");
      await p.reload();
      await see("#arena", "2 / 3 echoes");
      await land(2);
      await see("#signal", "Echo key earned");
      await see("#charms", "4 / 5");
      await act("cell", "1-1");
      assert.equal(await p.locator("#sample .marks li:not(.miss)").count(), 3);
      await act("cell", "3-0");
      await see("#sample", "Backward transfer · +25 pp");
      await see("#sample", "Moss +50 pp, fox -50 pp");
      await snap(
        "restored",
        "#arena",
        "Fix just the fox pages. All three wards reopen with the older shared moves intact.",
      );
      for (const id of ["moth", "moss", "fox"])
        await p.selectOption("#binding-" + id, "layered");
      await hit("#trial button");
      await see("#audit", "12 / 12");
      await p.selectOption("#route", "fox-moth-moss");
      await hit("#trial button");
      await see("#audit", "8 / 12");
      await see("#audit", "Previous run");
      await hit("#sweep");
      await see("#sweep-result", "Choose your prediction");
      await p.selectOption("#prediction", "perfect");
      await hit("#sweep");
      await see("#sweep-result", "Examine the route");
      await p.selectOption("#prediction", "varies");
      await hit("#sweep");
      await see("#sweep-result", "Route compass earned");
      await see("#charms", "5 / 5");
      assert.equal(await p.locator("#sweep-result tbody tr").count(), 6);
      await snap(
        "routes",
        "#sweep-result",
        "All six routes use the same binding policy and the same guards. Final scores range from eight to twelve.",
      );
      const downloading = p.waitForEvent("download");
      await hit("#download");
      const file = path.join(tmp, "kasane_notebook.py");
      await (await downloading).saveAs(file);
      const order = ["fox", "moth", "moss"],
        plan = ["layered", "layered", "layered"];
      assert.equal(
        fs.readFileSync(file, "utf8"),
        source
          .replace(
            "FLOORS = None",
            "FLOORS = json.loads(" +
              JSON.stringify(JSON.stringify(floors)) +
              ")",
          )
          .replace(
            "CHOICES = None",
            "CHOICES = " + JSON.stringify([order, plan]),
          ),
      );
      assert.deepEqual(
        JSON.parse(execFileSync("python3", [file])),
        journey(floors, order, plan),
      );
      await p.reload();
      await see("#charms", "5 / 5");
      await see("#arena", "Echo Gate is open");
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await hit('a[href="field-note-95.html"]');
      await see("main", "−75 points");
      await see("main", "+25 percentage points");
      await p.goto(new URL("school.html#unit/route-05", site).href);
      await p
        .locator('#unit-route-05 a[href="kasane.html#stair"]')
        .waitFor({ state: "attached" });
      await p.goto(new URL("kasane.html?study=route-07#stair", site).href);
      await p
        .locator('.brief-nav a[href="school.html#unit/route-07"]')
        .waitFor();
      await p.goto(new URL("echoden.html#den", site).href);
      await hit('a[href="kasane.html#stair"]');
      await see("#charms", "5 / 5");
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
          path.join(__dirname, "kasane.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "desktop keyboard") +
          " · town door, locked and walkable landings, seven demonstrations, saved turn, shared overwrite, all three guardian revisits, restored checkpoint, five charms, twelve-guard matrix, order prediction, actual SQLite download, field letter and curriculum links.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
