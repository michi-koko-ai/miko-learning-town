const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync, spawnSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const phone = width === 375,
        viewport = { width, height: phone ? 812 : 820 },
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "sensu-")),
        film = capture && !phone;
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir, size: viewport } } : {}),
      });
      try {
        const page = await ctx.newPage(),
          q = (s) => page.locator(s),
          errors = [],
          video = page.video();
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("response", (r) => {
          if (r.url().startsWith(base) && r.status() >= 400)
            errors.push(r.status() + " " + r.url());
        });
        async function act(s) {
          const b = q(s).and(q(":not(:disabled)"));
          await b.waitFor();
          if (phone) await b.tap();
          else await b.press("Enter");
        }
        const see = async (s, t) => {
          try {
            await q(s).filter({ hasText: t }).first().waitFor();
          } catch (e) {
            throw Error(page.url() + " | " + s + " | " + t + " | " + String(e));
          }
        };
        async function pick(id, value) {
          await q("#" + id).selectOption(value);
        }
        async function shot(name, id) {
          if (!capture) return;
          await q(id).evaluate((e) => e.scrollIntoView({ block: "start" }));
          assert(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          await page.screenshot({
            path: path.join(
              __dirname,
              "sensu-" + (phone ? "phone-" : "") + name + ".jpg",
            ),
            quality: 83,
          });
          if (film) await page.waitForTimeout(1300);
        }
        await page.goto(base);
        await act("#first-walk-start");
        await see("h1", "Koko’s first walk");
        await act('a[href="sensu.html#shop"]');
        await see("h1", "Sensu Fan Shop");
        assert(
          await q(".hero img").evaluate(async (img) => {
            await img.decode();
            return img.naturalWidth === 1200;
          }),
        );
        await shot("arrival", "#shop");
        await act('a[href="#counter"]');
        await act("#step");
        await see("#fan", "Amber?");
        await act("#step");
        await see("#fan", "Pear Gate");
        await act("#step");
        await see("#wire", "Ticket checked");
        await see("#bench-result", "no gate on its slip");
        await shot("missing", "#counter");
        await pick("begin-fold", "slip");
        await act("#step");
        await see("#bench-result", "lost its gate");
        await pick("begin-fold", "both");
        await act("#step");
        await see("#begin-prize", "Plum-blossom");
        await act("#new-guest");
        for (let n = 0; n < 3; n++) await act("#step");
        await see("#bench-result", "Reed Gate");
        await page.reload();
        await see("#wire", "Reed");
        await see("#begin-prize", "Plum-blossom");
        await act("#run");
        await see("#verdict", "missed order");
        await pick("rule-gate", "both");
        await pick("rule-bell", "both");
        await act("#run");
        await see("#verdict", "4 / 3");
        await pick("rule-bell", "asked");
        await act("#run");
        await see("#verdict", "Spirit befriended");
        await act("#descend");
        await see("#opponent", "Paper Bat");
        assert(await q('.stairs [data-floor="2"]').isDisabled());
        await act('.stairs [data-floor="0"]');
        await see("#opponent", "Lantern Mouse");
        await act('.stairs [data-floor="1"]');
        await see("#opponent", "Paper Bat");
        await act("#run");
        await see("#verdict", "ink ran dry");
        await pick("rule-gate", "fan");
        await pick("rule-bell", "fan");
        await act("#advanced-folds summary");
        await pick("rule-lookup", "paper");
        await act("#run");
        await see("#receipts", "Both tools must finish");
        await pick("rule-paint", "paper");
        await act("#run");
        await see("#verdict", "0 / 0");
        await act("#descend");
        await see("#opponent", "Twin-Tail");
        await pick("rule-gate", "asked");
        await pick("rule-bell", "asked");
        await pick("rule-seal", "preview");
        await act("#run");
        await see("#receipts", "wrong seal");
        await pick("rule-seal", "final");
        await act("#run");
        await see("#verdict", "3 / 3");
        await see("#spirit-prize", "Twin-tail festival fan");
        assert.equal(await q("#receipts article").count(), 4);
        await shot("dungeon", "#cellar");
        await shot("reward", "#verdict");
        for (const [s, name] of [
          ["#download-run", "sensu-shift.json"],
          ['a[href="examples/sensu-workshop.mjs"]', "sensu-workshop.mjs"],
        ]) {
          const event = page.waitForEvent("download");
          await act(s);
          await (await event).saveAs(path.join(dir, name));
        }
        assert.match(
          execFileSync(
            process.execPath,
            ["sensu-workshop.mjs", "sensu-shift.json"],
            { cwd: dir, encoding: "utf8" },
          ),
          /4 guests.*3 lines.*cleared/,
        );
        const report = JSON.parse(
          fs.readFileSync(path.join(dir, "sensu-shift.json")),
        );
        report.attempt.runs[0].answer = "Wrong gate";
        fs.writeFileSync(
          path.join(dir, "changed.json"),
          JSON.stringify(report),
        );
        assert.notEqual(
          spawnSync(process.execPath, ["sensu-workshop.mjs", "changed.json"], {
            cwd: dir,
          }).status,
          0,
        );
        await page.reload();
        await see("#opponent", "Twin-Tail");
        await see("#spirit-prize", "festival fan");
        await act("#replay");
        await see("#opponent", "Lantern Mouse");
        await see("#spirit-prize", "festival fan");
        const apiMarkers = {
          openai: "function_call_output",
          anthropic: "tool_result",
          google: "functionResponse",
        };
        await act("#lab-trace .twocol + details summary");
        for (const [provider, marker] of Object.entries(apiMarkers)) {
          await pick("provider", provider);
          for (const wiring of ["content", "details"])
            for (const f of ["00", "01", "10", "11"]) {
              await pick("wiring", wiring);
              await pick("flags", f);
              const packet = await q("#packet").innerText(),
                rich = await q("#rich").innerText();
              assert(rich.includes("PAW_WISTERIA"));
              assert.equal(
                packet.includes("GATE_PEAR"),
                wiring === "content" && f !== "11",
              );
              assert(
                packet.includes(
                  f === "11" ? "No next provider request" : marker,
                ),
              );
              assert(!packet.includes("PREVIEW_UMBER"));
            }
        }
        await pick("flags", "00");
        await pick("renderer", "fallback");
        await see("#partial", "PREVIEW_UMBER");
        await see("#final", "Ticket checked");
        await pick("wiring", "content");
        await see("#final", "GATE_PEAR");
        await pick("renderer", "custom");
        await see("#partial", "PAPER_SPIN");
        await see("#final", "PAW_WISTERIA");
        await act("#lab-trace details:last-child summary");
        for (const v of ["text", "structured", "meta"]) {
          await pick("mcp-field", v);
          assert((await q("#client").innerText()).includes("GATE_PEAR"));
          assert.equal(
            (await q("#host").innerText()).includes("GATE_PEAR"),
            v !== "meta",
          );
        }
        await act("#codex-drawer summary");
        await see("#drawer-note", "0.160.0");
        await pick("drawer", "stored");
        await see("#drawer-note", "retained");
        await pick("drawer", "wire");
        await see("#drawer-note", "present");
        await pick("flags", "11");
        await see("#drawer-note", "no next input");
        await shot("drawer", "#cabinet");
        await act('a[href="field-note-177.html"]');
        await see("h1", "other side of the fan");
        await q("town-flow").waitFor();
        await page.goto(base + "walk.html#at/sensu.html%23shop");
        await see("#door-name", "Sensu Fan Shop");
        await act("#door-enter");
        await see(".lesson-purpose", "painted on her fan");
        await see("#spirit-prize", "festival fan");
        await page
          .getByRole("link", { name: "Back to my street", exact: true })
          .click();
        await see("#door-name", "Sensu Fan Shop");
        await page.goto(base + "pocket-map.html");
        await act('#beginner li:has(a[href*="sensu.html"]) details summary');
        const link = page.getByRole("link", {
          name: /Compare Koko’s painted fan/,
        });
        await link.click();
        await see("h1", "Sensu Fan Shop");
        assert.equal(
          await q("a[data-study-return]").getAttribute("href"),
          "school.html#unit/route-02",
        );
        assert.deepEqual(errors, []);
        if (film) {
          await page.close();
          await ctx.close();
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
            "27",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path.join(__dirname, "sensu.mp4"),
          ]);
        }
        console.log(
          "PASS",
          width,
          "town to shop, failed and repaired folds, changed guest, 3 dungeon floors and failure receipts, retained trophy, genuine downloads and offline replay, 24 provider projections, 3 MCP placements, Codex schema, lesson, street and study returns.",
        );
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
