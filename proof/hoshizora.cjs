const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const folder = fs.mkdtempSync(path.join(os.tmpdir(), "hoshi-")),
        film = capture && width === 1120;
      const ctx = await browser.newContext({
        viewport: { width, height: 812 },
        isMobile: width === 375,
        hasTouch: width === 375,
        reducedMotion: "reduce",
        ...(film
          ? { recordVideo: { dir: folder, size: { width, height: 812 } } }
          : {}),
      });
      const page = await ctx.newPage(),
        video = page.video(),
        errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const q = (s) => page.locator(s),
        act = (s) => (width === 1120 ? q(s).press("Enter") : q(s).tap());
      async function shot(name, anchor) {
        if (!capture) return;
        await q(anchor).evaluate((e) => e.scrollIntoView({ block: "start" }));
        await page.screenshot({
          path: path.join(
            __dirname,
            "hoshizora-" + name + "-" + width + ".jpg",
          ),
          quality: 82,
        });
        if (film) await page.waitForTimeout(900);
      }
      page.setDefaultTimeout(18000);
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.url() + " " + r.status());
      });
      await page.goto(base);
      await q("#learn-title")
        .filter({ hasText: "What is an AI agent" })
        .waitFor();
      await act("#first-walk-start");
      await act('a[href="hoshizora.html#depot"]');
      await q("#rail-controls:enabled").waitFor();
      assert(
        (await q("main").innerText()).includes(
          "Learn mixed-initiative control",
        ),
      );
      await q('a[href="#cabinet"]').click();
      await shot("station", "#cabinet");
      await act("#propose");
      assert.match(await q("#proposal").innerText(), /Shared bridge/);
      await act("#dispatch");
      assert.match(await q("#reply").innerText(), /Manual control/);
      await act("#delegate");
      await act("#dispatch");
      assert.match(await q("#position").innerText(), /Shared bridge/);
      async function segment() {
        await act("#propose");
        await act("#dispatch");
        if (film) await page.waitForTimeout(270);
      }
      for (let i = 0; i < 3; i++) await segment();
      await act("#ring");
      assert.match(await q("#book").innerText(), /1 \/ 3/);
      await act("#next");
      await act("#delegate");
      await segment();
      await segment();
      await act("#propose");
      assert.match(await q("#reply").innerText(), /routes diverge/);
      assert(await q("#dispatch").isDisabled());
      await shot("fork", "#cabinet");
      await act("#guess");
      assert.match(await q("#proposal").innerText(), /Moon curve/);
      await act("#ask");
      await act("#dispatch");
      assert.match(await q("#reply").innerText(), /held the old ticket/);
      await segment();
      await segment();
      await act("#ring");
      assert.match(await q("#book").innerText(), /2 \/ 3/);
      await act("#next");
      await act("#delegate");
      for (let i = 0; i < 3; i++) await segment();
      await act("#propose");
      assert.match(await q("#note").innerText(), /revision 2/);
      assert.match(await q("#proposal").innerText(), /ticket 1/);
      await q("#echo-monster").evaluate((i) => i.decode());
      assert(await q("#echo-monster").isVisible());
      await shot("echo", "#cabinet");
      await act("#dispatch");
      assert.match(await q("#reply").innerText(), /held the old ticket/);
      await act("#take");
      for (const id of ["fork", "lower", "bloom"])
        await act('[data-stop="' + id + '"]');
      await act("#ring");
      assert.match(await q("#book").innerText(), /3 \/ 3/);
      const pending = page.waitForEvent("download");
      await act("#save");
      await (await pending).saveAs(path.join(folder, "rides.json"));
      const tickets = JSON.parse(
        fs.readFileSync(path.join(folder, "rides.json")),
      );
      assert.equal(tickets.rides.length, 3);
      await page.reload();
      assert.match(await q("#book").innerText(), /3 \/ 3/);
      await act("#route-lab summary");
      for (const goal of ["bloom", "moon"])
        for (const clue of ["heard", "silent"]) {
          await q("#trial-goal").selectOption(goal);
          await q("#trial-clue").selectOption(clue);
          const table = await q("#trial-rows tr").allTextContents();
          assert.equal(table.length, 3);
          const stats = await q("#trial-rows tr").evaluateAll((rs) =>
            rs.map((tr) =>
              [...tr.cells].slice(1).map((td) => Number(td.textContent)),
            ),
          );
          const correction = goal === "bloom" && clue === "silent";
          assert.deepEqual(stats, [
            [4, 1, 0],
            [4, clue === "silent" ? 1 : 0, 0],
            [correction ? 8 : 4, correction ? 1 : 0, correction ? 1 : 0],
          ]);
          for (const rule of ["first", "fork", "moon"]) {
            await q("#trial-rule").selectOption(rule);
            assert.match(
              await q("#trial-log").innerText(),
              /One delivery receipt/,
            );
          }
        }
      await q("#trial-goal").selectOption("bloom");
      await shot("comparison", "#route-lab");
      await q("#paper-controls:enabled").waitFor();
      async function command(cmd) {
        await act('[data-paper="' + cmd + '"]');
      }
      async function actions(list) {
        for (const cmd of list) await command(cmd);
      }
      await actions(["send", "early"]);
      assert.match(await q("#paper-status").innerText(), /Read the meeting/);
      await actions(["read", "early", "approve"]);
      assert.match(await q("#paper-status").innerText(), /Both times fit/);
      await actions(["ask", "approve"]);
      assert.match(await q("#paper-status").innerText(), /seal open/);
      await actions(["late", "approve", "send", "send"]);
      assert.match(await q("#paper-status").innerText(), /Already filed/);
      assert.match(await q("#paper-stamps").innerText(), /1 \/ 3/);
      await act("#paper-next");
      await actions(["read", "early", "approve", "send"]);
      assert.match(
        await q("#paper-status").innerText(),
        /Version check failed/,
      );
      await shot("invitation", "#paper-desk");
      await actions(["read", "early", "approve", "send"]);
      assert.match(await q("#paper-status").innerText(), /Rain Pavilion/);
      await act("#paper-next");
      await actions(["read", "late", "approve", "hand"]);
      assert.match(await q("#paper-status").innerText(), /Michi still holds/);
      await command("send");
      assert.match(await q("#paper-status").innerText(), /Koko took/);
      await command("hand");
      assert.match(await q("#paper-status").innerText(), /Koko updated/);
      assert.match(await q("#paper-stamps").innerText(), /3 \/ 3/);
      const download = async (sel, name) => {
        const pending = page.waitForEvent("download");
        await act(sel);
        await (await pending).saveAs(path.join(folder, name));
      };
      await download("#paper-export", "paper.json");
      await download('a[href="examples/hoshizora-workshop.zip"]', "kit.zip");
      execFileSync("unzip", [
        "-oq",
        path.join(folder, "kit.zip"),
        "-d",
        folder,
      ]);
      const native = (args, opts = {}) =>
        execFileSync("node", args, { cwd: folder, ...opts });
      native(["check-track.mjs"]);
      native(["check-books.mjs", "rides.json", "paper.json"]);
      assert.equal(
        JSON.parse(native(["check-books.mjs", "trials"])).length,
        12,
      );
      const paper = JSON.parse(
        fs.readFileSync(path.join(folder, "paper.json")),
      );
      paper.invitations[0].commands = ["send"];
      fs.writeFileSync(path.join(folder, "bad.json"), JSON.stringify(paper));
      assert.throws(() =>
        native(["check-books.mjs", "rides.json", "bad.json"], {
          stdio: "pipe",
        }),
      );
      await act("#signal-box summary");
      const data = JSON.parse(
        fs.readFileSync(path.join(folder, "signal-runs.json")),
      );
      if (width === 1120) {
        const rerun = execFileSync(process.env.HOSHI_PYTHON || "python3", [
          path.join(folder, "signal_box.py"),
        ]);
        assert.deepEqual(JSON.parse(rerun), data);
      }
      for (const r of data) {
        await q("#event").selectOption(r.case);
        await q("#policy").selectOption(r.policy);
        assert(
          (await q("#signal-result").innerText()).includes(r.result.status),
        );
      }
      await shot("signal", "#signal-box");
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem("miko-hoshizora-complete-v1"),
        ),
        "true",
      );
      await page.evaluate(() =>
        localStorage.setItem(
          "miko-hoshizora-tickets-v1",
          JSON.stringify([{ id: "echo", commands: ["ring"] }]),
        ),
      );
      await page.reload();
      assert.match(await q("#book").innerText(), /0 \/ 3/);
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem("miko-hoshizora-complete-v1"),
        ),
        null,
      );
      await page.goto(base + "walk.html#at/hoshizora.html%23depot");
      await q("#door-name")
        .filter({ hasText: "Hoshizora Lantern Railway" })
        .waitFor();
      await act("#door-enter");
      await q(".lesson-purpose")
        .filter({ hasText: "Choose when to suggest" })
        .waitFor();
      await page
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await q("#door-name")
        .filter({ hasText: "Hoshizora Lantern Railway" })
        .waitFor();
      await page.goto(base + "pocket-map.html");
      const assignment = page.getByRole("link", {
        name: "Hand the lever back and protect an approved invitation",
        includeHidden: true,
      });
      await assignment.locator("xpath=ancestor::details[1]/summary").click();
      await assignment.click();
      assert(page.url().includes("study=route-04"));
      await act('a[href="field-note-189.html"]');
      await q("town-flow").waitFor();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.deepEqual(errors, []);
      await ctx.close();
      if (film)
        execFileSync("ffmpeg", [
          "-v",
          "error",
          "-y",
          "-i",
          await video.path(),
          "-c:v",
          "libx264",
          "-crf",
          "27",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "hoshizora.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "three rail journeys, real driver handoffs, old proposal, direct track moves, evidence export, altered save, 12 route trials, three paper invitation shifts, native workshop, ten repeatable LangGraph runs, curriculum and street returns.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
