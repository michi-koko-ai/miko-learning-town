(() => {
  const { fixture, measured, lesson } = RyokanBook;
  const $ = (id) => document.getElementById(id);
  const places = { lobby: 'Lobby', kitchen: 'Kitchen', pantry: 'Pantry', garden: 'Garden' };
  const position = { lobby: [17, 69], kitchen: [46, 66], pantry: [69, 30], garden: [86, 70] };
  const fileById = new Map(fixture.scrolls.map(([id, path, note]) => [id, { id, path, note }]));
  const contextForClaude = {
    lobby: ['moon'],
    kitchen: ['moon', 'apron'],
    pantry: ['moon', 'apron', 'tea'],
    garden: ['moon'],
  };
  const visits = [
    {
      name: 'The kitchen override',
      harness: 'Codex',
      room: 'kitchen',
      bag: measured.codex.rooms.kitchen,
      story:
        'Launch Codex in the kitchen. Walk back to the lobby for its project rule, then look in the kitchen. In each directory the override filename wins over the ordinary AGENTS.md. Pack the two files the model will receive.',
    },
    {
      name: 'Tea from the pantry',
      harness: 'Pi',
      room: 'pantry',
      bag: measured.pi.rooms.pantry,
      story:
        'Launch Pi in the pantry. At each stop on the path it looks for AGENTS.md before CLAUDE.md. This Pi loader has no special override filename. Can you collect its three scrolls in ancestor order?',
    },
    {
      name: 'An unopened kitchen',
      harness: 'Claude Code · documented',
      room: 'lobby',
      bag: contextForClaude.lobby,
      story:
        'Start a fresh Claude Code session at the lobby. A root CLAUDE.md is present. Under the documented default for this setup, collect only the instruction file the session starts with. The kitchen and pantry doors are still closed.',
    },
    {
      name: 'Read beside the stove',
      harness: 'Claude Code · documented',
      room: 'kitchen',
      read: 'kitchen/menu.txt',
      carry: true,
      bag: contextForClaude.kitchen,
      story:
        'Keep the same session and its lobby scroll. Walk to the kitchen and open menu.txt with the Read tool. Which local instruction file joins the context when that file is opened?',
    },
    {
      name: 'Read a pantry label',
      harness: 'Claude Code · documented',
      room: 'pantry',
      read: 'kitchen/pantry/tea.txt',
      carry: true,
      bag: contextForClaude.pantry,
      story:
        'Continue the same session. Walk upstairs and read tea.txt in the pantry. Add the newly discovered scroll. The kitchen and lobby instructions travel with you.',
    },
    {
      name: 'A different branch',
      harness: 'Codex',
      room: 'garden',
      bag: measured.codex.rooms.garden,
      story:
        'Start a fresh Codex session in the garden. The gardener works beside the kitchen, in a sibling directory. Pack only the scrolls from this launch path to earn the innkeeper’s final question.',
    },
  ];
  const fresh = () => ({ round: 0, room: 'lobby', bag: [], read: false, past: [], won: false });
  const key = 'miko-rulebook-ryokan-v1/';
  const same = (a, b) => a.length === b.length && a.every((v, i) => b[i] === v);
  const esc = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  function restore() {
    const s = fresh();
    let old;
    try {
      old = JSON.parse(localStorage.getItem(key + 'session'));
    } catch {}
    if (!old) return s;
    for (const run of Array.isArray(old.past) ? old.past : []) {
      const v = visits[s.round];
      if (!v || !Array.isArray(run) || !same(v.bag, run)) break;
      s.past.push(run);
      s.round++;
    }
    if (Object.hasOwn(places, old.room)) s.room = old.room;
    if (Array.isArray(old.bag)) s.bag = [...new Set(old.bag.filter((id) => fileById.has(id)))];
    s.read = old.read === true && !!visits[s.round]?.read;
    s.won = s.round === visits.length && old.won === true;
    return s;
  }
  let state = restore(),
    feedback = '';
  function save() {
    try {
      localStorage.setItem(key + 'session', JSON.stringify(state));
      if (state.won) localStorage.setItem(key + 'stamp/inn', 'true');
    } catch {}
  }
  const btn = (action, label, light = false) =>
    '<button type="button" class="inn-button' +
    (light ? ' light' : '') +
    '" data-inn="' +
    action +
    '">' +
    esc(label) +
    '</button>';
  function compare() {
    const room = $('inn-compare').value;
    const recipes = [
      [
        'Codex ' + measured.codex.version.split(' ').at(-1),
        'Measured startup prompt',
        measured.codex.rooms[room],
      ],
      ['Pi ' + measured.pi.version, 'Measured startup loader', measured.pi.rooms[room]],
      ['Claude Code', 'Documented fresh launch', contextForClaude[room]],
    ];
    $('comparison').innerHTML = recipes
      .map(
        ([name, source, ids]) =>
          '<div class="inn-row"><strong>' +
          esc(name) +
          '</strong> · ' +
          esc(source) +
          '<small>' +
          ids.map((id) => '<code>' + esc(fileById.get(id).path) + '</code>').join(' → ') +
          '</small></div>',
      )
      .join('');
  }
  function render(focus = false) {
    const v = visits[state.round],
      current = fixture.rooms[state.room];
    document
      .querySelectorAll('[data-room]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.room === state.room)));
    $('inn-cat').style.left = position[state.room][0] + '%';
    $('inn-cat').style.top = position[state.room][1] + '%';
    $('room-heading').textContent = places[state.room] + ' · ' + (current || 'repository root');
    const local = fixture.scrolls.filter(
      ([, p]) => p.split('/').slice(0, -1).join('/') === current,
    );
    $('files').innerHTML = local
      .map(
        ([id, path, note]) =>
          '<button type="button" class="inn-card" ' +
          (v ? '' : 'disabled') +
          ' data-scroll="' +
          id +
          '" aria-pressed="' +
          state.bag.includes(id) +
          '"><strong>' +
          esc(path.split('/').at(-1)) +
          '</strong><small>' +
          esc(note) +
          '</small><small>' +
          (!v
            ? 'File on shelf'
            : state.bag.includes(id)
              ? 'Packed · tap to remove'
              : 'Pack this scroll') +
          '</small></button>',
      )
      .join('');
    $('inn-leg').textContent = v
      ? 'Delivery ' + (state.round + 1) + ' of ' + visits.length + ' · ' + v.harness
      : 'The innkeeper’s counter';
    $('inn-title').textContent = v
      ? v.name
      : state.won
        ? 'Moonlit room key earned'
        : 'What did the scroll test prove?';
    $('inn-story').textContent = v
      ? v.story
      : state.won
        ? 'Michi’s key opens the inn’s reading cupboard. Your delivery book contains all six ordered file lists. Try comparing another starting room below.'
        : 'You found the kitchen override in the model-visible startup context. What evidence do you have about the model’s later work?';
    $('read-action').innerHTML = v?.read
      ? state.read
        ? '<strong>✓ Opened ' + esc(v.read) + '</strong>'
        : btn('read', 'Read ' + v.read)
      : '';
    document.querySelector('.inn-bag h3').textContent = v
      ? 'Koko’s satchel'
      : 'Last sealed satchel';
    document.querySelector('.inn-bag p').textContent = v
      ? 'Pack files in loading order, starting at the repository root.'
      : 'The garden run received these two project files in this order.';
    $('bag').innerHTML = state.bag.length
      ? state.bag.map((id) => '<li><code>' + esc(fileById.get(id).path) + '</code></li>').join('')
      : '<li>Empty satchel</li>';
    $('inn-actions').innerHTML = v
      ? btn('check', 'Seal this delivery') + btn('undo', 'Unpack last scroll', true)
      : state.won
        ? '<span class="inn-token">✦ Moonlit room key</span> ' +
          btn('export', 'Save delivery book') +
          btn('again', 'Play again', true)
        : btn('visible', 'The instruction was available to the model') +
          btn('obeyed', 'The model followed the instruction', true);
    $('inn-feedback').textContent = feedback;
    if (focus) $('inn-title').focus({ preventScroll: true });
  }
  function warn(text) {
    feedback = text;
    $('inn-feedback').textContent = text;
  }
  function seal() {
    const v = visits[state.round];
    if (v.read && !state.read)
      return warn(
        'Visit the ' +
          places[v.room].toLowerCase() +
          ' and open the example file first. Walking there alone does not trigger this read.',
      );
    if (!same(v.bag, state.bag)) {
      const invalid = state.bag.find((id) => !v.bag.includes(id));
      if (invalid)
        return warn(
          fileById.get(invalid).path +
            ' is in the satchel, but this harness did not load it for this delivery. Tap its scroll again to remove it.',
        );
      const missing = v.bag.find((id) => !state.bag.includes(id));
      if (missing) {
        const directory = fileById.get(missing).path.split('/').slice(0, -1).join('/') || 'lobby';
        return warn(
          'A scroll is missing from ' +
            directory +
            '. Inspect its filenames and this harness’s loading rule.',
        );
      }
      return warn(
        'The files match. Unpack and reorder them from the root toward the working directory.',
      );
    }
    const last = v.bag.map((id) => fileById.get(id).path).join(' → ');
    state.past.push([...state.bag]);
    state.round++;
    const next = visits[state.round];
    state.bag = !next || next.carry ? [...v.bag] : [];
    state.read = false;
    if (next && !next.carry) state.room = next.room;
    feedback = 'Delivery sealed · ' + last;
    save();
    render(true);
  }
  function exportBook() {
    const book = {
      lesson: lesson.title,
      deliveries: visits.map((v, i) => ({
        harness: v.harness,
        event: v.read ? 'Read ' + v.read : 'Fresh launch in ' + places[v.room],
        files: state.past[i].map((id) => fileById.get(id).path),
      })),
      scope: 'Context-file inclusion. Later model behavior needs its own observation.',
    };
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(book, null, 2)], { type: 'application/json' }),
      ),
      a = document.createElement('a');
    a.href = url;
    a.download = 'miko-ryokan-deliveries.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('inn-map').addEventListener('click', (e) => {
    const b = e.target.closest('[data-room]');
    if (!b) return;
    state.room = b.dataset.room;
    feedback = '';
    save();
    render();
  });
  $('files').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scroll]');
    if (!b || !visits[state.round]) return;
    const id = b.dataset.scroll;
    const i = state.bag.indexOf(id);
    if (i === -1) state.bag.push(id);
    else state.bag.splice(i, 1);
    feedback = (i === -1 ? 'Packed ' : 'Removed ') + fileById.get(id).path + '.';
    save();
    render();
    $('files')
      .querySelector('[data-scroll="' + id + '"]')
      .focus({ preventScroll: true });
  });
  document.querySelector('.inn-task').addEventListener('click', (e) => {
    const b = e.target.closest('[data-inn]');
    if (!b) return;
    const v = visits[state.round];
    const a = b.dataset.inn;
    if (a === 'check' && v) return seal();
    if (a === 'read' && v?.read) {
      if (state.room !== v.room)
        return warn('Walk to the ' + places[v.room].toLowerCase() + ' to read this file.');
      state.read = true;
      feedback = 'Read ' + v.read + '. Inspect the instruction file in this room.';
    }
    if (a === 'undo' && v) {
      const id = state.bag.pop();
      feedback = id ? 'Unpacked ' + fileById.get(id).path + '.' : 'The satchel is already empty.';
    }
    if (a === 'obeyed')
      return warn(
        'The loader ran before a model took any action. You would need to observe and test the later work to judge whether it followed the instruction.',
      );
    if (a === 'visible' && !v) {
      state.won = true;
      feedback =
        'Correct. A loaded file is evidence about context. Test the resulting work separately.';
    }
    if (a === 'export' && state.won) return exportBook();
    if (a === 'again' && state.won) {
      state = fresh();
      feedback = 'A new visit begins. Your room key stays in the town passport.';
    }
    save();
    render(a === 'visible' || a === 'again');
  });
  $('inn-compare').addEventListener('change', compare);
  $('inn-flow').innerHTML = MikoFlow.html({ example: lesson.example, stages: lesson.stages });
  $('inn-sources').innerHTML = lesson.sources
    .map(
      ([title, url]) =>
        '<li><a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(title) + '</a></li>',
    )
    .join('');
  compare();
  render();
})();
