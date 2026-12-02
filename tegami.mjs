import {
  slips,
  providers,
  field,
  desk,
  good,
  makeRun,
  bindings,
  chunks,
  spool,
  pack,
  inspect,
  receipt,
} from "./examples/tegami.mjs";
const el = (id) => document.getElementById(id);
const node = (tag, txt) => {
  const n = document.createElement(tag);
  if (txt !== undefined) n.textContent = txt;
  return n;
};
const btn = (id, txt, fn) => {
  const b = node("button", txt);
  b.id = id;
  b.type = "button";
  b.onclick = fn;
  return b;
};
const stations = [
  "One letter home",
  "The backward mailbag",
  "The seal spool",
  "The paper tanuki",
  "My mailbag",
];
const aims = [
  "Follow one lookup from Michi’s request to the next model turn. Find the register fact that lets her answer.",
  "Lift one incoming letter, then tap the slot for the call it answers. Stamp the bag to see what each guest would hear.",
  "Turn the spool three clicks to receive a Gemini text part in pieces before a separate tool call. Keep its returned seal attached to the part that supplied it.",
  "Wire one counter that delivers three night shifts correctly. Read each outgoing history, fix the counter, and earn the lantern postmark.",
  "Choose a provider and a pair of guests, change the delivery order and inspect the history. Export a receipt and compare it with Pi’s actual adapter.",
];
const key = "miko-tegami-v1";
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
let saved = read(),
  g,
  downloadURL = "";
function save(update) {
  const live = read();
  saved = {
    ...saved,
    ...live,
    ...update,
    unlocked: Math.max(
      saved.unlocked || 0,
      live.unlocked || 0,
      update.unlocked || 0,
    ),
  };
  saved.badge = saved.unlocked >= 4;
  try {
    localStorage.setItem(key, JSON.stringify(saved));
  } catch {}
}
function start(i) {
  if (i > (saved.unlocked || 0)) return;
  let run = i === 0 || i === 2 ? makeRun("google") : makeRun();
  if (i === 4 && saved.run) {
    try {
      const s = saved.run;
      run = makeRun(s.provider, s.first, s.second, s.arrival, s.stream);
    } catch {}
  }
  g = {
    i,
    run,
    spot: 0,
    phase: 0,
    selected: null,
    slots: {},
    ticks: 0,
    bind: "call",
    memory: "overwrite",
    joined: false,
    waves: {},
    policy:
      i === 3
        ? { join: "position", memory: "overwrite", layout: "native" }
        : { ...good },
    packet: null,
    audit: null,
    msg: "",
    complete: false,
  };
  render();
}
function notify(t) {
  g.msg = t;
  el("reply").textContent = t;
}
function finish(text) {
  g.complete = true;
  g.msg = text;
  if (g.i < 4) save({ unlocked: g.i + 1 });
}
function showPacket(run, packet, trace = bindings(run, g.policy.join)) {
  g.run = run;
  g.packet = packet;
  g.trace = trace;
  g.audit = inspect(run, packet, trace);
}
function clean() {
  g.packet = null;
  g.audit = null;
  g.msg = "";
}
function title(t) {
  el("parlor").append(node("h3", t));
}
function words(t) {
  el("parlor").append(node("p", t));
}
function effect(t) {
  el("ledger").append(node("p", t));
}
function stamp(txt) {
  const n = node("span", txt);
  n.className = "seal";
  return n;
}
function act(id, txt, fn) {
  el("actions").append(btn(id, txt, fn));
}
function drawReview() {
  if (!g.audit) return;
  const audit = g.audit,
    box = el("review"),
    list = node("ul");
  for (const [name, ok] of [
    ["Provider format", audit.shape],
    ["Guest sees expected answer", audit.matched],
    ["Original receipt binding", audit.provenance],
    ...(g.run.provider === "anthropic"
      ? []
      : [["Returned metadata", audit.continuity]]),
  ]) {
    const li = node("li", (ok ? "Pass · " : "Retry · ") + name);
    li.className = ok ? "passed" : "failed";
    list.append(li);
  }
  box.append(
    list,
    ...audit.mail.map((r) =>
      node(
        "p",
        r.guest +
          " · " +
          r.slip +
          " receives “" +
          r.actual +
          "”" +
          (r.ok ? " ✓" : " · register says “" + r.expected + "”"),
      ),
    ),
  );
  if (audit.matched && audit.provenance === false)
    box.append(
      node(
        "p",
        "Both guests see the expected shelf. The runtime’s filing log still shows swapped receipts.",
      ),
    );
  if (g.i === 4 && g.trace)
    for (const t of g.trace)
      box.append(node("p", "Received " + t.source + " → filed " + t.filed));
}
function one() {
  title("Michi’s pickup window");
  const { calls, replies } = desk(g.run),
    c = calls[0];
  words(
    "Michi brings lunch slip " +
      c.slip +
      ". Yesterday’s shelf card says East Gate. Where is the lunch today?",
  );
  const steps = ["Goal", "Model proposes", "Tool observes", "Harness returns"];
  const strip = node("div");
  strip.className = "strip";
  steps.forEach((s, i) => {
    const t = node("span", s);
    if (i === g.phase) t.setAttribute("aria-current", "step");
    strip.append(t);
  });
  el("parlor").append(strip);
  if (g.phase >= 1) effect("Model proposal · check_locker({slip: K17})");
  if (g.phase >= 2) effect("Observed register reply · " + replies[0].text);
  if (g.phase === 0) {
    effect("No register result yet.");
    act("ask", "Ask the model for its next move", () => {
      g.phase = 1;
      g.msg = "The model proposed a lookup. Michi still needs the result.";
      render();
    });
  }
  if (g.phase === 1) {
    act("guess", "Send yesterday’s shelf card", () =>
      notify(
        "East Gate came from yesterday’s card. Open today’s register first.",
      ),
    );
    act("lookup", "Run the register tool", () => {
      g.phase = 2;
      g.msg =
        "The register returned a location. Send that result back with the call.";
      render();
    });
  }
  if (g.phase === 2)
    act("return-result", "Return the call and its observation", () => {
      g.phase = 3;
      showPacket(g.run, pack(g.run));
      finish(
        "Michi can now tell the guest “Locker 3”. This lookup is finished.",
      );
      render();
    });
  if (g.phase === 3)
    effect("Next model turn · tell Michi to collect the lunch at Locker 3.");
}
function cardButton(id, heading, detail, small, fn) {
  const b = btn(id, "", fn);
  b.className = "card";
  b.append(node("b", heading), node("span", detail), node("small", small));
  return b;
}
function sort() {
  const { calls, replies } = desk(g.run);
  title("Incoming from the register");
  words(
    "Both calls used check_locker. Read the call ID printed on each reply.",
  );
  const hand = node("div");
  hand.className = "hand";
  for (const [i, r] of replies.entries()) {
    const b = cardButton(
      "letter-" + i,
      "Arrival " + (i + 1),
      r.text,
      r.id,
      () => {
        g.selected = i;
        g.msg = "Letter lifted. Choose its call slot below.";
        render();
      },
    );
    b.setAttribute("aria-pressed", String(g.selected === i));
    if (g.selected === i) b.classList.add("selected");
    if (Object.values(g.slots).includes(i)) b.classList.add("used");
    b.disabled = g.complete;
    hand.append(b);
  }
  el("parlor").append(hand);
  const slotsBox = node("div");
  slotsBox.className = "slots";
  for (const [j, c] of calls.entries()) {
    const i = g.slots[j];
    const b = cardButton(
      "slot-" + j,
      slips[c.slip].guest + " · " + c.slip,
      c.id,
      i === undefined ? "Waiting for a letter" : replies[i].text,
      () => {
        if (g.selected === null) {
          notify("Lift an incoming letter before choosing a slot.");
          return;
        }
        for (const k of Object.keys(g.slots))
          if (g.slots[k] === g.selected) delete g.slots[k];
        g.slots[j] = g.selected;
        g.selected = null;
        clean();
        g.msg = "Letter filed. Stamp the bag when both slots are filled.";
        render();
      },
    );
    b.disabled = g.complete;
    slotsBox.append(b);
  }
  el("parlor").append(slotsBox);
  effect("Called first · " + calls[0].id + " for " + calls[0].slip);
  effect("Called second · " + calls[1].id + " for " + calls[1].slip);
  act("stamp-bag", "Stamp the mailbag", () => {
    if (Object.keys(g.slots).length !== 2) {
      notify("Each call slot needs one register reply.");
      return;
    }
    const packet = pack(g.run),
      outputs = packet.filter((x) => x.type === "function_call_output");
    for (const [slot, idx] of Object.entries(g.slots))
      outputs[idx].call_id = calls[+slot].id;
    showPacket(
      g.run,
      packet,
      outputs.map((o, i) => ({ source: replies[i].id, filed: o.call_id })),
    );
    if (g.audit.ok)
      finish(
        "Both cats received their own pickup. The ID stayed with its letter even when the second tool finished first.",
      );
    else
      g.msg =
        "The packet has valid-looking fields. Read who actually received each location, then refile the letters.";
    render();
  });
  el("stamp-bag").disabled = g.complete;
}
function select(id, txt, opts, val, change, disabled = false) {
  const label = node("label", txt),
    s = node("select");
  s.id = id;
  for (const [v, name] of opts) {
    const o = node("option", name);
    o.value = v;
    s.append(o);
  }
  s.value = val;
  s.disabled = disabled;
  s.onchange = () => change(s.value);
  label.append(s);
  return label;
}
function switches() {
  const f = node("div");
  f.className = "switches";
  el("parlor").append(f);
  return f;
}
function spindle() {
  title("Wind a three-piece message");
  words(
    "A seal is opaque provider metadata. Keep it exactly as returned. Michi says “I’ll check the register.” Later text pieces can arrive without repeating the seal. Her separate tool call carries its own seal.",
  );
  const f = switches();
  f.append(
    select(
      "retain",
      "Spool rule",
      [
        ["overwrite", "Replace on every piece"],
        ["keep", "Keep the last supplied seal"],
      ],
      g.memory,
      (v) => {
        g.memory = v;
        render();
      },
      g.ticks > 0,
    ),
    select(
      "bind",
      "Attach the seal to",
      [
        ["call", "Original model text part"],
        ["reply", "New tool response part"],
      ],
      g.bind,
      (v) => {
        g.bind = v;
        render();
      },
      g.ticks > 0,
    ),
  );
  const received = chunks(g.run).slice(0, g.ticks),
    states = spool(received, g.memory);
  if (!received.length) effect("Empty spool · awaiting Koko’s first piece.");
  for (const [i, ch] of received.entries())
    effect(
      "Piece " +
        (i + 1) +
        " · " +
        ch.piece +
        " · " +
        (ch.seal ? "seal supplied" : "no seal supplied") +
        " · spool " +
        (states[i] ? "holds seal" : "empty"),
    );
  el("parlor").append(
    stamp(states.at(-1) ? "Original seal held" : "Spool empty"),
  );
  if (g.ticks < 3)
    act("wind", "Wind piece " + (g.ticks + 1), () => {
      g.ticks++;
      g.msg = "Read the ledger before the next click.";
      render();
    });
  if (g.ticks === 3 && !g.complete)
    act("seal", "Seal the outgoing history", () => {
      const packet = pack(g.run, { ...good, memory: g.memory }),
        part = packet[1].parts[0];
      if (g.bind === "reply" && part.thoughtSignature) {
        packet[2].parts[0].thoughtSignature = part.thoughtSignature;
        delete part.thoughtSignature;
      }
      showPacket(g.run, packet);
      if (g.audit.ok)
        finish(
          "The original text part still carries its seal. Pi’s Google adapter can keep that association across later pieces.",
        );
      else
        g.msg =
          g.memory === "overwrite"
            ? "The final piece had no seal. Rewind and keep the last supplied value."
            : "The seal landed on Koko’s reply. Rewind and keep it with Michi’s original text part.";
      render();
    });
  if (!g.complete)
    act("rewind", "Rewind the spool", () => {
      g.ticks = 0;
      clean();
      render();
    });
}
const nights = {
  anthropic: () => makeRun("anthropic", "K17", "H11", "reverse"),
  google: () => makeRun("google", "R08", "M22", "ordered", "late"),
  openai: () => makeRun("openai", "M22", "K17", "reverse"),
};
function policyControls() {
  const f = switches();
  const change = (k, v) => {
    g.policy[k] = v;
    g.waves = {};
    g.complete = false;
    clean();
    g.msg =
      g.i === 3
        ? "Wiring changed. Test all three mail routes with these settings."
        : "Wiring changed. Sort this mail run again.";
    render();
  };
  f.append(
    select(
      "join",
      "Pair a reply using",
      [
        ["id", "Original call ID"],
        ["position", "Arrival position"],
      ],
      g.policy.join,
      (v) => change("join", v),
    ),
    select(
      "memory",
      "Returned metadata",
      [
        ["keep", "Keep with original model item"],
        ["overwrite", "Discard on the next blank piece"],
      ],
      g.policy.memory,
      (v) => change("memory", v),
    ),
    select(
      "layout",
      "Outgoing history",
      [
        ["native", "Use each provider’s structure"],
        ["text", "Send only the chat transcript"],
      ],
      g.policy.layout,
      (v) => change("layout", v),
    ),
  );
}
function boss() {
  title("The paper tanuki’s three shutters");
  words(
    "The tanuki mixed three mail routes. Wire the counter once, then open each shutter. A changed switch clears the test stamps for that wiring.",
  );
  policyControls();
  for (const [key, getRun] of Object.entries(nights))
    act("night-" + key, (g.waves[key] ? "✓ " : "") + providers[key], () => {
      const run = getRun();
      showPacket(run, pack(run, g.policy));
      g.waves[key] = g.audit.ok;
      const won = Object.keys(nights).every((k) => g.waves[k]);
      if (won)
        finish(
          "The tanuki returns the plum lantern postmark. These settings delivered all three routes.",
        );
      else
        g.msg = g.audit.ok
          ? "Mail delivered. Open the remaining shutters with the same wiring."
          : !g.audit.shape
            ? "The display text lost the provider’s structured calls. Change the outgoing history switch."
            : !g.audit.matched
              ? "Two replies have traded guests. Check how the counter binds a reply to its call."
              : "The next turn lost an item or its seal. Keep the metadata with the original model item.";
      render();
    });
  effect(
    Object.values(g.waves).filter(Boolean).length +
      " of 3 shutters stamped for this wiring.",
  );
  if (g.packet) effect("Last shutter · " + providers[g.run.provider]);
}
function workshop() {
  title("Deal a fresh mail run");
  words(
    "Choose a route and stamp a bag. Compare the guest ledger with the outgoing API history. A wrong delivery can still look like well-formed API data.",
  );
  const r = g.run,
    f = switches();
  const update = (k, v) => {
    const next = { ...r, [k]: v };
    if (next.first === next.second) {
      if (k === "first") next.second = r.first;
      else next.first = r.second;
    }
    g.run = makeRun(
      next.provider,
      next.first,
      next.second,
      next.arrival,
      next.stream,
    );
    save({ run: g.run });
    clean();
    render();
  };
  f.append(
    select("provider", "Route", Object.entries(providers), r.provider, (v) =>
      update("provider", v),
    ),
  );
  const keys = Object.entries(slips).map(([k, s]) => [k, k + " · " + s.guest]);
  f.append(
    select("first", "First slip", keys, r.first, (v) => update("first", v)),
  );
  if (r.provider !== "google")
    f.append(
      select("second", "Second slip", keys, r.second, (v) =>
        update("second", v),
      ),
      select(
        "arrival",
        "Arrival order",
        [
          ["ordered", "First call then second"],
          ["reverse", "Second call then first"],
        ],
        r.arrival,
        (v) => update("arrival", v),
      ),
    );
  else
    f.append(
      select(
        "stream",
        "Seal arrives",
        [
          ["early", "First piece"],
          ["late", "Middle piece"],
          ["absent", "No text seal supplied"],
        ],
        r.stream,
        (v) => update("stream", v),
      ),
    );
  policyControls();
  act("deliver", "Sort and inspect my mail", () => {
    showPacket(g.run, pack(g.run, g.policy));
    g.msg = g.audit.ok
      ? "This history delivered the order. Unfold it or export your mail receipt."
      : "Check the failed ledger entries. You can export this attempt and compare it with Pi’s packing.";
    render();
  });
  act("twins", "Try two slips at the same locker", () => {
    g.run = makeRun("openai", "K17", "S14", "reverse");
    g.policy = { ...good, join: "position" };
    save({ run: g.run });
    showPacket(g.run, pack(g.run, g.policy));
    g.msg =
      "Both slips say Locker 3. Compare the guest answers with the filing log, then repair the binding.";
    render();
  });
  const { calls, replies } = desk(r);
  for (const c of calls) effect("Requested · " + c.slip + " · " + c.id);
  for (const [i, s] of replies.entries())
    effect("Arrival " + (i + 1) + " · " + s.id + " · " + s.text);
}
function arrangeRoom() {
  const nav = el("room-nav");
  nav.replaceChildren();
  nav.className = "";
  const carry =
    g.i === 1 && g.selected !== null ? desk(g.run).replies[g.selected].id : "";
  el("walk-cat").dataset.mail = carry ? "✉ " + carry : "";
  el("koko-hint").style.left = g.spot === 2 ? "63%" : "87%";
  const positions = [18, 50, 82];
  const place = (b, idx) => {
    if (!b) return;
    b.dataset.window = String(idx);
    const old = b.onclick;
    b.onclick = () => {
      g.spot = idx;
      el("walk-cat").style.left = positions[idx] + "%";
      old?.();
    };
    nav.append(b);
  };
  if (g.i === 0) {
    const prompts = ["Model window", "Register window", "Dispatch window"];
    const hints = [
      "The model proposes a lookup before the tool runs.",
      "The register can return a location once the lookup is requested.",
      "Dispatch returns the actual tool observation to the model.",
    ];
    ["ask", "lookup", "return-result"].forEach((id, i) => {
      const b =
        el(id) || btn("window-" + i, prompts[i], () => notify(hints[i]));
      b.textContent = prompts[i];
      if (g.phase === i) b.setAttribute("aria-current", "step");
      place(b, i);
    });
  } else if (g.i === 1) {
    nav.className = "two";
    [0, 1].forEach((i) => place(el("slot-" + i), i ? 2 : 0));
  } else if (g.i === 2) {
    if (el("wind")) place(el("wind"), 1);
    if (el("seal")) place(el("seal"), 2);
  } else if (g.i === 3) {
    ["anthropic", "google", "openai"].forEach((key, i) => {
      const b = el("night-" + key);
      b.textContent =
        (g.waves[key] ? "✓ " : "") +
        {
          anthropic: "Claude shutter",
          google: "Gemini shutter",
          openai: "OpenAI shutter",
        }[key];
      place(b, i);
    });
  } else if (el("deliver"))
    place(
      el("deliver"),
      { anthropic: 0, google: 1, openai: 2 }[g.run.provider],
    );
  el("walk-cat").style.left = positions[g.spot] + "%";
}
el("room").onclick = (e) => {
  if (e.target.closest("#koko-hint")) return;
  const box = el("room").getBoundingClientRect(),
    pos = Math.max(
      0,
      Math.min(2, Math.floor(((e.clientX - box.left) / box.width) * 3)),
    );
  const action = el("room-nav").querySelector('[data-window="' + pos + '"]');
  if (action && !action.disabled) action.click();
  else {
    g.spot = pos;
    el("walk-cat").style.left = [18, 50, 82][pos] + "%";
    notify(
      "Michi walked to the " +
        ["peach", "register", "indigo"][pos] +
        " counter.",
    );
  }
};
const kokoControl = el("koko-control");
kokoControl?.replaceWith(kokoControl.content);
el("koko-hint").onclick = () => {
  const hints = [
    [
      "Walk Michi to the model window for a proposal.",
      "Now take that proposal to the register window.",
      "Bring the observed location to the dispatch window.",
      "The lookup answered the question. You can stop.",
    ][g.phase],
    "Pick up one letter and look for the same call ID on a guest’s slot. The tool name is printed on both requests.",
    "An empty piece can leave the earlier seal on the spool. The text and tool call each keep their own seal.",
    "Check the three marks separately. A well-formed bag can still give each cat the other guest’s answer.",
    "Try changing only the arrival order. Then compare the outgoing ID and the guest’s location.",
  ];
  el("hint-text").textContent = "Koko · " + hints[g.i];
  el("hint-text").hidden = false;
};
function render() {
  const focus = document.activeElement?.id;
  if (downloadURL) {
    URL.revokeObjectURL(downloadURL);
    downloadURL = "";
  }
  el("title").textContent = stations[g.i];
  el("aim").textContent = aims[g.i];
  el("badge").textContent = saved.badge
    ? "Plum lantern postmark earned"
    : (saved.unlocked || 0) + " of 4 shifts cleared";
  for (const id of ["parlor", "ledger", "actions", "finish", "review"])
    el(id).replaceChildren();
  el("hint-text").hidden = true;
  [one, sort, spindle, boss, workshop][g.i]();
  arrangeRoom();
  el("reply").textContent = g.msg;
  drawReview();
  el("wire").hidden = !g.packet;
  if (g.packet) {
    el("wire-caption").textContent =
      providers[g.run.provider] +
      " · " +
      field[g.run.provider] +
      " array in this example";
    el("payload").textContent = JSON.stringify(g.packet, null, 2);
  }
  if (g.complete && g.i < 4) {
    el("finish").append(
      stamp(g.i === 3 ? "Plum lantern postmark" : "Shift stamped"),
      document.createTextNode(" "),
      btn("next", "Next · " + stations[g.i + 1] + " →", () => {
        start(g.i + 1);
        el("title").focus({ preventScroll: true });
      }),
    );
  }
  if (g.i === 4 && g.packet) {
    const data = receipt(g.run, g.policy);
    downloadURL = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = node("a", "Download my mail receipt");
    a.className = "receipt-link";
    a.href = downloadURL;
    a.download = "tegami-mail.json";
    el("finish").append(a);
  }
  el("chapters").replaceChildren(
    ...stations.map((t, i) => {
      const b = btn("shift-" + i, t, () => start(i));
      b.disabled = i > (saved.unlocked || 0);
      if (i === g.i) b.setAttribute("aria-current", "step");
      return b;
    }),
  );
  if (focus && !el(focus)?.disabled) el(focus)?.focus({ preventScroll: true });
}
const study = new URLSearchParams(location.search).get("study");
if (study === "route-12")
  document.querySelector("[data-study-return]").textContent =
    "Coding-agent engineering course";
start(Math.min(4, Math.max(0, Number(saved.unlocked) || 0)));
