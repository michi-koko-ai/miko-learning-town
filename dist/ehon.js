(() => {
  "use strict";
  const data = JSON.parse(document.getElementById("materials").textContent);
  const { pages, asks, layout, readings } = data;
  const byId = new Map(pages.map((page) => [page.id, page]));
  const get = (id) => document.getElementById(id);
  const title = (p) => [p.station, p.sheet, p.edition].join(" · ");
  const labels = (p) =>
    p.id === "tea"
      ? ["Parcel", "Arrives", "Pier"]
      : ["Train", "Departs", "Platform"];
  const saveKey = "miko-ehon-evidence-v1";
  let receipts = {},
    saved = true,
    ask,
    page,
    mark,
    inspected = new Set();
  function valid(quest, note) {
    if (
      !note ||
      note.page !== quest.page ||
      note.digest !== readings.sha256[quest.page]
    )
      return false;
    if (quest.row === null)
      return (
        note.cell === null &&
        Array.isArray(note.names) &&
        note.names.length === byId.get(quest.page).rows.length &&
        note.names.every((name, i) => name === byId.get(quest.page).rows[i][0])
      );
    return (
      note.cell === quest.row * 3 + quest.col &&
      note.value === byId.get(quest.page).rows[quest.row][quest.col]
    );
  }
  function restore() {
    if (!saved) return;
    for (const q of asks) {
      let text;
      try {
        text = localStorage.getItem(saveKey + "/" + q.id);
      } catch {
        saved = false;
        return;
      }
      let note;
      try {
        note = JSON.parse(text);
      } catch {
        note = null;
      }
      if (valid(q, note)) receipts[q.id] = note;
      else delete receipts[q.id];
    }
  }
  const makeButton = (name, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.addEventListener("click", fn);
    return b;
  };
  function setFeedback(message) {
    get("feedback").textContent = message;
  }
  function showCollection() {
    const count = Object.keys(receipts).length;
    try {
      localStorage.setItem(
        "miko-ehon-complete-v1",
        JSON.stringify(count === asks.length),
      );
    } catch {
      saved = false;
    }
    get("collection").textContent =
      "Stamp book · " +
      count +
      " of " +
      asks.length +
      " requests" +
      (count === asks.length ? " · ✿ Keeper of the Picture Library" : "") +
      (saved ? "" : " · progress lasts for this visit");
  }
  function showReceipt(note) {
    const src = byId.get(note.page);
    get("receipt").hidden = false;
    get("receipt-text").textContent =
      note.cell === null
        ? "Heron has no entry on this sheet. You checked " +
          note.names.join(", ") +
          ". Source · " +
          title(src) +
          "."
        : src.rows[Math.floor(note.cell / 3)][0] +
          " → " +
          labels(src)[note.cell % 3] +
          " → " +
          note.value +
          ". Source · " +
          title(src) +
          ".";
  }
  function choose(id) {
    ask = asks.find((q) => q.id === id) || asks[0];
    page = null;
    mark = null;
    inspected.clear();
    get("ask").value = ask.id;
    get("request-title").textContent = ask.name;
    get("request").textContent = ask.q;
    get("task-help").textContent =
      ask.row === null
        ? "Inspect each train name on the requested sheet. Stamp an answer only if the train is listed."
        : "Search the shelf, open a page and stamp the square that answers this request.";
    get("bench").hidden = true;
    get("reader").hidden = true;
    get("receipt").hidden = true;
    get("search").hidden = false;
    get("status").textContent = "";
    setFeedback("");
    if (receipts[ask.id]) showReceipt(receipts[ask.id]);
    showCollection();
  }
  function markCell(cell) {
    mark = cell;
    const row = Math.floor(cell / 3),
      col = cell % 3;
    if (col === 0) inspected.add(row);
    for (const b of document.querySelectorAll("[data-cell]")) {
      b.setAttribute("aria-pressed", String(Number(b.dataset.cell) === mark));
      b.classList.toggle(
        "examined",
        ask.row === null &&
          Number(b.dataset.cell) % 3 === 0 &&
          inspected.has(Math.floor(Number(b.dataset.cell) / 3)),
      );
    }
    get("pencil").textContent =
      "Under the stamp · " +
      page.rows[row][0] +
      " → " +
      labels(page)[col] +
      " → " +
      page.rows[row][col] +
      (ask.row === null
        ? " · names checked " + inspected.size + " of " + page.rows.length
        : "");
    setFeedback("");
  }
  function openPage(id) {
    get("receipt").hidden = true;
    page = byId.get(id);
    mark = null;
    inspected = new Set();
    for (const button of get("ranks").children)
      button.setAttribute("aria-pressed", String(button.dataset.page === id));
    get("reader").hidden = false;
    get("reading-title").textContent = title(page);
    get("scan").src = "examples/ehon/pages/" + page.id + ".png";
    get("scan").alt =
      "Scanned " +
      title(page) +
      ". The printed table is transcribed in the cell controls.";
    get("cells").replaceChildren();
    get("large-cells").replaceChildren();
    get("pencil").textContent = "Ink pad ready. Pick a printed square.";
    setFeedback("");
    page.rows.forEach((row, ri) =>
      row.forEach((value, ci) => {
        const cell = ri * 3 + ci,
          label = row[0] + " · " + labels(page)[ci] + " · " + value;
        const [left, top, width, height] = layout[page.id][cell];
        const overlay = makeButton("", () => markCell(cell));
        overlay.dataset.cell = String(cell);
        overlay.setAttribute("aria-label", label);
        overlay.setAttribute("aria-pressed", "false");
        Object.assign(overlay.style, {
          left: left + "%",
          top: top + "%",
          width: width + "%",
          height: height + "%",
        });
        get("cells").append(overlay);
        const big = makeButton(label, () => markCell(cell));
        big.dataset.cell = String(cell);
        big.setAttribute("aria-pressed", "false");
        get("large-cells").append(big);
      }),
    );
    get("reading-title").setAttribute("tabindex", "-1");
    get("reading-title").focus({ preventScroll: true });
    get("reader").scrollIntoView({ block: "nearest" });
  }
  function search() {
    get("ranks").replaceChildren();
    readings.asks[ask.id].ranks.forEach((rank, i) => {
      const p = byId.get(rank.page);
      const b = makeButton(i + 1 + ". " + title(p), () => openPage(p.id));
      b.dataset.page = p.id;
      b.setAttribute("aria-pressed", "false");
      get("ranks").append(b);
    });
    get("status").textContent =
      "The image search returned five pages in score order. A score tells you which page to open first.";
    get("bench").hidden = false;
    get("search").hidden = true;
    get("ranks").firstElementChild.focus();
  }
  function stamp(missing) {
    const source = byId.get(ask.page);
    if (page.id !== ask.page) {
      const clue =
        page.station !== source.station
          ? "station name"
          : page.sheet !== source.sheet
            ? "sheet title"
            : "edition date";
      return setFeedback(
        "Koko returns the stamp. Compare the " +
          clue +
          " on this page with her request.",
      );
    }
    if (missing && inspected.size < source.rows.length)
      return setFeedback(
        "Trace all " +
          source.rows.length +
          " names in the first column before reporting an empty entry.",
      );
    if (missing && ask.row !== null)
      return setFeedback(
        "You found " +
          source.rows[ask.row][0] +
          " in the first column. Read across that row.",
      );
    if (!missing && mark === null)
      return setFeedback(
        "Tap a square on the timetable to put it under the stamp.",
      );
    if (!missing && ask.row === null)
      return setFeedback(
        "This square belongs to " +
          source.rows[Math.floor(mark / 3)][0] +
          ". Check every train name for Heron.",
      );
    if (!missing && Math.floor(mark / 3) !== ask.row)
      return setFeedback(
        "The stamp is on the " +
          source.rows[Math.floor(mark / 3)][0] +
          " row. Follow the name Koko asked about.",
      );
    if (!missing && mark % 3 !== ask.col)
      return setFeedback(
        "Keep this row. Move your stamp to the " +
          labels(source)[ask.col] +
          " column.",
      );
    const note = {
      page: page.id,
      digest: readings.sha256[page.id],
      cell: missing ? null : mark,
    };
    if (missing) note.names = source.rows.map((row) => row[0]);
    else note.value = source.rows[ask.row][ask.col];
    receipts[ask.id] = note;
    try {
      localStorage.setItem(saveKey + "/" + ask.id, JSON.stringify(note));
      restore();
    } catch {
      saved = false;
    }
    showCollection();
    showReceipt(note);
    setFeedback("Michi files your evidence slip.");
    get("receipt").scrollIntoView({ block: "nearest" });
  }
  function numbers() {
    const q = asks.find((item) => item.id === get("numbers-ask").value);
    const rule = get("rule").value,
      sample = readings.asks[q.id];
    const ordered = [...sample.ranks].sort((a, b) => b[rule] - a[rule]);
    get("values").replaceChildren();
    for (const r of ordered) {
      const item = document.createElement("li");
      item.textContent = title(byId.get(r.page)) + " · " + r[rule].toFixed(4);
      get("values").append(item);
    }
    const position = ordered.findIndex((r) => r.page === q.page) + 1;
    get("measurement").textContent =
      "The requested sheet ranked " +
      position +
      " of 5. The model encoded this question into " +
      sample.query_vectors +
      " vectors, each with " +
      readings.dimensions +
      " numbers. The mean-vector comparison uses the same encoder.";
  }
  for (const q of asks)
    for (const select of [get("ask"), get("numbers-ask")])
      select.add(new Option(q.name, q.id));
  get("ask").onchange = (e) => choose(e.target.value);
  get("search").onclick = search;
  get("stamp").onclick = () => stamp(false);
  get("missing").onclick = () => stamp(true);
  get("another").onclick = () => {
    choose(asks[(asks.indexOf(ask) + 1) % asks.length].id);
    get("search").focus();
  };
  get("numbers-ask").onchange = numbers;
  get("rule").onchange = numbers;
  const marks = [null, null],
    table = [
      [0.9, 0.2],
      [0.1, 0.8],
    ];
  for (const b of document.querySelectorAll("[data-clue]")) {
    b.setAttribute("aria-pressed", "false");
    b.onclick = () => {
      const i = Number(b.dataset.clue);
      marks[i] = Number(b.dataset.side);
      for (const other of document.querySelectorAll("[data-clue]"))
        other.setAttribute(
          "aria-pressed",
          String(
            marks[Number(other.dataset.clue)] === Number(other.dataset.side),
          ),
        );
      get("math-feedback").textContent = marks.includes(null)
        ? "Now pick a match in the other row."
        : marks[0] === 0 && marks[1] === 1
          ? "0.9 + 0.8 = 1.7. Each clue found its strongest patch. Check their relationship in the source image."
          : "Your sum is " +
            (table[0][marks[0]] + table[1][marks[1]]).toFixed(1) +
            ". Look for the higher score in each row.";
    };
  }
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key.startsWith(saveKey + "/")) {
      restore();
      showCollection();
    }
  });
  restore();
  get("search").disabled = false;
  choose(asks[0].id);
  numbers();
})();
