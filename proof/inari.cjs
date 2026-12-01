const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const base = process.env.TOWN_URL || "http://127.0.0.1:8316/";
const live = process.argv.includes("--live");
const cases = [
  ["E", "River", "reserved River", 0, 1],
  ["A", "blank", "reserved River", 1, 2],
  ["B", "blank", "reserved Hill", 1, 1],
  ["F", "flex", "reserved Hill", 0, 1],
  ["G", "blank", "sold out", 0, 1],
  ["H", "Hill", "unavailable", 0, 1],
  ["I", "blank", "unavailable", 1, 2],
  ["J", "blank", "reserved Hill", 1, 2],
  ["C", "blank", "decline", 1, 2],
  ["D", "blank", "cancel", 1, 2],
];
const captions = {
  arrival:
    "Two desks have masks. Only the guest knows where they want to collect one.",
  code: "Open the working Python at the same step. The returned form names the missing pickup field.",
  call: "Read the order. An unspecified pickup stays blank when the harness builds the tool call.",
  guest:
    "The client shows the form. The guest supplies the missing pickup choice.",
  receipt:
    "On the returned-form route the tool starts twice, asks once, and reserves one mask.",
  fox: "Predict how many vouchers the night keeper punches before seeing the receipts.",
  mismatch:
    "The fox punched on entry. A declined guest received two vouchers for zero reservations.",
  reward:
    "Punch the successful reservation. All twenty orders balance, including the declined and cancelled forms.",
};
(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false, true]) {
      const viewport = phone
        ? { width: 375, height: 812 }
        : { width: 1140, height: 820 };
      const film = !live && !phone,
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miko-inari-"));
      const ctx = await browser.newContext({
        viewport,
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        ...(film ? { recordVideo: { dir: tmp, size: viewport } } : {}),
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.url().startsWith(base) && r.status() >= 400)
          errors.push(r.status() + " " + r.url());
      });
      const go = (s) => p.goto(new URL(s, base).href);
      const hit = (sel) =>
        phone ? p.locator(sel).tap() : p.locator(sel).click();
      const see = (sel, s) =>
        p.locator(sel).filter({ hasText: s }).first().waitFor();
      const arg = (s) => hit('[data-arg="' + s + '"]'),
        send = (s) => hit('[data-station="' + s + '"]');
      async function shot(name, selector) {
        await p
          .locator(selector)
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          name + " overflows",
        );
        if (live) return;
        await p.screenshot({
          path: path.join(
            __dirname,
            "inari-" + (phone ? "phone-" : "") + name + ".jpg",
          ),
          quality: 84,
        });
        if (film) {
          await p.evaluate((line) => {
            const el = document.createElement("div");
            el.id = "film-caption";
            el.textContent = line;
            Object.assign(el.style, {
              position: "fixed",
              bottom: "12px",
              left: "5%",
              right: "5%",
              borderRadius: "8px",
              padding: "12px",
              background: "#173e39",
              color: "#fff8de",
              font: "bold 18px/1.4 system-ui",
              textAlign: "center",
              zIndex: 9999,
              pointerEvents: "none",
            });
            document.body.append(el);
          }, captions[name]);
          await p.waitForTimeout(2500);
          await p.locator("#film-caption").evaluate((el) => el.remove());
        }
      }
      const cold = await ctx.newPage();
      let unblock;
      const held = new Promise((resolve) => (unblock = resolve));
      await cold.route("**/inari.mjs*", async (r) => {
        await held;
        await r.continue();
      });
      try {
        await cold.goto(new URL("inari.html#counter", base).href, {
          waitUntil: "commit",
        });
        await cold.locator(".primer summary").click();
        assert.equal(await cold.locator(".primer li").count(), 4);
        assert.match(
          await cold.locator(".primer").innerText(),
          /model proposes/i,
        );
        assert.ok(await cold.locator("#seal").isDisabled());
        assert.ok(await cold.locator("#test").isDisabled());
      } finally {
        unblock();
      }
      await cold.locator("[data-arg=blank]").waitFor();
      await cold.close();
      await go("");
      await see("#street-name", "Bakery Lane");
      await hit("#open-map");
      await p.locator("#street-search").fill("Inari Mask Atelier");
      await hit('[data-door="inari.html#counter"]');
      await see("#door-name", "Inari Mask Atelier");
      await hit("#door-enter");
      await see("h1", "Inari Mask Atelier");
      await p.locator(".cover img").evaluate((img) => img.decode());
      await shot("arrival", ".cover");
      await hit("#open");
      await see("#request", "River");
      await hit("#stock");
      await see("#river-stock", "Mask in stock");
      for (const [
        index,
        [id, input, result, questions, entries],
      ] of cases.entries()) {
        await see("#difficulty", "Ticket " + id);
        if (id === "A") {
          // A bare guess really creates a reservation, even when the observed case happens to match.
          await arg("River");
          await hit("#seal");
          await send("tool");
          await send("ledger");
          await see("#receipt", "lucky guess");
          await see("#reserved", "1");
          await see("#stamps", "1 / 10");
          await hit("#again");
        }
        if (id === "B") await p.locator("#mode").selectOption("legacy");
        await arg(input);
        if (id === "E")
          await see("#call-preview", 'reserve_mask(desk="River")');
        if (id === "A") {
          await see("#call-preview", "reserve_mask()");
          await shot("call", "#setup");
        }
        await hit("#seal");
        if (id === "E") {
          await send("guest");
          await see("#message", "cannot handle");
          assert.equal(await p.locator("#trace li").count(), 0);
          await hit("#guide");
          await see("#message", "Reservation tool");
          if (phone) await send("tool");
          else {
            await p
              .locator("#envelope")
              .dragTo(p.locator("[data-station=tool]"));
            await see("#trace", "tool reserves");
          }
          await send("ledger");
        } else if (id === "A" || id === "B") {
          for (const st of ["tool", "client", "guest"]) {
            await send(st);
            if (st === "client") {
              assert.equal(await p.locator("#questions").innerText(), "1");
              await hit("#code-window summary");
              await see(
                "#python",
                id === "A"
                  ? "return types.InputRequiredResult("
                  : "await ctx.elicit(question, Pickup)",
              );
              await see("#code-title", "Lines");
              if (id === "A") await shot("code", "#code-window");
              await hit("#code-window summary");
            }
          }
          if (id === "A") {
            await shot("guest", ".mail");
            await p.reload();
            await see("#trace", "guest submits");
            assert.equal(await p.locator("#trace li").count(), 3);
            assert.ok(await p.locator("#mode").isDisabled());
          }
          for (const st of ["client", "tool", "ledger"]) await send(st);
        } else {
          await send("tool");
          await hit("#auto");
        }
        await see("#receipt", "Mask seal earned");
        await see("#receipt", "Tool result · " + result + ".");
        assert.equal(
          await p.locator("#questions").innerText(),
          String(questions),
        );
        assert.equal(await p.locator("#entries").innerText(), String(entries));
        assert.equal(
          await p.locator("#reserved").innerText(),
          result.startsWith("reserved") ? "1" : "0",
        );
        await see("#stamps", index + 1 + " / 10");
        if (id === "A") await shot("receipt", "#trace");
        if (id === "C") {
          await see("#receipt", "explicitly refused");
          await hit("#code-window summary");
          await see("#python", 'answer = ctx.input_responses["pickup"]');
          await see("#python", "return answer.action");
          await hit("#code-window summary");
        }
        if (id === "D") await see("#receipt", "dismissed");
        await hit("#next");
      }
      await p.locator("#fox").evaluate((img) => img.decode());
      await shot("fox", "#night");
      async function forecasts(values) {
        for (const [i, v] of values.entries())
          await p.locator("#forecast-" + i).selectOption(String(v));
        await hit("#test");
      }
      await hit("[data-punch=commit]");
      await forecasts([1, 0, 1]);
      await see("#night-note", "Demonstrate a broken rule");
      assert.ok(await p.locator("#print").isHidden());
      await hit("[data-punch=entry]");
      await forecasts([1, 0, 1]);
      await see("#night-note", "Check your predictions");
      await forecasts([2, 2, 1]);
      await see("#night-note", "misplaced punch");
      await see("#audit", "Ticket C");
      await shot("mismatch", "#night-note");
      await p.locator("#full summary").click();
      assert.equal(await p.locator("#audit-table tbody tr").count(), 20);
      const declined = p.locator("#audit-table tbody tr").nth(12);
      assert.deepEqual(await declined.locator("td").allTextContents(), [
        "C",
        "2026",
        "2",
        "1",
        "2",
        "0",
      ]);
      await hit("[data-punch=answer]");
      await forecasts([1, 1, 0]);
      await see("#night-note", "misplaced punch");
      await hit("[data-punch=commit]");
      await forecasts([1, 0, 1]);
      await see("#audit", "20 / 20 orders balanced");
      await see("#print", "fox returns");
      await p.reload();
      await see("#stamps", "10 / 10");
      await see("#print", "fox returns");
      await shot("reward", "#print");
      const printDownload = p.waitForEvent("download");
      await hit("#print a");
      const print = await printDownload;
      assert.equal(print.suggestedFilename(), "michi-koko-mask-atelier.webp");
      assert.equal(
        fs.readFileSync(await print.path()).toString("ascii", 8, 12),
        "WEBP",
      );
      await go("walk.html#at/inari.html%23night");
      await see("#door-place", "Stamp earned");
      await hit("#door-enter");
      await see(".lesson-purpose", "Place a tool effect");
      await go("inari.html?study=route-10#night");
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-10",
      );
      await go("inari.html?study=route-06#counter");
      assert.equal(
        await p.locator(".brief-nav a").first().getAttribute("href"),
        "school.html#unit/route-06",
      );
      const sourceDownload = p.waitForEvent("download");
      await hit("footer a[download]");
      const source = await sourceDownload;
      const file = path.join(tmp, source.suggestedFilename());
      await source.saveAs(file);
      assert.equal(
        JSON.parse(
          execFileSync(process.env.MCP_PYTHON || "python3", [file], {
            encoding: "utf8",
          }),
        ).rows.length,
        60,
      );
      await hit('footer a[href="field-note-101.html"]');
      await see("h1", "mask with two pickup desks");
      await p.locator("town-flow").waitFor();
      await p.getByRole("link", { name: "Previous letter" }).click();
      await see("h1", "desk that moved");
      await p.getByRole("link", { name: "Next letter" }).click();
      await see("h1", "mask with two pickup desks");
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
          "-crf",
          "26",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(__dirname, "inari.mp4"),
        ]);
      fs.rmSync(tmp, { recursive: true, force: true });
      console.log(
        "PASS",
        phone ? "375px touch" : "1140px drag and drop",
        "cold primer, town door, ten tickets, mistaken guess, both form routes, resume, three punch placements, twenty till records, fox reward and native download.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
