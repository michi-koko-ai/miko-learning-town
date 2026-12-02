import { check, paths, firstConflict } from "./examples/katanuki/history.mjs";
import {
  landings,
  reading,
  validCrossing,
  conclusion,
  ferryWords,
} from "./examples/katanuki/ferry-history.mjs";

const key = "miko-katanuki-ferry-v1";
const $ = (id) => document.getElementById(id);

export function openFerry(onStampCount) {
  const crossings = new Map();
  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved))
        for (const landing of landings) {
          const crossing = saved.find((v) => validCrossing(landing, v));
          if (crossing) crossings.set(landing.id, crossing);
        }
    } catch {
      /* Play in memory when a stored crossing is unavailable. */
    }
  }
  restore();
  let floor, value, rail, examined, findings;
  function landing() {
    return landings[floor];
  }
  function puzzle() {
    return reading(landing(), value);
  }
  function makeButton(text, run) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = run;
    return b;
  }
  function draw() {
    const stop = landing(),
      p = puzzle(),
      max = Math.max(...p.ops.map((op) => op.end));
    $("ferry-name").textContent = floor + 1 + " · " + stop.name;
    $("ferry-clue").textContent = stop.clue;
    $("ferry-cards").replaceChildren();
    $("ferry-track").replaceChildren();
    for (const op of p.ops) {
      const li = document.createElement("li"),
        span = document.createElement("span"),
        lane = document.createElement("div"),
        bar = document.createElement("i");
      span.textContent =
        op.id +
        " · " +
        ferryWords(op.kind) +
        " → " +
        (op.id === stop.lost ? "?" : ferryWords(op.out)) +
        " (" +
        op.call +
        "–" +
        op.end +
        ")";
      lane.className = "line";
      bar.className = "bar";
      bar.style.left = (100 * (op.call - 1)) / max + "%";
      bar.style.width = (100 * (op.end - op.call)) / max + "%";
      lane.append(bar);
      li.append(span, lane);
      $("ferry-track").append(li);
      const b = makeButton(op.id, () => {
        const next = [...rail, op.id],
          reason = check(p, next).reason;
        if (!reason) rail = next;
        $("ferry-message").textContent = reason
          ? ferryWords(reason)
          : op.id + " fits here.";
        draw();
        const focusTarget =
          Array.from($("ferry-cards").children).find(
            (el) => el.dataset.rider === op.id && !el.disabled,
          ) ||
          $("ferry-cards").querySelector("button:enabled") ||
          $("ferry-file");
        focusTarget.focus({ preventScroll: true });
      });
      b.dataset.rider = op.id;
      b.disabled = rail.includes(op.id);
      $("ferry-cards").append(b);
    }
    $("ferry-rail").textContent = rail.length
      ? rail.join(" → ")
      : "Choose the first call.";
    $("ferry-undo").disabled = rail.length === 0;
    $("ferry-file").disabled =
      rail.length !== p.ops.length && !(examined && !paths(p).length);
    $("ferry-filed").textContent =
      "Filed readings · " +
      (Object.keys(findings).map(ferryWords).join(" and ") || "none yet");
    $("ferry-verdict").disabled = !stop.values.every((v) =>
      Object.hasOwn(findings, v),
    );
    $("ferry-next").hidden =
      !crossings.has(stop.id) || floor === landings.length - 1;
    $("ferry-stamps").textContent =
      "Landing stamps · " + crossings.size + " / " + landings.length;
    $("ferry-prize").hidden = crossings.size !== landings.length;
    onStampCount(crossings.size);
    for (const b of $("ferry-stops").children) {
      const n = Number(b.dataset.floor);
      b.disabled = n > 0 && !crossings.has(landings[n - 1].id);
      b.setAttribute("aria-current", n === floor ? "step" : "false");
    }
  }
  function chooseValue() {
    value = $("ferry-value").value;
    rail = [];
    examined = false;
    $("ferry-branches").replaceChildren();
    $("ferry-message").textContent = "";
    draw();
  }
  function visit(n) {
    floor = n;
    const stop = landing(),
      saved = crossings.get(stop.id);
    findings = { ...saved?.findings };
    $("ferry-report").textContent = saved ? stop.lesson : "";
    $("ferry-value").replaceChildren(
      ...stop.values.map((v) => new Option(ferryWords(v), v)),
    );
    chooseValue();
  }
  landings.forEach((stop, n) => {
    const b = makeButton(stop.name, () => {
      visit(n);
      $("ferry-name").focus();
    });
    b.dataset.floor = n;
    $("ferry-stops").append(b);
  });
  $("ferry-undo").onclick = () => {
    rail.pop();
    $("ferry-message").textContent = "Slip lifted.";
    draw();
  };
  $("ferry-value").onchange = chooseValue;
  $("ferry-search").onclick = () => {
    const p = puzzle();
    examined = true;
    $("ferry-branches").replaceChildren();
    for (const op of p.ops) {
      const orders = paths(p, [op.id]),
        li = document.createElement("li");
      li.textContent =
        op.id +
        " first · " +
        (orders.length
          ? "One possible order is " + orders[0].join(" → ")
          : "No full order works. One failed path is " +
            ferryWords(firstConflict(p, [op.id])));
      $("ferry-branches").append(li);
    }
    $("ferry-message").textContent = paths(p).length
      ? "Try building a complete order on your rail."
      : "Every branch ends in a contradiction. You can file this reading.";
    draw();
  };
  $("ferry-file").onclick = () => {
    const p = puzzle();
    if (rail.length === p.ops.length && !check(p, rail).reason)
      findings[value] = { order: [...rail] };
    else if (examined && !paths(p).length)
      findings[value] = { impossible: true };
    else return;
    $("ferry-message").textContent =
      "Filed the “" + ferryWords(value) + "” reading.";
    const other = landing().values.find((v) => !Object.hasOwn(findings, v));
    if (other)
      $("ferry-message").textContent +=
        " Turn the wet slip to “" + ferryWords(other) + "”.";
    draw();
  };
  for (const b of document.querySelectorAll("[data-conclusion]"))
    b.onclick = () => {
      const stop = landing();
      if (b.dataset.conclusion !== conclusion(stop)) {
        $("ferry-report").textContent =
          "Compare your two filings. Did both, one, or neither admit a complete order?";
        return;
      }
      const crossing = {
        id: stop.id,
        findings: { ...findings },
        verdict: b.dataset.conclusion,
      };
      if (!validCrossing(stop, crossing)) return;
      restore();
      crossings.set(stop.id, crossing);
      try {
        localStorage.setItem(key, JSON.stringify([...crossings.values()]));
      } catch {}
      $("ferry-report").textContent = stop.lesson;
      draw();
    };
  $("ferry-next").onclick = () => {
    visit(floor + 1);
    $("ferry-name").focus();
  };
  $("ferry-book").onclick = () => {
    if (crossings.size !== landings.length) return;
    const blob = new Blob(
      [
        JSON.stringify(
          { edition: 1, crossings: [...crossings.values()] },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const a = document.createElement("a"),
      url = URL.createObjectURL(blob);
    a.href = url;
    a.download = "kappa-ferry-pass.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  visit(0);
  $("ferry-board").hidden = false;
}
