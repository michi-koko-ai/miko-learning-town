const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, execFileSync } = require("node:child_process");
const { createInterface } = require("node:readline");
const { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const proof = __dirname;
const localProgram = path.resolve(proof, "../dist/examples/shigure_score.py");

async function checkDownload(page, ctx, policy, audit, tmp) {
  const downloading = page.waitForEvent("download");
  await page.locator("#download").click();
  const download = await downloading;
  assert.equal(download.suggestedFilename(), "shigure_score.py");
  const program = path.join(tmp, "shigure_score.py");
  await download.saveAs(program);
  assert.equal(
    fs.readFileSync(program, "utf8"),
    fs
      .readFileSync(localProgram, "utf8")
      .replace(
        "SETTINGS = None",
        "SETTINGS = json.loads(" + JSON.stringify(JSON.stringify(policy)) + ")",
      ),
  );
  const report = JSON.parse(
    execFileSync("python3", [program], { encoding: "utf8" }),
  );
  assert.deepEqual(report, audit(policy));
  const proc = spawn("python3", ["-u", program, "--serve"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const server = createInterface({ input: proc.stdout });
  const timer = new AbortController();
  const native = await ctx.newPage();
  try {
    const [url] = await Promise.race([
      once(server, "line"),
      delay(10000, undefined, { signal: timer.signal }).then(() => {
        throw Error("Local SSE server did not start");
      }),
    ]);
    timer.abort();
    const requests = [];
    native.on("request", (req) => {
      if (req.url().includes("/cues?"))
        requests.push(
          req.allHeaders().then((headers) => ({
            url: req.url(),
            cursor: headers["last-event-id"],
          })),
        );
    });
    await native.goto(url);
    for (const [id, score] of [
      ["partial", "1, 2, 3, 4"],
      ["gap", "1, 3, 4"],
      ["repair", "1, 2, 3, 4"],
    ]) {
      await native.locator("#" + id).click();
      await native.waitForFunction((s) => {
        const lines = document.getElementById("log").textContent.split("\n");
        return (
          lines[1] === "Saved score: " + s && lines[2] === "Latest cue: 雨 seal"
        );
      }, score);
      if (id === "partial")
        assert.match(
          await native.locator("#log").textContent(),
          /Dispatched: 1, 2, 3, 4, 5/,
        );
    }
    const headers = await Promise.all(requests);
    assert.ok(
      headers.some((x) => x.url.includes("mode=partial") && x.cursor === "1"),
    );
    assert.ok(
      headers.some((x) => x.url.includes("mode=gap") && x.cursor === "2"),
    );
    assert.ok(headers.some((x) => x.url.includes("after=1") && !x.cursor));
  } finally {
    timer.abort();
    server.close();
    proc.kill("SIGTERM");
    await native.close();
  }
}

(async () => {
  const { audit, defaults } = await import("../dist/shigure-engine.mjs");
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !live && !phone,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-bakery-parade-"));
      const viewport = phone
        ? { width: 375, height: 812 }
        : { width: 1140, height: 820 };
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: tmp, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(14000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const see = (q, t) =>
        p.locator(q).filter({ hasText: t }).first().waitFor();
      const hit = (q) => (phone ? p.locator(q).tap() : p.locator(q).click());
      const go = (h) => p.goto(new URL(h, base).href);
      const choose = (a) => hit('[data-bench="' + a + '"]');
      const action = (a) => hit('#actions [data-action="' + a + '"]');
      const chapter = (a) => hit('#chapters [data-action="' + a + '"]');
      const strike = (a) => hit('[data-pad="' + a + '"]');
      async function snap(name, caption) {
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "horizontal overflow at " + name,
        );
        if (live) return;
        await p.screenshot({
          path: path.join(
            proof,
            "bakery-parade-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
        if (film) {
          await p.evaluate((t) => {
            const c = document.createElement("div");
            c.className = "proof-caption";
            c.textContent = t;
            Object.assign(c.style, {
              position: "fixed",
              left: "5%",
              bottom: "8px",
              right: "5%",
              padding: "8px 14px",
              background: "#203e34",
              color: "white",
              textAlign: "center",
              font: "bold 17px/1.4 system-ui",
              borderRadius: "8px",
              zIndex: 99999,
              pointerEvents: "none",
            });
            (document.querySelector("dialog[open]") || document.body).append(c);
          }, caption);
          await p.waitForTimeout(1850);
          await p.locator(".proof-caption").evaluate((e) => e.remove());
        }
      }
      await go("");
      await see("#street-name", "Bakery Lane");
      await see("#learn-title", "What is an AI agent?");
      await see(".welcome-copy", "You’ll build");
      assert.ok(
        (await p.locator("#bench-start").boundingBox()).y < viewport.height,
      );
      assert.ok(
        (await p.locator("#street-frame").boundingBox()).y + 50 <
          viewport.height,
      );
      await snap(
        "street",
        "Lesson one starts on Bakery Lane with a missing lunchbox and a job you can check.",
      );
      if (phone) await hit("#bench-start");
      else {
        await p.locator("#bench-start").focus();
        await p.keyboard.press("Enter");
      }
      await see("#shift-title", "Give your agent a goal");
      await choose("nice");
      await see(".bench-feedback", "keeper can verify");
      for (const [i, desk] of ["bookshop", "ferry", "askBaker"].entries()) {
        if (i) await choose("another");
        await choose("match");
        await choose("guess");
        await see(".bench-feedback", "Yesterday");
        await choose("propose");
        await choose("all");
        await see(".bench-feedback", "Koko’s own ticket");
        if (!i)
          await snap(
            "harness",
            "The model proposes a call. The harness checks which ticket the tool may open.",
          );
        await choose("scope");
        await choose("run");
        await choose("save");
        if (!i) {
          await hit("#first-shift header button");
          await see("#bench-start", "Continue");
          await hit("#bench-start");
          await p.reload();
        }
        await see("#shift-title", "Follow the clue");
        await see(".bench-slip", i === 2 ? "blank" : i ? "Ferry" : "Bookshop");
        await choose(desk === "ferry" ? "bookshop" : "ferry");
        await see(".bench-feedback", i === 2 ? "blank" : "saved slip");
        if (!i)
          await snap(
            "map",
            "Koko reopens the case. Follow the saved bookshop clue on the street map.",
          );
        await choose(desk);
        await choose(i === 2 ? "close" : "handoff");
        await see(".bench-feedback", i === 2 ? "no receipt" : "keeper");
        await choose(i === 2 ? "handoff" : "close");
        await see("h3", "Picnic seals · " + (i + 1));
      }
      await snap(
        "receipt",
        "A blank keeper field earns a handoff receipt. The box is still missing.",
      );
      await choose("practice");
      await see("#shift-title", "What can a model do");
      await hit("#first-shift header button");
      await go("school.html#roadmap");
      await p.locator("#roadmap details").first().waitFor();
      assert.equal(await p.locator("#roadmap .stage-syllabus a").count(), 13);
      for (const d of await p.locator("#roadmap details").all()) {
        if (!(await d.evaluate((e) => e.open)))
          await d.locator("summary").click();
        assert.match(await d.innerText(), /Before this stage/);
        assert.match(await d.innerText(), /Course assignment/);
        assert.ok((await d.locator('a[href^="https://"]').count()) >= 3);
      }
      await go("walk.html");
      await hit("#open-map");
      await p.locator("#street-search").fill("Shigure");
      await hit('[data-door="shigure.html#stage"]');
      await see("#door-name", "Shigure Drum Parade");
      await hit("#door-enter");
      await see("#mission", "Unfold the ribbon");
      await strike("drum");
      await see("#signal", "holds the beat");
      await action("pull");
      await p.reload();
      await see("#signal", "first byte");
      await action("pull");
      await see("#signal", "newline");
      await action("pull");
      await strike("drum");
      await see("#signal", "calls for Bell");
      if (phone) await strike("bell");
      else {
        await p.locator('[data-pad="bell"]').focus();
        await p.keyboard.press("1");
      }
      async function ending(pads) {
        for (const pad of pads) {
          await action("pull");
          await strike(pad);
        }
        await action("pull");
      }
      await ending(["drum", "bamboo", "drum"]);
      await see("#charms", "1 / 7");
      await hit("#advance");
      await action("storm");
      await action("pulse");
      await see("#signal", "heartbeats");
      await action("received");
      await ending(["drum", "bamboo", "drum"]);
      await see("#charms", "2 / 7");
      await chapter("gap");
      await action("storm");
      await action("received");
      await ending(["bamboo", "drum"]);
      await see("#signal", "missing or repeated");
      await hit("#retry");
      await action("storm");
      await action("applied");
      await action("pull");
      await p
        .locator(".theater")
        .evaluate((e) => e.scrollIntoView({ block: "start" }));
      await snap(
        "parade",
        "The stand received cue two. Its score saved cue one. Replay the missing beat.",
      );
      await strike("drum");
      await ending(["bamboo", "drum"]);
      await see("#charms", "3 / 7");
      await chapter("echo");
      await action("storm");
      await action("applied");
      await ending(["drum", "bamboo", "drum"]);
      await see("#signal", "missing or repeated");
      await hit("#retry");
      await action("storm");
      await action("applied");
      await action("pull");
      await action("receipt");
      await ending(["bamboo", "drum"]);
      await see("#charms", "4 / 7");
      await chapter("archive");
      await action("storm");
      await action("applied");
      await action("skip");
      await ending(["bamboo", "drum"]);
      await see("#signal", "missing or repeated");
      await hit("#retry");
      await action("storm");
      await action("applied");
      await action("keeper");
      await see("#charms", "5 / 7");
      const submit = async (forecast) => {
        await p.locator("#forecast").selectOption(forecast);
        await hit("#policy button");
      };
      await submit("other");
      await see("#report", "6 exact · 2 damaged");
      assert.match(
        await p.locator('[data-case="2-received"]').textContent(),
        /Missing · 2/,
      );
      await p.locator("#cursor").selectOption("applied");
      await submit("other");
      assert.match(
        await p.locator('[data-case="2-effect"]').textContent(),
        /Repeats · 2/,
      );
      await p.locator("#write").selectOption("atomic");
      await p.locator("#repeat").selectOption("unique");
      await submit("all");
      await see("#report", "8 exact");
      await p.locator("#retention").selectOption("short");
      await p.locator("#gap").selectOption("handoff");
      await submit("handoff");
      await see("#report", "2 exact · 0 damaged · 6 handoffs");
      await see("#charms", "7 / 7");
      assert.equal(await p.locator("#casebook details").count(), 8);
      await p
        .locator("#report")
        .evaluate((e) => e.scrollIntoView({ block: "start" }));
      await snap(
        "storms",
        "One recovery policy, eight interruptions. Missing history can require a keeper.",
      );
      const strict = {
        ...defaults,
        cursor: "applied",
        write: "atomic",
        repeat: "unique",
        retention: "short",
        gap: "handoff",
      };
      if (!phone) await checkDownload(p, ctx, strict, audit, tmp);
      await p.reload();
      await see("#charms", "7 / 7");
      await see("#report", "6 handoffs");
      await go("shigure.html?study=route-10#stage");
      await see(".brief-nav", "Reliable effects");
      await hit('.notes a[href="field-note-98.html"]');
      await see("h1", "The clue Koko kept");
      await p.locator("town-flow").waitFor();
      await hit('a[href="field-note-97.html"]');
      await see("h1", "ribbon without a parcel");
      await go("walk.html#at/shigure.html%23stage");
      await see("#door-place", "Stamp earned");
      assert.deepEqual(errors, []);
      const video = p.video();
      await ctx.close();
      if (film) {
        execFileSync("ffmpeg", [
          "-loglevel",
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
          path.join(proof, "bakery-parade.mp4"),
        ]);
      }
      fs.rmSync(tmp, { recursive: true, force: true });
      console.log(
        "PASS " +
          (phone ? "375px touch" : "1140px keyboard") +
          " · normal town entry, all 3 lunchbox endings, wrong decisions and saved shift, 4 course plans/13 units, physical door, 5 percussion chapters, 7 charms, retention, street stamp and course return" +
          (phone
            ? ""
            : ", downloaded SQLite audit and actual browser Last-Event-ID 1/2 plus explicit replay") +
          ".",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
