import {
  readings,
  clippingClaims,
  checkClipping,
  parts,
  orders,
  stack,
  dissent,
  trace,
  inspect,
  plateTypes,
  plateGraph,
  pressReport,
  completedOrder,
  dispatches,
  checkDispatch,
  replay,
} from "./examples/utsushi.mjs";
const key = "miko-utsushi-v1",
  $ = (s) => document.querySelector(s);
const fresh = () => ({
  floor: 0,
  step: 0,
  impressions: 0,
  root: null,
  count: null,
  paper: null,
  pins: [],
  desk: false,
  sheet: null,
  answer: null,
  ride: null,
  index: 0,
  plates: ["", ""],
  prediction: null,
  receipts: [],
  clippings: [],
  sandbox: false,
});
const range = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi;
function restore() {
  const s = fresh();
  let old;
  try {
    old = JSON.parse(localStorage.getItem(key));
  } catch {}
  if (!old || typeof old !== "object") return s;
  if (range(old.impressions, 6)) s.impressions = old.impressions;
  if (range(old.step, 3)) s.step = old.step;
  if (parts.includes(old.root)) s.root = old.root;
  if (range(old.count, 9)) s.count = old.count;
  if (
    old.paper &&
    range(old.paper.impressions, 6) &&
    old.paper.root === "window" &&
    old.paper.headcount === 1
  )
    s.paper = {
      impressions: old.paper.impressions,
      walk: [...parts],
      root: "window",
      headcount: 1,
    };
  if (s.paper) {
    s.pins = Array.isArray(old.pins)
      ? [
          ...new Set(old.pins.filter((id) => [...parts, "suzu"].includes(id))),
        ].slice(0, 2)
      : [];
    s.desk = !!old.desk && s.pins.includes("window") && s.pins.includes("suzu");
    if (dispatches.some((d) => d.id === old.sheet)) s.sheet = old.sheet;
    if (["East", "West"].includes(old.answer)) s.answer = old.answer;
    if (old.ride?.dispatch?.id === "dusk" && old.ride.answer === "West")
      s.ride = {
        pins: ["window", "suzu"],
        dispatch: dispatches.find((d) => d.id === "dusk"),
        answer: "West",
      };
  }
  if (s.ride && Array.isArray(old.receipts))
    for (const [i, r] of old.receipts.slice(0, orders.length).entries()) {
      if (
        !r ||
        !Array.isArray(r.plates) ||
        !completedOrder(i, r.plates, r.prediction)
      )
        break;
      s.receipts.push({
        plates: r.plates,
        prediction: r.prediction,
        receipt: pressReport(r.plates),
      });
    }
  s.index = Math.min(
    range(old.index, orders.length - 1) ? old.index : 0,
    s.receipts.length,
  );
  if (s.receipts.length === orders.length && Array.isArray(old.clippings)) {
    for (const [i, r] of old.clippings.slice(0, 2).entries()) {
      if (
        !r ||
        r.claim !== clippingClaims[i].id ||
        !checkClipping(i, r.ids, r.teams)
      )
        break;
      s.clippings.push(r);
    }
  }
  s.sandbox = !!old.sandbox && s.receipts.length === orders.length;
  if (Array.isArray(old.plates) && old.plates.length === 2)
    s.plates = old.plates.map((v) => (plateTypes.includes(v) ? v : ""));
  if (range(old.prediction, 2)) s.prediction = old.prediction;
  s.floor = Math.min(
    range(old.floor, 2) ? old.floor : 0,
    s.ride ? 2 : s.paper ? 1 : 0,
  );
  return s;
}
const state = restore();
const names = {
  window: "Michi’s window slip",
  press: "Press edition",
  board: "Noticeboard edition",
  suzu: "Suzu’s trackside slip",
  michi: "Michi’s slip",
  poster: "Festival board",
  map: "Street map",
};
const places = { window: "Window", press: "Press", board: "Board" };
const labels = {
  map: "Saw the train · used map for directions",
  copy: "Copied the other cat’s platform claim",
  unknown: "Origin unknown",
};
let feedback = "",
  stationDetail = "",
  report = null,
  busy = false;
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}
function charms() {
  return (
    Number(!!state.paper) +
    Number(!!state.ride) +
    Number(state.receipts.length === orders.length)
  );
}
const btn = (action, label, on = false) =>
  '<button data-act="' +
  action +
  '" aria-pressed="' +
  on +
  '">' +
  label +
  "</button>";
const output = (id, html) => ($(id).innerHTML = html);
const flow = (labels) =>
  '<ol class="flow">' +
  labels.map((l) => "<li>" + l + "</li>").join("") +
  "</ol>";
function sparkle() {
  const el = $(".scene");
  el.classList.remove("glow");
  void el.offsetWidth;
  el.classList.add("glow");
}
const advance = (label, act) =>
  '<button class="primary" data-act="' + act + '">' + label + " →</button>";
function heading(rank, title, clue) {
  $("#rank").textContent = rank;
  $("#mission").textContent = title;
  $("#clue").textContent = clue;
}
function face(labels) {
  for (const [id, label] of Object.entries(labels))
    $('[data-place="' + id + '"] span').textContent = label;
}
function counter(counts, sel) {
  return (
    '<div class="chips">' +
    counts.map((n) => btn("count-" + n, "" + n, sel === n)).join("") +
    "</div>"
  );
}
function first() {
  face(places);
  heading(
    "Apprentice · Floor 1",
    "Track one notice home",
    "Start at the noticeboard on the right. Follow the name on each sheet across the shop until you find the cat who actually saw the train.",
  );
  const cards = stack(state.impressions);
  output(
    "#task",
    state.step < 3
      ? '<p class="ticket"><small>Michi’s trail</small>' +
          [
            "Open the noticeboard.",
            "The board credits the press. Visit the press.",
            "The edition credits Michi. Visit her window.",
          ][state.step] +
          "</p>"
      : '<p class="ticket"><small>Sumi’s search pile</small><b>' +
          cards.length +
          " East notices</b> · " +
          btn("print", "Pull one more print") +
          '</p><fieldset><legend>Stamp the original evidence</legend><div class="chips">' +
          parts
            .map((id) => btn("root-" + id, names[id], state.root === id))
            .join("") +
          "</div></fieldset><fieldset><legend>How many eyewitnesses support East?</legend>" +
          counter([...new Set([0, 1, 2, cards.length])], state.count) +
          "</fieldset>" +
          btn("stamp", "Fold a witness lantern"),
  );
  $("#folio-heading").textContent = "Follow the paper";
  const chain = parts.map((id, i) =>
    i < state.step ? names[id] : "Sealed slip",
  );
  output(
    "#diagram",
    flow(chain) +
      "<p>Each arrow follows the platform claim to the sheet it came from.</p>",
  );
  output(
    "#next",
    state.paper ? advance("Descend to the platform bell", "floor-1") : "",
  );
}
function second() {
  face({ window: "Train desk", press: "Read press", board: "Read board" });
  heading(
    "Investigator · Floor 2",
    "Ring the right platform bell",
    "The scripted model proposes East because most notices say East. Suzu says she saw the train at West. Pin the two firsthand slips, then ask the dispatcher about the Lantern Local at Saturday dusk.",
  );
  const all = [...stack(state.impressions), dissent];
  let panel =
    "<fieldset><legend>Pin two conflicting firsthand slips</legend>" +
    ["board", "press", "window", "suzu"]
      .map((id) =>
        btn(
          "pin-" + id,
          names[id] + " · " + all.find((c) => c.id === id).platform,
          state.pins.includes(id),
        ),
      )
      .join(" ") +
    "</fieldset>" +
    btn("dispatch", "Ask the dispatcher");
  if (state.desk) {
    panel +=
      "<fieldset><legend>Open a schedule and inspect its seal</legend>" +
      dispatches
        .map(
          (d) =>
            '<button class="print-card" data-act="sheet-' +
            d.id +
            '" aria-pressed="' +
            (state.sheet === d.id) +
            '">' +
            d.data.train +
            " · " +
            d.data.service +
            " · " +
            d.data.platform +
            " " +
            (d.id === "blot" ? "(ink blot)" : "") +
            "</button>",
        )
        .join("") +
      "</fieldset><fieldset><legend>Which platform will you give Koko?</legend>" +
      ["East", "West"]
        .map((v) => btn("answer-" + v, v, state.answer === v))
        .join(" ") +
      "</fieldset>" +
      btn("file", "Check and file the reply");
  }
  output("#task", panel);
  $("#folio-heading").textContent = "What did the scouts actually find?";
  const routes = state.pins.map((id) => trace(all, id));
  output(
    "#diagram",
    "<p><b>" +
      all.length +
      " sheets.</b> Michi’s editions and Suzu’s trackside report are on the counter.</p>" +
      routes
        .map(
          (r) =>
            flow(r.path.map((id) => names[id])) +
            "<p>Eyewitness · " +
            r.witness +
            " · " +
            r.platform +
            "</p>",
        )
        .join("") +
      (stationDetail ? '<p class="ticket">' + stationDetail + "</p>" : ""),
  );
  output("#next", state.ride ? advance("Enter Sumi’s ink den", "floor-2") : "");
}
function typeSelect(i) {
  return (
    "<label>" +
    (i ? "Suzu’s plate" : "Michi’s plate") +
    '<select data-plate="' +
    i +
    '"><option value="">How did this cat learn the platform?</option>' +
    plateTypes
      .map(
        (k) =>
          '<option value="' +
          k +
          '" ' +
          (state.plates[i] === k ? "selected" : "") +
          ">" +
          labels[k] +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function graphOutput() {
  if (!report)
    return "<p>Set both printing plates, predict the witness count, then run the press to reveal the trail for each platform claim.</p>";
  const labels = new Map(plateGraph(report.plates).map((c) => [c.id, c.title]));
  return (
    "<p><b>Three platform notices · " +
    report.witnesses.length +
    " distinct eyewitnesses.</b> " +
    (report.witnesses.join(" and ") || "No named observer.") +
    "</p>" +
    report.routes
      .map(
        (r) =>
          '<div class="row">' +
          flow(r.path.map((id) => labels.get(id))) +
          "<strong>" +
          (r.witness
            ? "Saw West · " + r.witness
            : r.reason === "cycle"
              ? "Loop · no firsthand origin"
              : "Unknown · no recorded observer") +
          "</strong></div>",
      )
      .join("") +
    (report.plates.includes("map")
      ? "<p>The street map helped with directions. Neither the map nor a repeated board posting adds a platform witness.</p>"
      : "")
  );
}
function third() {
  face({ window: "Read slips", press: "Run press", board: "View trails" });
  const o = orders[state.index];
  heading(
    state.sandbox
      ? "Expert · Free press"
      : "Expert · Floor 3 · Order " + (state.index + 1) + " / " + orders.length,
    state.sandbox ? "Make a paper trail" : o.title,
    state.sandbox
      ? "Give each cat a new way to learn the platform. Predict the number of witnesses across both slips and the festival board. Then pull the blue press."
      : "Sumi’s ink plates lost their labels. Rebuild the evidence links from the two accounts. The festival board always copies Michi’s platform claim.",
  );
  const prompts = state.sandbox
    ? ["Choose how Michi got her platform claim.", "Choose how Suzu got hers."]
    : o.notes;
  output(
    "#task",
    '<div class="plates">' +
      prompts
        .map(
          (p, i) =>
            '<div class="ticket"><p>' + p + "</p>" + typeSelect(i) + "</div>",
        )
        .join("") +
      "</div><fieldset><legend>How many distinct cats saw West?</legend>" +
      counter([0, 1, 2], state.prediction) +
      "</fieldset>" +
      btn("run", "Pull the blue press"),
  );
  $("#folio-heading").textContent = "Follow each platform claim";
  output("#diagram", graphOutput());
  let next = "";
  if (!state.sandbox && state.receipts.length > state.index)
    next =
      state.index < orders.length - 1
        ? advance("Take the next print order", "next-order")
        : advance("Open the free press", "sandbox");
  if (state.sandbox) next = btn("revisit", "Revisit the four orders");
  output("#next", next);
}
function dressScene() {
  const lit = charms();
  $("#lamps").innerHTML = Array.from(
    { length: 3 },
    (_, i) => '<i class="' + (i < lit ? "lit" : "") + '"></i>',
  ).join("");
  $("#rack").innerHTML = Array.from(
    { length: state.floor === 0 ? state.impressions : 0 },
    (_, i) => '<i style="--i:' + i + '"></i>',
  ).join("");
  $("#paper-moths").innerHTML = Array.from(
    { length: state.floor === 2 ? orders.length - state.receipts.length : 0 },
    (_, i) => '<i style="--i:' + i + '"></i>',
  ).join("");
  $(".scene").dataset.level = state.floor;
}
function show() {
  dressScene();
  $("#game").hidden = false;
  $("#lanterns").textContent = charms() + " / 3 lanterns";
  document.querySelectorAll("[data-floor]").forEach((b) => {
    const f = Number(b.dataset.floor);
    b.disabled = f > (state.ride ? 2 : state.paper ? 1 : 0);
    if (f === state.floor) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  [first, second, third][state.floor]();
  $("#feedback").textContent = feedback;
  $("#souvenir").hidden = charms() !== 3;
  if (charms() === 3) cuttings();
  persist();
}
function toFloor(n) {
  if (n > (state.ride ? 2 : state.paper ? 1 : 0)) return;
  state.floor = n;
  feedback = "";
  stationDetail = "";
  report = null;
  show();
  $("#mission").focus();
}
function visit(place) {
  $(".michi").style.left = { window: "6%", press: "40%", board: "68%" }[place];
  if (state.floor === 0) {
    if (state.step >= 3) {
      if (place === "press") return action("print");
      state.root = place;
      feedback = names[place] + " pinned. Choose a witness count.";
    } else if (parts[state.step] === place) {
      state.step++;
      sparkle();
      feedback = {
        board:
          "Koko lifts the blue sheet. Its small print credits the press edition.",
        press: "The press edition repeats East and names Michi’s window slip.",
        window:
          "Michi saw East herself. Pull the press to add copies and see what changes.",
      }[place];
    } else
      feedback =
        "Follow the clue on the last sheet. Visit the " +
        places[parts[state.step]].toLowerCase() +
        " next.";
  } else if (state.floor === 1) {
    if (place === "window") return action("dispatch");
    stationDetail =
      place === "press"
        ? "The press credits Michi’s window slip. Its operator did not visit the tracks."
        : "Koko’s blue board notice quotes the press edition. Follow the press back to Michi.";
    feedback = stationDetail;
  } else if (place === "press") return action("run");
  else if (place === "board") {
    $("#folio").scrollIntoView({ block: "start" });
    return;
  } else {
    feedback = state.sandbox
      ? "You are the editor. Choose both slips’ origins."
      : orders[state.index].notes.join(" ");
  }
  show();
}
async function action(a) {
  if (busy) return;
  if (a.startsWith("floor-")) return toFloor(Number(a.slice(6)));
  if (state.floor === 0) {
    if (a === "print") {
      if (state.impressions < 6) {
        state.impressions++;
        sparkle();
        feedback =
          "Another East sheet comes off the press. Who did the seeing?";
      } else
        feedback =
          "The rack holds nine East sheets. You can now stamp the source.";
    }
    if (a.startsWith("root-")) {
      state.root = a.slice(5);
      feedback = "Pinned " + names[state.root] + ".";
    }
    if (a.startsWith("count-")) {
      state.count = Number(a.slice(6));
      feedback = "Witness count set to " + state.count + ".";
    }
    if (a === "stamp") {
      if (state.root !== "window")
        feedback =
          "Look for the signed slip from a cat at the tracks. The board and press name earlier sheets.";
      else if (state.count !== 1)
        feedback =
          "Every East sheet traces to Michi. Count the cat once, however many impressions you make.";
      else {
        state.paper = {
          walk: [...parts],
          impressions: state.impressions,
          root: state.root,
          headcount: 1,
        };
        sparkle();
        feedback =
          "First lantern! " +
          stack(state.impressions).length +
          " sheets lead to one cat with a firsthand account.";
      }
    }
  } else if (state.floor === 1) {
    if (a.startsWith("pin-")) {
      const id = a.slice(4);
      if (state.pins.includes(id))
        state.pins = state.pins.filter((x) => x !== id);
      else if (state.pins.length < 2) state.pins.push(id);
      else {
        feedback = "Unpin a slip to make room for another.";
        show();
        return;
      }
      state.desk = false;
      state.sheet = null;
      state.answer = null;
      feedback = "Pinned " + state.pins.length + " of two slips.";
    }
    if (a === "dispatch") {
      const evidence = inspect(
        [...stack(state.impressions), dissent],
        state.pins,
      );
      if (!evidence.conflict)
        feedback =
          "Show the disagreement. Find one firsthand slip for East and one for West.";
      else if (!state.pins.includes("window"))
        feedback =
          "That East edition leads to Michi. Pin her window slip so the desk receives the original evidence.";
      else {
        state.desk = true;
        sparkle();
        feedback =
          "The dispatcher opens four schedule slips. Check the train, service and seal.";
      }
    }
    if (a.startsWith("sheet-")) {
      state.sheet = a.slice(6);
      feedback =
        "Schedule selected. Choose a platform and file the reply to run the seal and service checks.";
    }
    if (a.startsWith("answer-")) {
      state.answer = a.slice(7);
      feedback = "Your proposed platform is " + state.answer + ".";
    }
    if (a === "file") {
      if (!state.sheet || !state.answer)
        feedback = "Pick a schedule and a platform before filing.";
      else {
        const sheet = dispatches.find((d) => d.id === state.sheet);
        busy = true;
        let result;
        try {
          result = await checkDispatch(sheet);
        } catch {
          feedback =
            "The browser couldn’t open its signature verifier. Retry in a secure browser tab.";
          return;
        } finally {
          busy = false;
          show();
        }
        if (!result.ok)
          feedback = {
            train:
              "The seal verifies, but this slip belongs to the Plum Express. Koko needs the Lantern Local.",
            service:
              "The seal verifies for Saturday noon. Koko travels at dusk.",
            seal: "The seal fails. The platform text changed after the dispatcher signed the slip.",
          }[result.reason];
        else if (result.platform !== state.answer)
          feedback =
            "The signed dusk dispatch names " +
            result.platform +
            ". Check your reply.";
        else {
          state.ride = {
            pins: [...state.pins],
            dispatch: sheet,
            answer: state.answer,
          };
          sparkle();
          feedback =
            "Second lantern! Tell Koko West. Her receipt cites the dispatch for the Lantern Local at Saturday dusk.";
        }
      }
    }
  } else {
    if (a.startsWith("count-")) {
      state.prediction = Number(a.slice(6));
      feedback = "Your prediction is " + state.prediction + ".";
      report = null;
    }
    if (a === "run") {
      if (state.plates.some((p) => !p) || state.prediction === null)
        feedback =
          "Label both plates and choose a witness count before pulling the press.";
      else {
        report = pressReport(state.plates);
        const actual = report.witnesses.length;
        if (state.prediction !== actual)
          feedback =
            "The links you set produce " +
            actual +
            " eyewitness" +
            (actual === 1 ? "" : "es") +
            ". Follow each trail in the notebook and try again.";
        else if (
          !state.sandbox &&
          !completedOrder(state.index, state.plates, state.prediction)
        )
          feedback =
            "Your count matches these plates. One or both labels disagree with what the cats say. Reread their accounts.";
        else if (state.sandbox) {
          sparkle();
          feedback =
            "Free press receipt. Three printed claims trace to " +
            actual +
            " distinct eyewitness" +
            (actual === 1 ? "" : "es") +
            ".";
        } else {
          state.receipts[state.index] = {
            plates: [...state.plates],
            prediction: state.prediction,
            receipt: report,
          };
          sparkle();
          feedback =
            state.index === orders.length - 1
              ? "Third lantern! Sumi folds her paper tails into your conductor’s pass."
              : "Sumi folds a paper tail. The evidence matches both accounts.";
        }
      }
    }
    if (a === "next-order" || a === "sandbox" || a === "revisit") {
      state.sandbox = a === "sandbox";
      state.index =
        a === "next-order" ? Math.min(state.index + 1, orders.length - 1) : 0;
      state.plates = ["", ""];
      state.prediction = null;
      report = null;
      feedback = "";
    }
  }
  show();
}
$("#game").addEventListener("click", async (e) => {
  const el = e.target.closest("button");
  if (!el || busy) return;
  const { place, floor, act } = el.dataset;
  if (place) {
    await visit(place);
    return;
  }
  if (floor !== undefined) {
    toFloor(Number(floor));
    return;
  }
  if (!act) return;
  await action(act);
  const again = document.querySelector('[data-act="' + act + '"]');
  if (again && !el.isConnected) again.focus({ preventScroll: true });
  if (act === "next-order" || act === "revisit" || act === "sandbox")
    $("#mission").focus();
});
$("#task").addEventListener("change", (e) => {
  if (e.target.dataset.plate === undefined) return;
  const i = Number(e.target.dataset.plate);
  state.plates[i] = e.target.value;
  report = null;
  feedback = "Plate set. Predict how many cats witnessed this claim.";
  show();
  $('[data-plate="' + i + '"]').focus({ preventScroll: true });
});
let clippingPins = [],
  clippingTeams = null;
function cuttings() {
  const i = state.clippings.length;
  if (i === clippingClaims.length) {
    output(
      "#cuttings",
      '<p class="ticket"><b>Editor’s seal earned.</b> Two documents describe parallel workers. The engineering article alone explains the citation step. Both came from the same team.</p>',
    );
    return;
  }
  output(
    "#cuttings",
    "<fieldset><legend>Claim " +
      (i + 1) +
      " · " +
      clippingClaims[i].title +
      "</legend><p>Pin every document that actually supports these words.</p>" +
      readings
        .map(
          (d) =>
            '<p class="ticket"><b>' +
            d.title +
            "</b> · " +
            d.publisher +
            "<br>" +
            d.excerpt +
            ' <a href="' +
            d.href +
            '" target="_blank" rel="noopener">Read original</a></p><button data-clip="' +
            d.id +
            '" aria-pressed="' +
            clippingPins.includes(d.id) +
            '">Pin ' +
            d.title +
            "</button>",
        )
        .join("") +
      "</fieldset><fieldset><legend>How many publishing teams supplied this evidence?</legend>" +
      [1, 2]
        .map(
          (n) =>
            '<button data-teams="' +
            n +
            '" aria-pressed="' +
            (clippingTeams === n) +
            '">' +
            n +
            "</button>",
        )
        .join(" ") +
      '</fieldset><button id="cut-stamp">Stamp the claim</button>',
  );
}
$("#cuttings").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.clip) {
    const id = b.dataset.clip;
    clippingPins = clippingPins.includes(id)
      ? clippingPins.filter((x) => x !== id)
      : [...clippingPins, id];
  }
  if (b.dataset.teams) clippingTeams = Number(b.dataset.teams);
  if (b.id === "cut-stamp") {
    const i = state.clippings.length;
    if (!checkClipping(i, clippingPins, clippingTeams))
      $("#cut-feedback").textContent =
        "Read the exact claim against both clippings. Count each publisher once.";
    else {
      state.clippings.push({
        claim: clippingClaims[i].id,
        ids: clippingPins,
        teams: clippingTeams,
      });
      clippingPins = [];
      clippingTeams = null;
      $("#cut-feedback").textContent =
        i === 0
          ? "Filed. Now look for the specific citation step."
          : "The editor’s seal is on your export.";
      persist();
    }
  }
  cuttings();
  const id = b.dataset.clip
    ? '[data-clip="' + b.dataset.clip + '"]'
    : b.dataset.teams
      ? '[data-teams="' + b.dataset.teams + '"]'
      : "#cut-stamp";
  $(id)?.focus({ preventScroll: true });
});

$("#download").addEventListener("click", async () => {
  const ticket = {
    version: 1,
    ...state.paper,
    ...state.ride,
    orders: state.receipts,
    clippings: state.clippings,
  };
  try {
    await replay(ticket);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(ticket, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "utsushi-ticket.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    feedback = "Ticket saved. The harness replayed the evidence before export.";
  } catch {
    feedback =
      "The ticket could not be verified. Revisit the three floors to restore the evidence.";
  }
  show();
});
show();
