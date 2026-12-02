import {
  menus,
  places,
  joins,
  replay,
  ready,
  play,
  verdict,
  witnessed,
  orders,
  mail,
  night,
  target,
  fileNight,
  ruleOK,
  festival,
  manifest,
} from "./examples/kumade.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-kumade-v1",
  pin = "miko-kumade-moon-v1";
let old = null;
try {
  old = JSON.parse(localStorage.getItem(key));
} catch {}
const marks = [
    ["wait", "wrap"],
    ["early", "together"],
  ],
  proofs = [{}, {}],
  tickets = [];
for (const i of [0, 1]) {
  const t = old?.tickets?.[i];
  tickets.push(
    replay(t)
      ? t
      : { menu: i ? "both" : "fan", join: i ? "any" : "all", events: [] },
  );
}
let open = 0;
for (const i of [0, 1]) {
  for (const k of marks[i])
    if (witnessed(i, k, old?.proofs?.[i]?.[k])) proofs[i][k] = old.proofs[i][k];
  if (!marks[i].every((k) => proofs[i][k])) break;
  open++;
}
let files = open === 2 && fileNight(old?.files) ? old.files : [];
if (files.length === night.length) open = 3;
let round =
  Number.isInteger(old?.round) && old.round >= 0 && old.round <= open
    ? old.round
    : 0;
let policy = ruleOK(old?.policy)
  ? old.policy
  : { scope: "guest", join: "any", failure: "drop", seal: "again" };
const winner = (r) => ruleOK(r) && festival(r).every((x) => x.pass);
let prize = open === 3 && winner(old?.prize) ? old.prize : null,
  ran = open === 3 && old?.ran === true,
  inspect = false,
  feedback = "",
  postFeedback = "",
  persisted = true;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ round, tickets, proofs, files, policy, prize, ran }),
    );
    if (prize) localStorage.setItem(pin, "true");
  } catch {
    persisted = false;
  }
}
const placeName = { fan: "Fan stall", crane: "Crane stall", wrap: "Wrapper" },
  ticketName = {
    fan: "One fan",
    crane: "One crane",
    both: "Fan and crane",
    blank: "No charms selected",
  },
  joinName = {
    all: "Wait for both stalls",
    any: "Wrap on each arrival",
    selected: "Wait for each requested charm",
  };
const tag = {
  wrap: "wrap counter",
  crane: "crane stall",
  fan: "fan stall",
  work: "craft a charm",
};
function list(el, rows) {
  el.replaceChildren(
    ...rows.map((v) => {
      const a = document.createElement("li");
      a.textContent = v;
      return a;
    }),
  );
}
function plan(i) {
  if (i === 0)
    return proofs[0].wait
      ? "Open a fresh fan ticket. Choose “Wait for each requested charm” and deliver the fan again."
      : "Try the fan-only ticket with “Wait for both stalls.” Carry its fan, then visit the wrapper.";
  return proofs[1].early
    ? "Open a new two-charm order. Wait for each requested charm and bring the two results back in either order."
    : "Start with wrapping on each arrival. Take a fan, then fold, paint and carry a crane. Count the packages.";
}
function config() {
  if (round > 1) return;
  const t = tickets[round];
  $("menu").value = t.menu;
  $("join").value = t.join;
}
function visit(i) {
  if (i < 0 || i > open) return;
  round = i;
  inspect = false;
  feedback = "";
  postFeedback = "";
  save();
  config();
  draw();
  $("play").scrollIntoView({ block: "start" });
}
function draw() {
  document.querySelectorAll("[data-round]").forEach((b) => {
    const i = Number(b.dataset.round);
    b.disabled = i > open;
    if (i === round) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  $("day").hidden = round > 1;
  $("post").hidden = round !== 2;
  $("parade").hidden = round !== 3;
  $("cat").hidden = $("stalls").hidden = round > 1;
  $("awards").textContent =
    (prize ? "Moon-fair postcard earned · " : "") +
    "Stall charms " +
    open +
    " / 3" +
    (persisted ? "" : " · Progress lasts for this visit");
  [...document.querySelector(".album").children].forEach((el, i) => {
    el.classList.toggle("earned", i < open);
    el.setAttribute(
      "aria-label",
      el.textContent + (i < open ? " · earned" : " · locked"),
    );
  });
  $("souvenir").hidden = !prize;
  if (round === 2) {
    drawPost();
    return;
  }
  if (round === 3) {
    drawParade();
    return;
  }
  const t = tickets[round],
    s = replay(t),
    needed = menus[s.menu],
    full = s.events.length >= 60;
  $("title").textContent = round
    ? "When should Michi tie the ribbon?"
    : "Which helpers did the guest ask for?";
  $("level").textContent = round
    ? "Intermediate · Tanuki’s pair"
    : "Beginner · Sparrow’s fan";
  $("lesson").textContent = round
    ? "Two branches can finish at different times. A join combines the selected results. Tanuki wants one rake carrying both charms."
    : "A dispatcher sends work to the helpers an order needs. A join decides when their results are ready to combine. This first ticket calls only the fan stall.";
  $("mission").textContent = full
    ? "The action log is full. Open a fresh order to play again."
    : plan(round);
  $("location").textContent = "At the " + tag[s.place];
  $("cat").style.left = { fan: "17%", crane: "50%", wrap: "83%" }[s.place];
  const craft =
    s.place === "wrap" ||
    (needed.includes(s.place) && !s.got.includes(s.place));
  for (const b of document.querySelectorAll("[data-place]")) {
    b.disabled = full;
    b.setAttribute("aria-pressed", String(b.dataset.place === s.place));
  }
  $("work").disabled = !craft || full;
  $("work").textContent =
    s.place === "wrap"
      ? "Read wrapping ledger"
      : !needed.includes(s.place)
        ? "This stall was skipped"
        : s.got.includes(s.place)
          ? "Charm delivered"
          : s.place === "fan"
            ? "Carry the fan"
            : ["Fold the crane", "Paint the crane", "Carry the crane"][s.crane];
  $("summary").textContent = ticketName[s.menu] + " · " + joinName[s.join];
  $("news").textContent = s.note;
  $("feedback").textContent = feedback;
  for (const k of ["fan", "crane"])
    $(k + "-state").textContent = !needed.includes(k)
      ? "Skipped"
      : s.got.includes(k)
        ? "Delivered"
        : k === "crane" && s.crane
          ? ["", "Folded", "Drying"][s.crane]
          : "Requested";
  for (const k of ["fan", "crane"]) {
    const node = $(k + "-state");
    node.parentElement.dataset.state = node.textContent.toLowerCase();
  }
  $("wrap-state").textContent = s.wraps.length
    ? s.wraps.length + " wrapped"
    : s.menu === "blank"
      ? "Ask guest"
      : "Waiting";
  list(
    $("ledger"),
    s.wraps.map((row) => "Rake with " + row.join(" and ")),
  );
  $("no-wrap").hidden = !!s.wraps.length;
  list(
    $("history"),
    s.events.map((x) => tag[x]),
  );
  $("inspect").hidden = !inspect || s.place !== "wrap" || !ready(s);
  $("reset").disabled = false;
  $("next").hidden = round >= open;
}
function travel(place) {
  if (round > 1) return;
  const t = tickets[round],
    s = replay(t);
  if (s.place === place) {
    craft();
    return;
  }
  if (!play(s, place)) return;
  t.events = s.events;
  feedback = "";
  inspect = place === "wrap" && ready(s);
  save();
  draw();
}
function craft() {
  if (round > 1) return;
  const t = tickets[round],
    s = replay(t);
  feedback = "";
  if (s.place === "wrap") {
    inspect = true;
    if (!ready(s))
      feedback =
        "The ticket is still open. Visit the requested stalls and bring back their charms.";
    draw();
    return;
  }
  if (!play(s, "work")) return;
  t.events = s.events;
  inspect = false;
  save();
  draw();
}
for (const b of document.querySelectorAll("[data-place]")) {
  b.onclick = () => travel(b.dataset.place);
  b.onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key) || round > 1) return;
    e.preventDefault();
    const i = places.indexOf(b.dataset.place),
      dest = places[(i + (e.key === "ArrowLeft" ? 2 : 1)) % 3];
    b.parentElement.querySelector('[data-place="' + dest + '"]').focus();
    travel(dest);
  };
}
$("work").onclick = craft;
$("reset").onclick = () => {
  tickets[round] = { menu: $("menu").value, join: $("join").value, events: [] };
  feedback = "";
  inspect = false;
  $("new-order").open = false;
  save();
  draw();
};
for (const b of document.querySelectorAll("[data-answer]"))
  b.onclick = () => {
    if (round > 1) return;
    const t = tickets[round],
      s = replay(t);
    if (s.place !== "wrap" || !ready(s)) return;
    if (verdict(s) !== b.dataset.answer) {
      feedback =
        "Check the ticket against each rake in the ledger. The wrapper made " +
        s.wraps.length +
        " package" +
        (s.wraps.length === 1 ? "." : "s.");
      draw();
      return;
    }
    const explanation = {
      waiting: "The unrequested crane never ran. The guest is still waiting.",
      one: "The guest has one rake containing all the requested charms.",
      extra:
        "The first rake left before both branches finished. The second package cannot undo the first.",
      ask: "A blank ticket needs the guest’s choice.",
    };
    feedback = "Correct. " + explanation[verdict(s)];
    const mark = marks[round].find((k) => witnessed(round, k, t));
    if (mark) {
      proofs[round][mark] = structuredClone(t);
      if (round === open && marks[round].every((k) => proofs[round][k])) {
        open++;
        feedback +=
          " You earned " + (round ? "the paper crane." : "the golden fan.");
      } else if (round === open) {
        $("new-order").open = true;
        $("menu").value = round ? "both" : "fan";
        $("join").value = proofs[round][marks[round][0]]
          ? "selected"
          : round
            ? "any"
            : "all";
        feedback += " Try the other rule on a fresh order.";
      }
    } else feedback += " Now try the ticket in Michi’s instructions.";
    save();
    draw();
  };
for (const b of document.querySelectorAll("[data-round]"))
  b.onclick = () => visit(Number(b.dataset.round));
$("next").onclick = () => visit(round + 1);
$("to-parade").onclick = () => visit(3);
function drawPost() {
  const { board, log, index } = fileNight(files),
    done = index === night.length,
    m = done ? null : mail[night[index]];
  $("letter-count").textContent = done
    ? "Night post complete"
    : "Envelope " + (index + 1) + " / " + night.length;
  $("envelope").textContent = done
    ? "All slips reached their racks"
    : m.ticket + " · issue " + m.issue + " · " + m.charm;
  $("stamp").textContent = done
    ? "Both guests can collect a rake."
    : m.status === "failed"
      ? "Tool reply · the crane helper failed. No charm arrived."
      : "Tool reply · one " + m.charm + " arrived.";
  for (const b of document.querySelectorAll("[data-file]")) b.disabled = done;
  $("filing").textContent =
    postFeedback ||
    log.at(-1) ||
    "Read the guest racks before filing the first envelope.";
  $("to-parade").hidden = !done;
  $("racks").replaceChildren(
    ...["K12", "T08"].map((id) => {
      const div = document.createElement("div"),
        head = document.createElement("b"),
        body = document.createElement("span"),
        b = board[id],
        o = orders[id];
      div.className = "rack";
      head.textContent = o.guest + " · " + id + " · issue " + o.issue;
      body.textContent =
        "Needs " +
        o.needs.join(" and ") +
        ". Got " +
        (b.got.join(" and ") || "none") +
        ". " +
        (b.failed.length
          ? "Awaiting retry for " + b.failed.join(", ") + ". "
          : "") +
        "Wrapped " +
        b.wraps.length +
        ".";
      div.append(head, body);
      return div;
    }),
  );
  list($("post-log"), log);
}
for (const b of document.querySelectorAll("[data-file]"))
  b.onclick = () => {
    if (round !== 2 || files.length >= night.length) return;
    const id = night[files.length];
    if (target(id) !== b.dataset.file) {
      postFeedback =
        "Read both issue numbers and the requested charms. A failed request still belongs to its guest.";
      draw();
      return;
    }
    files = [...files, b.dataset.file];
    postFeedback = "";
    if (files.length === night.length) open = 3;
    save();
    draw();
  };
const fields = {
  scope: "scope",
  gate: "join",
  failure: "failure",
  seal: "seal",
};
function drawParade() {
  for (const [id, k] of Object.entries(fields)) $(id).value = policy[k];
  $("save").hidden = !ran;
  $("results").replaceChildren();
  $("score").textContent = "";
  if (!ran) return;
  const results = festival(policy),
    passed = results.filter((v) => v.pass).length;
  $("score").textContent =
    passed +
    " / 7 schedules passed." +
    (passed === 7
      ? " Moon parade complete. Print your fair postcard."
      : " Open a case to see the first incorrect state.");
  for (const r of results) {
    const d = document.createElement("details"),
      summary = document.createElement("summary"),
      note = document.createElement("p"),
      ol = document.createElement("ol");
    summary.textContent = (r.pass ? "Pass · " : "Repair · ") + r.name;
    note.textContent = r.issue
      ? "First mismatch at slip " +
        r.issue.tick +
        " for " +
        r.issue.ticket +
        " · " +
        {
          got: "received charms",
          failed: "unresolved failures",
          dropped: "dropped branches",
          wraps: "wrapping ledger",
        }[r.issue.key] +
        "."
      : "All intermediate guest racks and packages matched.";
    list(ol, r.notes);
    d.append(summary, note, ol);
    $("results").append(d);
  }
}
for (const [id, k] of Object.entries(fields))
  $(id).onchange = () => {
    policy = { ...policy, [k]: $(id).value };
    ran = false;
    save();
    draw();
  };
$("run").onclick = () => {
  ran = true;
  if (winner(policy)) prize = { ...policy };
  save();
  draw();
};
function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
$("save").onclick = () => {
  if (ran)
    download(
      new Blob([JSON.stringify(manifest(proofs, files, policy), null, 2)], {
        type: "application/json",
      }),
      "kumade-ledger.json",
    );
};
$("souvenir").onclick = async () => {
  if (!prize) return;
  const btn = $("souvenir");
  btn.disabled = true;
  try {
    const img = document.querySelector(".map img");
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 1000;
    c.height = 660;
    const g = c.getContext("2d");
    g.fillStyle = "#fff1d0";
    g.fillRect(0, 0, 1000, 660);
    g.drawImage(
      img,
      0,
      0,
      img.naturalWidth,
      img.naturalHeight * 0.96,
      20,
      20,
      960,
      510,
    );
    g.fillStyle = "#633d2c";
    g.font = "bold 38px Georgia";
    g.fillText("Kumade Lucky Rake Fair", 34, 580);
    g.font = "23px Georgia";
    g.fillText("Golden fan · Paper crane · Nekomata’s seal", 35, 625);
    const blob = await new Promise((resolve) => c.toBlob(resolve));
    if (!blob) throw Error();
    download(blob, "kumade-moon-fair.png");
    $("print-note").textContent = "Your illustrated postcard is ready.";
  } catch {
    $("print-note").textContent =
      "The fair artwork could not load. Try printing again.";
  } finally {
    btn.disabled = false;
  }
};
let archive;
function lab() {
  const selected = [...menus[$("lab-ticket").value]].sort().join(),
    policy = $("lab-rule").value;
  for (const system of ["strands", "langgraph"]) {
    const r = archive[system].find(
      (x) =>
        x.selected.join() === selected &&
        !x.music &&
        x.policy ===
          (policy === "fixed"
            ? system === "strands"
              ? "selected"
              : "defer"
            : policy),
    );
    const packages =
      r.wraps.map((v, i) => "#" + (i + 1) + " " + v.join(" + ")).join(" / ") ||
      "none";
    $(system).textContent =
      (system === "strands" ? "Graph " + r.status + ". " : "State returned. ") +
      (r.policy === "defer"
        ? "Deferred wrap. "
        : r.policy === "selected"
          ? "Selected-branch check. "
          : "") +
      "Packages: " +
      packages +
      ".";
  }
  const beats = archive.langgraph.filter((r) => r.music);
  $("music").textContent =
    "Both runs wrapped one fan. With six unrelated drum nodes, independent edges wrapped on graph step " +
    beats.find((x) => x.policy === "any").wrap_steps[0] +
    ". The deferred node wrapped on step " +
    beats.find((x) => x.policy === "defer").wrap_steps[0] +
    ". Deferring waits until the run is about to end.";
}
$("lab-ticket").onchange = $("lab-rule").onchange = lab;
config();
draw();
fetch("examples/kumade-runs.json")
  .then((r) => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then((v) => {
    archive = v;
    lab();
    $("lab-rule").disabled = $("lab-ticket").disabled = false;
  })
  .catch(() => {
    $("strands").textContent =
      "The recordings could not load. Download either Python program to reproduce the experiment.";
  });
