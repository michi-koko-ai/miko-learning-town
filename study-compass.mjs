const storageKey = "miko-study-compass-v1";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function recommend(tier, earned) {
  const ordered = tier.units.flatMap((u) =>
    u.stops.map((stop, i) => ({
      kind: "practice",
      url: stop.url,
      task: stop.action,
      unit: u,
      index: i,
    })),
  );
  const pending = ordered.filter((stop) => !earned(stop.url));
  if (!earned(tier.project.url))
    pending.push({ kind: "project", url: tier.project.url, task: tier.check });
  return {
    next: pending[0] || null,
    after: pending[1] || null,
    total: ordered.length,
    stamped: ordered.filter((stop) => earned(stop.url)).length,
    projectDone: earned(tier.project.url),
  };
}
export function studyCompass(panel, road, world) {
  const get = () => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey)) || {};
    } catch {
      return {};
    }
  };
  const store = (value) => {
    try {
      if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
      else sessionStorage.removeItem(storageKey);
    } catch {}
  };
  const earned = (url) => Boolean(world.entries.get(url)?.done());
  const name = (url) => world.entries.get(url)?.title || "Town lesson";
  const guides = () => window.SchoolGuides;
  let shown = false,
    jumping = false,
    selected = 0,
    anchor = "";
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < road.length;
  function link(stop) {
    const u = new URL(world.link(stop.url), location.href);
    const unit = stop.unit?.id || guides()?.units[stop.url];
    if (unit) u.searchParams.set("study", unit);
    return u.pathname.split("/").pop() + u.search + u.hash;
  }
  function visible(on) {
    shown = on;
    panel.hidden = !on;
    world.trigger.setAttribute("aria-expanded", String(on));
  }
  function tabs() {
    return (
      '<div class="compass-tiers" aria-label="Study stage">' +
      road
        .map(
          (tier, i) =>
            '<button type="button" data-stage="' +
            i +
            '" aria-pressed="' +
            (i === selected) +
            '">' +
            esc(tier.name) +
            "</button>",
        )
        .join("") +
      "</div>"
    );
  }
  function draw() {
    const tier = road[selected],
      r = recommend(tier, earned),
      stop = r.next;
    const here = world.place(),
      current = stop?.url === here;
    let body;
    if (!stop) {
      body =
        '<h3 id="compass-title">' +
        esc(tier.name) +
        " stage complete</h3><p>You earned the core lesson stamps and the " +
        esc(tier.project.title) +
        " project stamp on this device.</p>" +
        (selected + 1 < road.length
          ? '<button type="button" class="compass-primary" data-stage="' +
            (selected + 1) +
            '">Follow the ' +
            esc(road[selected + 1].name.toLowerCase()) +
            " route →</button>"
          : '<a href="school.html#library">Explore the research library →</a>');
    } else {
      const b = guides()?.lessons[stop.url],
        unit = stop.unit || null,
        reading = unit?.reading;
      const practiceRank = world.entries.get(stop.url)?.level;
      const prepare =
        unit && Number.isInteger(practiceRank) && practiceRank !== selected
          ? '<p class="compass-level">' +
            esc(road[practiceRank].name) +
            " practice in the " +
            esc(tier.name.toLowerCase()) +
            " study route. " +
            esc(unit.question) +
            "</p>"
          : "";
      const count = unit ? unit.stops.filter((s) => earned(s.url)).length : 0;
      const previous =
        here !== stop.url && earned(here)
          ? '<p class="compass-earned">✿ Stamp recorded · ' +
            esc(name(here)) +
            "</p>"
          : "";
      const example = b
        ? "<details><summary>Show me a worked example</summary><p>" +
          esc(b.example) +
          "</p></details>"
        : "";
      const next = r.after ? name(r.after.url) : "Stage complete";
      const unitId = unit?.id || guides()?.units[stop.url];
      body =
        previous +
        '<p class="compass-over">' +
        (unit
          ? "Unit " +
            Number(unit.id.split("-")[1]) +
            " · " +
            esc(unit.title) +
            " · " +
            count +
            " / " +
            unit.stops.length +
            " stamps"
          : "Stage project") +
        '</p><h3 id="compass-title">' +
        esc(stop.kind === "project" ? tier.project.title : name(stop.url)) +
        '</h3><div class="compass-columns"><div><p><b>Problem</b> ' +
        esc(b?.problem || unit?.question || tier.check) +
        "</p><p><b>You’ll learn</b> " +
        esc(b?.goal || stop.task) +
        "</p><p><b>In this game</b> " +
        esc(stop.task) +
        "</p>" +
        prepare +
        (b?.mechanism
          ? "<details><summary>How does this help?</summary><p>" +
            esc(b.mechanism) +
            "</p></details>"
          : "") +
        example +
        '</div><div class="compass-flow"><b>Your route</b><ol><li>' +
        esc(name(stop.url)) +
        "</li><li>" +
        esc(next) +
        "</li></ol>" +
        (reading
          ? "<details><summary>Course reading</summary><p>" +
            esc(reading.question) +
            '</p><a href="' +
            esc(reading.url) +
            '" target="_blank" rel="noopener">' +
            esc(reading.title) +
            " ↗</a></details>"
          : "<p>" + esc(tier.check) + "</p>") +
        '</div></div><div class="compass-actions">' +
        (current
          ? '<a id="compass-enter" class="compass-primary" href="' +
            esc(link(stop)) +
            '">Play this ' +
            (stop.kind === "project" ? "project" : "lesson") +
            " →</a>"
          : '<button type="button" class="compass-primary" data-compass="travel">Walk to ' +
            esc(name(stop.url)) +
            " →</button>") +
        (unitId
          ? '<a href="school.html#unit/' +
            esc(unitId) +
            '">Open the study unit</a>'
          : "") +
        "</div>";
      if (current) document.getElementById("door-enter").href = link(stop);
    }
    panel.innerHTML =
      '<div class="compass-head"><p class="compass-over">Michi’s study compass</p><button type="button" data-compass="close" aria-label="Put away study compass">Put away</button></div>' +
      tabs() +
      '<p class="compass-progress">' +
      esc(tier.name) +
      " · " +
      r.stamped +
      " / " +
      r.total +
      " core stops · Project " +
      (r.projectDone ? "stamped" : "ahead") +
      "</p>" +
      body;
  }
  function follow(rank) {
    selected = valid(rank) ? rank : shown ? selected : world.grade();
    const choice = recommend(road[selected], earned).next;
    jumping = true;
    try {
      if (choice)
        world.jump(
          choice.url,
          "Follow the study compass to this curriculum stop.",
        );
    } finally {
      jumping = false;
    }
    anchor = world.place();
    store({ tier: selected, door: anchor });
    visible(true);
    draw();
    panel.scrollIntoView({ block: "start" });
    const title = panel.querySelector("#compass-title");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  function restore() {
    const saved = get();
    if (!valid(saved.tier) || saved.door !== world.place()) return;
    selected = saved.tier;
    anchor = saved.door;
    visible(true);
    draw();
  }
  function arrive(path) {
    if (!shown || jumping) return;
    if (path !== anchor) {
      visible(false);
      store(null);
      return;
    }
    draw();
  }
  panel.addEventListener("click", (e) => {
    const stage = e.target.closest("[data-stage]");
    if (stage) {
      follow(Number(stage.dataset.stage));
      return;
    }
    const cmd = e.target.closest("[data-compass]")?.dataset.compass;
    if (cmd === "travel") follow(selected);
    if (cmd === "close") {
      visible(false);
      store(null);
      const u = new URL(location.href);
      if (u.searchParams.get("lesson") === "compass") {
        u.searchParams.delete("lesson");
        u.searchParams.delete("rank");
        history.replaceState(history.state, "", u);
      }
      const door = document.getElementById("door-enter");
      door.href = world.link(world.place());
      world.trigger.focus();
    }
  });
  window.addEventListener("pageshow", () => {
    if (shown) draw();
  });
  return { follow, restore, arrive };
}
