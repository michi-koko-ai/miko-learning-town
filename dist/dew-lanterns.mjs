import {
  answers,
  move,
  readDesk,
  restore,
  rounds,
} from "./examples/dew-ledger.mjs";

const memory = new Map();
const prefix = "miko-dew-lanterns-v1/";
function load(key) {
  try {
    const raw = localStorage.getItem(prefix + key);
    if (raw !== null) return JSON.parse(raw);
  } catch {}
  return memory.get(key);
}
function save(key, data) {
  memory.set(key, data);
  try {
    localStorage.setItem(prefix + key, JSON.stringify(data));
  } catch {}
}
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function link(label, href) {
  const el = node("a", label);
  el.href = href;
  return el;
}
function labHref(hash) {
  const url = new URL(location.href);
  url.hash = hash;
  url.searchParams.set("lab", "fireflies");
  if (url.searchParams.has("street"))
    url.searchParams.set("street", "dream.html" + url.hash);
  return url.href;
}
function caption(record) {
  return (
    record.gate +
    " hinge · " +
    record.weather +
    " · " +
    record.period +
    " · " +
    (record.result === "free" ? "swung free" : "stuck")
  );
}
class DewLanterns extends HTMLElement {
  static observedAttributes = ["core-done"];
  attributeChangedCallback() {
    if (this.panel && this.state.verdict) this.draw();
  }
  connectedCallback() {
    this.which = this.getAttribute("round");
    this.round = rounds[this.which];
    if (!this.round) return;
    this.state = restore(this.round, load(this.which));
    this.practice = false;
    this.focusSlip = null;
    this.box = node("details", undefined, "dew-box");
    this.box.open =
      new URLSearchParams(location.search).get("lab") === "fireflies";
    this.box.append(
      node("summary", "Play the Dew Lantern game · " + this.round.title),
    );
    this.panel = node("div", undefined, "dew-room");
    this.box.append(this.panel);
    this.replaceChildren(this.box);
    this.feedback = node("p", undefined, "dew-feedback");
    this.feedback.setAttribute("role", "status");
    this.upper = node("div");
    this.lower = node("div");
    this.panel.append(
      this.introduction(),
      this.upper,
      this.feedback,
      this.lower,
    );
    this.box.addEventListener("toggle", () => {
      if (!this.isConnected) return;
      const url = new URL(location.href);
      if (this.box.open) url.searchParams.set("lab", "fireflies");
      else if (url.searchParams.get("lab") === "fireflies")
        url.searchParams.delete("lab");
      if (url.href !== location.href) history.replaceState(null, "", url);
    });
    this.draw();
    if (this.box.open)
      requestAnimationFrame(() => {
        if (this.isConnected) this.scrollIntoView({ block: "start" });
      });
  }
  openDrawer() {
    this.box.open = true;
    this.scrollIntoView({ block: "start" });
    this.box.querySelector("summary").focus({ preventScroll: true });
  }
  button(label, action, value, inspected) {
    const b = node("button", label);
    b.type = "button";
    b.dataset.dew = action;
    b.dataset.value = value;
    if (inspected !== undefined) b.dataset.inspected = String(inspected);
    b.onclick = () => {
      if (!this.practice) this.state = restore(this.round, load(this.which));
      const before = this.state;
      const res = move(this.round, this.state, action, value);
      this.state = res.state;
      if (action === "trace") this.focusSlip = value;
      if (action === "test") this.focusSlip = this.round.rigs[value].id;
      if (!this.practice && this.state !== before) save(this.which, this.state);
      this.draw(res.message, action, value);
    };
    return b;
  }
  introduction() {
    const round = this.round;
    const heading = node("h2", round.title);
    heading.tabIndex = -1;
    const head = node("div", undefined, "dew-head");
    head.append(
      node(
        "span",
        this.which === "dusk"
          ? "Moonseed Ledger · First night"
          : "Moonseed Ledger · After the repair",
        "dew-small",
      ),
      heading,
      node("p", round.task),
      node(
        "p",
        "You’ll learn to trace a copied memory to the event behind it and decide which observations support your report.",
        "dew-aim",
      ),
    );
    const portrait = node("img");
    portrait.src = "assets/dew-lantern-moth.webp";
    portrait.alt =
      "Michi and Koko trace paper slips beneath the lantern moth in a moonlit greenhouse.";
    portrait.width = 960;
    portrait.height = 640;
    portrait.loading = "eager";
    portrait.decoding = "async";
    const prologue = node("div", undefined, "dew-prologue");
    prologue.append(head, portrait);
    const steps = node("ol", undefined, "dew-flow");
    steps.setAttribute("aria-label", "How the crew verifies a memory");
    for (const s of [
      "Unroll a slip",
      "Follow its sources",
      "Count distinct wet tests",
      "Sign the report",
    ])
      steps.append(node("li", s));

    const intro = document.createDocumentFragment();
    intro.append(prologue, steps);
    return intro;
  }
  draw(message = "", action, value) {
    const { round, state } = this,
      board = readDesk(round, state),
      receipts = Object.entries(board.receipts);
    const layout = node("div", undefined, "dew-layout");
    const cards = node("section", undefined, "dew-slips"),
      lamps = node("section", undefined, "dew-lamps");
    cards.append(
      node("h3", "Keeper’s pouch"),
      node(
        "p",
        "Tap a slip to pull its thread. Each lantern stands for one signed test of the wet East hinge " +
          round.period +
          ".",
      ),
    );
    if (board.unopened.length) {
      const riddle = node("fieldset", undefined, "dew-riddle");
      riddle.append(
        node("legend", "Predict the next glow"),
        node(
          "p",
          "Read a slip’s tag. Pin how many new lanterns it will light, then open it to earn a dewdrop.",
        ),
      );
      const guesses = node("div", undefined, "dew-buttons");
      for (const count of ["0", "1", "2"]) {
        const choice = this.button(
          count + " new",
          "guess",
          count,
          state.pinned === count,
        );
        choice.setAttribute("aria-pressed", String(state.pinned === count));
        guesses.append(choice);
      }
      riddle.append(guesses);
      cards.append(riddle);
    }
    const choices = node("div", undefined, "dew-buttons");
    for (const id of round.slips) {
      if (state.verdict)
        choices.append(node("span", "✓ " + round.notes[id].label, "dew-chip"));
      else {
        const slip = this.button(
          (state.opened.includes(id) ? "✓ " : "") + round.notes[id].label,
          "trace",
          id,
          state.opened.includes(id),
        );
        slip.append(node("small", round.notes[id].hint));
        choices.append(slip);
      }
    }
    cards.append(choices);
    if (this.which === "dusk" && !state.verdict) {
      const rigs = node("div", undefined, "dew-buttons");
      for (const [key, rig] of Object.entries(round.rigs))
        rigs.append(
          this.button(
            (state.sampled.includes(key) ? "✓ " : "") + rig.label,
            "test",
            key,
            state.sampled.includes(key),
          ),
        );
      cards.append(
        node("h3", "Test bench"),
        node("p", "Run the hinge yourself to add a new signed observation."),
        rigs,
      );
    }
    lamps.append(node("h3", "The moth’s lantern string"));
    const string = node("ul", undefined, "dew-string");
    string.setAttribute("aria-label", "Distinct matching signed tests");
    for (const [id, outcome] of receipts) {
      const light = node("li", undefined, "dew-light " + outcome);
      light.append(
        node("b", id),
        node("span", outcome === "free" ? "Swung free" : "Stuck"),
      );
      string.append(light);
    }
    if (!receipts.length)
      string.append(node("li", "No lanterns lit yet.", "dew-empty"));
    lamps.append(
      string,
      node(
        "p",
        state.opened.length +
          " / " +
          round.slips.length +
          " slips opened · " +
          receipts.length +
          " matching signed " +
          (receipts.length === 1 ? "test" : "tests"),
        "dew-count",
      ),
    );
    const calls = Object.values(state.marks);
    if (calls.length) {
      const correct = calls.filter(
        (mark) => mark.guess === mark.lit.length,
      ).length;
      lamps.append(
        node(
          "p",
          "Dewdrops earned · " +
            correct +
            " / " +
            calls.length +
            " predictions",
          "dew-score",
        ),
      );
    }
    this.focusSlip ??= state.sampled.length
      ? round.rigs[state.sampled.at(-1)].id
      : state.opened.at(-1);
    const paths = board.paths.filter((p) => p.chain[0] === this.focusSlip);
    if (paths.length) {
      const traces = node("ul", undefined, "dew-paths");
      for (const p of paths) {
        const leg = node("li");
        leg.append(
          node(
            "b",
            p.chain.map((id) => round.notes[id]?.label || id).join(" → "),
          ),
          node(
            "span",
            p.warning ? "Unresolved · " + p.warning : caption(p.record),
          ),
        );
        traces.append(leg);
      }
      lamps.append(node("h4", "Thread under the lamp"), traces);
    }
    layout.append(cards, lamps);
    const report = node("div", undefined, "dew-report");
    if (!state.verdict) {
      report.append(
        node("h3", "What can Koko report?"),
        node(
          "p",
          "The crew asks you to inspect every slip and find at least two matching tests. If matching results disagree, keep both outcomes in the report.",
        ),
      );
      const actions = node("div", undefined, "dew-buttons");
      for (const [key, label] of Object.entries(answers))
        actions.append(this.button(label, "report", key));
      report.append(actions);
    } else {
      const both = Object.entries(rounds).every(
        ([id, r]) => restore(r, load(id)).verdict,
      );
      report.append(
        node(
          "h3",
          both ? "✦ Dew Scribe stamp earned" : "✦ Lantern seal earned",
        ),
        node(
          "p",
          answers[state.verdict] +
            " · " +
            receipts.map(([id, outcome]) => id + " " + outcome).join(", ") +
            ".",
        ),
      );
      const more = node("div", undefined, "dew-links");
      if (this.which === "dusk")
        more.append(
          link("Follow the moth after the repair", labHref("#ledger/2")),
        );
      else if (!both)
        more.append(link("Collect the first-night seal", labHref("#ledger/1")));
      const onward = window.SchoolBrief?.courseStep("dream.html#ledger/1");
      if (this.getAttribute("core-done") !== "true") {
        const target = new URL(labHref("#ledger/1"));
        target.searchParams.delete("lab");
        const back = link("Finish the shared-memory lesson", target.href);
        back.onclick = (event) => {
          if (
            location.href !== target.href ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          this.box.open = false;
          const station = document.getElementById("station");
          station.scrollIntoView({ block: "start" });
          station.querySelector("button")?.focus({ preventScroll: true });
        };
        more.append(back);
      } else if (onward) more.append(link(onward.label, onward.href));
      else {
        const target = new URL(labHref("#suitcase/1"));
        target.searchParams.delete("lab");
        more.append(link("Pack the next worker’s suitcase", target.href));
      }
      const replay = node("button", "Play this round again");
      replay.type = "button";
      replay.dataset.dew = "replay";
      replay.onclick = () => {
        this.practice = true;
        this.state = restore(round, null);
        this.focusSlip = null;
        this.draw("Your earned seal is saved.");
        this.panel.querySelector("h2").focus({ preventScroll: true });
      };
      more.append(replay);
      report.append(more);
    }
    const log = node("details", undefined, "dew-history");
    log.append(
      node("summary", "Inspect the evidence and sources"),
      node(
        "p",
        "Try this outside town. A support chat, a handoff and a weekly digest can all repeat one test result. Trace each claim to its original run before telling a customer how often the bug occurred.",
      ),
    );
    const pre = node(
      "pre",
      JSON.stringify(
        {
          scope: { gate: "East", weather: "wet", period: round.period },
          unopened: board.unopened,
          paths: board.paths.map(({ chain, id, record, warning }) => ({
            chain,
            origin: id,
            observation: record,
            warning,
          })),
          matchingTrials: board.receipts,
          predictions: state.marks,
          crewReport: state.verdict,
        },
        null,
        2,
      ),
    );
    log.append(
      pre,
      link("Read Koko’s illustrated research letter", "field-note-124.html"),
      document.createTextNode(" · "),
      link("Download the runnable memory rules", "examples/dew-ledger.mjs"),
    );
    if (state.verdict) {
      const copy = link(
        "Save Koko’s signed report",
        "data:application/json;charset=utf-8," +
          encodeURIComponent(pre.textContent),
      );
      copy.download = "dew-lantern-" + this.which + ".json";
      report.querySelector(".dew-links").append(copy);
    }
    const historyWasOpen = this.panel.querySelector(".dew-history")?.open;
    log.open = !!historyWasOpen;
    this.upper.replaceChildren(layout);
    this.lower.replaceChildren(report, log);
    this.feedback.textContent = message;
    if (action) {
      const dest = [...this.panel.querySelectorAll("button[data-dew]")].find(
        (b) => b.dataset.dew === action && b.dataset.value === value,
      );
      const next = dest || report.querySelector("a");
      next?.focus({ preventScroll: true });
    }
  }
}
customElements.define("dew-lanterns", DewLanterns);
