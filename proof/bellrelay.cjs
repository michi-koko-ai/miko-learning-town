const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/",
  live = process.argv.includes("--live");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tanuki-relay-proof-"));
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const film = !phone && !live,
        size = phone
          ? { width: 375, height: 812 }
          : { width: 1130, height: 765 };
      const ctx = await browser.newContext({
        viewport: size,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: film ? "no-preference" : "reduce",
        ...(film ? { recordVideo: { dir: tmp, size } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(16000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href);
      const hit = async (sel) =>
        phone ? p.locator(sel).first().tap() : p.locator(sel).first().click();
      const a = (k) => hit('[data-action="' + k + '"]');
      const see = (sel, part) =>
        p.locator(sel).filter({ hasText: part }).first().waitFor();
      const ticks = async (n) => {
        for (let i = 0; i < n; i++) await a("tick");
      };
      const pause = async (sel, msg) => {
        if (!film) return;
        await p
          .locator(sel)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await p.evaluate((t) => {
          let d = document.querySelector("#film-label");
          if (!d) {
            d = document.createElement("div");
            d.id = "film-label";
            d.style.cssText =
              "position:fixed;bottom:12px;left:4%;right:4%;padding:10px 18px;background:#163d41f2;color:white;border:1px solid #f4c775;border-radius:9px;font:600 19px/1.35 system-ui;text-align:center;z-index:1000;pointer-events:none";
            document.body.append(d);
          }
          d.textContent = t;
        }, msg);
        await p.waitForTimeout(2600);
        await p.locator("#film-label").evaluate((d) => d.remove());
      };
      const snap = async (id, sel) => {
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          ),
          false,
          "overflow at " + id,
        );
        if (live) return;
        await p
          .locator(sel)
          .first()
          .evaluate((x) => x.scrollIntoView({ block: "start" }));
        await p.screenshot({
          path: path.join(
            __dirname,
            "bellrelay-" + (phone ? "phone-" : "") + id + ".png",
          ),
        });
      };
      await go("walk.html#at/" + encodeURIComponent("bellrelay.html#roof"));
      await see("#door-name", "Tanuki Bell Relay");
      await hit("#door-enter");
      await see("h1", "Tanuki Bell Relay");
      const art = await p.evaluate(async () => {
        const files = [
          "assets/tanuki-bell-relay.webp",
          "assets/michi-walk.webp",
          "assets/koko-walk.webp",
          "assets/foe-tanuki.webp",
        ];
        return Promise.all(
          files.map(async (src) => {
            const image = new Image();
            image.src = src;
            await image.decode();
            return image.naturalWidth;
          }),
        );
      });
      assert.ok(art.every((width) => width > 0));
      await snap("roof", ".hero");
      await pause(
        ".hero",
        "The agent asked a tool for the current ferry board. Should a second reader run too?",
      );
      await hit("#enter");
      await a("start");
      await ticks(2);
      await see("#ending", "1 reader started");
      await a("next");
      await a("start");
      await ticks(2);
      await a("canal");
      await ticks(5);
      await see("#ending", "gate shut");
      await pause(
        "#ending",
        "Both readers went into the same canal fog. The original deadline still closes the gate.",
      );
      await a("reset");
      await a("start");
      await ticks(2);
      await a("hill");
      await p.reload();
      await see(".clock", "Bell 2 / 7");
      await see(".track", "Koko · reading");
      await snap("race", ".race");
      await pause(
        ".race",
        "Bell 2. The first read is still alive. Koko can try the ridge tower.",
      );
      await ticks(2);
      await see("#ending", "6 worker-bells");
      await see(".track-note", "canal roof · shared fog · 4 worker-bells");
      await see(".track-note", "ridge tower · 2 worker-bells");
      await pause(
        "#ending",
        "The passenger waited four bells. Michi spent four worker-bells and Koko spent two.",
      );
      await a("next");
      await p.selectOption("#rule", "any");
      await a("start");
      await ticks(2);
      await a("hill");
      await ticks(1);
      await see("#ending", "old edition");
      await a("reset");
      await a("start");
      await ticks(2);
      await a("hill");
      await ticks(1);
      await see(".events", "Keep waiting for 9");
      await pause(
        ".events",
        "Edition 8 arrived first. This passenger needs edition 9, so Michi keeps reading.",
      );
      await a("auto");
      await see("#ending", "edition 9");
      await a("next");
      await a("festival");
      await see("#ending", "94/100");
      await p.selectOption("#delay", "0");
      await a("festival");
      await see("#ending", "Too many spare readers");
      await see("#ending", "418");
      await p.selectOption("#delay", "3");
      await p.selectOption("#festival-rule", "any");
      await a("festival");
      await see("#ending", "97/100");
      await p.selectOption("#festival-rule", "checked");
      await a("festival");
      await see("#ending", "Twin Bell charm earned");
      await see("#ending", "253");
      assert.equal(await p.locator("[data-ticket]").count(), 100);
      await hit(".tickets .late");
      await see("#detail", "Both towers closed");
      await snap("festival", "#ending");
      await pause(
        "#ending",
        "A three-bell head start serves 99 current boards with eight spare reads. One gate still closes.",
      );
      await p.reload();
      await see("#ending", "Twin Bell charm earned");
      await see("#detail", "Both towers closed");
      await hit("#night summary");
      const move = (v) => hit('[data-move="' + v + '"]');
      await move("yes");
      await see(".nightboard", "Waiting for a seat · B");
      await move("no");
      await move("yes");
      await see("#night", "B late on bell 4");
      await move("again");
      await move("yes");
      await move("yes");
      await see(".nightboard", "C main");
      await p.reload();
      await hit("#night summary");
      await see("#night", "C’s primary is reading");
      await move("yes");
      await see("#night", "Copper Queue Knot earned");
      await snap("night", "#night");
      await pause(
        "#night",
        "Two shared worker seats. Calling A’s spare back lets B finish exactly at its gate.",
      );
      await hit("#fan summary");
      await p.locator("#shards").focus();
      await p.keyboard.press("End");
      await see("#risk", "63.4%");
      await see("#risk", "1.0%");
      await hit("#native summary");
      await p.locator("#sample").waitFor();
      const rows = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, "../dist/examples/bell-relay.json"),
        ),
      ).cases;
      for (const [i, row] of rows.entries()) {
        await p.selectOption("#sample", String(i));
        await see("#sample-result", row.decision);
        await see("#sample-result", "Canal handler · " + row.handlers[0]);
      }
      await snap("rpc", "#native");
      if (!phone) {
        for (const file of ["bell_relay.py", "bell-relay.json"]) {
          const pending = p.waitForEvent("download");
          await hit('a[href="examples/' + file + '"]');
          const download = await pending;
          assert.deepEqual(
            fs.readFileSync(await download.path()),
            fs.readFileSync(path.join(__dirname, "../dist/examples", file)),
          );
        }
      }
      await p.getByRole("link", { name: "Back to my street" }).click();
      await see("#door-place", "Stamp earned");
      await go("school.html#unit/route-11");
      await hit('#unit-route-11 a[href*="bellrelay"]');
      await see("h1", "Tanuki Bell Relay");
      await go("field-note-87.html");
      await see("h1", "Two bells, one ferry");
      await go("bellrelay.html#night");
      await see("#night-body", "Copper Queue Knot saved");
      assert.deepEqual(errors, []);
      const video = film && p.video();
      await ctx.close();
      if (video)
        execFileSync("ffmpeg", [
          "-hide_banner",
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
          path.join(__dirname, "bellrelay.mp4"),
        ]);
      console.log(
        "PASS " +
          (phone ? "375px touch" : "Desktop") +
          " · three races, shared fog, stale reply, paced clock, saved races, 100 tickets, 95th percentile, queue priority, fan-out risk, five gRPC records, earned street and course links.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
