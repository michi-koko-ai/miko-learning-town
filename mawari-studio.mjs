import {
  commonPrefixLength,
  redeemCheckpoint,
} from "./examples/mawari/turntable.mjs";
const el = (id) => document.getElementById(id);
function row(label, ids, tokens, reveal, shared) {
  const title = document.createElement("b");
  title.textContent = label;
  const line = document.createElement("div");
  line.className = "tokens";
  ids.forEach((id, i) => {
    const cell = document.createElement("span"),
      sub = document.createElement("small");
    cell.textContent = tokens[i];
    sub.textContent = id;
    cell.append(sub);
    if (reveal) {
      if (i < shared) cell.className = "matched";
      else if (i === shared) cell.className = "split";
    }
    line.append(cell);
  });
  return [title, line];
}
function metric(label, value) {
  const node = document.createElement("div"),
    v = document.createElement("b");
  v.textContent = String(value);
  node.append(v, document.createTextNode(label));
  return node;
}
export function openWorkshop(award, rewards) {
  el("redeem").onclick = () => {
    const result = redeemCheckpoint(
      el("write-mark").value,
      el("read-mark").value,
    );
    el("checkpoint-result").textContent =
      (result.hit ? "Hit · " : "Miss · ") + result.reason;
    if (result.hit) award("checkpoint");
  };
  if (rewards.has("checkpoint"))
    el("checkpoint-result").textContent = "Menu checkpoint stamp earned.";
  const load = el("load");
  load.onclick = async () => {
    load.disabled = true;
    load.textContent = "Opening recordings…";
    let data;
    try {
      const response = await fetch("examples/mawari/positions.json");
      if (!response.ok) throw Error();
      data = await response.json();
    } catch {
      load.disabled = false;
      load.textContent = "Retry the model recordings";
      return;
    }
    const select = el("record");
    data.records.forEach((r, i) => select.add(new Option(r.prefix, String(i))));
    function paint(reveal) {
      const r = data.records[Number(select.value)],
        n = commonPrefixLength(r.ids, r.differentIds);
      el("prefix-rows").replaceChildren(
        ...row(
          "Cached · " + r.differentPrefix,
          r.differentIds,
          r.differentTokens,
          reveal,
          n,
        ),
        ...row("Requested · " + r.prefix, r.ids, r.tokens, reveal, n),
      );
    }
    function order() {
      el("count").value = "";
      el("measured").hidden = true;
      el("receipt").textContent = rewards.has("cache-" + select.value)
        ? "You have stamped this order. Try it again or choose another request."
        : "";
      paint(false);
    }
    select.onchange = order;
    order();
    el("check").onclick = () => {
      const r = data.records[Number(select.value)],
        n = commonPrefixLength(r.ids, r.differentIds);
      if (el("count").value === "" || Number(el("count").value) !== n) {
        el("receipt").textContent =
          "Start at the left. Each pair of token IDs must match until the first difference. A later repeated word cannot extend that prefix.";
        return;
      }
      paint(true);
      award("cache-" + select.value);
      el("receipt").textContent =
        n +
        " matching starting " +
        (n === 1 ? "token" : "tokens") +
        ". Trim " +
        r.trimmedTokens +
        " old tokens, run the new continuation, then read the next-token scores. Parade ticket stamped.";
      const d = r.logitsMaxAbs,
        box = el("measured"),
        label = document.createElement("h3"),
        grid = document.createElement("div"),
        note = document.createElement("p"),
        rope = document.createElement("p");
      label.textContent = "Largest score difference from a fresh full run";
      grid.className = "metrics";
      grid.append(
        metric("Correct full prefix", d.correctCacheVsFresh),
        metric(
          "Kept matching prefix and recomputed the rest",
          d.trimmedVsFresh,
        ),
        metric("Reused the entire wrong prefix", d.wrongCacheVsFresh),
      );
      note.textContent =
        "Each value is the largest absolute difference among the model’s next-token logits for this request. Smaller means closer to this fresh reference run.";
      rope.textContent =
        "The arrow experiment in this recording held the layer’s starting vectors fixed. Moving both position offsets by five changed a projected query–key score by at most " +
        r.scaledQKMaxAbs.shiftBothFive.toExponential(2) +
        ". Moving only the keys changed one by " +
        r.scaledQKMaxAbs.onlyShiftKeysFive.toFixed(3) +
        ".";
      box.replaceChildren(label, grid, note, rope);
      box.hidden = false;
    };
    const { first, second, commonTokens } = data.tickets;
    for (const turn of second.turns) {
      const li = document.createElement("li");
      const content = turn.tool_calls
        ? "Requests read_gate for the blue ferry."
        : typeof turn.content === "string"
          ? turn.content
          : JSON.stringify(turn.content);
      li.textContent = turn.role + " · " + content;
      el("turns").append(li);
    }
    el("transcript").textContent = second.text;
    el("ticket-clue").textContent =
      "The first " +
      commonTokens +
      " tokens match. At position " +
      (commonTokens + 1) +
      ", " +
      first.tokens[commonTokens] +
      " changes to " +
      second.tokens[commonTokens] +
      ". The full-block size of four is a classroom setting.";
    if (rewards.has("ferry"))
      el("file-result").textContent = "Ferry ticket stamped.";
    el("file").onclick = () => {
      const full = Math.floor(commonTokens / 4);
      if (el("blocks").value === "" || Number(el("blocks").value) !== full) {
        el("file-result").textContent =
          "Use only complete groups of four. Leave the last " +
          (commonTokens % 4) +
          " matching tokens out of the cached blocks.";
        return;
      }
      award("ferry");
      const all = data.records.every((_, i) => rewards.has("cache-" + i));
      el("file-result").textContent =
        full +
        " full blocks cover " +
        full * 4 +
        " tokens. Recompute from there with the Cedar reply. " +
        (all
          ? "Three parade tickets and the ferry ticket are stamped."
          : "Ferry ticket stamped. Stamp the three parade recordings at this window.");
    };
    el("records").hidden = false;
    load.hidden = true;
    select.focus({ preventScroll: true });
  };
}
