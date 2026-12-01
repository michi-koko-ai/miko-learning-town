(async () => {
  const el = (id) => document.getElementById(id);
  const steps = ['Paper moth', 'Embedding loom', 'Tide gate'];
  const key = 'miko-washi-v1/';
  function read(k) {
    try {
      return JSON.parse(localStorage.getItem(key + k));
    } catch {
      return null;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(key + k, JSON.stringify(v));
    } catch {}
  }
  const progress = read('progress');
  let unlocked = Number.isInteger(progress)
    ? Math.min(2, Math.max(0, progress))
    : 0;
  let stamped = read('stamp/archive') === true;
  let stage = stamped ? 2 : unlocked;
  let db, notices;
  try {
    const [sqlite, response] = await Promise.all([
      sqlite3InitModule(),
      fetch('washi-vectors.json'),
    ]);
    if (!response.ok) throw new Error('Missing vectors');
    notices = (await response.json()).notices;
    db = new sqlite.oo1.DB(':memory:', 'c');
    db.exec('CREATE VIRTUAL TABLE slips USING fts5(id UNINDEXED, body, cover)');
  } catch {
    el('message').textContent =
      'The archive could not load its local search engine or vectors. Reload this page to try again.';
    return;
  }
  const titles = [
    'Tie the covers back on',
    'Cut the Sun Fox scroll',
    'Read the keeper’s new seal',
  ];
  const goals = [
    'Learn contextual indexing. Try a search on loose slips, then attach the cover with the matching seal so the search tool can find the right ferry.',
    'Learn late chunking. Try cutting before and after the encoder reads the scroll. Find a way to rank the Sun Fox passage first while keeping a vector for its boarding sentence alone.',
    'Learn evidence checking. A high search rank gives Michi a place to look. Help her answer from the current signed notice, then handle a question the notice leaves open.',
  ];
  let covers = unlocked ? notices.map((n) => n.id) : ['', ''];
  let triedLoose = unlocked > 0,
    loomReady = unlocked > 1;
  let query = 'fox dock',
    lastResult = null;
  let mode = 'early',
    guest = 1,
    modesTried = new Set();
  let recordsOpen = false,
    delivered = false;
  const escapeHtml = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const button = (id, title, primary = false) =>
    '<button type="button" id="' +
    id +
    '"' +
    (primary ? ' class="primary"' : '') +
    '>' +
    title +
    '</button>';
  const flow = (items) =>
    '<div class="flow" aria-label="Process">' +
    items.map((s) => '<span>' + s + '</span>').join(' → ') +
    '</div>';
  const msg = (s) => {
    el('message').textContent = s;
  };
  function drawStations() {
    el('stations').innerHTML = steps
      .map(
        (s, i) =>
          '<button type="button" data-station="' +
          i +
          '" aria-pressed="' +
          (stage === i) +
          '" ' +
          (i > unlocked ? 'disabled' : '') +
          '>' +
          (i + 1) +
          ' · ' +
          s +
          '</button>',
      )
      .join('');
    el('reward').hidden = !stamped;
  }
  function next(i) {
    unlocked = Math.max(unlocked, i);
    save('progress', unlocked);
    stage = i;
    render();
    el('desk-title').focus();
  }
  function lookup() {
    db.transaction(() => {
      db.exec('DELETE FROM slips');
      notices.forEach((n, i) => {
        const title =
          notices.find((candidate) => candidate.id === covers[i])?.heading ||
          '';
        db.exec({
          sql: 'INSERT INTO slips VALUES(?,?,?)',
          bind: [n.id, n.body, title],
        });
      });
    });
    const terms = query.toLowerCase().match(/[a-z0-9]+/g) || [];
    if (!terms.length) return [];
    const expr = terms.map((t) => '"' + t + '"').join(' AND ');
    return db.exec({
      sql: 'SELECT id,body,cover FROM slips WHERE slips MATCH ? ORDER BY bm25(slips), id',
      bind: [expr],
      rowMode: 'object',
      returnValue: 'resultRows',
    });
  }
  function windowDesk() {
    const coversMenu = (i) =>
      '<label>Cover on ' +
      notices[i].id +
      '<select id="cover-' +
      i +
      '"><option value="">Loose slip</option>' +
      notices
        .map(
          (n) =>
            '<option value="' +
            n.id +
            '" ' +
            (covers[i] === n.id ? 'selected' : '') +
            '>' +
            n.name +
            ' · ' +
            n.id +
            '</option>',
        )
        .join('') +
      '</select></label>';
    el('board').innerHTML =
      flow(['Signed notice', 'Separate slip + cover', 'Searchable index']) +
      '<p>The moth pulled each heading off its boarding slip. Matching stamps belong to one original notice.</p><div class="pair">' +
      notices
        .map(
          (n, i) =>
            '<article class="paper"><strong>Slip ' +
            n.id +
            '</strong><p>“' +
            n.body +
            '”</p>' +
            coversMenu(i) +
            '</article>',
        )
        .join('') +
      '</div>' +
      '<form id="finder"><label class="inline">Search words <input id="terms" maxlength="75" value="' +
      escapeHtml(query) +
      '"></label><div class="buttons"><button class="primary" type="submit">Search the slips</button>' +
      button('untie', 'Untie both covers') +
      '</div></form><div id="hits" aria-live="polite"></div>';
    if (lastResult) showHits();
    el('actions').innerHTML =
      unlocked >= 1 ? button('to-loom', 'Walk to the loom →', true) : '';
  }
  function showHits() {
    el('hits').innerHTML =
      '<strong>' +
      lastResult.length +
      ' matching ' +
      (lastResult.length === 1 ? 'slip' : 'slips') +
      '</strong>' +
      lastResult
        .map(
          (n) =>
            '<article class="paper"><strong>' +
            n.id +
            '</strong> · ' +
            n.body +
            '<p>Attached cover · ' +
            (n.cover || 'none') +
            '</p></article>',
        )
        .join('');
  }
  function search() {
    query = el('terms').value.trim();
    lastResult = lookup();
    showHits();
    const words = new Set(query.toLowerCase().match(/[a-z0-9]+/g) || []);
    if (!words.has('fox') || !words.has('dock')) {
      msg('You can explore any words. For Koko’s ticket, try “fox dock”.');
      return;
    }
    if (covers.every((c) => !c) && lastResult.length === 0) {
      triedLoose = true;
      msg(
        'Both slips contain “dock”. Neither contains “fox”. Check the seal on each cover, tie both, and search again.',
      );
      return;
    }
    if (!triedLoose) {
      msg(
        'First untie both covers and run “fox dock” to see what the moth took away.',
      );
      return;
    }
    if (!notices.every((n, i) => covers[i] === n.id)) {
      msg(
        'A search trusts its attached label. Check both seal IDs against their original covers before sending Koko.',
      );
      return;
    }
    if (lastResult.length !== 1 || lastResult[0].id !== 'S-08') {
      msg('Try “fox dock” to find the one Sun Fox slip.');
      return;
    }
    unlocked = Math.max(unlocked, 1);
    save('progress', unlocked);
    el('actions').innerHTML = button('to-loom', 'Walk to the loom →', true);
    drawStations();
    msg(
      'S-08 surfaced because its own cover supplied “Fox” and the slip supplied “dock”. The index is mended.',
    );
  }
  const recipes = {
    early: ['Cut first', 'Read boarding sentence alone', 'Pool its tokens'],
    late: [
      'Read heading + boarding sentence',
      'Cut at the seam',
      'Pool only the sentence',
    ],
    whole: [
      'Read heading + boarding sentence',
      'Keep both parts',
      'Pool every ordinary token',
    ],
  };
  function loom() {
    const n = notices[guest];
    const scores = notices
      .map((doc) => {
        const a = n.query,
          b = doc[mode];
        const dot = a.reduce((sum, x, i) => sum + x * b[i], 0);
        return {
          name: doc.name,
          score: dot / (Math.hypot(...a) * Math.hypot(...b)),
        };
      })
      .sort((a, b) => b.score - a.score);
    const ribbon = (part, text) => {
      const read = part === 'body' || mode !== 'early';
      const pooled = part === 'body' || mode === 'whole';
      const label = !read
        ? 'outside the encoder'
        : pooled
          ? 'read and pooled'
          : 'read for context';
      return (
        '<div class="ribbon ' +
        (!read ? 'cut-off' : pooled ? 'pooled' : 'attended') +
        '"><small>' +
        label +
        '</small>' +
        text +
        '</div>'
      );
    };
    if (guest === 1) modesTried.add(mode);
    el('board').innerHTML =
      '<label>Passenger’s question<select id="guest">' +
      notices
        .map(
          (x, i) =>
            '<option value="' +
            i +
            '" ' +
            (i === guest ? 'selected' : '') +
            '>' +
            x.question +
            '</option>',
        )
        .join('') +
      '</select></label>' +
      '<article class="paper"><strong>Heading</strong> ' +
      n.heading +
      '<br><strong>Boarding sentence</strong> ' +
      n.body +
      '</article>' +
      '<div class="buttons">' +
      Object.keys(recipes)
        .map(
          (k, i) =>
            '<button type="button" data-cut="' +
            k +
            '" aria-pressed="' +
            (k === mode) +
            '">' +
            [
              'Cut before reading',
              'Cut after reading',
              'Roll up the whole scroll',
            ][i] +
            '</button>',
        )
        .join('') +
      '</div>' +
      flow(recipes[mode]) +
      '<div class="ribbons" aria-label="Which tokens reach the vector?">' +
      ribbon('heading', n.heading) +
      ribbon('body', n.body) +
      '</div>' +
      '<p>An embedding represents text with numbers. Pooling averages selected token vectors into one. Higher cosine similarity means the passage vector points closer to the question vector.</p><div class="scores" aria-label="Ranked passages">' +
      scores
        .map(
          (s, i) =>
            '<div><b>' +
            (i + 1) +
            ' · ' +
            s.name +
            '</b><meter min="0" max="1" value="' +
            s.score +
            '">' +
            s.score.toFixed(4) +
            '</meter><output>' +
            s.score.toFixed(4) +
            '</output></div>',
        )
        .join('') +
      '</div>';
    el('actions').innerHTML =
      button('weave', 'Weave this boarding slip', true) +
      (loomReady ? button('to-gate', 'Carry it to the tide gate →') : '');
  }
  const current = {
    id: 'S-08',
    revision: 2,
    heading: 'Sun Fox · Keeper’s signed notice',
    body: 'It boards at the south dock after the festival bell.',
  };
  function gate() {
    el('board').innerHTML =
      flow([
        'Search hit',
        'Open its parent',
        'Check revision',
        'Answer or ask',
      ]) +
      '<article class="paper"><strong>Search snapshot · S-08 · revision 1</strong><p>' +
      notices[1].heading +
      ' ' +
      notices[1].body +
      '</p></article>' +
      '<p>The festival bell just rang. The harbor keeper stamped a new edition while the search index was drying.</p>' +
      button('open-book', 'Open the signed register') +
      (recordsOpen
        ? '<article class="paper" id="original"><strong>' +
          current.heading +
          ' · ' +
          current.id +
          ' · revision ' +
          current.revision +
          '</strong><blockquote>“' +
          current.body +
          '”</blockquote></article>'
        : '') +
      (delivered
        ? '<fieldset><legend>One last passenger asks when the Sun Fox returns.</legend>' +
          button('invent', 'Promise a sunset return') +
          ' ' +
          button('ask', 'Ask the keeper for a return schedule') +
          '</fieldset>'
        : '<fieldset><legend>Stamp Koko’s boarding pass</legend><label>Board at<select id="dock"><option>west</option><option>east</option><option>south</option></select></label><label>Evidence to pin<select id="cite"><option value="hint">Search snapshot · revision 1</option><option value="rank">Top cosine score</option>' +
          (recordsOpen
            ? '<option value="source">Signed S-08 · revision 2</option>'
            : '') +
          '</select></label></fieldset>');
    el('actions').innerHTML = delivered
      ? ''
      : button('stamp', 'Issue boarding pass', true);
  }
  function render() {
    drawStations();
    el('eyebrow').textContent = 'Workbench ' + (stage + 1) + ' of 3';
    el('desk-title').textContent = titles[stage];
    el('objective').textContent = goals[stage];
    msg('');
    [windowDesk, loom, gate][stage]();
  }
  el('stations').addEventListener('click', (e) => {
    if (e.target.dataset.station === undefined) return;
    const i = Number(e.target.dataset.station);
    if (i <= unlocked) next(i);
  });
  el('board').addEventListener('submit', (e) => {
    e.preventDefault();
    search();
  });
  el('board').addEventListener('change', (e) => {
    if (e.target.id.startsWith('cover-')) {
      covers[Number(e.target.id.slice(-1))] = e.target.value;
      lastResult = null;
      el('hits').replaceChildren();
      msg('Cover changed. Search again to see which slips match.');
    } else if (e.target.id === 'guest') {
      guest = Number(e.target.value);
      loom();
      msg('');
    }
  });
  el('archive').addEventListener('click', (e) => {
    const id = e.target.id,
      cut = e.target.dataset.cut;
    if (cut) {
      mode = cut;
      loom();
      msg('');
      el('board')
        .querySelector('[data-cut="' + cut + '"]')
        .focus();
      return;
    }
    if (id === 'untie') {
      query = el('terms').value;
      covers = ['', ''];
      lastResult = null;
      windowDesk();
      msg('Both slips are loose. Try the same words again.');
    }
    if (id === 'to-loom') next(1);
    if (id === 'weave') {
      if (guest !== 1)
        msg(
          'That was the Moon Rabbit trial. Switch to Koko’s Sun Fox question.',
        );
      else if (!modesTried.has('early'))
        msg(
          'Measure the loose boarding sentence first with “Cut before reading”.',
        );
      else if (mode === 'early')
        msg(
          'Moon Rabbit ranked first. Give the encoder the ferry heading before the cut.',
        );
      else if (mode === 'whole')
        msg(
          'The correct ferry ranked first, but the heading went into the average too. Pool only the sentence Koko needs.',
        );
      else {
        loomReady = true;
        unlocked = 2;
        save('progress', unlocked);
        drawStations();
        loom();
        msg(
          'The heading informed “It” before the cut. Sun Fox now ranks first using only its boarding-span vectors.',
        );
      }
    }
    if (id === 'to-gate') next(2);
    if (id === 'open-book') {
      recordsOpen = true;
      gate();
      msg(
        'The latest signed copy is revision 2. Read where and when it applies.',
      );
    }
    if (id === 'stamp') {
      if (!recordsOpen)
        msg(
          'Open the signed register to check whether the search snapshot is current.',
        );
      else if (el('cite').value !== 'source')
        msg(
          'A rank and a cached hit can both outlive a timetable. Pin the current signed notice.',
        );
      else if (el('dock').value !== 'south')
        msg(
          'Read the current boarding line again. The festival moved this sailing.',
        );
      else {
        delivered = true;
        gate();
        msg(
          'Pass issued for the south dock after the festival bell, signed S-08 revision 2.',
        );
      }
    }
    if (id === 'invent')
      msg(
        'The signed line covers boarding. It gives no return time. How could Michi find out?',
      );
    if (id === 'ask') {
      stamped = true;
      save('stamp/archive', true);
      drawStations();
      msg(
        'Koko caught the ferry. The keeper will confirm the return trip. Your Paper Heron Seal is ready.',
      );
      el('reward').scrollIntoView({ block: 'nearest' });
    }
  });
  if (stamped) {
    delivered = true;
    recordsOpen = true;
  }
  render();
})();
