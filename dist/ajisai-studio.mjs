const stamps = [0.6, 0.8, 0.95];
const rehearsals = {
  crooked: [
    [6, 8],
    [2, 8],
    [7, 8],
  ],
  short: [
    [6, 8],
    [1, 4],
    [7, 8],
  ],
  original: [
    [4, 8],
    [6, 8],
    [7, 8],
  ],
};
const pct = (n) => Math.round(n * 1000) / 10 + "%";

export function fitPractice(bins) {
  const pools = [];
  for (const [i, [hits, total]] of bins.entries()) {
    pools.push({ start: i, end: i, hits, total });
    while (pools.length >= 2) {
      const right = pools.at(-1),
        left = pools.at(-2);
      if (left.hits * right.total <= right.hits * left.total) break;
      left.end = right.end;
      left.hits += right.hits;
      left.total += right.total;
      pools.pop();
    }
  }
  const scores = pools.flatMap((pool) =>
    Array(pool.end - pool.start + 1).fill(pool.hits / pool.total),
  );
  return { pools, scores };
}

export function routeRehearsal(bins, venue, minimum, deck) {
  const { scores } = fitPractice(bins);
  const tickets = deck.map((card) => {
    const score = scores[stamps.indexOf(card.score)];
    const action = score >= minimum ? "automatic" : "clerk";
    const gate = action === "automatic" ? card.proposed : card.actual;
    return { id: card.id, score, action, gate, observed: card.actual };
  });
  return { version: 1, bins, venue, minimum, scores, tickets };
}

export function mountStudio(book) {
  const el = (id) => document.getElementById(id);
  const readBins = () =>
    Array.from(el("benches").querySelectorAll("input"), (input) => [
      Number(input.value),
      Number(input.max),
    ]);
  let receipt;
  function clear() {
    receipt = undefined;
    el("studio-receipt").hidden = true;
    el("feedback").textContent = "";
  }
  function save() {
    try {
      localStorage.setItem(
        "miko-ajisai-studio-v1",
        JSON.stringify({
          preset: el("rehearsal").value,
          bins: readBins(),
          venue: el("studio-venue").value,
          cut: el("studio-cut").value,
        }),
      );
    } catch {}
  }
  function render(bins) {
    const racks = bins.map(([hits, total], i) => {
      const rack = document.createElement("div"),
        label = document.createElement("label"),
        count = document.createElement("b"),
        input = document.createElement("input"),
        lamps = document.createElement("span");
      rack.className = "rack";
      label.append(pct(stamps[i]) + " practice stamp · ", count);
      input.type = "range";
      input.min = "0";
      input.max = String(total);
      input.value = String(hits);
      input.setAttribute("aria-label", pct(stamps[i]) + " practice successes");
      lamps.className = "lanterns";
      lamps.setAttribute("aria-hidden", "true");
      const paint = () => {
        const n = Number(input.value);
        count.textContent = n + " / " + total + " correct";
        lamps.textContent = "●".repeat(n) + "○".repeat(total - n);
      };
      input.oninput = () => {
        paint();
        clear();
        save();
      };
      paint();
      label.append(input);
      rack.append(label, lamps);
      return rack;
    });
    el("benches").replaceChildren(...racks);
    clear();
  }
  el("rehearsal").onchange = () => {
    render(rehearsals[el("rehearsal").value]);
    save();
  };
  for (const id of ["studio-cut", "studio-venue"])
    el(id).onchange = () => {
      clear();
      save();
    };
  render(rehearsals.crooked);
  try {
    const old = JSON.parse(localStorage.getItem("miko-ajisai-studio-v1"));
    const preset =
      Object.hasOwn(rehearsals, old.preset) && rehearsals[old.preset];
    if (
      preset &&
      Array.isArray(old.bins) &&
      old.bins.length === 3 &&
      old.bins.every(
        (b, i) =>
          Array.isArray(b) &&
          b.length === 2 &&
          b[1] === preset[i][1] &&
          Number.isInteger(b[0]) &&
          b[0] >= 0 &&
          b[0] <= b[1],
      )
    ) {
      el("rehearsal").value = old.preset;
      render(old.bins);
      for (const [id, value] of [
        ["studio-cut", old.cut],
        ["studio-venue", old.venue],
      ])
        if ([...el(id).options].some((o) => o.value === value))
          el(id).value = value;
    }
  } catch {}
  function predict(auto) {
    const bins = readBins(),
      venue = el("studio-venue").value,
      minimum = Number(el("studio-cut").value);
    const { pools, scores } = fitPractice(bins);
    if (auto !== scores[1] >= minimum) {
      clear();
      el("feedback").textContent =
        "Try the other booth. The middle puppet’s fitted score is " +
        pct(scores[1]) +
        " and the minimum is " +
        pct(minimum) +
        ". A tie earns an automatic escort.";
      return;
    }
    receipt = routeRehearsal(bins, venue, minimum, book.decks[venue]);
    el("pools").replaceChildren(
      ...pools.map((pool) => {
        const row = document.createElement("li"),
          names = stamps
            .slice(pool.start, pool.end + 1)
            .map(pct)
            .join(" and ");
        row.textContent =
          names +
          " practice " +
          (pool.start === pool.end ? "rack" : "racks pooled") +
          " → " +
          pool.hits +
          " correct / " +
          pool.total +
          " guests → " +
          pct(pool.hits / pool.total) +
          " fitted.";
        return row;
      }),
    );
    const accepted = receipt.tickets.filter((t) => t.action === "automatic"),
      wrong = accepted.filter((t) => t.gate !== t.observed).length;
    el("studio-run").textContent =
      "On the " +
      (venue === "rain" ? "rainy evening" : "clear afternoon") +
      " shift, " +
      accepted.length +
      " / 24 automatic escorts, " +
      wrong +
      " wrong, " +
      (24 - accepted.length) +
      " clerk checks. Automatic error " +
      (accepted.length
        ? pct(wrong / accepted.length)
        : "undefined (no automatic escorts)") +
      ".";
    el("feedback").textContent =
      "Hydrangea mask earned! The middle puppet goes to " +
      (auto ? "the model’s booth" : "the clerk") +
      ".";
    el("studio-receipt").hidden = false;
    try {
      localStorage.setItem("miko-ajisai-mask-v1", "true");
    } catch {}
  }
  el("predict-auto").onclick = () => predict(true);
  el("predict-clerk").onclick = () => predict(false);
  el("journal").onclick = () => {
    if (!receipt) return;
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(receipt, null, 2)], {
          type: "application/json",
        }),
      ),
      link = document.createElement("a");
    link.href = url;
    link.download = "ajisai-rehearsal.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}
