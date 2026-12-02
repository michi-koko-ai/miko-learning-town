import {
  openTill,
  move,
  restore,
  fixtures,
  formulas,
} from "./examples/till-repair.mjs";
const key = "miko-till-window-v1";
const sources = {
  pi: {
    name: "Pi / pi-mono",
    title: "Give the tool a usable argument",
    body: 'Pi’s author describes typed tool definitions and checking the arguments supplied by a model. Here the test tool expects a fixture number. Try the quoted "2" and the number 2, then check whether a test actually ran.',
    source: "https://mariozechner.at/posts/2025-11-30-pi-coding-agent/",
    ref: "Pi creator’s engineering walkthrough",
  },
  claude: {
    name: "Claude Code",
    title: "Check the workspace after an edit",
    body: "Anthropic describes a cycle of gathering context, acting and verifying. Here Michi reads till.js, proposes a change, applies it and tests the updated file. Try the constant 6. It fixes the bun order, but the tea order costs 12.",
    source: "https://code.claude.com/docs/en/how-claude-code-works",
    ref: "Anthropic’s Claude Code architecture guide",
  },
  codex: {
    name: "OpenAI Codex",
    title: "Give the next turn its tool output",
    body: "OpenAI’s description of Codex follows a model request into a tool call and back into the next model input. In this example the runtime matches the output to the request that produced it. Try attaching a previous ticket number before attaching the current one.",
    source: "https://openai.com/index/unrolling-the-codex-agent-loop/",
    ref: "OpenAI’s Codex loop walkthrough",
  },
};
const button = (id, label, v, disabled) =>
  '<button type="button" data-till="' +
  id +
  '"' +
  (v !== undefined ? ' data-value="' + v + '"' : "") +
  (disabled ? " disabled" : "") +
  ">" +
  label +
  "</button>";
export function showTill(root) {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {}
  let log = Array.isArray(saved?.log) ? saved.log : [];
  let state = restore(log),
    lens = Object.hasOwn(sources, saved?.lens) ? saved.lens : "claude";
  let storageOK = true;
  function keep() {
    try {
      localStorage.setItem(key, JSON.stringify({ log, lens }));
    } catch {
      storageOK = false;
    }
  }
  function describe() {
    if (state.done)
      return "The till is fixed. Take the repair receipt into the harness curriculum.";
    if (state.pending)
      return "Match the waiting test output to the request that produced it.";
    if (state.proposal)
      return "The suggested formula is waiting. Apply it to change the working copy.";
    if (!state.read)
      return "Start by reading the till file. The shop’s report tells you the symptom.";
    if (state.receipts.some((r) => r.revision === state.revision && !r.pass))
      return "Read the failed test. Choose a formula that works for every order.";
    if (state.formula === "add")
      return "Run the bun order to reproduce the bug or propose a repair.";
    return "Run the three orders against this revision, attach each result, then sign the repair.";
  }
  function receipt(f, i) {
    const r = state.receipts.find((r) => r.fixture === i + 1);
    const status = r
      ? r.revision === state.revision
        ? r.pass
          ? "PASS"
          : "FAIL"
        : "OLD"
      : "UNTESTED";
    return (
      '<tr><th scope="row">' +
      f.id +
      "</th><td>" +
      f.count +
      " × " +
      f.unit +
      "</td><td>" +
      f.expected +
      '</td><td data-mark="' +
      status +
      '">' +
      status +
      (r ? " · " + r.actual + " at r" + r.revision : "") +
      "</td></tr>"
    );
  }
  function render(focus) {
    const s = state,
      view = sources[lens],
      block = Boolean(s.pending) || s.done;
    const rows = fixtures.map(receipt).join("");
    const history = s.events
      .map((e) => "<li><b>" + e.kind + "</b> · " + e.message + "</li>")
      .join("");
    const stage =
      s.done || s.receipts.filter((r) => r.revision === s.revision).length === 3
        ? 4
        : s.pending || (s.revision > 1 && !s.proposal)
          ? 3
          : s.proposal
            ? 2
            : s.read
              ? 1
              : 0;
    const phases = [
      "Read file",
      "Propose edit",
      "Apply edit",
      "Return test output",
      "Verify revision",
    ];
    const tabs = Object.entries(sources)
      .map(
        ([id, v]) =>
          '<button type="button" data-till="lens" data-value="' +
          id +
          '" aria-pressed="' +
          (lens === id) +
          '">' +
          v.name +
          (s.paws[id] ? " ✓" : "") +
          "</button>",
      )
      .join("");
    root.innerHTML =
      '<article id="till-window"><div class="till-head"><div><p class="till-kicker">Bell Bakery · Harness lesson</p><h1>Michi’s clockwork till</h1><p><b>The problem</b> Koko buys two buns at three bells each. The till asks for five. Can you repair it and prove it works on a different order?</p><p><b>What you’ll learn</b> A coding agent works toward a goal over several turns. Its model proposes an edit. Its harness checks and calls tools such as file readers and tests. Its runtime keeps each result with the right revision.</p>' +
      button(
        "bench",
        s.read ? "Go to my working copy" : "Open Koko’s till file",
      ) +
      '</div><img alt="Michi and Koko at the clockwork repair bench." src="assets/karakuri-repair.webp"></div><ol class="till-flow" aria-label="The coding-agent loop">' +
      phases
        .map(
          (p, i) =>
            "<li" +
            (stage === i ? ' aria-current="step"' : "") +
            ">" +
            p +
            "</li>",
        )
        .join("") +
      '</ol><p class="till-next" id="till-next">' +
      describe() +
      '</p><div class="till-grid"><section id="till-file" class="till-card" tabindex="-1"><h2>Working copy</h2><p>Browser working copy · <b>till.js · r' +
      s.revision +
      '</b></p><pre id="till-code">' +
      (s.read
        ? "function total(unit, count) {\n  return " +
          formulas[s.formula].text +
          ";\n}"
        : "The till file is closed.") +
      '</pre><div class="till-actions">' +
      button("read", "Read till.js", undefined, block) +
      '</div><p><b>Model proposal</b> Choose the edit the harness should consider.</p><div class="till-actions">' +
      button("propose", "Always return 6", "six", block || !s.read) +
      button(
        "propose",
        "Multiply price by count",
        "multiply",
        block || !s.read,
      ) +
      '</div><p id="till-draft">' +
      (s.proposal
        ? "Draft for r" +
          s.proposal.base +
          " → return " +
          formulas[s.proposal.formula].text +
          "."
        : "No edit waiting.") +
      "</p>" +
      button("apply", "Apply proposed edit", undefined, block || !s.proposal) +
      '</section><section class="till-card"><h2>Test kitchen</h2><table><caption>Independent order slips · all amounts in bells</caption><thead><tr><th>Order</th><th>Count × price</th><th>Due</th><th>Tool result</th></tr></thead><tbody>' +
      rows +
      '</tbody></table><div class="till-actions">' +
      fixtures
        .map((f, i) =>
          button("fixture", "Test " + f.id, i + 1, block || !s.read),
        )
        .join("") +
      "</div><p><b>Tool argument</b> The test number must be an integer.</p>" +
      button("string", 'Try quoted "2"', undefined, block || !s.read) +
      '<div id="till-pending">' +
      (s.pending
        ? "<p><b>Waiting output</b> " +
          s.pending.callId +
          " · r" +
          s.pending.revision +
          " · " +
          fixtures[s.pending.fixture - 1].id +
          " returned " +
          s.pending.actual +
          '</p><div class="till-actions">' +
          button("old", "Attach previous ticket") +
          button("attach", "Attach " + s.pending.callId) +
          "</div>"
        : "<p>Attached results appear in the table above.</p>") +
      "</div>" +
      button("finish", "Sign the repair", undefined, s.done) +
      '</section></div><p id="till-status" role="status">' +
      (s.events.at(-1)?.message ||
        "Koko has put the original bun slip on the counter.") +
      '</p><section class="till-card" id="till-lenses"><h2>How do real coding harnesses do this?</h2><p>Choose a lens on the same repair. The browser runs the arithmetic locally. Tool names, tickets and tests here belong to the town simulation.</p><div class="till-tabs" aria-label="Harness examples">' +
      tabs +
      "</div><h3>" +
      view.title +
      "</h3><p>" +
      view.body +
      '</p><p><a href="' +
      view.source +
      '" target="_blank" rel="noopener">' +
      view.ref +
      ' ↗</a></p></section><details class="till-card"><summary>Read the runtime’s recent events</summary><ol>' +
      (history || "<li>No tool has run yet.</li>") +
      "</ol></details>" +
      (s.done
        ? '<section class="till-seal"><img src="assets/paw.png" width="40" height="40" alt=""><h2>Clockwork baker’s seal ✿</h2><p>One edit revision, three independent passing orders. Your receipt records the tested function and its outputs.</p>' +
          button("download", "Save repair receipt") +
          ' · <a download href="examples/till-repair.mjs">Download the runnable harness</a><p>Replay your saved run with Node · <code>node till-repair.mjs clockwork-till-repair.json</code></p></section>'
        : "") +
      '<p><a href="shiori.html?from=till">Read the same register through Pi, Claude Code and Codex →</a> · <a href="field-note-115.html">Read the illustrated field letter</a> · <a href="school.html#unit/route-04">Continue the harness course</a> · <a href="walk.html#at/playhouse.html%23bakery">Back to the bakery</a></p>' +
      (storageOK
        ? ""
        : "<p>Progress is available in this tab. This browser could not save it to the device.</p>") +
      "</article>";
    if (focus) {
      let next = root.querySelector(focus);
      if (!next || next.disabled) next = root.querySelector("#till-status");
      if (next?.id === "till-status") next.tabIndex = -1;
      next?.focus({ preventScroll: true });
    }
  }
  function handle(e) {
    const b = e.target.closest("button[data-till]");
    if (!b || !root.contains(b)) return;
    const k = b.dataset.till,
      v = b.dataset.value;
    if (k === "bench") {
      if (!state.read) {
        state = move(state, "read");
        log.push(["read"]);
        keep();
        render();
      }
      const file = root.querySelector("#till-file");
      file.scrollIntoView({ block: "start" });
      file.focus({ preventScroll: true });
      return;
    }
    if (k === "lens") {
      lens = v;
      keep();
      render('[data-till="lens"][data-value="' + lens + '"]');
      return;
    }
    if (k === "download") {
      const blob = new Blob(
        [
          JSON.stringify(
            {
              ticket: "TILL-r" + state.revision,
              formula: formulas[state.formula].text,
              revision: state.revision,
              tests: state.receipts,
              actions: log,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      );
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "clockwork-till-repair.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    const action =
      k === "string"
        ? ["fixture", "2"]
        : k === "fixture"
          ? ["fixture", Number(v)]
          : k === "attach"
            ? ["attach", state.pending?.callId]
            : k === "old"
              ? ["attach", "till-" + (state.sequence - 1)]
              : [k, v ?? null];
    const next = move(state, ...action);
    if (next === state) return;
    state = next;
    log.push(action);
    keep();
    render('[data-till="' + k + '"]' + (v ? '[data-value="' + v + '"]' : ""));
  }
  render();
  root.addEventListener("click", handle);
  return () => root.removeEventListener("click", handle);
}
