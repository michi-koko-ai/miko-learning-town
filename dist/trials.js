(() => {
  const $ = (id) => document.getElementById(id),
    root = $('app'),
    E = TrialEngine,
    book = TrialBook,
    keys = Object.keys(book),
    clean = MikoFlow.clean;
  const prefix = 'miko-lantern-trials-1/',
    temporary = new Map();
  let s = null,
    events = [],
    roundKey = '';
  function read(k) {
    try {
      const v = localStorage.getItem(prefix + k);
      if (v !== null) return JSON.parse(v);
    } catch {}
    return temporary.get(k);
  }
  function write(k, v) {
    temporary.set(k, v);
    try {
      localStorage.setItem(prefix + k, JSON.stringify(v));
    } catch {}
  }
  const visited = (id) => read('seal/' + id) === true;
  const chip = (a, v, label, on = false, css = '') =>
    '<button data-a="' +
    a +
    '" data-v="' +
    clean(v) +
    '" class="' +
    css +
    (on ? ' selected' : '') +
    '"' +
    (on ? ' aria-pressed="true"' : '') +
    '>' +
    label +
    '</button>';
  const stageLink = (id, seed) => '#' + id + '/' + seed;
  function home() {
    const next = keys.find((id) => !visited(id)) || keys[0];
    return (
      '<section class="trials-hero"><div><span class="mini">Michi &amp; Koko’s mountain league</span><h1>Lantern Trials</h1><p>Try a worked example, then solve a different board. A new board number changes the puzzle.</p><a class="bigbutton" href="' +
      stageLink(next, 1) +
      '">Play the next trial</a></div></section><h2 class="section-title">Four research trials</h2><div class="arena-list">' +
      keys
        .map(
          (id) =>
            '<a href="' +
            stageLink(id, 1) +
            '"><span class="mini">' +
            book[id].topic +
            '</span><strong>' +
            (visited(id) ? '★ ' : '') +
            book[id].name +
            '</strong><small>' +
            book[id].goal +
            '</small></a>',
        )
        .join('') +
      '</div>'
    );
  }
  function search() {
    const sel = s.chosen.map((i) => E.show(s.stones[i]));
    return (
      '<h2>Reach <span class="target">' +
      s.target +
      '</span></h2><p>Select the left and right stones in order, then choose the operation.</p><div class="stone-row">' +
      s.stones
        .map((v, i) =>
          chip(
            'stone',
            i,
            E.show(v),
            s.chosen.includes(i),
            'stone ' + (s.chosen.includes(i) ? 'marked' : ''),
          ),
        )
        .join('') +
      '</div><div class="trailtools options">' +
      E.operations.map((op) => chip('op', op, op, s.op === op, 'mathop')).join('') +
      chip(
        'combine',
        '',
        'Combine ' + (sel.length === 2 ? sel[0] + ' ' + s.op + ' ' + sel[1] : ''),
        false,
        'primary',
      ) +
      '</div><div class="workspace"><b>Current branch</b><p>' +
      clean(s.trail.join(' → ') || 'All four stones are available.') +
      '</p><p class="clues">' +
      s.firsts.length +
      ' distinct opening states · ' +
      s.hints +
      ' clues used</p></div><div class="trailtools">' +
      chip('back', '', 'Back one move') +
      chip('mark', '', 'Plant a lantern') +
      chip('restore', '', 'Restore lantern') +
      chip('root', '', 'Trailhead') +
      chip('hint', '', 'Ask for a clue') +
      '</div>' +
      chip('submit', '', 'Submit branch', false, 'primary')
    );
  }
  function chorus() {
    const order =
      '<b>' + s.boxes + ' boxes × ' + s.each + ' stars, then give away ' + s.away + '.</b>';
    const samples =
      '<div class="scout-pile">' +
      s.samples
        .map(
          (v, i) =>
            '<button class="peg ' +
            (s.pick === i ? 'selected ' : '') +
            (s.filed[i] !== null ? 'used' : '') +
            '" draggable="true" data-a="slip" data-v="' +
            i +
            '">' +
            ['Michi', 'Koko', 'Pip', 'Nori', 'Fern'][i] +
            ' · ' +
            v +
            (i % 2 ? ' stars' : '') +
            (s.filed[i] !== null ? ' ✓' : '') +
            '</button>',
        )
        .join('') +
      '</div>';
    const bins =
      '<div class="scout-pile">' +
      s.bins
        .map(
          (v) =>
            '<div class="bin" data-bin="' +
            v +
            '">' +
            chip('bin', v, 'Jar ' + v) +
            '<small>' +
            s.filed.filter((n) => n === v).length +
            ' slips</small></div>',
        )
        .join('') +
      '</div>';
    if (s.mode !== null)
      return (
        '<h2>Check the original order</h2><p>' +
        order +
        '</p><div class="workspace">Most frequent scout answer · ' +
        s.mode +
        '</div><label>Verified remaining stars <input id="audit" type="number" inputmode="numeric" class="quizfield"></label> ' +
        chip('audit', '', 'Check count', false, 'primary')
      );
    return (
      '<h2>Sort the scouts’ answers</h2><p>' +
      order +
      ' Tap a slip and its jar, or drag the slip into the jar.</p>' +
      samples +
      bins +
      '<h3>Which answer has the most votes?</h3><div class="trailtools">' +
      s.bins.map((v) => chip('mode', v, String(v))).join('') +
      '</div>'
    );
  }
  function reflect() {
    const h = E.hazards[s.incident],
      n = E.hazards[s.next];
    if (!s.failed)
      return (
        '<h2>Scout the first crossing</h2><p>The baseline scout tries the ordinary walking route with no camp memory.</p>' +
        chip('baseline', '', 'Send baseline scout', false, 'primary')
      );
    if (s.sealed)
      return (
        '<h2>Transfer crossing</h2><div class="workspace"><b>Retrieved note</b><p>When there are ' +
        s.cue +
        ', try ' +
        s.tool +
        '.</p></div><p>Today’s sign reports <b>' +
        n.cue +
        '</b>. ' +
        [
          'The surface needs grip.',
          'The walking path is underwater.',
          'A side path circles the blockage.',
        ][s.next] +
        '</p><div class="trailtools">' +
        E.hazards.map((h) => chip('cross', h.tool, 'Use ' + h.tool)).join('') +
        '</div>'
      );
    return (
      '<h2>Write the camp note</h2><p class="terminal">' +
      h.feedback +
      '</p><h3>When there are…</h3><div class="trailtools options">' +
      E.hazards.map((h) => chip('cue', h.cue, h.cue, s.cue === h.cue)).join('') +
      '</div><h3>Try…</h3><div class="trailtools options">' +
      E.hazards.map((h) => chip('tool', h.tool, h.tool, s.tool === h.tool)).join('') +
      '</div>' +
      chip('seal', '', 'Seal & start next trial', false, 'primary')
    );
  }
  function verify() {
    return (
      '<h2>Two scrolls, one printed answer</h2><p>Order · ' +
      s.boxes +
      ' boxes of ' +
      s.each +
      ', then give away ' +
      s.away +
      '. Both scribes printed ' +
      s.total +
      '. Stamp each equation for arithmetic validity, then choose the complete derivation.</p><div class="scrolls">' +
      s.scrolls
        .map(
          (scroll, i) =>
            '<section class="scroll"><strong>Scroll ' +
            String.fromCharCode(65 + i) +
            '</strong>' +
            scroll
              .map(([expr], line) => {
                const n = i * 2 + line;
                return (
                  '<p>' +
                  expr +
                  '</p><div class="options">' +
                  chip('label', n + '/valid', 'Valid', s.votes[n] === true) +
                  chip('label', n + '/invalid', 'Invalid', s.votes[n] === false) +
                  '</div>'
                );
              })
              .join('') +
            '<p>Printed total · ' +
            s.total +
            '</p>' +
            chip('choose', i, 'Choose ' + String.fromCharCode(65 + i)) +
            '</section>',
        )
        .join('') +
      '</div>'
    );
  }
  function work() {
    const b = book[s.id],
      next = 1 + (s.seed % 9999);
    return (
      '<div class="trailtop"><span class="face" style="background-image:url(assets/' +
      b.cat.toLowerCase() +
      '-idle.webp)"></span><div><b>' +
      b.cat +
      '’s challenge</b><p>' +
      b.story +
      '</p></div></div><div class="work-area">' +
      (s.won
        ? '<span class="mini">Research seal earned</span><h2>Board ' +
          s.seed +
          ' cleared</h2><p>' +
          clean(s.msg) +
          '</p><a class="bigbutton" href="' +
          stageLink(s.id, next) +
          '">Try a different board</a>'
        : { search, chorus, reflect, verify }[s.id]()) +
      '</div><div class="feedback" id="feedback">' +
      clean(s.msg || b.goal) +
      '</div><div class="boardfoot"><b>Board ' +
      s.seed +
      '</b>' +
      chip('reset', '', 'Replay board') +
      '<a href="' +
      stageLink(s.id, next) +
      '">New board</a></div>'
    );
  }
  function layout() {
    const b = book[s.id],
      model = {
        example: b.example,
        stages: b.stages.map(([label, detail]) => ({ label, detail })),
      };
    return (
      '<div class="heading"><div><span class="kicker">Lantern Trials · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div><a href="#camp" class="head-link">‹ Camp</a></div><div class="game-grid"><section class="trialboard" id="play">' +
      work() +
      '</section><aside class="notebook"><span class="mini">Research notebook</span><h2>A worked example</h2>' +
      MikoFlow.html(model) +
      '<ul class="rlist">' +
      b.refs
        .map(
          ([title, url]) =>
            '<li><a href="' + url + '" target="_blank" rel="noopener">' + title + '</a></li>',
        )
        .join('') +
      '</ul><small class="disclosure">These seeded boards use local rules and authored scout outputs. The paper describes experiments with language models.</small></aside></div>'
    );
  }
  function load() {
    const [id, num] = location.hash.slice(1).split('/');
    if (!keys.includes(id)) {
      s = null;
      root.innerHTML = home();
      document.title = 'Lantern Trials · Miko Town';
    } else {
      const seed = /^[1-9][0-9]{0,3}$/.test(num) ? Number(num) : 1;
      roundKey = id + '/' + seed;
      s = E.make(id, seed);
      events = read('run/' + roundKey);
      if (!Array.isArray(events)) events = [];
      for (const e of events)
        if (Array.isArray(e) && e.length === 2 && e.every((x) => typeof x === 'string'))
          E.act(s, ...e);
      root.innerHTML = layout();
      document.title = book[id].name + ' · Miko Town';
    }
    window.scrollTo(0, 0);
  }
  function move(a, v, focus) {
    if (!s) return;
    if (a === 'reset') {
      events = [];
      s = E.make(s.id, s.seed);
    } else {
      if (s.won) return;
      E.act(s, a, v);
      events.push([a, v]);
      if (s.won) write('seal/' + s.id, true);
    }
    write('run/' + roundKey, events);
    $('play').innerHTML = work();
    $('news').textContent = s.msg;
    if (focus) {
      const el = [...root.querySelectorAll('[data-a]')].find(
        (el) => el.dataset.a === a && el.dataset.v === v,
      );
      (el || root.querySelector('#play .bigbutton') || root.querySelector('#play button'))?.focus({
        preventScroll: true,
      });
    }
  }
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (el)
      move(
        el.dataset.a,
        el.dataset.a === 'audit' ? $('audit')?.value || '' : el.dataset.v,
        document.activeElement === el,
      );
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'audit') move('audit', e.target.value, true);
  });
  root.addEventListener('dragstart', (e) => {
    const el = e.target.closest('[draggable=true]');
    if (el) e.dataTransfer.setData('text/plain', el.dataset.v);
  });
  root.addEventListener('dragover', (e) => {
    if (e.target.closest('[data-bin]')) e.preventDefault();
  });
  root.addEventListener('drop', (e) => {
    const bin = e.target.closest('[data-bin]');
    const i = e.dataTransfer.getData('text/plain');
    if (!bin || !s || s.id !== 'chorus' || !['0', '1', '2', '3', '4'].includes(i)) return;
    e.preventDefault();
    move('slip', i, false);
    move('bin', bin.dataset.bin, false);
  });
  window.addEventListener('hashchange', load);
  load();
})();
