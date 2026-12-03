const el = (id) => document.getElementById(id);
async function open() {
  try {
    const result = await Promise.all(
      ["editor-runs.json", "pi-runs.json"].map(async (url) => {
        const r = await fetch("examples/fude/" + url);
        if (!r.ok) throw Error("Recording missing");
        return r.json();
      }),
    );
    const [cases, pi] = result;
    for (const c of cases) {
      el("which-case").add(new Option(c.label, c.label));
    }
    const titles = [
      "Read disk",
      "Read the open buffer",
      "Koko edits the open buffer",
      "Read disk again before saving",
      "Koko saves, then read disk",
    ];
    const seals = new Set();
    for (const c of cases) {
      try {
        if (localStorage.getItem("miko.fude.envelope." + c.label) === "true")
          seals.add(c.label);
      } catch {}
    }
    const current = () => cases.find((c) => c.label === el("which-case").value);
    const selected = () => current().wire[Number(el("envelope").value)];
    function envelopeName(frame) {
      const message = frame.message;
      const direction =
        frame.from === "agent" ? "Agent → editor" : "Editor → agent";
      return (
        direction +
        " · " +
        (message.method || "response") +
        (message.id === undefined ? " · notification" : " · ID " + message.id)
      );
    }
    function showEnvelope() {
      const frame = selected();
      el("envelope-line").textContent = envelopeName(frame);
      el("raw-envelope").textContent = JSON.stringify(frame.message, null, 2);
      el("postal-reply").textContent = "";
    }
    function renderSeals() {
      el("postal-seals").textContent =
        seals.size + " / " + cases.length + " envelope seals";
    }
    function checkEnvelope(absent) {
      const c = current();
      const callIndex = c.wire.findLastIndex(
        (f) => f.from === "agent" && f.message.method === "fs/read_text_file",
      );
      const responseIndex =
        callIndex < 0
          ? -1
          : c.wire.findIndex(
              (frame, i) =>
                i > callIndex &&
                frame.from === "editor" &&
                "result" in frame.message &&
                frame.message.id === c.wire[callIndex].message.id,
            );
      const right = absent
        ? callIndex < 0
        : responseIndex >= 0 && Number(el("envelope").value) === responseIndex;
      if (!right) {
        el("postal-reply").textContent =
          callIndex < 0
            ? "Look for an agent-to-editor fs/read_text_file request. A disk read inside the agent does not send one."
            : "Find the last agent-to-editor fs/read_text_file. Its result must travel back from the editor with the same ID.";
        return;
      }
      el("postal-reply").textContent = absent
        ? c.observations.length
          ? "Seal earned. The agent read disk locally. The editor sent no file response."
          : "Seal earned. The agent asked Koko for the draft and made no file read."
        : "Seal earned. The editor returned “" +
          c.wire[responseIndex].message.result.content +
          "” to the agent.";
      seals.add(c.label);
      try {
        localStorage.setItem("miko.fude.envelope." + c.label, "true");
      } catch {}
      renderSeals();
    }
    el("envelope").onchange = showEnvelope;
    el("file-envelope").onclick = () => checkEnvelope(false);
    el("no-envelope").onclick = () => checkEnvelope(true);
    function draw() {
      const c = cases.find((x) => x.label === el("which-case").value);
      el("capability").textContent = c.advertise
        ? "Editor offers fs.readTextFile"
        : "No fs.readTextFile capability";
      el("edition").textContent =
        c.requested === "draft"
          ? "Use the open invitation"
          : "Use the published invitation";
      el("observations").replaceChildren(
        ...c.observations.map((s) =>
          row(s.source + " returned “" + s.content + "”"),
        ),
      );
      if (!c.observations.length)
        el("observations").append(
          row("No file call was made. Michi asked Koko to share the draft."),
        );
      el("messages").replaceChildren(...c.updates.map((x) => row(x)));
      el("explain").textContent = "";
      el("envelope").replaceChildren(
        ...c.wire.map(
          (frame, i) =>
            new Option(i + 1 + ". " + envelopeName(frame), String(i)),
        ),
      );
      showEnvelope();
      renderSeals();
    }
    function row(text) {
      const node = document.createElement("li");
      node.textContent = text;
      return node;
    }
    for (const b of document.querySelectorAll("[data-source]"))
      b.onclick = () => {
        const c = cases.find((x) => x.label === el("which-case").value);
        const expected = c.observations.at(-1)?.source || "none";
        el("explain").textContent =
          b.dataset.source === expected
            ? "Yes. The recorded turn used " +
              {
                none: "no file reader and asked for the unavailable text.",
                disk: "the on-disk invitation.",
                editor: "the client’s editor buffer.",
              }[expected]
            : "Trace the read itself. Which participant supplied the text?";
      };
    el("pi-ledger").replaceChildren(
      ...pi.map((text, i) => row(titles[i] + " → " + text)),
    );
    el("which-case").onchange = draw;
    draw();
    el("ledger-controls").disabled = false;
  } catch {
    el("ledger-status").textContent =
      "The recording could not load. Reopen the ledger to try again.";
    el("reopen").hidden = false;
  }
}
el("reopen").onclick = () => {
  el("reopen").hidden = true;
  el("ledger-status").textContent = "";
  open();
};
open();
