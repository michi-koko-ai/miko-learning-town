const shifts = ["arrival", "ribbon", "quiet"];
const checks = ["name", "seal", "bare"];
const copy = (value) => structuredClone(value);
const tag = (version) => '"board-' + version + '"';

export function playPress(shift, actions) {
  if (!shifts.includes(shift) || !Array.isArray(actions) || actions.length > 96)
    throw Error("Unknown rehearsal");
  let board = { guests: ["Miso", "Yuzu"], fee: 2, ribbon: "white" },
    revision = 0,
    slip = null,
    opened = false,
    outcome = "playing";
  const events = [];
  for (const action of actions) {
    if (outcome !== "playing") throw Error("This rehearsal has ended");
    if (action === "read") {
      slip = { tag: tag(revision), board: copy(board) };
      events.push({
        actor: "Michi",
        method: "GET",
        status: 200,
        ...copy(slip),
      });
      continue;
    }
    if (
      !slip ||
      !action ||
      !Number.isInteger(action.slot) ||
      action.slot < 0 ||
      action.slot >= slip.board.guests.length ||
      !checks.includes(action.check)
    )
      throw Error("Choose a tile from a read slip");
    if (!opened) {
      opened = true;
      if (shift !== "quiet") {
        if (shift === "arrival") board.guests.unshift("Sora");
        else board.ribbon = "red";
        events.push({
          actor: "Koko",
          method: "PATCH",
          status: 200,
          tag: tag(++revision),
          board: copy(board),
        });
      }
    }
    const prev = copy(board),
      slot = action.slot,
      check = action.check;
    let status = 200;
    if (check === "seal" && slip.tag !== tag(revision)) status = 412;
    else if (check === "name" && board.guests[slot] !== "Yuzu") status = 409;
    else {
      board.ribbon = "gold";
      board.guests.splice(slot, 1);
      revision++;
      outcome = prev.guests[slot] === "Yuzu" ? "delivered" : "wrong-guest";
    }
    events.push({
      actor: "Michi",
      method: "PATCH",
      slot,
      check,
      status,
      tag: tag(revision),
      board: copy(board),
    });
  }
  return {
    version: 1,
    shift,
    actions: copy(actions),
    events,
    board,
    tag: tag(revision),
    slip,
    outcome,
  };
}

export function mountPress() {
  const el = (id) => document.getElementById(id),
    storageKey = "miko-tsubaki-press-v1";
  let shift = "arrival",
    actions = [],
    cursor = 0;
  try {
    const old = JSON.parse(localStorage.getItem(storageKey));
    const previous = playPress(old.shift, old.actions);
    shift = previous.shift;
    actions = previous.actions;
    const guard = old.guard ?? actions.findLast((a) => a?.check)?.check;
    if (checks.includes(guard)) el("battle-guard").value = guard;
    if (
      Number.isInteger(old.cursor) &&
      old.cursor >= 0 &&
      old.cursor < (previous.slip?.board.guests.length || 1)
    )
      cursor = old.cursor;
  } catch {}
  function save() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          shift,
          actions,
          cursor,
          guard: el("battle-guard").value,
        }),
      );
    } catch {}
  }
  function render() {
    const game = playPress(shift, actions),
      last = game.events.at(-1),
      done = game.outcome !== "playing",
      full = actions.length >= 96;
    const names = game.slip?.board.guests || [];
    el("battle-weather").value = shift;
    el("battle-weather").disabled = actions.length > 0;
    el("battle-board").textContent = game.board.guests.join("  ·  ");
    el("battle-ribbon").textContent =
      "Ribbon · " + game.board.ribbon + " · Seal " + game.tag;
    el("battle-slip").textContent = game.slip
      ? "Read at seal " + game.slip.tag + " · Choose the tile to escort."
      : "Michi needs a fresh slip before she can choose a tile.";
    el("battle-lane").replaceChildren(
      ...names.map((name, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = (cursor === i ? "🐈 " : "") + name;
        btn.setAttribute("aria-label", "Tile " + i + " · " + name);
        btn.setAttribute("aria-pressed", String(cursor === i));
        btn.disabled = done;
        btn.onclick = () => move(i, true);
        return btn;
      }),
    );
    el("battle-left").disabled = done || cursor <= 0;
    el("battle-right").disabled = done || cursor + 1 >= names.length;
    el("battle-stamp").disabled = done || !game.slip || full;
    el("battle-read").disabled = done || full;
    el("battle-guard").disabled = done;
    el("battle-msg").textContent =
      game.outcome === "delivered"
        ? "Camellia bell earned! Yuzu left with a gold ribbon. Every other guest kept their tile."
        : game.outcome === "wrong-guest"
          ? "The press accepted the change. Yuzu is still waiting. Compare the chosen slot with the guest who left."
          : full
            ? "This rehearsal’s log is full. Start a new rehearsal."
            : last?.status === 412
              ? "The service refused the old seal. The board kept Koko’s edit. Read again to get a current seal."
              : last?.status === 409
                ? "The name test failed. Even the earlier gold-ribbon instruction stayed unapplied. Read the board again and find Yuzu."
                : last
                  ? "Follow Michi along the tiles, then choose what the harness must check."
                  : "Read the notice to begin the escort.";
    el("battle-log").replaceChildren(
      ...game.events.map((e) => {
        const line = document.createElement("li");
        line.textContent =
          e.actor +
          " · " +
          e.method +
          (e.check ? " " + e.check + " at slot " + e.slot : "") +
          " → " +
          e.status +
          " · " +
          e.board.guests.join(", ") +
          " · " +
          e.board.ribbon +
          " ribbon";
        return line;
      }),
    );
    el("battle-download").hidden = !done;
    if (game.outcome === "delivered")
      try {
        localStorage.setItem("miko-tsubaki-bell-v1", "true");
      } catch {}
  }
  function move(i, focus = false) {
    cursor = i;
    save();
    render();
    if (focus) el("battle-lane").children[i]?.focus({ preventScroll: true });
  }
  el("battle-lane").onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const dest = cursor + (e.key === "ArrowLeft" ? -1 : 1);
    if (dest >= 0 && dest < el("battle-lane").children.length) move(dest, true);
  };
  el("battle-left").onclick = () => move(cursor - 1);
  el("battle-right").onclick = () => move(cursor + 1);
  el("battle-read").onclick = () => {
    actions.push("read");
    cursor = 0;
    save();
    render();
  };
  el("battle-stamp").onclick = () => {
    actions.push({ slot: cursor, check: el("battle-guard").value });
    save();
    render();
  };
  el("battle-restart").onclick = () => {
    actions = [];
    cursor = 0;
    save();
    render();
  };
  el("battle-guard").onchange = save;
  el("battle-weather").onchange = () => {
    shift = el("battle-weather").value;
    save();
    render();
  };
  el("battle-download").onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(playPress(shift, actions), null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "tsubaki-run.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  render();
}
