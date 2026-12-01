/* Eight short cases preview the full projects without awarding their badges. */
const SchoolPostcards = (() => {
  const path = window.StudyPath;
  const cards = path.postcards;
  const key = "miko-school-postcards-v1";
  const esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  function load(part) {
    try {
      return JSON.parse(localStorage.getItem(key + "/" + part));
    } catch {
      return null;
    }
  }
  function save(part, value) {
    try {
      localStorage.setItem(key + "/" + part, JSON.stringify(value));
    } catch {}
  }
  const drafts = Object.create(null);
  const stamps = new Set();
  for (const c of cards) {
    const raw = load("draft/" + c.key);
    drafts[c.key] = {
      day: raw?.day === 1 ? 1 : 0,
      selected: [0, 1].includes(raw?.selected) ? raw.selected : null,
    };
  }
  function read(c, v) {
    switch (c.key) {
      case "cafe":
        return {
          slips: [
            "Yesterday at closing · sesame buns on the tray: 2.",
            "Tray tool · sesame buns counted now: " + v.count + ".",
          ],
          answer: v.count > 0 ? 0 : 1,
          evidence:
            "Today’s stock tool counted " +
            v.count +
            ". That observation supports your answer about availability.",
        };
      case "theatre":
        return {
          slips: [
            "Worker log · T-7 sent. Connection closed before a reply.",
            "Theatre ledger · T-7 · " +
              (v.status === "held"
                ? "HELD · seat C3 · receipt R-7."
                : "DECLINED · sold out · no seat assigned."),
          ],
          answer: v.status === "held" ? 0 : 1,
          evidence:
            "The theatre recorded a final outcome for the original order. The worker could resume without issuing another booking.",
        };
      case "orchard": {
        const a = 3,
          b = 5;
        return {
          slips: [
            "Festival clock · 8 teaching ticks until the bell. Two scouts are ready.",
            v.depends
              ? "A finds the grove ID in 3 ticks. B needs that ID to count its trees in 5 ticks."
              : "A counts the east trees in 3 ticks. B counts the west trees in 5 ticks. Both grove IDs are on the job slips.",
          ],
          answer: v.depends ? 1 : 0,
          evidence:
            "A starts at tick 0. B starts at tick " +
            (v.depends ? a : 0) +
            ". Both reports are ready at tick " +
            (v.depends ? a + b : Math.max(a, b)) +
            ".",
        };
      }
      case "vault": {
        const rev = v.revision.slice(0, 10);
        return {
          slips: [
            "Git " +
              rev +
              " · Paper Gate · " +
              v.ordinary.filter(Boolean).length +
              "/" +
              v.ordinary.length +
              " ordinary tests passed.",
            "Git " +
              rev +
              " · store plum, then erase it · expected null (empty) · observed " +
              JSON.stringify(v.observed) +
              ".",
          ],
          answer: v.observed === null ? 0 : 1,
          evidence:
            "The native test of " +
            rev +
            " returned " +
            JSON.stringify(v.observed) +
            " after the deletion. The expected result was null.",
        };
      }
    }
  }
  function show(root, route) {
    for (const c of cards) {
      for (const [i] of c.variants.entries()) {
        const stamp = c.key + "/" + i;
        if (load("stamp/" + stamp) === true) stamps.add(stamp);
      }
    }
    const tier = Math.max(
      0,
      cards.findIndex((c) => c.key === route),
    );
    const card = cards[tier],
      draft = drafts[card.key],
      stage = path.tiers[tier];
    const variant = card.variants[draft.day],
      result = read(card, variant);
    const sealed = stamps.has(card.key + "/" + draft.day);
    const correct = draft.selected === 1 && sealed;
    const source = (id) => {
      const s = path.sources[id];
      return (
        '<a href="' +
        esc(s.url) +
        '" target="_blank" rel="noopener">' +
        esc(s.title) +
        " ↗</a>"
      );
    };
    const progress = (c) =>
      c.variants.filter((_, i) => stamps.has(c.key + "/" + i)).length;
    const unit = path.units.find((u) => u.tier === tier);
    root.innerHTML =
      '<section class="postoffice"><div class="posthead"><div><a href="walk.html">‹ Bakery Lane</a>' +
      "<h1>Michi’s lantern postcards</h1><p>What will you learn in town? Help Koko answer two letters at each stop. Choose a slip as evidence, then send an answer.</p></div>" +
      '<span class="postmarks-count">' +
      stamps.size +
      (stamps.size === 8 ? "/8 postmarks · Town Courier ✦" : "/8 postmarks") +
      "</span></div>" +
      '<nav class="poststops" aria-label="Four learning stages">' +
      cards
        .map(
          (c, i) =>
            '<a href="#postcards/' +
            c.key +
            '"' +
            (tier === i ? ' aria-current="page"' : "") +
            '><img src="assets/' +
            c.art +
            '" alt=""><span><small>' +
            path.tiers[i].name +
            "</small><b>" +
            esc(c.place) +
            "</b><small>" +
            progress(c) +
            "/2 stamped</small></span></a>",
        )
        .join("") +
      "</nav>" +
      '<article class="postcard"><div class="post-art"><img src="assets/' +
      card.art +
      '" alt="' +
      esc(card.alt) +
      '"><span>From ' +
      esc(card.place) +
      '</span></div><div class="post-copy"><small>' +
      stage.name +
      " · What you’ll learn</small><h2>" +
      esc(card.topic) +
      "</h2><p><b>Koko’s problem</b> " +
      esc(card.problem) +
      "</p><p><b>How it works</b> " +
      esc(card.idea) +
      '</p></div></article><ol class="postflow" aria-label="How the system handles this request">' +
      card.flow.map((step) => "<li>" + esc(step) + "</li>").join("") +
      "</ol>" +
      '<section class="postdesk" aria-labelledby="post-task"><div class="postday" aria-label="Choose a letter">' +
      card.variants
        .map(
          (v, i) =>
            '<button type="button" data-letter="' +
            i +
            '" aria-pressed="' +
            (draft.day === i) +
            '">' +
            (stamps.has(card.key + "/" + i) ? "✓ " : "") +
            esc(v.name) +
            "</button>",
        )
        .join("") +
      '</div><h3 id="post-task">' +
      esc(card.task) +
      '</h3><div class="post-evidence"><div><h4>Choose your evidence</h4>' +
      ((tier + draft.day) % 2 === 0 ? [0, 1] : [1, 0])
        .map(
          (i) =>
            '<button type="button" class="postslip" data-slip="' +
            i +
            '" aria-pressed="' +
            (draft.selected === i) +
            '">' +
            esc(card.documents[i]) +
            "</button>",
        )
        .join("") +
      '</div><div class="postreceipt" role="status">' +
      (draft.selected === null
        ? "Your evidence envelope is empty."
        : esc(result.slips[draft.selected])) +
      '</div></div><h4>Send Koko your answer</h4><div class="postanswers">' +
      card.answers
        .map(
          (a, i) =>
            '<button type="button" data-send="' +
            i +
            '">' +
            esc(a) +
            "</button>",
        )
        .join("") +
      '</div><div class="postfeedback" role="status">' +
      (correct
        ? '<span class="post-delivery" aria-hidden="true"><i></i><em>✉</em><i></i></span>' +
          "<b>✦ Postmark earned.</b> " +
          esc(result.evidence) +
          (stamps.size === 8
            ? " Koko pins the Town Courier badge on your satchel."
            : "")
        : "") +
      "</div>" +
      (sealed
        ? '<p class="postearned">' +
          esc(card.why) +
          "</p>" +
          (progress(card) < 2
            ? '<button type="button" data-letter="' +
              (1 - draft.day) +
              '">Try the other letter →</button>'
            : tier < cards.length - 1
              ? '<a class="subcta" href="#postcards/' +
                cards[tier + 1].key +
                '">Visit ' +
                esc(cards[tier + 1].place) +
                " →</a>"
              : '<a class="subcta" href="#path">Open your study path →</a>')
        : "") +
      '</section><section class="postread"><h3>Learn it in depth</h3><p>' +
      esc(card.reading) +
      "</p><p>" +
      source(card.course) +
      " · " +
      source(card.reference) +
      '</p><a class="subcta" href="#unit/' +
      unit.id +
      '">Start the ' +
      stage.name.toLowerCase() +
      ' units</a> <a href="' +
      esc(stage.project.url) +
      '">' +
      esc(stage.project.title) +
      " →</a></section></section>";
    root.querySelector(".postdesk").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-letter")) {
        const day = Number(b.dataset.letter);
        if (draft.day !== day) {
          draft.day = day;
          draft.selected = stamps.has(card.key + "/" + day) ? 1 : null;
        }
        save("draft/" + card.key, draft);
        show(root, card.key);
        root
          .querySelector('[data-letter="' + day + '"]')
          .focus({ preventScroll: true });
      } else if (b.hasAttribute("data-slip")) {
        draft.selected = Number(b.dataset.slip);
        save("draft/" + card.key, draft);
        show(root, card.key);
        root
          .querySelector('[data-slip="' + draft.selected + '"]')
          .focus({ preventScroll: true });
      } else if (b.hasAttribute("data-send")) {
        const chosen = Number(b.dataset.send);
        const feedback = root.querySelector(".postfeedback");
        if (draft.selected === null)
          feedback.textContent =
            "Choose the slip you want to send with your answer first.";
        else if (draft.selected !== 1) feedback.textContent = card.weak;
        else if (chosen !== result.answer)
          feedback.textContent =
            "Read your selected slip again. " +
            result.slips[1] +
            " Which answer follows from it?";
        else {
          const stamp = card.key + "/" + draft.day;
          stamps.add(stamp);
          save("stamp/" + stamp, true);
          show(root, card.key);
          const status = root.querySelector(".postfeedback");
          status.querySelector(".post-delivery")?.classList.add("sending");
          status.tabIndex = -1;
          status.focus({ preventScroll: true });
        }
      }
    };
  }
  return { show };
})();
