const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync, spawnSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8329/",
  capture = !process.argv.includes("--live");
const python = process.env.TSUBAKI_PYTHON || "python3";
async function run(browser, phone) {
  const viewport = phone
    ? { width: 375, height: 812 }
    : { width: 1120, height: 820 };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsubaki-sign-house-"));
  const ctx = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: phone ? "reduce" : "no-preference",
    ...(!phone && capture ? { recordVideo: { dir, size: viewport } } : {}),
  });
  try {
    const p = await ctx.newPage(),
      video = p.video(),
      errors = [];
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        errors.push(r.url() + " " + r.status());
    });
    const q = (s) => p.locator(s),
      go = (url) => p.goto(new URL(url, base).href),
      see = (sel, txt) => q(sel).filter({ hasText: txt }).first().waitFor();
    const click = async (b) => {
      if (phone) await b.tap();
      else await b.press("Enter");
    };
    const shot = async (name, region) => {
      await q(region).scrollIntoViewIfNeeded();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      if (capture)
        await p.screenshot({
          path: path.join(
            __dirname,
            "tsubaki-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 85,
        });
      if (video) await p.waitForTimeout(1600);
    };
    const dl = async (locator) => {
      const event = p.waitForEvent("download");
      await click(locator);
      const receipt = await event,
        file = path.join(dir, receipt.suggestedFilename());
      await receipt.saveAs(file);
      return file;
    };
    const hit = click;
    await go("");
    await see("#street-name", "Bakery Lane");
    await see("#learn-title", "What is an AI agent");
    await click(q("#breakfast-start"));
    await q('a[href="#parts"]').waitFor();
    await click(q('a[href="#parts"]'));
    const details = q("details").filter({ has: q('a[href*="at/tsubaki"]') });
    await click(details.locator("summary"));
    await click(details.locator('a[href*="at/tsubaki"]'));
    await see("#door-enter", "Enter");
    await click(q("#door-enter"));
    await see("h1", "Tsubaki Sign House");
    await see(".lesson-purpose", "Michi read a two-guest list");
    await q("#methods button").first().waitFor();
    await shot("arrival", "h1");
    const sourceFile = async (name) => {
      const anchor = q('a[download][href="examples/' + name + '"]');
      await anchor.waitFor({ state: "visible" });
      const file = await dl(anchor);
      assert(
        fs
          .readFileSync(file)
          .equals(
            fs.readFileSync(path.join(__dirname, "../dist/examples", name)),
          ),
        name + " download must match release bytes",
      );
      return file;
    };
    const workshop = await sourceFile("tsubaki-sign-house.py");
    const baseline = JSON.parse(execFileSync(python, [workshop]));
    assert.deepEqual(JSON.parse(await q("#native").textContent()), baseline);
    const tasks = ["queue", "fee", "farewell"];
    assert(await q("#tabs button").nth(1).isDisabled());
    for (const [floor, task] of tasks.entries()) {
      await hit(q("#tabs button").nth(floor));
      for (const visitor of ["quiet", "arrival", "ribbon"]) {
        await q("#visitor").selectOption(visitor);
        for (const [i, c] of baseline
          .filter((c) => c.task === task && c.visitor === visitor)
          .entries()) {
          await hit(q("#methods button").nth(i));
          await hit(q("#stamp"));
          await q("#message").filter({ hasText: "Predict what" }).waitFor();
          const outcome =
            c.attempt.status !== 200
              ? "stop"
              : c.delivered
                ? "deliver"
                : "other";
          await q("#prediction").selectOption(outcome);
          await hit(q("#stamp"));
          await q("#wire")
            .filter({ hasText: "PATCH → " + c.attempt.status })
            .waitFor();
          await q("#message")
            .filter({ hasText: "read the stamp correctly" })
            .waitFor();
          assert.deepEqual(
            await q("#wall .tiles span").allTextContents(),
            c.final.board.guests,
          );
          await q("#sign-ink")
            .filter({
              hasText:
                task === "fee" ? "Fee ·" : c.final.board.guests.join(" · "),
            })
            .waitFor();
          assert(
            (await q("#cmd").textContent()).includes(
              [task, visitor, c.method].join(" "),
            ),
          );
          if (
            task === "farewell" &&
            visitor === "arrival" &&
            c.method === "guard"
          ) {
            await q("#why").filter({ hasText: "discarded" }).waitFor();
            await q("#wire").scrollIntoViewIfNeeded();
            await shot("refused", "#why");
          }
          if (task === "fee" && visitor === "quiet" && c.method === "unknown") {
            await p.reload();
            await see("#case", "unknown price");
            await see("#wire", "PATCH → 200");
          }
          await hit(q("#retry"));
        }
      }
    }
    await p.reload();
    await q("#earned").filter({ hasText: "3 / 3" }).waitFor();
    await hit(q("#battle-ticket"));
    await see("#race-title", "Escort Yuzu");
    assert(await q("#battle-stamp").isDisabled());
    const walkTo = async (idx) => {
      const tile = q("#battle-lane button").nth(idx);
      if (phone) await tile.tap();
      else {
        await q("#battle-lane button").first().focus();
        for (let i = 0; i < idx; i++) await p.keyboard.press("ArrowRight");
      }
    };
    const stamp = () => hit(q("#battle-stamp"));
    for (const [shift, guard, first, who] of [
      ["arrival", "name", 409, "delivered"],
      ["arrival", "bare", 200, "wrong-guest"],
      ["ribbon", "seal", 412, "delivered"],
      ["quiet", "name", 200, "delivered"],
    ]) {
      await q("#battle-weather").selectOption(shift);
      await hit(q("#battle-read"));
      await walkTo(1);
      await q("#battle-guard").selectOption(guard);
      await stamp();
      await see("#battle-log", "→ " + first);
      if (first !== 200) {
        await p.reload();
        await see("#battle-log", "→ " + first);
        assert.equal(await q("#battle-guard").inputValue(), guard);
        await see("#battle-ribbon", shift === "arrival" ? "white" : "red");
        await shot("gate", "#battle-msg");
        await hit(q("#battle-read"));
        await walkTo(shift === "arrival" ? 2 : 1);
        await q("#battle-guard").selectOption(guard);
        await stamp();
      }
      await see(
        "#battle-msg",
        who === "delivered" ? "Camellia bell" : "Yuzu is still waiting",
      );
      const file = await dl(q("#battle-download"));
      const result = JSON.parse(
        execFileSync(python, [workshop, "--journal", file]),
      );
      assert.equal(result.outcome, who);
      const data = JSON.parse(fs.readFileSync(file));
      data.events.at(-1).status = 503;
      const changed = path.join(dir, "changed.json");
      fs.writeFileSync(changed, JSON.stringify(data));
      assert.notEqual(
        spawnSync(python, [workshop, "--journal", changed]).status,
        0,
      );
      await hit(q("#battle-restart"));
    }
    assert.equal(await q("#tabs button:disabled").count(), 0);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await hit(q("#loft-ticket"));
    await p.waitForFunction(() => location.hash === "#pi-room");
    assert(await q("#pi-room").isVisible());
    const piWorkshop = await sourceFile("tsubaki-pi-stamps.mjs");
    const cuts = JSON.parse(execFileSync("node", [piWorkshop]));
    assert.deepEqual(JSON.parse(await q("#pi-book").textContent()), cuts);
    for (const cut of cuts) {
      await q("#pi-plan").selectOption(cut.id);
      const gate = cut.final.split("\n")[0].slice(6);
      await q("#pi-prediction").selectOption(gate);
      for (const [idx, row] of cut.trace.entries()) {
        await hit(q("#pi-go"));
        assert.equal(await q("#pi-sign").textContent(), row.after);
        await q("#pi-out")
          .filter({ hasText: "Press " + (idx + 1) + " · " + row.status })
          .waitFor();
      }
      assert(await q("#pi-go").isDisabled());
      await q("#pi-out").filter({ hasText: "forecast matched" }).waitFor();
      if (cut.id === "chain") {
        await q("#pi-sign").scrollIntoViewIfNeeded();
        await shot("pi", "#pi-sign");
      }
    }
    const studio = JSON.parse(execFileSync("node", [piWorkshop, "--studio"]));
    assert.deepEqual(JSON.parse(await q("#studio-book").textContent()), studio);
    await hit(q("#carve"));
    await q("#rack-msg").filter({ hasText: "Place all three" }).waitFor();
    for (const plan of studio) {
      await hit(q("#clear-blocks"));
      const [, order, mask] = plan.id.split("-");
      for (const [index, key] of [...order].entries()) {
        await hit(q('[data-key="' + key + '"]'));
        if (plan.id === "studio-PWR-1" && index === 0) {
          await p.reload();
          assert.equal(await q("#my-blocks li").count(), 1);
        }
      }
      if (Number(mask) & 1) await q("#split-1").check();
      if (Number(mask) & 2) await q("#split-2").check();
      await hit(q("#carve"));
      assert.equal(await q("#my-calls li").count(), plan.trace.length);
      await q("#pi-command").filter({ hasText: plan.id }).waitFor();
      for (const [i, row] of plan.trace.entries())
        assert(
          (await q("#my-calls li").nth(i).innerText()).includes(
            row.after.trim().split("\n").join(" · "),
          ),
        );
      if (
        plan.final === "Gate: Bridge\nRibbon: red\n" &&
        plan.trace.length === 2
      ) {
        await q("#rack-msg").filter({ hasText: "Two-call camellia" }).waitFor();
        if (plan.id === "studio-PWR-1") {
          await q("#rack-msg").scrollIntoViewIfNeeded();
          await shot("custom", "#rack-msg");
        }
      }
    }

    await click(
      p.getByRole("link", { name: "Back to my street", exact: true }),
    );
    await p.waitForURL("**/walk.html#at/tsubaki.html%23house");
    await go("pocket-map.html#intermediate");
    const elective = q("details").filter({ has: q('a[href*="tsubaki.html"]') });
    await click(elective.locator("summary"));
    await click(elective.locator('a[href*="tsubaki.html"]'));
    await see("h1", "Tsubaki");
    for (const unit of ["route-05", "route-10", "route-12"]) {
      await go("school.html#unit/" + unit);
      await click(
        q('a[href="tsubaki.html?study=' + unit + '#house"]:visible').first(),
      );
      await see("#earned", "3 / 3");
    }
    await click(q('a[href="field-note-171.html"]'));
    await see("h1", "The name between two stamps");
    assert.equal(await q("town-flow").count(), 1);
    assert.deepEqual(errors, []);
    if (video) {
      await p.close();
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
        "26",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(__dirname, "tsubaki.mp4"),
      ]);
    }
    console.log(
      "PASS",
      viewport.width,
      "bakery entry, real street door, 30 shared-board patches, four gate escorts with native journal replay and altered histories rejected, five Pi plans, 24 custom carvings, floor/rack recovery, course and street returns.",
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    for (const p of [false, true]) await run(b, p);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
