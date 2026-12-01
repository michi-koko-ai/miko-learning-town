const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const site = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
const source = fs.readFileSync(
    path.join(__dirname, "../dist/examples/hojicha_windows.py"),
    "utf8",
  ),
  record = require("../dist/examples/hojicha-traces.json");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !live && !phone,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-hojicha-"));
      const ctx = await browser.newContext({
        viewport: phone
          ? { width: 375, height: 812 }
          : { width: 1140, height: 820 },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: "reduce",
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
      const move = (a) => hit('[data-action="' + a + '"]'),
        choose = (s, v) => p.selectOption(s, v);
      const snap = async (name, selector, caption) => {
        await p
          .locator(selector)
          .evaluate((n) => n.scrollIntoView({ block: "start" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "overflow " + name,
        );
        if (!live)
          await p.screenshot({
            path: path.join(
              __dirname,
              "hojicha-" + (phone ? "phone-" : "") + name + ".png",
            ),
          });
        if (film) {
          await p.evaluate((t) => {
            const box = document.createElement("aside");
            box.id = "film-caption";
            box.textContent = t;
            Object.assign(box.style, {
              position: "fixed",
              left: "6%",
              right: "6%",
              bottom: "14px",
              background: "#263d38f2",
              color: "#fffaed",
              borderRadius: "9px",
              padding: "10px 16px",
              zIndex: "9999",
              font: "650 18px/1.4 system-ui",
              textAlign: "center",
              pointerEvents: "none",
            });
            document.body.append(box);
          }, caption);
          await p.waitForTimeout(3000);
          await p.locator("#film-caption").evaluate((n) => n.remove());
        }
      };
      await p.goto(site);
      await hit("#open-map");
      await p.locator("#street-search").fill("Hojicha");
      await hit('[data-door="hojicha.html#windows"]');
      await see("#door-name", "Hojicha Tea Exchange");
      await hit("#door-enter");
      await see("#slip-title", "Local function requested");
      await snap(
        "windows",
        "#windows",
        "A private tea order and a public gate notice arrive at the same café. Which window does the work?",
      );
      await move("observe");
      await see("#feedback", "Only the café");
      await move("cook");
      await see("#paper", "plum tea");
      await move("post");
      await see("#feedback", "particular request");
      await p.reload();
      await see("#slip-title", "return tag");
      await choose("#tag", "call_tin");
      await snap(
        "tag",
        ".room",
        "Michi has read plum tea locally. Return the observation with the call ID printed on the original request.",
      );
      await move("post");
      await move("serve");
      await see("#feedback", "Tin seal");
      await move("next");
      await move("cook");
      await see("#feedback", "already returned");
      await move("observe");
      await move("serve");
      await see("#feedback", "Gate seal");
      await move("next");
      await move("cook");
      await see("#feedback", "twice");
      await move("sdk");
      await see("#feedback", "functionResponse");
      await move("serve");
      await hit("#ledger summary");
      await see("#events", "1 local read");
      await see("#events", "auto_result");
      await see("#events", "SDK’s functionResponse");
      await snap(
        "callback",
        "#ledger",
        "One chat call let the Python SDK invoke the local function and send its result back.",
      );
      await move("next");
      await choose("#history", "bare");
      await move("resume");
      await see("#feedback", "declaration");
      await choose("#history", "all");
      await move("resume");
      await move("observe");
      await move("serve");
      await move("next");
      await see("#paper", "Pending festival search");
      await hit("#raw-slip summary");
      await see("#wire", "server_tool_use");
      await see("#wire", "toolu_duet");
      await hit("#raw-slip summary");
      await snap(
        "mixed",
        ".room",
        "Two calls share a turn. Only the private lookup needs an application result.",
      );
      await move("cook");
      await move("post:both");
      await see("#feedback", "invented");
      await choose("#tag", "srvtoolu_gate0");
      await move("post");
      await see("#feedback", "request");
      await choose("#tag", "toolu_duet");
      await move("post");
      await move("observe");
      await move("serve");
      await move("next");
      await choose("#history", "last");
      await move("resume");
      await see("#slip-copy", "pause 2");
      await p.reload();
      await see("#paper", "srvtoolu_gate1");
      await choose("#history", "last");
      await move("resume");
      await see("#feedback", "Page one is missing");
      await choose("#history", "all");
      await move("resume");
      await move("observe");
      await move("serve");
      await see("#charms", "6 / 7");
      await hit("#rules button");
      await see("#audit", "0 / 8");
      await choose("#rule-id", "exact");
      await choose("#rule-observed", "accept");
      await choose("#rule-mixed", "client");
      await hit("#rules button");
      await see("#audit", "7 / 8");
      await choose("#rule-history", "all");
      await hit("#rules button");
      await see("#audit", "8 / 8");
      await see("#audit", "Previous rulebook · 7");
      await see("#charms", "7 / 7");
      await snap(
        "rulebook",
        "#book",
        "Seven guests get served with the latest page. Keep the complete history and all eight finish.",
      );
      await hit("#audit summary");
      assert.equal(await p.locator("#audit li").count(), 8);
      await p.reload();
      await see("#charms", "7 / 7");
      await see("#tray-title", "Ticket closed");
      const dl = p.waitForEvent("download");
      await hit('a[download][href$=".py"]');
      const file = path.join(tmp, "hojicha_windows.py");
      await (await dl).saveAs(file);
      assert.equal(fs.readFileSync(file, "utf8"), source);
      const recorded = process.env.HOJICHA_PYTHON
        ? execFileSync(process.env.HOJICHA_PYTHON, [file])
        : execFileSync("uv", ["run", "--script", file]);
      assert.deepEqual(JSON.parse(recorded), record);
      await p
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await hit('a[href="field-note-94.html"]');
      await see(
        "main",
        "One application-level chat call produced two HTTP requests",
      );
      await see("main", "Keeping the complete history");
      await p.goto(new URL("school.html#unit/route-02", site).href);
      await p
        .locator('#unit-route-02 a[href="hojicha.html#windows"]')
        .waitFor({ state: "attached" });
      await p.goto(new URL("hojicha.html?study=route-04#windows", site).href);
      await p
        .locator('.brief-nav a[href="school.html#unit/route-04"]')
        .waitFor();
      await p.goto(new URL("wisteria.html#window", site).href);
      await hit('a[href="hojicha.html#windows"]');
      await see("#charms", "7 / 7");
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
          path.join(__dirname, "hojicha.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "desktop") +
          " · physical tea-house door, six orders, incorrect routes and return tags, twice-paused reload, seven seals, three night policies, eight traces and byte-checked download executed through all three SDKs. Wisteria link and both study routes passed.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
