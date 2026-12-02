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
  const ranks = TownTrail.ranks;
  const entries = TownTrail.collect(JSON.parse($('trail-quests').textContent));
  function render() {
    const passport = location.hash === '#passport' || location.hash.startsWith('#passport/');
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
  window.addEventListener('hashchange', (event) => {
    render();
    if (location.hash.startsWith('#passport') && new URL(event.oldURL).hash.startsWith('#passport')) {
      const title = $('mail-desk').querySelector('h2');
      title.tabIndex = -1;
      title.focus();
    }
  });
  window.addEventListener('pageshow', render);
  window.addEventListener('storage', render);
  render();
})();
