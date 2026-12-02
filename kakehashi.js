(() => {
  const { capture, ledger, register } = JSON.parse(
    document.getElementById("records").textContent,
  );
  const el = (id) => document.getElementById(id);
  const say = (id, message) => {
    el(id).textContent = message;
  };
  const stamps = [
    "pair-messages",
    "pair-responses",
    "ledger-issued",
    "ledger-unissued",
    "stamp-vision",
    "stamp-textOnly",
  ];
  const prefix = "miko.kakehashi.v1.";
  const memoryOnly = new Set();
  const names = [
    "Anthropic booth",
    "OpenAI booth",
    "Blue shift",
    "Red shift",
    "Image booth",
    "Text-only booth",
  ];
  function updateStamps() {
    const earned = new Set(memoryOnly);
    try {
      for (const stamp of stamps) {
        if (localStorage.getItem(prefix + stamp) === JSON.stringify("earned"))
          earned.add(stamp);
      }
    } catch {}
    say(
      "seals",
      earned.size === stamps.length
        ? "6 of 6 bridge seals · Bridge Keeper! Both guests have their gates, the pass is accounted for and the stamp has evidence."
        : earned.size +
            " of 6 bridge seals · Earn one at each booth, envelope and stamp desk.",
    );
    el("album").replaceChildren(
      ...stamps.map((stamp, index) => {
        const li = document.createElement("li");
        li.textContent =
          names[index] + (earned.has(stamp) ? " · earned" : " · waiting");
        return li;
      }),
    );
  }
  function award(stamp) {
    try {
      localStorage.setItem(prefix + stamp, JSON.stringify("earned"));
    } catch {
      memoryOnly.add(stamp);
    }
    updateStamps();
  }
  window.addEventListener("storage", updateStamps);
  updateStamps();

  const paired = new Set();
  let selected = null;
  function currentBooth() {
    return capture.runs.paired[el("receiver").value];
  }
  function ticket(item, side, caption) {
    const button = document.createElement("button");
    const name = document.createElement("strong");
    const id = document.createElement("code");
    name.textContent = caption;
    id.textContent = item.id;
    button.append(name, id);
    button.dataset[side] = item.id;
    if (side === "call") button.setAttribute("aria-pressed", "false");
    return button;
  }
  function showBooth() {
    const booth = currentBooth();
    selected = null;
    paired.clear();
    el("calls").replaceChildren(
      ...booth.calls.map((item) =>
        ticket(item, "call", item.args.guest + " requests a gate"),
      ),
    );
    el("results").replaceChildren(
      ...booth.results.map((item) =>
        ticket(item, "result", item.blocks[0].text),
      ),
    );
    say("wire", JSON.stringify(booth.wire, null, 2));
    say(
      "pair-note",
      "Michi is holding two lookup tickets. Pick a guest to start.",
    );
    updatePlanks();
  }
  function updatePlanks() {
    say("pair-count", paired.size + " of 2 planks placed at this booth.");
    el("traveller").style.left = paired.size * 50 + "%";
    for (const button of el("calls").querySelectorAll("button")) {
      button.disabled = paired.has(button.dataset.call);
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.call === selected),
      );
    }
    for (const button of el("results").querySelectorAll("button"))
      button.disabled = paired.has(button.dataset.result);
  }
  el("calls").addEventListener("click", (event) => {
    const button = event.target.closest("[data-call]");
    if (!button) return;
    selected = button.dataset.call;
    say("pair-note", "Find the result marked " + selected + ".");
    updatePlanks();
  });
  el("results").addEventListener("click", (event) => {
    const button = event.target.closest("[data-result]");
    if (!button) return;
    if (!selected)
      return say(
        "pair-note",
        "First pick the guest whose gate you want to read.",
      );
    if (selected !== button.dataset.result)
      return say(
        "pair-note",
        "Those IDs belong to different tickets. Replies can arrive in either order. Follow the ID on the guest’s call.",
      );
    const guest = currentBooth().calls.find((item) => item.id === selected).args
      .guest;
    const gate = currentBooth().results.find((item) => item.id === selected)
      .blocks[0].text;
    paired.add(selected);
    selected = null;
    updatePlanks();
    say(
      "pair-note",
      guest +
        " goes to " +
        gate +
        ". " +
        (paired.size === 2
          ? "Both guests can cross. Try the other receiving booth."
          : "One plank down. Find the other guest’s reply."),
    );
    if (paired.size === 2) award("pair-" + el("receiver").value);
  });
  el("receiver").addEventListener("change", showBooth);
  showBooth();

  const actions = ["inspect", "handover", "same", "fresh", "assume"];
  let inspected = false;
  function reopen() {
    inspected = false;
    actions.forEach((id) => {
      el(id).disabled = false;
    });
    say("placeholder", capture.runs.missing.messages.results[0].blocks[0].text);
    say("registry", "The register is closed.");
    say(
      "ledger-note",
      "Michi sees the same missing reply at the start of each shift. Find evidence for one pass.",
    );
  }
  function shift() {
    return ledger[el("shift").value];
  }
  function finish(action, note, earned) {
    const run = shift()[action];
    say(
      "registry",
      "End of this replay · " +
        run.after.length +
        (run.after.length === 1 ? " pass" : " passes") +
        " in the register. " +
        (run.receipt === null
          ? "The clerk recovered no receipt."
          : "Returned receipt #" + run.receipt + "."),
    );
    say("ledger-note", note);
    actions.forEach((id) => {
      el(id).disabled = true;
    });
    if (earned) award("ledger-" + el("shift").value);
  }
  el("inspect").onclick = () => {
    inspected = true;
    const before = shift().inspect.before;
    say(
      "registry",
      before.length
        ? "Register opened · Order P17 already has pass #" + before[0] + "."
        : "Register opened · There is no pass for order P17.",
    );
    say(
      "ledger-note",
      before.length
        ? "The original issue committed before its reply went missing. Deliver the recorded pass."
        : "The tool stopped before it issued a pass. Issue P17 with its original key.",
    );
  };
  el("handover").onclick = () => {
    if (!inspected)
      return say(
        "ledger-note",
        "Open the register first. The missing message gives you no pass number to hand over.",
      );
    if (!shift().inspect.before.length)
      return say(
        "ledger-note",
        "The open register is empty. Use P17’s original operation key to issue one pass.",
      );
    finish(
      "inspect",
      "Koko gets the existing pass. The clerk recovered a receipt without issuing a second one.",
      true,
    );
  };
  el("same").onclick = () =>
    finish(
      "same-key",
      shift()["same-key"].before.length
        ? "P17’s original key returned the existing pass. This issuer remembers successful keys."
        : "The issuer recorded one new pass under P17’s original key. A repeat with that key returns the same pass.",
      true,
    );
  el("fresh").onclick = () =>
    finish(
      "fresh-key",
      shift()["fresh-key"].after.length > 1
        ? "The fresh key issued a second pass for the same order. Reopen the envelope and use the register or original key."
        : "A pass happened to be missing on this shift. A fresh key would create a duplicate if the first issue had committed. Reopen and try a recovery that works in both shifts.",
      false,
    );
  el("assume").onclick = () =>
    finish(
      "assume",
      "The chat placeholder cannot confirm the pass. Open the envelope again and recover an issuer receipt.",
      false,
    );
  el("again").onclick = reopen;
  el("shift").onchange = reopen;
  reopen();

  let lookedUp = false;
  function hasImage() {
    const mode = el("cap").value;
    return capture.runs.picture[
      mode === "vision" ? "messages" : mode
    ].results[0].blocks.some((block) => block.type === "image");
  }
  function showAttachment() {
    lookedUp = false;
    el("attachment").replaceChildren();
    if (hasImage()) {
      const img = document.createElement("img");
      img.src = "assets/paw.png";
      img.alt = "Ticket attachment showing one paw print";
      el("attachment").append(
        img,
        document.createTextNode(
          "Image attachment delivered to the receiving model.",
        ),
      );
    } else {
      say(
        "attachment",
        capture.runs.picture.textOnly.results[0].blocks[0].text,
      );
    }
    say("stamp-note", "Read the evidence that reached this booth.");
  }
  el("seek").onclick = () => {
    lookedUp = true;
    say(
      "stamp-note",
      "Ferry stamp register · Ticket " +
        register.ticket +
        " carries a " +
        register.mark +
        " stamp. Now report the mark.",
    );
  };
  el("paw").onclick = () => {
    if (!hasImage() && !lookedUp)
      return say(
        "stamp-note",
        "The text-only clerk received no pixels. Look up the written stamp record before reporting it.",
      );
    say(
      "stamp-note",
      hasImage()
        ? "The attached picture shows a paw. Koko accepts the stamped ticket."
        : "The register supports your answer. Koko gets her paw ticket even though the clerk received text alone.",
    );
    award("stamp-" + el("cap").value);
  };
  el("flower").onclick = () =>
    say(
      "stamp-note",
      hasImage() || lookedUp
        ? "Look again at the attachment or written register. What outline does the evidence show?"
        : "The receiver has no stamp evidence yet. Look up the written record.",
    );
  el("cap").onchange = showAttachment;
  showAttachment();
  for (const controls of document.querySelectorAll("fieldset.playable"))
    controls.disabled = false;
})();
