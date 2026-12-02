(() => {
  const stops = ["tray", "tree", "receipt"];
  const names = {
    tray: "Bakery tray",
    tree: "Two tree paths",
    receipt: "Mask receipt",
  };
  function read(store, key) {
    try {
      return JSON.parse(window[store].getItem(key));
    } catch {
      return null;
    }
  }
  function keep(stop) {
    for (const place of ["localStorage", "sessionStorage"]) {
      try {
        window[place].setItem("miko-first-walk/" + stop, "true");
        break;
      } catch {}
    }
  }
  const earned = new Set();
  function refresh() {
    const tray = read("localStorage", "miko-breakfast-order-v1")?.orders,
      tree = read("localStorage", "nashi-school-v1"),
      mask = read("localStorage", "awase-mask-v1");
    if (
      Array.isArray(tray) &&
      tray.some((id) => ["plum", "sesame", "peach"].includes(id))
    )
      earned.add("tray");
    if (
      tree?.passed === true ||
      (Array.isArray(tree?.marks) &&
        tree.marks.some((m) => ["grounded", "stale", "clerk"].includes(m)))
    )
      earned.add("tree");
    if (mask?.lesson === true) earned.add("receipt");
    for (const s of stops) {
      if (
        read("localStorage", "miko-first-walk/" + s) === true ||
        read("sessionStorage", "miko-first-walk/" + s) === true
      )
        earned.add(s);
    }
    for (const s of earned) keep(s);
    for (const card of document.querySelectorAll("[data-route-card]")) {
      const ok = earned.has(card.dataset.routeCard);
      card.dataset.earned = String(ok);
      card.querySelector("[data-postmark]").textContent = ok
        ? "✓ Earned"
        : "Open";
    }
    const count = document.getElementById("route-count"),
      next = document.getElementById("route-next");
    if (count && next) {
      const remaining = stops.find((s) => !earned.has(s));
      count.textContent = earned.size + " of 3 town stamps";
      next.href = remaining
        ? document
            .querySelector('[data-route-card="' + remaining + '"] a')
            .getAttribute("href")
        : "#pier";
      next.textContent = remaining
        ? (earned.size ? "Continue · " : "Start · ") + names[remaining] + " →"
        : "Take the ferry challenge →";
    }
    const ticket = document.querySelector("[data-first-stop]");
    if (
      ticket &&
      new URLSearchParams(location.search).get("walk") === "first"
    ) {
      const stop = ticket.dataset.firstStop,
        ok = earned.has(stop);
      ticket.hidden = false;
      ticket.dataset.earned = String(ok);
      ticket.querySelector("strong").textContent = ok
        ? "✓ " + names[stop] + " stamp earned"
        : "First walk · " + names[stop];
      if (ok)
        ticket.querySelector("p").textContent = {
          tray: "You used a tool observation to answer a guest’s order.",
          tree: "You traced different predictions from the same training tickets.",
          receipt: "You used the saved booking to check the agent’s promise.",
        }[stop];
      ticket.querySelector("a").textContent = ok
        ? "Carry my stamp back to the walk →"
        : "View my first walk";
    }
  }
  window.addEventListener("first-walk-receipt", (e) => {
    if (stops.includes(e.detail)) {
      earned.add(e.detail);
      refresh();
    }
  });
  window.addEventListener("storage", refresh);
  window.addEventListener("pageshow", refresh);
  refresh();
})();
