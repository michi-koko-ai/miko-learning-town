import {
  tickets,
  programme,
  argument,
  request,
  objective,
  simulate,
  grade,
  stations,
  modes,
  punches,
  audit,
} from "./inari-engine.mjs";
const $ = (id) => document.getElementById(id);
const key = "miko-inari-mask-v1";
const choices = {
  River: "Name River",
  Hill: "Name Hill",
  blank: "Leave pickup blank",
  flex: "Allow any open desk",
};
const glyphs = { tool: "⚙", client: "✉", guest: "🐰", ledger: "▤" };
const forecasts = [
  ["A", "2026 · Guest accepts"],
  ["C", "2026 · Guest declines"],
  ["E", "2025 · Desk already named"],
];
function readBook() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
const book = readBook();
const earned = new Set(
  tickets.filter((t) => book.earned?.includes?.(t.id)).map((t) => t.id),
);
function fresh(i) {
  return { i, arg: "", mode: "auto", stock: false, folded: false, step: 0 };
}
let day = fresh(4);
if (tickets[book.day?.i] && Number.isInteger(book.day.i)) {
  const s = book.day;
  day = fresh(s.i);
  if (Object.hasOwn(choices, s.arg)) day.arg = s.arg;
  if (Object.hasOwn(modes, s.mode)) day.mode = s.mode;
  day.stock = s.stock === true;
  day.folded = Boolean(day.arg && s.folded === true);
  if (day.folded && Number.isInteger(s.step))
    day.step = Math.min(Math.max(0, s.step), route().length);
}
let fault = book.fault === true,
  win = book.win === true;
let nightRule = Object.hasOwn(punches, book.rule) ? book.rule : "";
let guesses =
  Array.isArray(book.guesses) && book.guesses.length === 3
    ? book.guesses.map((v) => (["0", "1", "2"].includes(v) ? v : ""))
    : ["", "", ""];
let checked = Boolean(
  book.checked && nightRule && guesses.every((v) => v !== ""),
);
function save() {
  const previous = readBook();
  for (const t of tickets)
    if (previous.earned?.includes?.(t.id)) earned.add(t.id);
  fault ||= previous.fault === true;
  win ||= previous.win === true;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        day,
        earned: [...earned],
        fault,
        win,
        rule: nightRule,
        guesses,
        checked,
      }),
    );
  } catch {}
}
function route() {
  return simulate(tickets[day.i], day.arg, day.mode);
}
function el(tag, text) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}
function buttons(holder, values, attribute, click) {
  return Object.entries(values).map(([value, label]) => {
    const b = el("button", label);
    b.type = "button";
    b.dataset[attribute] = value;
    b.addEventListener("click", () => click(value));
    holder.append(b);
    return b;
  });
}
const args = buttons($("args"), choices, "arg", (v) => {
  day.arg = v;
  save();
  drawDay("Pickup argument set. Fold the call when you’re ready.");
});
const stops = buttons($("stations"), stations, "station", pass);
for (const b of stops) {
  b.dataset.glyph = glyphs[b.dataset.station];
  b.addEventListener("dragover", (e) => {
    if (!b.disabled) {
      e.preventDefault();
      b.dataset.over = "true";
    }
  });
  b.addEventListener("dragleave", () => delete b.dataset.over);
  b.addEventListener("drop", (e) => {
    e.preventDefault();
    delete b.dataset.over;
    if (e.dataTransfer.getData("text/plain") === "inari-envelope")
      pass(b.dataset.station);
  });
}
$("envelope").addEventListener("dragstart", (e) => {
  e.dataTransfer.setData("text/plain", "inari-envelope");
  e.dataTransfer.effectAllowed = "move";
});
for (const i of programme)
  $("tickets").add(new Option("Ticket " + tickets[i].id, String(i)));
$("tickets").remove(0);
$("tickets").disabled = false;
function call(i) {
  day = fresh(i);
  save();
  drawDay();
  $("request").setAttribute("tabindex", "-1");
  $("request").focus({ preventScroll: true });
}
$("tickets").addEventListener("change", () => call(Number($("tickets").value)));
$("mode").addEventListener("change", () => {
  day.mode = $("mode").value;
  save();
  drawDay();
});
$("stock").addEventListener("click", () => {
  day.stock = true;
  save();
  drawDay(
    "The rack tags show where a mask is available. Read the guest’s slip for their pickup choice.",
  );
});
$("seal").addEventListener("click", () => {
  if (!day.arg || day.folded) return;
  day.folded = true;
  save();
  drawDay("The call is folded. Drag the envelope or choose its next keeper.");
  stops[0].focus({ preventScroll: true });
});
function pass(to) {
  if (!day.folded) return;
  const frames = route(),
    next = frames[day.step];
  if (!next) return;
  if (next.to !== to) {
    $("message").textContent =
      stations[to] +
      " cannot handle this envelope yet. " +
      (day.step
        ? frames[day.step - 1].next
        : "The interface has prepared a tool call. Who executes it?");
    return;
  }
  day.step++;
  save();
  drawDay(next.line);
}
$("guide").addEventListener("click", () => {
  const next = day.folded && route()[day.step];
  if (next)
    $("message").textContent =
      "Koko points to " +
      stations[next.to] +
      ". " +
      (day.step
        ? route()[day.step - 1].next
        : "A model proposed this call. The server’s reservation tool executes it.");
});
$("auto").addEventListener("click", () => {
  if (!day.folded || !day.step) return;
  day.step = route().length;
  save();
  drawDay(
    "Koko carried the remaining envelopes. Read their route and check the book.",
  );
});
$("again").addEventListener("click", () => call(day.i));
$("next").addEventListener("click", () => {
  const i = programme.indexOf(day.i);
  if (i < programme.length - 1) call(programme[i + 1]);
  else {
    $("night").scrollIntoView();
    document.querySelector("#punches button").focus({ preventScroll: true });
  }
});
let sourceLines, loadingSource;
function showCode(last) {
  if (!$("code-window").open || !sourceLines) return;
  let title = "The client builds a tool call from the pickup arguments.",
    first = 'args = {"any_open": flexible}',
    end = 'result = await client.call_tool("reserve_mask", args)';
  if (last?.response === "sold out") {
    title = "The empty register can settle feasibility immediately.";
    first = "if not open_desks:";
    end = 'return "sold out"';
  } else if (last?.response === "unavailable") {
    title = "The tool checks the chosen desk before it reserves anything.";
    first = "if desk not in open_desks:";
    end = 'return "unavailable"';
  } else if (last?.response?.startsWith("reserved")) {
    title = "The keeper punches the voucher beside the successful reservation.";
    first = 'if punch == "commit":';
    end = 'return "reserved " + desk';
  } else if (last?.response === "decline" || last?.response === "cancel") {
    title = "The server checks which form action the guest returned.";
    first =
      day.mode === "legacy"
        ? "answer = await ctx.elicit(question, Pickup)"
        : 'answer = ctx.input_responses["pickup"]';
    end = "return answer.action";
  } else if (last?.answer) {
    title = "The example client supplies this guest’s form response.";
    first = "async def answer(context, params):";
    end = "return types.ElicitResult(action=reply)";
  } else if (last && day.mode === "legacy") {
    title = "The running tool awaits a nested request through the client.";
    first = 'if mode == "legacy":';
    end = "answer = await ctx.elicit(question, Pickup)";
  } else if (last) {
    title = "The tool returns a form request with the key pickup.";
    first = "elif not ctx.input_responses:";
    end = "else:";
  }
  const start = sourceLines.findIndex((line) => line.trim() === first);
  let finish = sourceLines.findIndex(
    (line, i) => i >= start && line.trim() === end,
  );
  if (end === "else:" && finish >= 0) finish--;
  if (start < 0 || finish < start) {
    $("python").textContent =
      "Open the runnable source below to inspect this step.";
    return;
  }
  const lines = sourceLines.slice(start, finish + 1);
  const indent = Math.min(
    ...lines
      .filter((line) => line.trim())
      .map((line) => line.length - line.trimStart().length),
  );
  $("code-title").textContent =
    title + " Lines " + (start + 1) + "–" + (finish + 1) + ".";
  $("python").textContent = lines.map((line) => line.slice(indent)).join("\n");
}
$("code-window").addEventListener("toggle", async () => {
  if (!$("code-window").open) return;
  if (!sourceLines) {
    try {
      loadingSource ??= fetch("examples/inari_mask_counter.py").then((r) => {
        if (!r.ok) throw Error();
        return r.text();
      });
      sourceLines = (await loadingSource).split(/\r?\n/);
    } catch {
      loadingSource = null;
      $("python").textContent =
        "The source could not be loaded. Reopen this panel to retry.";
      return;
    }
  }
  showCode(day.folded && route()[day.step - 1]);
});
function drawDay(note = "") {
  const t = tickets[day.i],
    frames = day.folded ? route() : [],
    seen = frames.slice(0, day.step),
    last = seen.at(-1),
    done = Boolean(last && seen.length === frames.length);
  const correction = done ? grade(t, day.arg, last) : "";
  if (done && !correction && !earned.has(t.id)) {
    earned.add(t.id);
    save();
  }
  $("stamps").textContent = earned.size + " / 10 mask seals";
  $("tickets").value = String(day.i);
  for (const opt of $("tickets").options) {
    const id = tickets[Number(opt.value)].id;
    opt.textContent = (earned.has(id) ? "✦ " : "") + "Ticket " + id;
  }
  $("difficulty").textContent =
    (programme.indexOf(day.i) < 3
      ? "Beginner"
      : programme.indexOf(day.i) < 6
        ? "Intermediate"
        : "Advanced") +
    " · Ticket " +
    t.id;
  $("request").textContent = "“" + request(t) + "”";
  $("mission").textContent = objective(t);
  $("stock").disabled = day.stock;
  for (const desk of ["River", "Hill"])
    $(desk.toLowerCase() + "-stock").textContent =
      day.stock || day.step
        ? t.open.includes(desk)
          ? "Mask in stock"
          : "Empty rack"
        : "Uninspected";
  showCode(last);
  $("call-preview").textContent = day.arg
    ? "reserve_mask(" +
      (day.arg === "blank"
        ? ""
        : day.arg === "flex"
          ? "any_open=True"
          : 'desk="' + day.arg + '"') +
      ")"
    : "Choose the pickup argument";
  $("setup").disabled = day.folded;
  $("mode").value = day.mode;
  for (const b of args)
    b.setAttribute("aria-pressed", String(b.dataset.arg === day.arg));
  $("seal").disabled = !day.arg || day.folded;
  $("transport").textContent =
    day.mode === "auto"
      ? "The 2026 tool can return a form request. The client sends the answer on a new call."
      : "The 2025 tool can wait while the client presents its form. The reply returns to the same running tool.";
  $("prompt").textContent = done
    ? "Open the receipt below to compare the order with the outcome."
    : last
      ? last.next
      : day.folded
        ? "Michi folded the pickup argument into a tool call. Who should receive it?"
        : "Choose a pickup argument to begin. The first call travels from Michi’s interface to the reservation tool.";
  $("envelope").draggable = day.folded && !done;
  $("envelope").lastElementChild.textContent = done
    ? "Filed receipt"
    : last
      ? last.parcel
      : day.folded
        ? "Reservation call"
        : "Unfolded slip";
  for (const b of stops) {
    b.disabled = !day.folded || done;
    b.dataset.here = String(last?.to === b.dataset.station);
  }
  $("message").textContent =
    note ||
    (done
      ? correction
        ? "Check the pickup decision below."
        : "Mask seal earned."
      : last
        ? last.line
        : "Read the guest’s slip, then prepare the reservation call.");
  $("entries").textContent = last?.entries || 0;
  $("questions").textContent = last?.questions || 0;
  $("reserved").textContent = last?.receipts.length || 0;
  $("guide").disabled = !day.folded || done;
  $("auto").hidden = !seen.length || done;
  $("trace").replaceChildren(
    ...seen.map((f) => el("li", stations[f.to] + " · " + f.line)),
  );
  $("receipt").hidden = !done;
  $("receipt").replaceChildren();
  if (done) {
    $("receipt").append(
      el("h3", correction ? "A slip to revise" : "✦ Mask seal earned"),
      el(
        "p",
        "Tool result · " +
          last.response +
          ". Reservation book · " +
          (last.receipts.join(", ") || "empty") +
          ".",
      ),
    );
    $("receipt").append(
      el(
        "p",
        correction ||
          (last.answer === "decline"
            ? "The guest explicitly refused the form. No reservation was written."
            : last.answer === "cancel"
              ? "The guest dismissed the form. The tool recorded no pickup choice and made no reservation."
              : last.response === "sold out"
                ? "Neither desk had stock. The tool could settle feasibility without a guest question."
                : last.response === "unavailable"
                  ? "One desk had stock, but the requested desk was unavailable. The tool kept the original request intact."
                  : t.flex
                    ? "The guest explicitly delegated the choice. The tool used a desk with stock."
                    : t.named
                      ? "The pickup came directly from the guest’s original words. The tool never needed to ask again."
                      : "The form supplied the missing preference. Stock alone could not determine this guest’s answer."),
      ),
    );
  }
  $("again").hidden = !day.folded;
  $("next").hidden = !done || Boolean(correction);
  $("next").textContent =
    programme.indexOf(day.i) === programme.length - 1
      ? "Meet the two-tailed fox →"
      : "Call the next guest →";
}

const rules = buttons($("punches"), punches, "punch", (v) => {
  if (v !== nightRule) {
    nightRule = v;
    guesses = ["", "", ""];
    checked = false;
    save();
    drawNight();
  }
});
const selects = forecasts.map(([, text], i) => {
  const label = el("label", text),
    sel = document.createElement("select");
  sel.id = "forecast-" + i;
  sel.add(new Option("Predict", ""));
  for (const n of ["0", "1", "2"]) sel.add(new Option(n, n));
  sel.addEventListener("change", () => {
    guesses[i] = sel.value;
    checked = false;
    save();
    drawNight();
  });
  label.append(sel);
  $("forecasts").append(label);
  return sel;
});
function nightRows() {
  const rows = audit(nightRule);
  return {
    rows,
    samples: forecasts.map(([id], i) =>
      rows.find((r) => r.id === id && r.mode === (i === 2 ? "legacy" : "auto")),
    ),
  };
}
$("test").addEventListener("click", () => {
  if (!nightRule || guesses.some((s) => s === "")) return;
  checked = true;
  const { samples, rows } = nightRows();
  if (samples.every((r, i) => r.vouchers === Number(guesses[i]))) {
    if (rows.some((r) => !r.balanced)) fault = true;
    else if (fault) win = true;
  }
  save();
  drawNight();
});
function drawNight() {
  $("boss").disabled = false;
  for (const b of rules)
    b.setAttribute("aria-pressed", String(b.dataset.punch === nightRule));
  selects.forEach((s, i) => {
    s.value = guesses[i];
    s.disabled = !nightRule;
  });
  $("test").disabled = !nightRule || guesses.some((v) => v === "");
  $("night").dataset.win = String(win);
  $("print").hidden = !win;
  $("audit").replaceChildren();
  $("full").hidden = !checked;
  if (!checked) {
    $("night-note").textContent = win
      ? "The fox’s print is yours. Try another placement."
      : fault
        ? "A broken punch is on record. Find and verify a rule that balances every shift."
        : "Find one broken placement, then fit and verify a working one.";
    return;
  }
  const { rows, samples } = nightRows();
  const balance = rows.filter((r) => r.balanced).length;
  const correct = samples.every((r, i) => r.vouchers === Number(guesses[i]));
  $("night-note").textContent = !correct
    ? "Check your predictions against the three receipts, then change the counts and try again."
    : balance < rows.length
      ? "You caught the misplaced punch. Pick a new position and test the same guests."
      : win
        ? "The fox yields. All twenty voucher counts match the actual reservations."
        : "This placement balanced every order. Demonstrate a broken rule, then test the repair again.";
  const box = el("div", "");
  box.className = "summary";
  box.append(el("strong", balance + " / 20 orders balanced"));
  for (const r of samples) {
    box.append(
      el(
        "p",
        "Ticket " +
          r.id +
          " · " +
          modes[r.mode] +
          " · " +
          r.entries +
          " tool start" +
          (r.entries === 1 ? "" : "s") +
          " · " +
          r.response +
          ".",
      ),
    );
    const rail = el("div", "");
    rail.className = "tallies";
    for (let n = 0; n < r.vouchers; n++)
      rail.append(el("span", "✧ Voucher " + (n + 1)));
    if (!r.vouchers) rail.append(el("span", "0 vouchers"));
    const actual = el(
      "span",
      r.reservations + " reservation" + (r.reservations === 1 ? "" : "s"),
    );
    actual.className = "actual";
    rail.append(actual);
    box.append(rail);
  }
  $("audit").append(box);
  const tbl = document.createElement("table"),
    header = tbl.createTHead().insertRow();
  for (const title of [
    "Ticket",
    "Route",
    "Starts",
    "Forms",
    "Vouchers",
    "Reserved",
  ])
    header.append(el("th", title));
  const body = tbl.createTBody();
  for (const r of rows) {
    const row = body.insertRow();
    for (const s of [
      r.id,
      r.mode === "auto" ? "2026" : "2025",
      r.entries,
      r.questions,
      r.vouchers,
      r.reservations,
    ])
      row.insertCell().textContent = s;
  }
  $("audit-table").className = "table-wrap";
  $("audit-table").replaceChildren(tbl);
}
$("open").addEventListener("click", (e) => {
  e.preventDefault();
  $("shift").scrollIntoView();
  $("shift").focus({ preventScroll: true });
});
drawDay();
drawNight();
