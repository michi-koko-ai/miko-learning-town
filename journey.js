(() => {
  const $ = (id) => document.getElementById(id),
    names = [
      'All',
      'Foundations',
      'Memory',
      'Harnesses',
      'Evaluation',
      'Serving',
      'Protocols',
      'Planning',
    ];
  const ranks = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  const entries = [],
    quests = JSON.parse($('trail-quests').textContent);
  const raw = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  };
  const has = (xs, k) => Array.isArray(xs) && xs.includes(k);
  const add = (title, topic, area, level, tags, url, done) =>
    entries.push({ title, topic, area, level, tags, url, done });
  const district = ['Foundations', 'Harnesses', 'Memory', 'Harnesses', 'Evaluation', 'Serving'];
  quests.forEach((q) =>
    add(
      q.title,
      q.concept,
      'Island quests',
      [0, 0, 1, 1, 2, 3][q.district],
      [district[q.district]],
      'index.html#play/' + q.id,
      () => has(raw('miko.learning-town.v1')?.done, q.id),
    ),
  );
  add(
    'Lantern Festival',
    'Run a busy inference queue and recover a booking.',
    'Island quests',
    3,
    ['Serving', 'Evaluation'],
    'index.html#play/festival',
    () => has(raw('miko.learning-town.v1')?.done, 'festival'),
  );
  HarborMissions.forEach((m) =>
    add(
      m.title,
      m.topic,
      'Harbor Dispatch',
      ranks.indexOf(m.rank),
      ['Harnesses'],
      'harbor.html#sail/' + m.id,
      () => has(raw('miko.harbor.passport.v1')?.stamps, m.id),
    ),
  );
  for (const [id, p] of Object.entries(Playhouse.rooms)) {
    const i = Playhouse.order.indexOf(id);
    add(
      p.title,
      p.topic,
      'Plaza playrooms',
      i,
      [['Foundations', 'Memory', 'Harnesses'][i]],
      'playhouse.html#' + id,
      () => Number(raw('miko-playhouse-v1')?.counts?.[id]) > 0,
    );
  }
  Object.entries(MidwayBooks.booths).forEach(([id, b]) =>
    b.lessons.forEach((l, i) => {
      const k = id + '/' + (i + 1),
        base = { pond: 0, theater: 0, bells: 1, rail: 1 }[id];
      add(
        l.title,
        b.topic + ' · ' + l.goal,
        'Moonlight Midway',
        Math.min(3, base + i),
        [{ pond: 'Memory', theater: 'Harnesses', bells: 'Evaluation', rail: 'Serving' }[id]],
        'midway.html#' + k,
        () => has(raw('miko-midway-1')?.tickets, k),
      );
    }),
  );
  Object.entries(DreamBook.rooms).forEach(([id, b]) =>
    b.lessons.forEach((l, i) => {
      const k = id + '/' + (i + 1);
      add(
        l.name,
        b.topic + ' · ' + l.goal,
        'Moonseed Conservatory',
        Math.min(3, (id === 'loom' ? 1 : 2) + i),
        id === 'suitcase' ? ['Memory', 'Harnesses'] : ['Memory'],
        'dream.html#' + k,
        () => raw('miko-conservatory-1/done/' + k) === true,
      );
    }),
  );
  SignalBook.slips.forEach((m) =>
    add(
      m.title,
      m.topic,
      'Canal Signal House',
      ranks.indexOf(m.level),
      ['Protocols', 'Harnesses'],
      'signal.html#' + m.id,
      () => raw('miko-signal-1/' + m.id + '/badge') === true,
    ),
  );
  for (const [id, trial] of Object.entries(TrialBook)) {
    add(
      trial.name,
      trial.topic + ' · ' + trial.goal,
      'Lantern Trials',
      ranks.indexOf(trial.rank),
      id === 'verify' ? ['Planning', 'Evaluation'] : ['Planning'],
      'trials.html#' + id + '/1',
      () => raw('miko-lantern-trials-1/seal/' + id) === true,
    );
  }
  for (const [id, bench] of Object.entries(MakerBook)) {
    add(
      bench.title,
      bench.topic,
      'Cat Circuit Workshop',
      ranks.indexOf(bench.rank),
      ['Harnesses'],
      'maker.html#' + id,
      () => raw('miko-maker-v1/seal/' + id) === true,
    );
  }
  for (const [id, shift] of Object.entries(StackBook)) {
    const cases = { find: StackCases, fuse: StackRibbons, judge: StackJudgments }[id];
    cases.forEach((c, i) => {
      const key = id + '/' + (i + 1);
      add(
        c.name,
        shift.topic + ' · ' + shift.name,
        'The Hidden Stacks',
        ranks.indexOf(shift.rank),
        id === 'judge' ? ['Memory', 'Evaluation'] : ['Memory'],
        'stacks.html#' + key,
        () => raw('miko-stacks-v1/done/' + key) === true,
      );
    });
  }
  for (const [id, outing] of Object.entries(OrchardBook)) {
    add(
      outing.name,
      outing.topic,
      'Swarm Orchard',
      ranks.indexOf(outing.rank),
      id === 'board' ? ['Harnesses', 'Evaluation'] : ['Harnesses'],
      'orchard.html#' + id,
      () => raw('miko-orchard-v1/badge/' + id) === true,
    );
  }
  for (const [id, shift] of Object.entries(OvenBook)) {
    add(
      shift.name,
      shift.topic,
      'Speculation Oven',
      ranks.indexOf(shift.rank),
      ['Serving'],
      'oven.html#' + id,
      () => raw('miko-oven-v1/badge/' + id) === true,
    );
  }
  for (const [id, desk] of Object.entries(ArchiveBook)) {
    add(
      desk.name,
      desk.topic,
      'Lantern Archive',
      ranks.indexOf(desk.rank),
      ['Memory', 'Evaluation'],
      'archive.html#' + id,
      () => raw('miko-archive-v1/badge/' + id) === true,
    );
  }
  for (const [id, desk] of Object.entries(TicketBook)) {
    add(
      desk.name,
      desk.topic,
      'Firefly Ticket Office',
      ranks.indexOf(desk.rank),
      ['Evaluation', 'Harnesses'],
      'ticket.html#' + id,
      () => raw('miko-ticket-v1/badge/' + id) === true,
    );
  }
  for (const [id, desk] of Object.entries(CostumeBook)) {
    add(
      desk.name,
      desk.topic,
      'Costume Workshop',
      ranks.indexOf(desk.rank),
      ['Harnesses'],
      'costume.html#' + id,
      () => raw('miko-costume-v1/badge/' + id) === true,
    );
  }
  function render() {
    const passport = location.hash === '#passport';
    const courseMode = location.hash === '#courses' || location.hash.startsWith('#course-');
    $('courses-view').hidden = !courseMode;
    $('course-nav').setAttribute('aria-current', courseMode ? 'page' : 'false');
    $('passport-view').hidden = !passport;
    $('trail-view').hidden = passport || courseMode;
    $('trail-nav').setAttribute('aria-current', passport || courseMode ? 'false' : 'page');
    $('passport-nav').setAttribute('aria-current', passport ? 'page' : 'false');
    if (courseMode) {
      document.title = 'Guided courses · Miko Town';
      TownCourses.render($('courses-view'), entries, location.hash.slice('#course-'.length));
      return;
    }
    $('course-resume').innerHTML = TownCourses.resume();
    if (passport) {
      document.title = 'Your learning passport · Miko Town';
      TownPostOffice.render(entries);
      return;
    }
    document.title = 'Game trail · Miko Learning Town';
    const route =
      names.find((n) => n.toLowerCase() === location.hash.slice(1).toLowerCase()) || 'All';
    $('routes').innerHTML = names
      .map(
        (n) =>
          '<a href="#' +
          n.toLowerCase() +
          '" ' +
          (route === n ? 'aria-current="page"' : '') +
          '>' +
          n +
          '</a>',
      )
      .join('');
    const q = $('query').value.trim().toLowerCase(),
      rank = $('rank').value,
      todo = $('todo').checked;
    const matches = entries
      .filter(
        (g) =>
          (route === 'All' || g.tags.includes(route)) &&
          (rank === 'All levels' || ranks[g.level] === rank) &&
          (!todo || !g.done()) &&
          [g.title, g.topic, g.area, ...g.tags].join(' ').toLowerCase().includes(q),
      )
      .sort((a, b) => a.level - b.level);
    const next = matches.find((g) => !g.done()) || matches[0];
    const total = entries.filter((e) => e.done()).length;
    $('next').innerHTML = next
      ? '<section class="next-game"><div><span class="mini">' +
        (next.done() ? 'Revisit' : 'Suggested next game') +
        ' · ' +
        ranks[next.level] +
        '</span><h2>' +
        next.title +
        '</h2><p>' +
        next.topic +
        '</p></div><a class="bigbutton" href="' +
        next.url +
        '">Play game</a></section>'
      : '<p>No games match these filters. Try another topic or clear the search.</p>';
    $('total').textContent =
      matches.length +
      ' matching destinations · ' +
      total +
      ' of ' +
      entries.length +
      ' visited to completion. Plaza playrooms count once when you earn their souvenir.';
    $('games').innerHTML = [...new Set(matches.map((g) => g.area))]
      .map(
        (area) =>
          '<section class="trail-group"><h2>' +
          area +
          '</h2><ul>' +
          matches
            .filter((g) => g.area === area)
            .map(
              (g) =>
                '<li><a href="' +
                g.url +
                '"><strong>' +
                (g.done() ? '★ ' : '') +
                g.title +
                '</strong><small>' +
                ranks[g.level] +
                ' · ' +
                g.topic +
                '</small></a></li>',
            )
            .join('') +
          '</ul></section>',
      )
      .join('');
  }
  $('clear').onclick = () => {
    $('query').value = '';
    $('rank').value = 'All levels';
    $('todo').checked = false;
    render();
  };
  $('query').addEventListener('input', render);
  $('rank').addEventListener('change', render);
  $('todo').addEventListener('change', render);
  window.addEventListener('hashchange', render);
  window.addEventListener('pageshow', render);
  window.addEventListener('storage', render);
  render();
})();
