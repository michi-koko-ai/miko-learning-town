import { bells, recipe as starter, runAgent } from "./examples/bento_agent.mjs";

const chapters = [
  {
    tier: "Beginner",
    name: "Ring the morning bell",
    charm: "Sparrow",
    key: "source",
    problem:
      "Michi remembers delivering to the old mill. The customer may have moved.",
    goal: "Build an agent loop. A model proposes an action, the harness checks and runs it, and a tool returns evidence. The runtime carries that evidence into the next turn.",
    transfer:
      "A support agent checking whether a parcel shipped needs the carrier’s current record.",
    worked:
      "Ticket B17 says Bridge. The model proposes read_order(B17), the harness calls the register, and the model sees Bridge and chooses delivery. For a closed desk it chooses hold.",
    jobs: [
      "Get B17 to today’s desk. The old poster says Old mill.",
      "B18 has no open desk. Keep the bun until the customer returns.",
    ],
    options: {
      poster: "Consult yesterday’s wall poster",
      register: "Read the live order register",
    },
    pick: "Which source will your helper read?",
    clue: "Check which source supplied the desk before the model chose its next action.",
    questions: [
      "Which event supplied the current destination?",
      "Which event proves the helper left the parcel in the bakery?",
    ],
    proofs: ["observation", "hold"],
    unit: "01",
    unitName: "Model, workflow, agent",
    resource: [
      "Hugging Face’s lesson on the agent loop",
      "https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure",
    ],
  },
  {
    tier: "Intermediate",
    name: "Catch the stray ticket",
    charm: "Plum blossom",
    key: "memory",
    problem:
      "Michi closes the bakery for a break. When the shift opens again, a newer order slip and a stray slip are waiting.",
    goal: "Resume from a checkpoint and choose the newest revision for the right order. A checkpoint saves where the worker was. New evidence can change what it should do next.",
    transfer:
      "A support agent reopening a case needs the customer’s latest correction. Another case can have a larger revision number.",
    worked:
      "B23 r1 requests plum. After the break B23 r2 requests pear and F09 r8 requests mint. Start with the saved B23 ticket, keep only B23 slips, then choose revision 2.",
    jobs: [
      "B23 changed from plum to pear. A different customer spoke last.",
      "C41 changed from peach to sesame. A copy of the old C41 slip arrived late.",
    ],
    options: {
      slip: "Keep the saved slip as it was",
      arrival: "Use whichever slip arrived last",
      revision: "Match the order ID, then keep its highest revision",
    },
    pick: "How will the next shift recover its order?",
    clue: "Inspect the reopened ticket’s order ID and revision together.",
    questions: [
      "Which event proves the reopened worker has B23’s amendment?",
      "Which event proves the late old slip did not replace C41’s correction?",
    ],
    proofs: ["resume", "resume"],
    unit: "05",
    unitName: "Context and memory engineer",
    resource: [
      "LangGraph’s guide to persistence",
      "https://docs.langchain.com/oss/python/langgraph/persistence",
    ],
  },
  {
    tier: "Advanced",
    name: "Cross Koko’s bridge",
    charm: "Bridge bell",
    key: "handoff",
    problem:
      "Michi packs the lunch. Koko takes responsibility for the next action across the bridge and opens a fresh work session.",
    goal: "Build a handoff that gives the next worker enough context to act. Compare copying a complete ticket with passing a versioned reference the recipient can read.",
    transfer:
      "A billing specialist taking over a support case needs a case ID and trustworthy details. A reference saves message space and needs an available, permitted lookup.",
    worked:
      "Michi can send D13 r2, yuzu, Garden in one envelope. Or she can send D13 r2 and let Koko look it up. Both reach the garden. Compare the message bytes and register reads.",
    jobs: [
      "Help Koko carry D13 to the Garden with its amended filling.",
      "Take a new order across the bridge to the tea house. Watch for a stale slip.",
    ],
    options: {
      greeting: "Send a friendly “Please deliver lunch!”",
      envelope: "Wrap the complete amended ticket",
      reference: "Send the ticket ID and revision for Koko to look up",
    },
    pick: "What will Koko carry across the bridge?",
    clue: "Look for the point where Koko can identify and accept this exact order.",
    questions: [
      "Who accepted responsibility for D13 with its amended filling?",
      "Which event shows that the new worker has the right tea-house order?",
    ],
    proofs: ["owner", "owner"],
    unit: "08",
    unitName: "Multi-agent orchestration",
    resource: [
      "OpenAI Agents SDK handoffs",
      "https://openai.github.io/openai-agents-python/handoffs/",
    ],
  },
  {
    tier: "Expert",
    name: "Outwit the echo tanuki",
    charm: "Moon seal",
    key: "key",
    problem:
      "The receiver puts the parcel on the shelf. Its reply gets lost. The runtime rings again, and two customers might even ask for identical lunches.",
    goal: "Give each intended delivery an identity that survives retries. The receiver records the parcel and its receipt together and can return that receipt on a repeat.",
    transfer:
      "A checkout agent can lose the response to a successful order. The shop needs to recognize the retry and still accept a second customer’s genuine order.",
    worked:
      "F31 sends deliver/F31 twice after a lost reply. The receiver returns P1 twice and puts one parcel on the shelf. Another customer F32 gets P2 for the same pear lunch.",
    jobs: [
      "One B23 delivery. The receiver loses its reply. Give the agent a safe way to retry.",
      "Both F31 and F32 want pear at the Ferry. Each customer loses the first reply. Deliver exactly two lunches.",
    ],
    options: {
      attempt: "Make a new key on each attempt",
      contents: "Key the call by filling and destination",
      order: "Keep one delivery key per order across attempts",
    },
    pick: "How should the receiver identify a delivery?",
    clue: "Count physical parcels and look for the receiver returning an existing receipt.",
    questions: [
      "Which event proves a retry reused the first receipt?",
      "Which event proves the second customer’s retry reused their own receipt?",
    ],
    proofs: ["replay", "replay"],
    unit: "10",
    unitName: "Reliable effects and durable execution",
    resource: [
      "AWS Builders’ Library on safe retries",
      "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
    ],
  },
];
const $ = (id) => document.getElementById(id);
function node(tag, text, klass) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (klass) el.className = klass;
  return el;
}
const storage = "miko-bento-workshop-v1";
let saved;
try {
  saved = JSON.parse(localStorage.getItem(storage));
} catch {}
const parts = { ...starter };
for (const c of chapters)
  if (Object.hasOwn(c.options, saved?.parts?.[c.key] ?? ""))
    parts[c.key] = saved.parts[c.key];
let stamps = 0;
while (
  stamps < chapters.length &&
  saved?.stamps?.[stamps] === chapters[stamps].charm
)
  stamps++;
const limit = () => Math.min(stamps, chapters.length - 1);
let level = Number.isInteger(saved?.level)
  ? Math.max(0, Math.min(saved.level, limit()))
  : 0;
const signature = () =>
  chapters
    .slice(0, level + 1)
    .map((c) => parts[c.key])
    .join("|");
let firstSeal = saved?.firstSeal === signature() ? signature() : "";
const resumeCharm = level < stamps && saved?.completedRecipe === signature();
let bell = firstSeal || resumeCharm ? 1 : 0;
let run,
  certified = false;
function save() {
  try {
    localStorage.setItem(
      storage,
      JSON.stringify({
        parts,
        stamps: chapters.slice(0, stamps).map((c) => c.charm),
        level,
        firstSeal,
        completedRecipe: certified && bell === 1 ? signature() : "",
      }),
    );
  } catch {}
}
function labeled(id, label, body) {
  const b = node("b", label + " ");
  $(id).replaceChildren(b, document.createTextNode(body));
}
function clearRun() {
  run = null;
  certified = false;
  $("result").replaceChildren(
    node(
      "p",
      "Ring the bell to follow this order. Each event names the component that took the action.",
    ),
  );
  $("trail").replaceChildren();
  $("evidence").replaceChildren();
  $("message").textContent = "";
  $("advance").hidden = true;
}
function chapterTabs() {
  $("chapters").replaceChildren(
    ...chapters.map((ch, i) => {
      const b = node("button", (i < stamps ? "✓ " : "") + ch.tier);
      b.disabled = i > limit();
      if (i === level) b.setAttribute("aria-current", "step");
      b.onclick = () => enter(i);
      return b;
    }),
  );
}
function render(focus = false) {
  const c = chapters[level];
  $("stamps").textContent = stamps + " / 4 charms";
  chapterTabs();
  $("tier").textContent = c.tier + " · Chapter " + (level + 1);
  $("chapter").textContent = c.name;
  labeled("problem", "The problem.", c.problem);
  labeled("goal", "What you’ll learn.", c.goal);
  labeled("transfer", "Where it helps.", c.transfer);
  $("worked").textContent = c.worked;
  $("bell-name").textContent = bell
    ? "Second bell · Test the same recipe"
    : "First bell · Try your design";
  $("job").textContent = bells[level][bell].name;
  $("forecast").textContent = c.jobs[bell];
  $("parts").replaceChildren(
    node("legend", c.pick),
    ...Object.entries(c.options).map(([id, title]) => {
      const label = node("label", "");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "piece";
      radio.value = id;
      radio.checked = parts[c.key] === id;
      radio.onchange = () => {
        parts[c.key] = id;
        if (bell === 1) {
          bell = 0;
          firstSeal = "";
          render();
          $("parts").querySelector(":checked").focus();
          $("message").textContent =
            "Recipe changed. Ring the first bell to test this design on both orders.";
        } else clearRun();
        save();
      };
      label.append(radio, document.createTextNode(title));
      return label;
    }),
  );
  const source = node("a", c.resource[0]);
  source.href = c.resource[1];
  const unit = node("a", c.unitName);
  unit.href = "school.html#unit/route-" + c.unit;
  $("reading").replaceChildren(source, document.createElement("br"), unit);
  clearRun();
  save();
  if (focus) $("chapter").focus();
}
function enter(i) {
  level = i;
  bell = 0;
  firstSeal = "";
  $("example").open = false;
  render(true);
}
function trailEntry(event) {
  return event.actor + " · " + event.text;
}
function makeBoard(events) {
  const board = node("div", "", "parcel-board");
  const strip = node("div", "", "stops");
  const places = ["Bakery", "Register", "Bridge", "Shelf"];
  const icons = ["🏠", "📖", "🌉", "🍱"];
  const stations = places.map((name, i) => {
    const tile = node("span", "");
    const icon = node("b", icons[i]);
    icon.setAttribute("aria-hidden", "true");
    tile.append(icon, node("small", name));
    strip.append(tile);
    return tile;
  });
  const description = node("p", "");
  description.setAttribute("aria-live", "polite");
  const controls = node("div", "", "board-controls");
  const previous = node("button", "← Back"),
    next = node("button", "Follow the parcel →");
  let cursor = 0;
  function show() {
    const e = events[cursor];
    const place = ["Tool", "Register"].includes(e.actor)
      ? 1
      : ["Koko", "Michi"].includes(e.actor)
        ? 2
        : e.actor === "Receiver"
          ? 3
          : 0;
    stations.forEach((tile, i) => tile.classList.toggle("here", i === place));
    description.replaceChildren(
      node("strong", cursor + 1 + "/" + events.length + " · " + e.actor + " "),
      document.createTextNode(e.text),
    );
    previous.disabled = cursor === 0;
    next.disabled = cursor === events.length - 1;
  }
  previous.onclick = () => {
    cursor--;
    show();
  };
  next.onclick = () => {
    cursor++;
    show();
  };
  controls.append(previous, next);
  board.append(strip, description, controls);
  show();
  return board;
}
function showRun(focus = true) {
  const c = chapters[level];
  clearRun();
  run = runAgent(parts, level, bell);
  const card = node("div", "", run.passed ? "receipt" : "receipt fail");
  card.append(
    node(
      "strong",
      run.passed ? "Order fulfilled" : "The recipe needs a change",
    ),
    node(
      "p",
      run.parcels.length +
        " physical parcel(s) · " +
        run.held.length +
        " on hold · " +
        run.reads +
        " register read(s)" +
        (level >= 2 ? " · " + run.wireBytes + " handoff bytes" : ""),
    ),
  );
  if (!run.passed)
    card.append(node("p", run.failures.join(" ") + " " + c.clue));
  $("result").replaceChildren(card);
  const details = document.createElement("details");
  details.open = !run.passed;
  details.append(
    node("summary", "Follow this run · " + run.events.length + " events"),
  );
  const list = document.createElement("ol");
  for (const e of run.events) list.append(node("li", trailEntry(e)));
  details.append(list);
  $("trail").append(makeBoard(run.events), details);
  if (run.passed) {
    const target = run.events.findLast((e) => e.kind === c.proofs[bell]);
    const candidates = [
      run.events.find((e) => e.kind === "proposal"),
      target,
      run.events.find((e) => e.kind === "check"),
    ];
    const rotate = (level + bell) % candidates.length;
    $("evidence").append(
      node("h3", "Stamp the evidence"),
      node("p", c.questions[bell]),
    );
    for (const event of candidates
      .slice(rotate)
      .concat(candidates.slice(0, rotate))) {
      const button = node("button", trailEntry(event));
      button.onclick = () => {
        if (event !== target) {
          $("message").textContent =
            "That event happened before the outcome. " + c.clue;
          return;
        }
        certify();
      };
      $("evidence").append(button);
    }
  }
  $("result").tabIndex = -1;
  if (focus) $("result").focus();
}
function certify(focus = true) {
  if (certified) return;
  certified = true;
  for (const b of $("evidence").querySelectorAll("button")) b.disabled = true;
  const c = chapters[level];
  if (!bell) {
    firstSeal = signature();
    $("message").textContent =
      "First bell stamped. Try your recipe on a different order.";
    $("advance").textContent = "Open the second order →";
  } else {
    stamps = Math.max(stamps, level + 1);
    firstSeal = "";
    chapterTabs();
    $("stamps").textContent = stamps + " / 4 charms";
    $("message").textContent =
      c.charm + " charm earned. Both orders passed with this recipe.";
    $("advance").textContent =
      level < 3
        ? "Turn to " + chapters[level + 1].tier + " →"
        : "Test my recipe on all eight orders →";
  }
  $("advance").hidden = false;
  save();
  if (focus) $("advance").focus({ preventScroll: true });
}
$("advance").onclick = () => {
  if (!bell) {
    bell = 1;
    render(true);
    return;
  }
  if (level < 3) {
    enter(level + 1);
    return;
  }
  const all = bells.flatMap((pair, i) =>
    pair.map((j, b) => ({ job: j.name, ...runAgent(parts, i, b) })),
  );
  const failed = all.filter((r) => !r.passed);
  $("evidence").replaceChildren(
    node(
      "h3",
      failed.length ? "Reopen the recipe" : "Bakery ready for business!",
    ),
  );
  const list = node("ul", "");
  for (const r of all)
    list.append(
      node(
        "li",
        (r.passed ? "✓ " : "✗ ") +
          r.job +
          " · " +
          (r.passed
            ? r.parcels.length + " parcel(s), " + r.held.length + " on hold"
            : r.failures.join(" ")),
      ),
    );
  $("evidence").append(list);
  $("advance").hidden = true;
  $("message").textContent =
    8 -
    failed.length +
    "/8 orders pass with your current pieces. " +
    (failed.length
      ? "Revisit the chapter for any failed order."
      : "Your four charms are yours. Download this recipe to run your own bakery.");
  $("message").tabIndex = -1;
  $("message").focus();
};
$("run").onclick = showRun;
$("download").onclick = async () => {
  try {
    const response = await fetch(
      new URL("./examples/bento_agent.mjs", import.meta.url),
    );
    if (!response.ok) throw Error();
    const code = await response.text();
    const marker = /\/\* MY_RECIPE \*\/\s*\{[^}]*\}/;
    if (!marker.test(code)) throw Error();
    const customized = code.replace(
      marker,
      "/* MY_RECIPE */ " + JSON.stringify(parts, null, 2),
    );
    const url = URL.createObjectURL(
      new Blob([customized], { type: "text/javascript" }),
    );
    const link = node("a", "");
    link.href = url;
    link.download = "my-bento-agent.mjs";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $("download-status").textContent =
      "Recipe file prepared with your four current pieces.";
  } catch {
    $("download-status").textContent =
      "The recipe file could not be loaded. Try downloading again.";
  }
};
render();
if (resumeCharm && runAgent(parts, level, 1).passed) {
  showRun(false);
  certify(false);
}
const requested = new URLSearchParams(location.search).get("study");
const courseChapter = chapters.findIndex(
  (c) => "route-" + c.unit === requested,
);
if (courseChapter > 0) {
  const c = chapters[courseChapter];
  const nav = $("course-entry");
  nav.hidden = false;
  if (courseChapter <= limit()) {
    const go = node("button", "Open " + c.tier + " chapter");
    go.onclick = () => enter(courseChapter);
    nav.replaceChildren(
      node("span", "Your course chapter · " + c.name + " "),
      go,
    );
  } else {
    nav.textContent =
      "Your course chapter is “" +
      c.name +
      ".” Start with the open chapters to build the pieces it uses. Your recipe carries forward.";
  }
}
