(() => {
  const { slips, links } = SignalBook,
    root = document.getElementById('main'),
    clean = MikoFlow.clean;
  const progress = 'miko-signal-1/',
    mem = new Map(),
    reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let slip = null,
    s,
    token = 0,
    running = false;
  function read(id) {
    try {
      const v = localStorage.getItem(progress + id);
      if (v !== null) return JSON.parse(v);
    } catch {}
    return mem.get(id);
  }
  function store(id, v) {
    mem.set(id, v);
    try {
      localStorage.setItem(progress + id, JSON.stringify(v));
    } catch {}
  }
  function saved() {
    return slips.filter((m) => read(m.id + '/badge') === true).length;
  }
  const path = (from, to) => 'M ' + from[0] + ' ' + from[1] + ' L ' + to[0] + ' ' + to[1];
  const start = [31, 112],
    split = [139, 112],
    upper = [295, 61],
    lower = [295, 163],
    ports = [
      [423, 29],
      [423, 91],
      [423, 133],
      [423, 195],
    ];
  function home() {
    const pick = slips.find((m) => !read(m.id + '/badge')) || slips[0];
    root.innerHTML =
      '<section class="signal-hero"><div><span class="mini">Michi &amp; Koko’s telegraph office</span><h1>Canal Signal House</h1><p>Throw two switches to send a protocol envelope down the brass rails. Read the receipt before dispatching the next parcel.</p><a class="bigbutton" href="#' +
      pick.id +
      '">Take a delivery</a></div><span class="cat koko"></span></section><div class="notice"><h2 class="section-title">Delivery contracts</h2><b>' +
      saved() +
      ' / 5 postmarks</b></div><div class="handover">' +
      slips
        .map(
          (m) =>
            '<a href="#' +
            m.id +
            '"><span class="mini">' +
            m.level +
            '</span><b>' +
            (read(m.id + '/badge') ? '★ ' : '') +
            m.title +
            '</b><small>' +
            m.topic +
            ' · ' +
            m.steps.length +
            ' parcels</small></a>',
        )
        .join('') +
      '</div>';
  }
  const lane = () => 2 * s.branch + s.arm,
    step = () => slip.steps[s.index];
  function board() {
    const branch = s.branch ? lower : upper,
      selected = lane();
    const routes = [
      path(start, split),
      path(split, upper),
      path(split, lower),
      ...ports.map((v, i) => path(i < 2 ? upper : lower, v)),
    ];
    const rail = routes
      .map(
        (d, i) =>
          '<path class="rail ' +
          ([0, s.branch + 1, 3 + selected].includes(i) ? 'powered' : '') +
          '" d="' +
          d +
          '"/>',
      )
      .join('');
    const labels = ports
      .map(
        ([x, y], i) =>
          '<circle class="socket-dot" cx="' +
          x +
          '" cy="' +
          y +
          '" r="6"/><rect class="destination ' +
          (i === selected ? 'live-port' : '') +
          '" x="434" y="' +
          (y - 15) +
          '" width="150" height="30" rx="5"/><text class="' +
          (i === selected ? 'active-label' : '') +
          '" x="441" y="' +
          y +
          '">' +
          clean(slip.ports[i]) +
          '</text>',
      )
      .join('');
    const knobs = [split, branch]
      .map(
        ([x, y], i) =>
          '<circle class="knob" cx="' +
          x +
          '" cy="' +
          y +
          '" r="14"/><text class="knobtext" x="' +
          x +
          '" y="' +
          (y + 1) +
          '">' +
          (i + 1) +
          '</text>',
      )
      .join('');
    const d = path(start, split) + ' L ' + branch.join(' ') + ' L ' + ports[selected].join(' ');
    return (
      '<div class="wirebox"><div class="placard"><span>Canal switchboard</span><span>' +
      saved() +
      ' / 5 postmarks</span></div><svg class="circuit" viewBox="0 0 595 225" role="img" aria-label="Selected track ends at ' +
      clean(slip.ports[selected]) +
      '">' +
      rail +
      labels +
      knobs +
      '<path id="packet-path" d="' +
      d +
      '" fill="none" stroke="none"/><g id="packet" transform="translate(31 112)"><rect class="tube" x="-12" y="-9" width="24" height="18" rx="3"/><path d="M-11 -7 L0 0 L11 -7" fill="none" stroke="#786445" stroke-width="2"/></g></svg></div>'
    );
  }
  function localResult(p) {
    const w = p.wire,
      uri = w.params?.uri;
    if (w.method === 'resources/read')
      return {
        jsonrpc: '2.0',
        id: w.id,
        result: {
          ...(w.params?._meta ? { resultType: 'complete' } : {}),
          contents: [
            {
              uri,
              mimeType: 'text/plain',
              text: uri.endsWith('hours') ? 'Open at six.' : 'Ferry departs at 18:00.',
            },
          ],
        },
      };
    if (w.method === 'tools/call') {
      const inventory = ['mint', 'rose', 'mint', 'mint'],
        args = w.params.arguments;
      const result =
        w.params.name === 'count_lanterns'
          ? inventory.filter((c) => c === args.color).length + ' mint lanterns'
          : 'Folded map of ' + args.pier;
      return {
        jsonrpc: '2.0',
        id: w.id,
        result: {
          ...(w.params?._meta ? { resultType: 'complete' } : {}),
          content: [{ type: 'text', text: result }],
        },
      };
    }
    return null;
  }
  function workshop() {
    if (s.index === slip.steps.length) {
      const next = slips[(slips.indexOf(slip) + 1) % slips.length];
      return (
        '<div class="work"><h2>✉ Postmark earned</h2><p>' +
        clean(s.msg) +
        '</p><a class="bigbutton" href="#' +
        next.id +
        '">Next contract</a> <button data-do="rewind">Replay contract</button></div>'
      );
    }
    const p = step();
    return (
      '<div class="work"><div class="mini">Parcel ' +
      (s.index + 1) +
      ' / ' +
      slip.steps.length +
      '</div><h2>' +
      p.name +
      '</h2><p>' +
      p.request +
      '</p><div class="switches"><button class="lever" data-do="branch">① Fork · ' +
      (s.branch ? 'Lower' : 'Upper') +
      '</button><button class="lever" data-do="arm">② Spur · ' +
      (s.arm ? 'Lower' : 'Upper') +
      '</button><b>To ' +
      slip.ports[lane()] +
      '</b></div>' +
      (p.stamp
        ? '<div class="case-stamps"><b>' +
          p.stamp.label +
          '</b><div class="bar">' +
          p.stamp.options
            .map(
              (v, i) =>
                '<button data-do="stamp" data-i="' +
                i +
                '" aria-pressed="' +
                (s.stamp === i) +
                '" class="' +
                (s.stamp === i ? 'primary' : '') +
                '">' +
                clean(v) +
                '</button>',
            )
            .join('') +
          '</div></div>'
        : '') +
      '<div class="bar"><button class="primary" data-do="send">Dispatch envelope</button><button data-do="rewind">Rewind contract</button></div></div>'
    );
  }
  function talk() {
    return (
      '<div class="talk"><span class="face" aria-hidden="true" style="background-image:url(assets/koko-idle.webp)"></span><div><strong>Koko</strong><p id="feedback">' +
      clean(
        s.msg ||
          'Follow the brass line. Switch the fork and spur until the envelope points at the right receiver.',
      ) +
      '</p></div></div>'
    );
  }
  function wireDetails() {
    const p = step() || slip.steps.at(-1);
    return (
      '<details><summary>Inspect the example envelope</summary><pre class="wire-pre">' +
      clean(JSON.stringify(p.wire, null, 2)) +
      '</pre></details>' +
      (s.last
        ? '<details><summary>Last local tool or resource response</summary><pre class="wire-pre">' +
          clean(JSON.stringify(s.last, null, 2)) +
          '</pre></details>'
        : '')
    );
  }
  function game(focus = null) {
    const model = {
      example: slip.example,
      stages: slip.steps.map((p) => ({ label: p.name, detail: p.receipt })),
    };
    root.innerHTML =
      '<div class="heading"><div><span class="kicker">Canal Signal House · ' +
      slip.level +
      '</span><h1>' +
      slip.title +
      '</h1><p>' +
      slip.topic +
      '</p></div><a class="head-link" href="#canal">‹ Contracts</a></div><div class="game-grid"><section class="station">' +
      board() +
      talk() +
      workshop() +
      '</section><aside class="notebook"><span class="mini">Delivery notebook</span><h2>Route receipt</h2><div class="pouches">' +
      slip.steps
        .map(
          (p, i) =>
            '<span class="' +
            (s.index === i ? 'now' : '') +
            '">' +
            (i < s.index ? '✓ ' : '') +
            p.name +
            '</span>',
        )
        .join('') +
      '</div>' +
      wireDetails() +
      '<details open><summary>Worked example &amp; flow</summary>' +
      MikoFlow.html(model) +
      '</details><ul class="rlist">' +
      slip.refs
        .map(
          (k) =>
            '<li><a href="' +
            links[k][1] +
            '" target="_blank" rel="noopener">' +
            links[k][0] +
            '</a></li>',
        )
        .join('') +
      '</ul><small>Local teaching exchanges. The switchboard routes fixtures inside this browser. The ports are labels for the game.</small></aside></div>';
    if (focus) {
      (root.querySelector(focus) || root.querySelector('.bigbutton'))?.focus({
        preventScroll: true,
      });
    }
  }
  function load() {
    token++;
    running = false;
    slip = slips.find((m) => m.id === location.hash.slice(1));
    if (slip) {
      const raw = read(slip.id + '/run') || {};
      const index =
        Number.isInteger(raw.index) && raw.index >= 0 && raw.index <= slip.steps.length
          ? raw.index
          : 0;
      s = {
        index,
        branch: raw.branch === 1 ? 1 : 0,
        arm: raw.arm === 1 ? 1 : 0,
        stamp: Number.isInteger(raw.stamp) && raw.stamp >= 0 && raw.stamp < 3 ? raw.stamp : 0,
        msg: typeof raw.msg === 'string' ? raw.msg : '',
        last: null,
      };
      game();
    } else home();
    document.title = (slip ? slip.title : 'Canal Signal House') + ' · Miko Town';
    window.scrollTo(0, 0);
  }
  function save() {
    store(slip.id + '/run', {
      index: s.index,
      branch: s.branch,
      arm: s.arm,
      stamp: s.stamp,
      msg: s.msg,
    });
  }
  function deliver() {
    const p = step();
    if (!p || running) return;
    running = true;
    const launch = ++token;
    const packet = document.getElementById('packet'),
      rail = document.getElementById('packet-path'),
      length = rail.getTotalLength(),
      t0 = performance.now(),
      duration = reduced.matches ? 0 : 540;
    const finish = () => {
      if (launch !== token) return;
      running = false;
      if (lane() !== p.port) s.msg = 'Returned from ' + slip.ports[lane()] + '. ' + p.request;
      else if (p.stamp && s.stamp !== p.stamp.match) s.msg = p.stamp.feedback;
      else {
        s.msg = p.receipt;
        s.last = localResult(p);
        s.index++;
        s.stamp = 0;
        if (s.index === slip.steps.length) store(slip.id + '/badge', true);
      }
      document.getElementById('radio').textContent = s.msg;
      save();
      game('[data-do="send"]');
    };
    function frame(t) {
      if (launch !== token) return;
      const fract = duration ? Math.min(1, (t - t0) / duration) : 1;
      const pt = rail.getPointAtLength(length * fract);
      packet.setAttribute('transform', 'translate(' + pt.x + ' ' + pt.y + ')');
      if (fract < 1) requestAnimationFrame(frame);
      else finish();
    }
    if (duration) requestAnimationFrame(frame);
    else frame(t0);
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-do]');
    if (!b || !slip) return;
    const op = b.dataset.do;
    if (op === 'rewind') {
      token++;
      running = false;
      s = { index: 0, branch: 0, arm: 0, stamp: 0, msg: 'New delivery run.', last: null };
    } else if (running || !step()) return;
    else if (op === 'send') {
      deliver();
      return;
    } else if (op === 'branch') s.branch = 1 - s.branch;
    else if (op === 'arm') s.arm = 1 - s.arm;
    else if (op === 'stamp') s.stamp = Number(b.dataset.i);
    save();
    game('[data-do="' + op + '"]' + (op === 'stamp' ? '[data-i="' + b.dataset.i + '"]' : ''));
  });
  document.querySelector('.skip').onclick = (e) => {
    e.preventDefault();
    root.focus();
  };
  window.addEventListener('hashchange', load);
  load();
})();
