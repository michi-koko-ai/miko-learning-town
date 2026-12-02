const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os"),
  { execFileSync, spawnSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/";
const capture = !process.argv.includes("--live");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1120, 375]) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "katanuki-")),
        film = capture && width === 1120;
      const ctx = await browser.newContext({
          viewport: { width, height: 812 },
          isMobile: width === 375,
          hasTouch: width === 375,
          reducedMotion: "reduce",
          ...(film
            ? { recordVideo: { dir, size: { width, height: 812 } } }
            : {}),
        }),
        page = await ctx.newPage(),
        q = (s) => page.locator(s),
        errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const video = page.video(),
        seen = (selector, text) =>
          q(selector).filter({ hasText: text }).first().waitFor();
      page.setDefaultTimeout(16000);
      page.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      await page.goto(base);
      await seen("#learn-title", "What is an AI agent");
      await q("#first-walk-start").click();
      await q('a[href="katanuki.html#counter"]').click();
      await seen(".hero", "Two cats want the last sugar cat");
      await seen(".hero", "You’ll learn linearizability");
      await q("#cases:enabled").waitFor();
      await q(".hero img").evaluate((i) => i.decode());
      const act = (s) => (width === 375 ? q(s).tap() : q(s).press("Enter")),
        g = (k) => act('[data-guest="' + k + '"]');
      if (capture)
        await page.screenshot({
          path: path.join(__dirname, "katanuki-arrival-" + width + ".jpg"),
          quality: 82,
        });
      if (film) await page.waitForTimeout(1400);
      await act('.hero a[href="#play"]');
      if (film) await page.waitForTimeout(600);
      await g("Clerk");
      assert.match(await q("#why").innerText(), /finished at 2/);
      if (film) await page.waitForTimeout(900);
      await g("Koko");
      await g("Clerk");
      await act("#approve");
      await act("#next");
      await g("Michi");
      assert.match(await q("#why").innerText(), /would return “1”/);
      await g("Koko");
      await g("Michi");
      await act("#approve");
      await act("#next");
      await g("Michi");
      await g("Koko");
      assert.match(await q("#why").innerText(), /empty/);
      await act("#undo");
      await g("Koko");
      await act("#search");
      assert.equal(await q("#branches li").count(), 2);
      await act("#reject");
      await act("#next");
      for (const guest of ["Michi", "Baker", "Koko", "Clerk"]) await g(guest);
      await act("#approve");
      await act("#next");
      await g("Clerk");
      await act("#search");
      await act("#reject");
      await act("#next");
      for (const guest of ["Michi", "Baker", "Koko"]) await g(guest);
      await act("#approve");
      await act("#next");
      for (const id of ["future", "conflict"]) {
        assert.equal(await q("#cases").inputValue(), id);
        await g(id === "future" ? "Baker" : "Michi");
        await act("#search");
        await act("#reject");
        if (id === "future") await act("#next");
      }
      await act("#workshop>summary");
      const native = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/katanuki/agents.json"),
        ),
      );
      for (const mode of ["serial", "overlap"])
        for (const policy of ["split", "guarded"]) {
          await q("#tool").selectOption(policy);
          await q("#timing").selectOption(mode);
          const row = native.find((r) => r.id === policy + "-" + mode);
          assert(
            (await q("#native").innerText()).includes(
              row.expected ? "Ok" : "Illegal",
            ),
          );
          await act("#try-native");
          if (row.expected) {
            const claim = row.ops
              .filter((o) => o.kind === "claim")
              .sort(
                (a, b) => Number(b.out === "bag") - Number(a.out === "bag"),
              );
            for (const op of claim) await g(op.id);
            await g("Clerk");
            await act("#approve");
          } else {
            await g("Michi");
            await g("Koko");
            await act("#search");
            await act("#reject");
          }
        }
      assert.match(await q("#stars").innerText(), /12 \/ 12/);
      await q("#play").evaluate((e) => e.scrollIntoView());
      if (capture)
        await page.screenshot({
          path: path.join(__dirname, "katanuki-rail-" + width + ".jpg"),
          quality: 82,
        });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      for (const policy of ["split", "guarded"]) {
        await q("#window-rule").selectOption(policy);
        const serve = (guest) => act('[data-window="' + guest + '"]');
        for (const guest of ["Michi", "Koko", "Koko", "Michi"]) {
          await serve(guest);
          if (film) await page.waitForTimeout(480);
        }
        assert.match(
          await q("#window-result").innerText(),
          policy === "split" ? /2 bags/ : /1 bag/,
        );
        assert.equal(await q("#window-log li").count(), 4);
        if (policy === "split") {
          await q("#windows").evaluate((e) => e.scrollIntoView());
          if (capture)
            await page.screenshot({
              path: path.join(__dirname, "katanuki-windows-" + width + ".jpg"),
              quality: 82,
            });
        }
        await act("#window-rail");
        assert.equal(await q("#level").innerText(), "Your own tool history");
        await g("Koko");
        await g("Michi");
        if (policy === "split") {
          await act("#search");
          assert.match(
            await q("#branches").innerText(),
            /would return “empty”/,
          );
          await act("#reject");
        } else await act("#approve");
        assert.match(await q("#why").innerText(), /Sealed/);
        await q("#cases").selectOption("single");
        await q("#cases").selectOption("windows");
        assert.equal(await q("#title").innerText(), "Your two-window shift");
      }
      if (film) await page.waitForTimeout(1000);
      const waitBook = page.waitForEvent("download");
      await act("#save-book");
      const book = JSON.parse(fs.readFileSync(await (await waitBook).path()));
      assert.equal(book.records.length, 12);
      assert.equal(book.records.filter((s) => s.failedBranches).length, 5);
      assert.deepEqual(book.records.find((s) => s.id === "slow").order, [
        "Koko",
        "Michi",
      ]);
      await page.reload();
      assert.match(await q("#stars").innerText(), /12 \/ 12/);
      assert(await q("#reward").isVisible());
      const rider = (name) => act('[data-rider="' + name + '"]');
      assert(await q('[data-floor="1"]').isDisabled());
      const searchAndFile = async () => {
        await act("#ferry-search");
        await act("#ferry-file");
      };
      const fit = async (order) => {
        for (const name of order) await rider(name);
        await act("#ferry-file");
      };
      await q("#ferry .ferry-intro img").evaluate((i) => i.decode());
      if (capture) {
        await q("#ferry").evaluate((e) => e.scrollIntoView());
        await page.screenshot({
          path: path.join(__dirname, "katanuki-ferry-" + width + ".jpg"),
          quality: 82,
        });
      }
      if (film) await page.waitForTimeout(1300);
      await rider("Michi");
      await rider("Koko");
      await seen("#ferry-message", "waitlist");
      await searchAndFile();
      await q("#ferry-value").selectOption("empty");
      await fit(["Michi", "Koko"]);
      await act('[data-conclusion="both"]');
      await seen("#ferry-report", "Compare");
      if (film) await page.waitForTimeout(800);
      await act('[data-conclusion="missing"]');
      await seen("#ferry-report", "Ask Koko");
      if (film) await page.waitForTimeout(1100);
      await act("#ferry-next");
      await q("#ferry-value").selectOption("0");
      await fit(["Koko", "Clerk"]);
      await q("#ferry-value").selectOption("1");
      await fit(["Clerk", "Koko"]);
      await act('[data-conclusion="both"]');
      await act("#ferry-next");
      await rider("Crew");
      await seen("#ferry-message", "finished");
      await searchAndFile();
      await q("#ferry-value").selectOption("1");
      await searchAndFile();
      await act('[data-conclusion="neither"]');
      await seen("#ferry-stamps", "3 / 3");
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem("miko-katanuki-complete-v1"),
        ),
        "true",
      );
      if (capture) {
        await q("#ferry-prize").evaluate((e) =>
          e.scrollIntoView({ block: "center" }),
        );
        await page.screenshot({
          path: path.join(__dirname, "katanuki-pass-" + width + ".jpg"),
          quality: 82,
        });
      }
      if (film) await page.waitForTimeout(1100);
      async function download(s, name) {
        const [d] = await Promise.all([page.waitForEvent("download"), act(s)]);
        await d.saveAs(path.join(dir, name));
      }
      await download("#ferry-book", "ferry.json");
      await act("#workshop>summary");
      await download(
        'a[href="examples/katanuki-workshop.zip"]',
        "workshop.zip",
      );
      fs.writeFileSync(path.join(dir, "candy.json"), JSON.stringify(book));
      const members = execFileSync("unzip", ["-Z1", "workshop.zip"], {
        cwd: dir,
        encoding: "utf8",
      })
        .trim()
        .split("\n");
      assert.deepEqual(members, [
        "README.md",
        "agents.json",
        "check-book.mjs",
        "ferry-history.mjs",
        "go.mod",
        "go.sum",
        "history.mjs",
        "main.go",
        "pi-counter.mjs",
        "puzzles.json",
        "verdicts.json",
      ]);
      execFileSync("unzip", ["-oq", "workshop.zip"], { cwd: dir });
      for (const member of members) {
        const response = await page.request.get(
          new URL("examples/katanuki/" + member, base).href,
        );
        assert(response.ok(), member);
        assert(
          (await response.body()).equals(
            fs.readFileSync(path.join(dir, member)),
          ),
          member,
        );
      }
      const run = (exe, args) =>
        execFileSync(exe, args, { cwd: dir, encoding: "utf8" });
      assert.match(
        run(process.execPath, ["check-book.mjs", "candy.json"]),
        /twelve recorded/,
      );
      assert.match(
        run(process.execPath, ["check-book.mjs", "ferry.json"]),
        /three ferry/,
      );
      const tampered = JSON.parse(
        fs.readFileSync(path.join(dir, "ferry.json")),
      );
      tampered.crossings[0].findings.bag = { order: ["Michi", "Koko"] };
      fs.writeFileSync(
        path.join(dir, "altered.json"),
        JSON.stringify(tampered),
      );
      assert.notEqual(
        spawnSync(process.execPath, ["check-book.mjs", "altered.json"], {
          cwd: dir,
        }).status,
        0,
      );
      if (width === 1120) {
        const pkg =
          process.env.PI_PACKAGE_ROOT ||
          path.dirname(path.dirname(process.env.PI_AGENT_ENTRY));
        assert.deepEqual(
          JSON.parse(run(process.execPath, ["pi-counter.mjs", pkg])),
          native,
        );
        assert.deepEqual(
          JSON.parse(run("go", ["run", ".", "puzzles.json", "agents.json"])),
          JSON.parse(fs.readFileSync(path.join(dir, "verdicts.json"))),
        );
        fs.writeFileSync(
          path.join(dir, "ferry-variants.json"),
          run(process.execPath, ["check-book.mjs", "--ferry-histories"]),
        );
        assert.deepEqual(
          JSON.parse(run("go", ["run", ".", "ferry-variants.json"])).map(
            (v) => v.result,
          ),
          ["Illegal", "Ok", "Ok", "Ok", "Illegal", "Illegal"],
        );
      }
      await page.reload();
      await seen("#ferry-stamps", "3 / 3");
      assert(await q("#ferry-prize").isVisible());
      await page.evaluate(() =>
        localStorage.setItem(
          "miko-katanuki-receipts-v1",
          JSON.stringify([
            { id: "slow", order: ["Michi", "Koko"] },
            { id: "single", impossible: true },
            { id: "double", impossible: true },
            null,
          ]),
        ),
      );
      await page.reload();
      assert.match(await q("#stars").innerText(), /1 \/ 12/);
      assert.equal(await q("#reward").isVisible(), false);
      await act("#window-again");
      assert.equal(await q("#window-rail").isEnabled(), false);
      assert.match(await q("#window-stock").innerText(), /1 sugar cat/);
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem("miko-katanuki-complete-v1"),
        ),
        null,
      );
      await page.goto(base + "walk.html#at/katanuki.html%23counter");
      await seen("#door-name", "Katanuki Candy Counter");
      await act("#door-enter");
      await seen(".lesson-purpose", "Two helpers say");
      await page
        .getByRole("link", { name: "Back to my street", exact: true })
        .click();
      await seen("#door-name", "Katanuki Candy Counter");
      await page.goto(base + "pocket-map.html");
      const link = page.getByRole("link", {
        name: "Investigate the last ferry seat at Katanuki Candy Counter",
        includeHidden: true,
      });
      await link.locator("xpath=ancestor::details[1]/summary").click();
      await link.click();
      assert(page.url().includes("study=route-10"));
      await act('a[href="field-note-187.html"]');
      await seen("h1", "Two bags for one sugar cat");
      await q("town-flow").waitFor();
      assert.deepEqual(errors, []);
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
          "27",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "katanuki.mp4"),
        ]);
      console.log(
        "PASS",
        width,
        "all eight teaching histories, four measured Pi histories, rejected wrong clocks/replies, branching search, player-operated windows, three ferry landings, six readings, forged pass rejection, workshop replay, town door and curriculum return.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
