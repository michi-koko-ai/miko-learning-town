(() => {
  const study = JSON.parse(document.getElementById("study").textContent);
  const pages = new Map(study.shelf.pages.map((p) => [p.id, p]));
  const e = (id) => document.getElementById(id);
  const label = (id) => {
    const p = pages.get(id);
    return [p.station, p.sheet, p.edition].join(" · ");
  };
  const seals = new Set(),
    slipBook = new Map();
  let current, run, plate, take, scored, printed;
  let persistent = true;
  const names = {
    first: "A parcel for the tea pier",
    archive: "The Ink Moth’s old ticket",
    bloom: "The four-slot cart",
  };
  const briefs = {
    first:
      "Print the pocket cards. Find Plum’s delivery sheet with one careful page read.",
    archive:
      "The Ink Moth filed the old timetable behind the current one. Try the first pocket-card result. Then find the smallest cart that recovers the withdrawn sheet.",
    bloom:
      "The shelves hold two stations with the same train names. Find the smallest successful cart for each plate to earn the master printer’s seal.",
  };
  function updateBook() {
    seals.clear();
    for (const id of Object.keys(names)) {
      const keys = id === "bloom" ? [0, 1] : [0];
      const enough = keys.every((n) => slipBook.has(id + "-" + n));
      if (enough) seals.add(id);
    }
    try {
      localStorage.setItem(
        "miko-irodori-complete-v1",
        JSON.stringify(seals.size === 3),
      );
    } catch {
      persistent = false;
    }
    e("book").textContent =
      "Printer’s seals · " +
      seals.size +
      " / 3" +
      (seals.size === 3 ? " · ✿ Master of the book cart" : "") +
      (persistent ? "" : " · saved for this visit");
  }
  function required(id, n) {
    const job = study.workshop[n].jobs.find((j) => j.id === id);
    return job.moves.find((move) => move.target_in_cart).capacity;
  }
  function restore() {
    for (const id of Object.keys(names))
      for (const n of [0, 1]) {
        try {
          const key = id + "-" + n;
          const raw = localStorage.getItem("irodori-proof-v1/" + key);
          let value;
          try {
            value = JSON.parse(raw);
          } catch {
            value = null;
          }
          if (
            value?.capacity === required(id, n) &&
            value?.page === study.shelf.asks.find((q) => q.id === id).page
          )
            slipBook.set(key, value);
          else slipBook.delete(key);
        } catch {
          /* Stamps still work during this visit. */
        }
      }
  }
  restore();
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key.startsWith("irodori-proof-v1/")) {
      restore();
      updateBook();
    }
  });
  function reset() {
    current = study.shelf.asks.find((a) => a.id === e("floor").value);
    plate = Number(e("plate").value);
    run = study.workshop[plate].jobs.find((j) => j.id === current.id);
    take = 0;
    scored = false;
    printed = false;
    e("sorting").hidden = true;
    e("result").hidden = true;
    e("moth-note").hidden = true;
    e("title").textContent = names[current.id];
    e("question").textContent = current.q;
    e("challenge").textContent = briefs[current.id];
    e("status").textContent =
      "The cart is empty. Pull the lever to print the cards.";
    updateBook();
  }
  function setCart(n) {
    take = n;
    scored = false;
    e("result").hidden = true;
    e("moth-note").hidden = true;
    const cart = e("cart-figure");
    cart.setAttribute(
      "aria-label",
      "A wooden cart carrying " + take + " pages",
    );
    [...cart.children].forEach((slot, index) => {
      slot.classList.toggle("full", index < take);
      slot.textContent = index < take ? String(index + 1) : "";
    });
    e("slips").replaceChildren();
    run.order.forEach((id, i) => {
      const li = document.createElement("li");
      li.classList.toggle("loaded", i < take);
      li.textContent = (i < take ? "On cart · " : "On shelf · ") + label(id);
      e("slips").append(li);
    });
    e("load").disabled = take === run.order.length;
    e("unload").disabled = take === 0;
    e("read-cart").disabled = take === 0;
    e("counter").textContent =
      take +
      " / 5 pages on the cart. The " +
      study.workshop[plate].name.toLowerCase() +
      " scores all five page cards first.";
    e("status").textContent = take
      ? "A change to the cart gives Michi a new reading job."
      : "Koko has printed the search order. Load a page to take downstairs.";
  }
  e("floor").onchange = () => {
    e("plate").value = "0";
    reset();
  };
  e("plate").onchange = reset;
  e("print").onclick = () => {
    printed = true;
    e("sorting").hidden = false;
    setCart(0);
  };
  e("load").onclick = () => {
    if (printed && take < 5) setCart(take + 1);
  };
  e("unload").onclick = () => {
    if (printed && take > 0) setCart(take - 1);
  };
  e("read-cart").onclick = () => {
    if (!printed || !take) return;
    scored = true;
    const result = run.moves[take - 1];
    e("result").hidden = false;
    e("best").textContent =
      "Michi puts this page first · " + label(result.first);
    e("page-art").src = "examples/ehon/pages/" + result.first + ".png";
    e("page-art").alt = "The proposed schedule · " + label(result.first);
    e("expense").textContent =
      "First pass · 5 card comparisons of " +
      study.workshop[plate].width +
      " numbers. Careful read · " +
      result.exact_pairs.toLocaleString("en-US") +
      " query-to-page vector pairs across " +
      take +
      " page" +
      (take === 1 ? "." : "s.");
    e("status").textContent =
      "Compare the printed heading and edition with the guest’s request.";
  };
  e("deliver").onclick = () => {
    if (!scored) return;
    const result = run.moves[take - 1],
      minimum = required(current.id, plate);
    if (!result.target_in_cart) {
      e("moth-note").hidden = false;
      e("status").textContent =
        "The Ink Moth returns the cart. The requested sheet is still on the shelf. Repeating the careful read gives the same result. Load another page.";
      return;
    }
    if (result.first !== current.page) {
      e("status").textContent =
        "The requested sheet reached the cart, but the reader picked another one. Check the station and edition.";
      return;
    }
    if (take > minimum) {
      e("status").textContent =
        "The sheet is right. One or more trailing pages added work. Return the last page and test whether you still have the answer.";
      return;
    }
    if (plate === 1 && current.id !== "bloom") {
      e("status").textContent =
        "Correct sheet. This guest ordered a pocket-card delivery. Try that plate to earn the seal.";
      return;
    }
    const key = current.id + "-" + plate,
      note = { capacity: take, page: result.first };
    slipBook.set(key, note);
    try {
      localStorage.setItem("irodori-proof-v1/" + key, JSON.stringify(note));
      restore();
    } catch {}
    const p = pages.get(result.first);
    const value = p.rows[current.row][current.col];
    e("status").textContent =
      "Stamped · " +
      p.rows[current.row][0] +
      " → " +
      value +
      " on " +
      p.edition +
      ". Smallest successful cart · " +
      take +
      " page" +
      (take === 1 ? "." : "s.") +
      (current.id === "bloom" && !slipBook.has("bloom-" + (1 - plate))
        ? " Change plates and repeat the delivery."
        : "");
    updateBook();
  };
  e("press-controls").disabled = false;
  reset();
})();
