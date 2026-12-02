(() => {
  const W = WalkTown,
    $ = (id) => document.getElementById(id),
    frame = $('street-frame'),
    atlas = $('atlas');
  const all = TownTrail.collect(JSON.parse($('trail-quests').textContent)),
    town = W.build(all);
  const guild = all.filter((e) => e.url.startsWith('guild.html#')).sort((a, b) => a.level - b.level);
  const clean = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const cap = (v, l, h) => Math.max(l, Math.min(h, v)),
    key = 'miko-street-v1';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let scene = 0,
    slot = 0,
    pos = W.arrive(town.scenes[0], 0),
    face = 1,
    mapRank = 'all',
    mapFilter = 'all',
    target = null,
    last = 0,
    raf = 0,
    walking = false;
  const held = new Set(),
    moves = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] },
    keys = {
      a: 'left',
      d: 'right',
      w: 'up',
      s: 'down',
      arrowleft: 'left',
      arrowright: 'right',
      arrowup: 'up',
      arrowdown: 'down',
    };
  const room = () => town.scenes[scene],
    chosen = () => room().entries[slot];
  let errand, errandLoad;
  function nearbyErrandDoor() {
    const i = nearest(), p = W.arrive(room(), i);
    return Math.hypot(pos.x - p.x, pos.y - p.y) <= 7 ? room().entries[i].url : '';
  }
  async function openBunRun(event) {
    if (event && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    event?.preventDefault();
    try {
      errandLoad ||= import('./bellflower.mjs?v=117');
      const module = await errandLoad;
      errand ||= module.bunRun({
        home: () => jump('playhouse.html#bakery', 'The baker has an order for Koko.'),
        current: nearbyErrandDoor,
        bridge: () => $('bridge-road').click(),
        focus: () => { frame.scrollIntoView({block:'start'}); frame.focus({preventScroll:true}); }
      });
      errand.open();
    } catch (error) {
      errandLoad = undefined;
      $('walk-talk').textContent = 'The bakery order could not open. Try the bakery link again.';
      console.error(error);
    }
  }
  function remember() {
    try {
      if (
        location.hash.startsWith('#at/') &&
        location.hash !== '#at/' + encodeURIComponent(chosen().url)
      )
        history.replaceState(null, '', '#at/' + encodeURIComponent(chosen().url));
      sessionStorage.setItem(key, JSON.stringify({ door: chosen().url, x: pos.x, y: pos.y }));
    } catch {}
  }
  function ground() {
    return room().kind === 'bridge' ? 57 : 75;
  }
  function artY(y) {
    const h = frame.clientHeight,
      w = frame.clientWidth;
    return h ? 61 + ((y - 61) * (w / 1.5)) / h : y;
  }
  function worldY(y) {
    const h = frame.clientHeight,
      w = frame.clientWidth;
    return w ? 61 + ((y - 61) * h) / (w / 1.5) : y;
  }
  function align() {
    for (const b of $('door-signs').children)
      b.style.top = artY(room().kind === 'bridge' ? 44 : 55) + '%';
    stand();
  }
  function stand() {
    const place = (el, x, y, flip) => {
      el.style.left = x + '%';
      el.style.top = artY(y) + '%';
      el.style.setProperty('--face', flip);
      el.classList.toggle('moving', walking);
    };
    place($('michi'), pos.x, pos.y, face);
    place($('koko'), cap(pos.x - 10 * face, 6, 94), cap(pos.y - 1, 47, 93), face);
    frame.dataset.x = pos.x.toFixed(1);
    frame.dataset.y = pos.y.toFixed(1);
    if (errand?.active) errand.position(nearbyErrandDoor());
  }
  function card() {
    const e = chosen(),
      bridge = room().kind === 'bridge';
    $('door-place').textContent =
      TownTrail.ranks[e.level] +
      ' · ' +
      (bridge ? 'Bridge lesson' : e.area) +
      (e.done() ? ' · Stamp earned' : '');
    $('door-name').textContent = bridge ? room().name : e.title;
    $('door-focus').textContent = (bridge ? e.title + ' · ' : '') + W.concept(e);
    window.SchoolBrief?.door($('door-lesson'),e.url);
    window.SchoolBrief?.arrival(room(),e);
    const a = $('door-enter');
    a.href = W.entryLink(e.url);
    compass?.arrive(e.url);
    $('bun-bakery-start').hidden = e.url !== 'playhouse.html#bakery' || !!errand?.active;
    const crossing = $('guild-crossing');
    const commission = bridge && guild[room().grade];
    if (crossing) crossing.hidden = !commission;
    if (crossing && commission) {
      crossing.href = W.entryLink(commission.url, e.url);
      crossing.textContent = 'Guild trial · ' + commission.title;
    }
    a.textContent = bridge
      ? 'Play bridge lesson'
      : e.url === 'playhouse.html#bakery'
        ? 'Enter bakery'
        : (e.url.startsWith('catacomb.html#') || e.url.startsWith('koi.html#'))
          ? 'Enter dungeon'
          : 'Enter house';
    for (const b of $('door-signs').children)
      b.setAttribute('aria-pressed', String(Number(b.dataset.slot) === slot));
  }
  function show(note = '') {
    const r = room(),
      bridge = r.kind === 'bridge';
    slot = cap(slot, 0, r.entries.length - 1);
    $('street-name').textContent = r.name;
    $('grade-sign').textContent = bridge
      ? W.ranks[r.grade] + ' to ' + W.ranks[r.grade + 1] + ' · River crossing'
      : W.ranks[r.grade] + ' district · Miko Learning Town';
    $('block-sign').textContent = bridge
      ? 'River crossing · lesson at the lantern'
      : 'Street ' + r.block + ' of ' + r.blocks;
    const img = $('street-art');
    img.src = 'assets/' + (bridge ? 'walk-bridge.webp' : W.backgrounds[r.grade]);
    img.alt = bridge
      ? 'A stone bridge spans the river between two cat-town neighborhoods.'
      : 'Three illustrated buildings open onto a cobbled promenade in ' + r.name + '.';
    $('door-signs').innerHTML = r.entries
      .map(
        (e, i) =>
          '<button class="house-pin" data-slot="' +
          i +
          '" style="left:' +
          W.arrive(r, i).x +
          '%;top:' +
          artY(bridge ? 44 : 55) +
          '%" aria-label="Walk to ' +
          clean(bridge ? r.name : e.title) +
          '"><b>' +
          clean(
            bridge
              ? r.name
              : { 'index.html#play/q02': 'Teapot Cottage', 'catacomb.html#links': 'Bell Archive', 'delivery.html#counter': 'Taiyaki School' }[
                  e.url
                ] || e.title,
          ) +
          '</b><small>' +
          clean(W.concept(e)) +
          '</small></button>',
      )
      .join('');
    frame.dataset.scene = String(scene);
    frame.dataset.kind = r.kind;
    $('west').disabled = scene === 0;
    $('east').disabled = scene === town.scenes.length - 1;
    $('bridge-road').textContent = bridge
      ? 'Cross to ' + W.districts[r.grade + 1]
      : 'Take the path to ' + W.bridges[Math.min(r.grade, 2)][0];
    $('walk-talk').textContent =
      note || 'Tap a house or walk with arrow keys. Press E at its door.';
    $('passport').textContent =
      'My passport · ' + all.filter((e) => e.done()).length + '/' + all.length;
    card();
    stand();
  }
  function stop() {
    held.clear();
    target = null;
    walking = false;
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    stand();
  }
  function cross(dir) {
    if (scene + dir < 0 || scene + dir >= town.scenes.length) {
      stop();
      return;
    }
    stop();
    scene += dir;
    slot = dir > 0 ? 0 : room().entries.length - 1;
    pos = { x: dir > 0 ? 6 : 94, y: ground() };
    face = dir;
    show(
      room().kind === 'bridge'
        ? 'A lantern marks the bridge lesson. Walk to the opposite bank to change districts.'
        : 'Welcome to ' + room().name + '. Walk to a sign to see its lesson.',
    );
    remember();
  }
  function nearest() {
    let best = 0;
    room().entries.forEach((_, i) => {
      if (Math.abs(W.arrive(room(), i).x - pos.x) < Math.abs(W.arrive(room(), best).x - pos.x))
        best = i;
    });
    return best;
  }
  function advance(dx, dy) {
    const x = pos.x + dx;
    if (x <= 1 && dx < 0 && scene > 0) {
      cross(-1);
      return true;
    }
    if (x >= 99 && dx > 0 && scene + 1 < town.scenes.length) {
      cross(1);
      return true;
    }
    pos.x = cap(x, 1, 99);
    pos.y = cap(pos.y + dy, room().kind === 'bridge' ? 51 : 65, room().kind === 'bridge' ? 61 : 88);
    if (dx) face = Math.sign(dx);
    const near = nearest();
    if (near !== slot) {
      slot = near;
      card();
    }
    stand();
    return false;
  }
  function frameStep(t) {
    const dt = Math.min(0.045, (t - (last || t)) / 1000);
    last = t;
    if (target) {
      const dx = target.x - pos.x,
        dy = target.y - pos.y,
        dist = Math.hypot(dx, dy),
        n = reduced.matches ? dist : dt * 76;
      if (dist <= Math.max(0.18, n)) {
        const trip = target;
        pos = { x: trip.x, y: trip.y };
        target = null;
        walking = false;
        if (trip.exit) {
          cross(trip.exit);
          return;
        }
        slot = trip.slot ?? nearest();
        card();
        stand();
        remember();
        if (trip.slot !== undefined)
          $('walk-talk').textContent =
            'At ' +
            (room().kind === 'bridge' ? room().name : chosen().title) +
            '. Press E or use the entrance below.';
      } else {
        pos.x += (dx * n) / dist;
        pos.y += (dy * n) / dist;
        if (Math.abs(dx) > 0.1) face = Math.sign(dx);
        stand();
      }
    } else if (held.size) {
      let dx = 0,
        dy = 0;
      for (const k of held) {
        dx += moves[k][0];
        dy += moves[k][1];
      }
      const length = Math.hypot(dx, dy) || 1;
      walking = true;
      if (advance((dx * dt * 40) / length, (dy * dt * 40) / length)) return;
    } else {
      walking = false;
      stand();
      remember();
    }
    if (target || held.size) raf = requestAnimationFrame(frameStep);
    else {
      raf = 0;
      last = 0;
    }
  }
  function wake() {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frameStep);
    }
  }
  function go(x, y, extra = {}) {
    held.clear();
    target = { x, y, ...extra };
    walking = true;
    wake();
    frame.focus({ preventScroll: true });
  }
  function doorstep(i) {
    const p = W.arrive(room(), i);
    go(p.x, p.y, { slot: i });
  }
  function jump(path, note) {
    const dest = town.doors.get(path);
    if (!dest) return;
    stop();
    scene = dest.scene;
    slot = dest.slot;
    pos = W.arrive(room(), slot);
    show(note);
    remember();
  }
  function atDoor() {
    const i = nearest(),
      p = W.arrive(room(), i);
    if (Math.hypot(pos.x - p.x, pos.y - p.y) > 7) {
      doorstep(i);
      return;
    }
    slot = i;
    card();
    remember();
    if (errand?.active && errand.interact(chosen().url)) return;
    location.assign($('door-enter').href);
  }
  frame.addEventListener('click', (e) => {
    const pin = e.target.closest('[data-slot]');
    if (pin) {
      doorstep(Number(pin.dataset.slot));
      return;
    }
    if (e.target.closest('button')) return;
    const r = frame.getBoundingClientRect();
    const x = ((e.clientX - r.left) * 100) / r.width,
      y = worldY(((e.clientY - r.top) * 100) / r.height);
    if (room().kind === 'street' && y >= 29 && y <= 65) {
      const house = room().entries.findIndex((_, i) => Math.abs(W.arrive(room(), i).x - x) <= 13);
      if (house >= 0) {
        doorstep(house);
        return;
      }
    }
    go(
      cap(((e.clientX - r.left) * 100) / r.width, 2, 98),
      cap(
        worldY(((e.clientY - r.top) * 100) / r.height),
        room().kind === 'bridge' ? 51 : 65,
        room().kind === 'bridge' ? 61 : 88,
      ),
    );
  });
  $('west').onclick = () => go(1, ground(), { exit: -1 });
  $('east').onclick = () => go(99, ground(), { exit: 1 });
  document.querySelectorAll('[data-walk]').forEach(
    (b) =>
      (b.onclick = () => {
        stop();
        const d = moves[b.dataset.walk];
        advance(7 * d[0], 5 * d[1]);
        remember();
        frame.focus({ preventScroll: true });
      }),
  );
  document.addEventListener('keydown', (e) => {
    if (
      atlas.open ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      ![frame, document.body].includes(document.activeElement)
    )
      return;
    const k = e.key.toLowerCase();
    if (keys[k]) {
      e.preventDefault();
      target = null;
      held.add(keys[k]);
      wake();
    } else if (k === 'e' || k === 'enter') {
      e.preventDefault();
      if (!e.repeat) atDoor();
    }
  });
  document.addEventListener('keyup', (e) => {
    const k = keys[e.key.toLowerCase()];
    if (k) held.delete(k);
  });
  window.addEventListener('blur', () => {
    stop();
    remember();
  });
  $('door-enter').addEventListener('click', remember);
  $('bridge-road').onclick = () => {
    if (room().kind === 'bridge') {
      go(99, ground(), { exit: 1 });
      return;
    }
    const b = Math.min(2, room().grade),
      reverse = room().grade === 3;
    stop();
    scene = town.bridgeStops[b];
    slot = 0;
    pos = { x: reverse ? 93 : 7, y: 57 };
    face = reverse ? -1 : 1;
    show('Walk across, or visit the lantern in the middle for ' + W.concept(chosen()) + '.');
    remember();
    frame.focus({ preventScroll: true });
  };
  let compass, compassLoad;
  async function openCompass(follow = true, rank) {
    const panel = $('study-compass');
    try {
      compassLoad ||= Promise.all([
        import('./study-compass.mjs?v=117'),
        fetch(panel.dataset.roadbook).then(response => {
          if (!response.ok) throw Error('The curriculum could not load.');
          return response.json();
        })
      ]);
      const [module, roadbook] = await compassLoad;
      compass ||= module.studyCompass(panel, roadbook, {
        entries: new Map(all.map(entry => [entry.url, entry])),
        place: () => chosen().url,
        grade: () => room().grade,
        jump,
        link: W.entryLink,
        trigger: $('road-guide')
      });
      if (follow) {
        if (errand?.active) errand.pause();
        compass.follow(rank);
      } else compass.restore();
    } catch {
      compassLoad = undefined;
      if (follow) {
        panel.hidden = false;
        $('road-guide').setAttribute('aria-expanded', 'true');
        panel.textContent = 'The study path could not load. Use Find next lesson to retry.';
        panel.scrollIntoView({block: 'center'});
      }
    }
  }
  $('road-guide').onclick = () => openCompass();
  function populate() {
    const query = $('street-search').value.trim().toLowerCase();
    $('rank-tabs').innerHTML = ['all', ...W.ranks]
      .map(
        (v) =>
          '<button data-rank="' +
          v +
          '" aria-pressed="' +
          (mapRank === v) +
          '">' +
          (v === 'all' ? 'All levels' : v) +
          '</button>',
      )
      .join('');
    const hits = all.filter(
      (e) =>
        (mapRank === 'all' || W.ranks[e.level] === mapRank) &&
        (mapFilter !== 'stamps' || e.done()) &&
        (e.title + ' ' + e.topic + ' ' + e.area + ' ' + W.concept(e) + ' ' + roomName(e))
          .toLowerCase()
          .includes(query),
    );
    const album = $('guild-passport');
    if (album) album.hidden = mapFilter !== 'stamps' || !guild.length;
    if (album && !album.hidden) {
      album.innerHTML = '<h3>Pawprint Bridge Guild</h3><p>Each stamp records an agent problem you solved on two new job slips.</p><div>' + guild.map((e) =>
        '<a href="' + W.entryLink(e.url) + '"><small>' + W.ranks[e.level] + (e.done() ? ' · ✦ Stamp earned' : ' · Open commission') + '</small><strong>' + clean(e.title) + '</strong><span>' + clean(W.concept(e)) + '</span></a>'
      ).join('') + '</div>';
    }
    $('atlas-results').innerHTML =
      '<p>' +
      hits.length +
      ' ' +
      (mapFilter === 'stamps' ? 'earned stamps' : 'lesson stops') +
      '</p><div class="atlas-list">' +
      hits
        .map(
          (e) =>
            '<button data-door="' +
            clean(e.url) +
            '"><strong>' +
            clean(e.title) +
            (e.done() ? ' ✓' : '') +
            '</strong><small>' +
            clean(W.ranks[e.level] + ' · ' + W.concept(e)) +
            '</small><small>' +
            clean(roomName(e)) +
            '</small></button>',
        )
        .join('') +
      '</div>';
  }
  function roomName(e) {
    const s = town.scenes[town.doors.get(e.url).scene];
    return s.name + (s.kind === 'street' ? ' · Street ' + s.block : '');
  }
  function openAtlas(filter) {
    stop();
    mapRank = 'all';
    mapFilter = filter;
    $('street-search').value = '';
    atlas.querySelector('h2').textContent = filter === 'stamps' ? 'My town passport' : 'Town map';
    populate();
    atlas.showModal();
    $('street-search').focus();
  }
  $('open-map').onclick = () => openAtlas('all');
  $('passport').onclick = () => openAtlas('stamps');
  $('close-map').onclick = () => atlas.close();
  $('street-search').oninput = populate;
  atlas.addEventListener('click', (e) => {
    const rank = e.target.closest('[data-rank]'),
      door = e.target.closest('[data-door]');
    if (rank) {
      mapRank = rank.dataset.rank;
      populate();
    }
    if (door) {
      atlas.close();
      jump(
        door.dataset.door,
        'The town map brought you to this address. Enter the lesson or explore the street.',
      );
      frame.focus({ preventScroll: true });
    }
  });
  const landmarkNames = {
    stacks: 'Visit the Hidden Stacks',
    reward: 'Plant a trial in Reward Garden',
    lighthouse: 'Sail to Long Scroll Lighthouse',
    orchard: 'Enter Swarm Orchard',
    picnic: 'Enter Lantern Picnic',
    puppet: 'Enter Pawprint Puppet Arcade',
  };
  const areas = new Map();
  for (const e of all) {
    const page = e.url.split('.')[0];
    if (!areas.has(page)) areas.set(page, e.area);
  }
  $('landmark-list').innerHTML =
    [...areas]
      .map(
        ([page, area]) =>
          '<a href="' +
          (page === 'index' ? 'index.html#map' : page + '.html') +
          '" aria-label="' +
          clean(landmarkNames[page] || 'Enter ' + area) +
          '">' +
          clean(area) +
          '</a>',
      )
      .join('') + '<a href="journey.html">Explore the full game trail</a>';
  function arriveFromUrl() {
    if (location.hash === '#first-agent-parts') {
      jump('playhouse.html#bakery', 'Koko is waiting at the bakery bell.');
      return;
    }
    let path = '';
    try {
      path = decodeURIComponent(location.hash.replace(/^#at\//, ''));
    } catch {}
    if (town.doors.has(path)) {
      jump(path, 'Back at your lesson door. Open the passport to see your earned stamps.');
      return true;
    }
    try {
      const s = JSON.parse(sessionStorage.getItem(key));
      if (s && town.doors.has(s.door)) {
        jump(s.door, 'Welcome back to the street.');
        if (Number.isFinite(s.x) && Number.isFinite(s.y)) {
          pos.x = cap(s.x, 1, 99);
          pos.y = cap(s.y, room().kind === 'bridge' ? 51 : 65, room().kind === 'bridge' ? 61 : 88);
          stand();
        }
        return;
      }
    } catch {}
    show();
  }
  let requestedDoor = '';
  function revealDoor() {
    const entrance = $('door-enter');
    entrance.focus({ preventScroll: true });
    entrance.closest('.door-card').scrollIntoView({ block: 'center' });
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#at/"]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    requestedDoor = link.hash;
    if (requestedDoor === location.hash) {
      event.preventDefault();
      if (arriveFromUrl()) revealDoor();
      requestedDoor = '';
    }
  });
  window.addEventListener('hashchange', () => {
    const atLinkedDoor = arriveFromUrl();
    if (atLinkedDoor && requestedDoor && requestedDoor === location.hash) revealDoor();
    requestedDoor = '';
  });
  window.addEventListener('pageshow', () => {
    card();
    $('passport').textContent =
      'My passport · ' + all.filter((e) => e.done()).length + '/' + all.length;
  });
  new ResizeObserver(align).observe(frame);
  const studyQuery = new URL(location.href).searchParams;
  const openParcel = studyQuery.get('lesson') === 'parcel-case' && !location.hash;
  const openDesk = studyQuery.get('lesson') === 'parcel-desk' && !location.hash;
  if (openParcel || openDesk) {
    jump('playhouse.html#bakery', 'Koko has a parcel case for the bakery clerk.');
    const casebook = $('agent-transfer');
    if (openParcel) {
      casebook.open = true;
      casebook.querySelector('summary').focus();
    }
  } else {
    arriveFromUrl();
  }
  if (studyQuery.get('lesson') === 'compass') {
    const rank = studyQuery.get('rank');
    openCompass(true, /^[0-3]$/.test(rank || '') ? Number(rank) : undefined);
  } else if (!openParcel && !openDesk && studyQuery.get('lesson') !== 'bun-run') {
    try {
      if (sessionStorage.getItem('miko-study-compass-v1')) openCompass(false);
    } catch {}
  }
  $('bun-launch').addEventListener('click', openBunRun);
  $('bun-bakery-start').addEventListener('click', openBunRun);
  if (new URL(location.href).searchParams.get('lesson') === 'bun-run') openBunRun();
})();
