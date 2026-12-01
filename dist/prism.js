(function () {
  const E = PrismEngine,
    B = PrismBook,
    H = MikoFlow.clean,
    root = document.querySelector('#prism'),
    ids = Object.keys(B),
    names = ['Kiln', 'Sunroom', 'Skylight', 'Parcel', 'Shelves', 'Bells'],
    glyphs = ['◈', '☀', '◇', '▦', '≋', '♬'];
  const defaults = {
    kiln: { i: 0, code: 0 },
    sun: { i: 0, seen: [], pane: '', read: '' },
    rows: { stage: 0, row: false, cut: null, seenWide: false, side: [] },
    parcel: { i: 0, byte: 0, group: 16, pad: true },
    cache: { i: 0, lengths: [0, 0], weights: false, kv: false },
    bells: { mode: 'wide', runs: [], baseline: null, rescue: null },
  };
  let id = '',
    s = {},
    notice = '',
    viewer = null,
    stage = null,
    angle = 20,
    brush = 0,
    colors = [],
    bits = 4,
    fileWarning = '';
  function read(k) {
    try {
      return JSON.parse(localStorage.getItem('miko-prism-v1/' + k));
    } catch {
      return null;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem('miko-prism-v1/' + k, JSON.stringify(v));
    } catch {}
  }
  function keep() {
    if (B[id]) save('desk/' + id, s);
  }
  function win() {
    s.done = true;
    save('stamp/' + id, true);
  }
  function num(x, places = 3) {
    return Number(x.toFixed(places)).toString();
  }
  function btn(a, t, v = '', attrs = '') {
    return `<button type="button" data-a="${a}" data-v="${v}" ${attrs}>${t}</button>`;
  }
  const pressed = (x) => `aria-pressed="${!!x}"`;
  const group = (xs) => `<div class="pg-controls">${xs.join('')}</div>`;
  function nav() {
    return `<nav class="gallery-nav" aria-label="Glasshouse rooms"><a href="prism.html">Glasshouse</a>${ids.map((k, i) => `<a href="#${k}" ${id === k ? 'aria-current="page"' : ''}>${names[i]}</a>`).join('')}<a href="#atelier" ${id === 'atelier' ? 'aria-current="page"' : ''}>Lantern atelier</a></nav>`;
  }
  function home() {
    const next = ids.find((k) => read('stamp/' + k) !== true) || 'kiln';
    return `<section class="prism-cover"><img src="assets/prism-glassworks.webp" alt="Michi and Koko cut six colors of glass in a sunlit workshop overlooking the bay."><div class="cover-panel"><div class="lead-light" aria-hidden="true">${E.pigments.map((c) => `<i style="--gem:rgb(${c})"></i>`).join('')}</div><h1>Prism<br> Glassworks</h1><p>Michi has six colors of sea glass. Koko has a cutter that only lands on certain numbers. Help them finish the lanterns before the evening tide.</p><a class="primary" href="#${next}">${B[next].verb} →</a><a href="#atelier">Make a stained-glass lantern</a></div></section><section class="rooms"><h2>Inside the glasshouse</h2><div>${ids.map((k, i) => `<a href="#${k}" style="--gem:rgb(${E.pigments[i]})"><i aria-hidden="true">${glyphs[i]}</i><span><small>${B[k].rank}</small><strong>${B[k].name}</strong><em>${read('stamp/' + k) === true ? '✓ Glazier’s stamp' : B[k].verb + ' →'}</em></span></a>`).join('')}</div></section>`;
  }
  function kiln() {
    const index = Math.min(s.i, 3),
      x = E.shards[index];
    return `<div class="shard-tray">${E.shards.map((n, i) => `<span class="${i === s.i ? 'current' : i < s.i ? 'used' : ''}">${i < s.i ? '✓ ' : ''}${n.toFixed(2)}</span>`).join('')}</div><div class="glass-rail"><label for="cutter">Cutter position <b id="cut-read">${s.code}</b></label><input id="cutter" type="range" min="-7" max="7" step="1" value="${s.code}"><div><span>−7</span><span>0</span><span>+7</span></div><p id="cut-value">Code ${s.code} fires to ${num(s.code * 0.2)}.</p></div>${s.done ? '<p>Four shards fired. Their mean squared error is 0.0114.</p>' : `<p>Shard ${s.i + 1} measures <b>${x}</b>. The rail spans −1.4 to +1.4. Choose its nearest code at scale 0.2.</p>${btn('cut', 'Fire this shard')}`}<div class="glass-slips">${E.shards
      .slice(0, s.i)
      .map((n) => {
        const q = E.kiln(n, 1.4);
        return `<span>${n} → ${q.code} → ${num(q.value)} · ${q.clipped !== n ? 'clipped' : 'rounded'}</span>`;
      })
      .join('')}</div>`;
  }
  const sunTests = [
    'Weights on the scale',
    'West sunlight · inputs [10, 0.1]',
    'Moonlight · inputs [0, 10]',
  ];
  function sun() {
    const r = Math.min(2, s.i),
      ray = E.calibrated(1.4, E.rays[r === 2 ? 1 : 0]);
    return `<div class="daylight d${r}"><span aria-hidden="true">${['⚖', '☀', '☾'][r]}</span><strong>${sunTests[r]}</strong></div><p>${r === 0 ? 'Weigh squared error across the two stored weights.' : `Aim the lamp through each pane and measure absolute output error against ${num(ray.expected)}.`}</p>${group(['wide', 'close'].map((k) => btn('shine', k === 'wide' ? 'Test wide pane · ±1.6' : 'Test narrow pane · ±1.4', k, pressed(s.read === k))))}<div class="samples">${[
      'wide',
      'close',
    ]
      .map((k) => {
        const e = E.calibrated(k === 'wide' ? 1.6 : 1.4, E.rays[r === 2 ? 1 : 0]);
        return `<div><b>${k === 'wide' ? 'Wide' : 'Narrow'} pane</b>${s.seen.includes(k) ? `<p>Weights [${e.w.map((n) => num(n, 4)).join(', ')}]</p><strong>${r ? 'Output ' + num(e.out, 5) + ' · error ' + num(e.error, 5) : 'Weight SSE ' + num(e.weightError, 6)}</strong>` : '<p>Awaiting a test beam</p>'}</div>`;
      })
      .join(
        '',
      )}</div><p>Hang the pane with the lower measured error for this lamp.</p>${group(['wide', 'close'].map((k) => btn('hang', 'Hang ' + (k === 'wide' ? 'wide' : 'narrow') + ' pane', k)))}${s.done ? '<b>Window book · wide on weights, narrow in west sunlight, wide in moonlight.</b>' : ''}`;
  }
  function rows() {
    if (s.stage === 0) {
      const m = E.channels(s.row);
      return `<div class="choir">${m.restored.map((row, i) => `<div><strong>Glass row ${i + 1}</strong>${row.map((v) => `<span style="--light:${Math.max(0.06, Math.min(1, v / (i ? 7 : 0.2)))}">${num(v, 4)}</span>`).join('')}</div>`).join('')}</div><p>The original strips are [0.1, 0.2] and [4, 7]. Compare the scale layouts and keep the faint row visible.</p>${group([btn('axis', 'One shared scale', 0, pressed(!s.row)), btn('axis', 'Scale each output row', 1, pressed(s.row))])}${btn('measure', 'Cut both strips')}<p>${s.cut === null ? '' : `Cut records · ${s.cut.scales} scale${s.cut.scales === 1 ? '' : 's'} · mean squared error ${num(s.cut.mse, 6)}`}</p>${btn('keepRows', 'Hang these strips')}`;
    }
    const f = E.mixed(s.side);
    return `<div class="daylight d1"><span>☼</span><strong>Mixed-precision skylight</strong></div><p>Choose the single feature for the clear side pane. The regular rail clips outside ±6 and uses steps of 0.25. The weights are [2, −1.5, 4].</p>${group(E.features.map((x, i) => btn('ray', 'Ray ' + (i + 1) + ' · ' + x, i, pressed(s.side.includes(i)))))}<div class="prism-meters"><span>Regular path<b>${num(f.main)}</b></span><span>Clear path<b>${num(f.high)}</b></span><span>Rejoined<b>${num(f.sum)}</b></span></div>${btn('join', 'Join the beams')}<p class="pg-note">The original dot product is −9.75. This miniature uses a uniform low path for the regular features. LLM.int8() uses a vector-wise INT8 product and a 16-bit outlier product.</p>`;
  }
  function parcel() {
    if (s.i < 2) {
      const pair = s.i === 0 ? [-4, 6] : [1, -7],
        codes = E.unpackPair(s.byte);
      return `<div class="packet"><small>First nibble then second nibble</small><div>${Array.from({ length: 8 }, (_, i) => btn('bit', String((s.byte >> (7 - i)) & 1), i, `aria-label="Toggle bit ${7 - i}" ${pressed(!!(s.byte & (1 << (7 - i))))}`)).join('')}</div></div><p>The ferry wants signed codes <b>${pair.join(' and ')}</b>. Toggle the bits, with the first code on the left. Four-bit two’s complement gives the leftmost bit of each nibble a weight of −8, then +4, +2 and +1.</p><p>Your byte <b>0x${s.byte.toString(16).padStart(2, '0').toUpperCase()}</b> decodes to ${codes.join(' and ')}.</p>${btn('sealByte', 'Seal the byte')}`;
    }
    const box = E.parcel(s.group, s.pad);
    return `<div class="order-slip"><b>1,000 four-bit weights</b><p>Limit 568 bytes. Each scale can cover at most 32 weights. The receiver accepts a short final group.</p></div>${group([16, 32, 64].map((g) => btn('group', g + ' per scale', g, pressed(s.group === g))))}${group([btn('pad', 'Pad the last group', 1, pressed(s.pad)), btn('pad', 'Pack a short group', 0, pressed(!s.pad))])}<div class="prism-meters"><span>Code bytes<b>${box.payload}</b></span><span>Scale bytes<b>${box.labels}</b></span><span>Total bytes<b>${box.total}</b></span></div>${btn('weigh', 'Load the ferry')}${s.done ? btn('bin', 'Download the 564-byte parcel') : ''}<p class="pg-note">This headerless toy parcel stores high-nibble-first codes followed by little-endian FP16 scales. The weight array and its count are agreed with the receiver.</p>`;
  }
  function shelves() {
    const g = E.guests[s.i],
      c = E.cache(s.lengths, s.weights, s.kv);
    return `<div class="order-slip"><b>${g.name}</b><p>${g.goal[0]} Michi tokens and ${g.goal[1]} Koko tokens. Limit ${g.cap.toLocaleString('en-US')} bytes. ${g.cache === 'full' ? 'This order requires FP16 cache.' : g.weights === 'full' ? 'This order requires FP16 weights.' : 'Both compressed formats are accepted.'}</p></div>${group([btn('weight', s.weights ? 'Weights · packed (564 B)' : 'Weights · FP16 (2,000 B)', '', pressed(s.weights)), btn('kv', s.kv ? 'Cache · packed (32 B/token)' : 'Cache · FP16 (64 B/token)', '', pressed(s.kv))])}<div class="tide-shelves">${g.goal.map((n, i) => `<div><b>${i ? 'Koko' : 'Michi'}</b><div class="fill"><i style="width:${(100 * s.lengths[i]) / n}%"></i></div><span>${s.lengths[i]} / ${n} tokens</span>${btn('load', 'Load ' + (i ? 'Koko' : 'Michi') + ' tokens', i, s.lengths[i] === n ? 'disabled' : '')}</div>`).join('')}</div><div class="prism-meters"><span>Shared weights<b>${c.weight} B</b></span><span>KV + scales<b>${c.codes} + ${c.scales} B</b></span><span>Footprint<b>${c.total} B</b></span></div>${btn('shelfSeal', 'Seal this shelf')}<p class="pg-note">Each load adds up to eight tokens. One packed token needs 16 code bytes and eight two-byte scales in this classroom cache.</p>`;
  }
  function bell() {
    const n = s.runs.length,
      base = !!s.baseline;
    return `<div class="bell-scene"><span class="${n && s.runs.at(-1).chosen === 3 ? 'ring' : ''}">♬<small>Bell 3</small></span><strong>${n < 3 ? E.orders[n].name : 'Deliveries complete'}</strong><span class="${n && s.runs.at(-1).chosen === 8 ? 'ring' : ''}">♫<small>Bell 8</small></span></div><p>${base ? 'Replay the same three orders. Reserve the one clear-glass call for the guest whose first delivery rang the wrong bell.' : 'Freeze one weight range for all three guests, then run each delivery and inspect the tool receipt.'}</p>${group(['wide', 'close'].map((k) => btn('policy', k === 'wide' ? 'Wide model · ±1.6' : 'Narrow model · ±1.4', k, pressed(s.mode === k) + (n || base ? ' disabled' : ''))))}${base && n === 0 ? group(E.orders.map((o, i) => btn('rescue', 'Rescue ' + o.name, i, pressed(s.rescue === i)))) : ''}${n < 3 ? `<p>Current ray [${E.orders[n].x.join(', ')}]. Bell 3’s comparison score is ${E.orders[n].other}. ${base && s.rescue !== null ? 'Clear-glass ticket · ' + E.orders[s.rescue].name : ''}</p>${btn('ring', 'Dispatch the next call')}` : ''}<div class="glass-slips">${s.runs.map((r) => `<span>${r.success ? '✓' : '×'} ${E.orders[r.order].name} · ${r.mode} · score ${num(r.bright, 4)} · <code>${H(r.args)}</code> · schema passed · observed bell ${r.observed} · ${r.success ? 'delivered' : 'needed bell ' + r.expected}</span>`).join('')}</div>${n === 3 ? (s.done ? btn('bellLog', 'Download delivery receipts') : btn('replay', base ? 'Rebook the rescue' : 'Inspect and replay')) : ''}${
      base
        ? `<p>Original batch · ${s.baseline.filter((r) => r.success).length} / 3 exact deliveries. ${s.baseline
            .filter((r) => !r.success)
            .map((r) => E.orders[r.order].name + ' rang ' + r.chosen + ' and needed ' + r.expected)
            .join('. ')}.</p>`
        : ''
    }${s.done ? harborDesk() : ''}`;
  }
  function harborDesk() {
    const h = s.harbor;
    if (!h)
      return `<section class="harbor-shift"><h2>Take the harbor shift</h2><p>Try a fallback rule on four fresh orders. You have one full-precision call for the shift and one maintenance visit.</p>${btn('openHarbor', 'Take the shift')}</section>`;
    const run = h.result;
    return `<section class="harbor-shift"><h2>The harbor shift</h2><p>Everyone starts with the wide model. Use the clear call the first time the gap between the two model scores is at or below your limit. Each bell has a strike counter.</p>${group([0, 0.15, 0.5].map((x) => btn('threshold', x ? 'Gap ≤ ' + x : 'Never fall back', x, pressed(x === h.threshold) + (run ? ' disabled' : ''))))}${run ? `<p><b>${run.chosen}/4 correct choices · ${run.effects}/4 actual deliveries</b>. Clear calls ${run.used}/1 · maintenance retries ${run.retries}/1.</p><div class="harbor-calls">${run.calls.map((r, i) => `<div><b>${E.harbor[i].name}</b> · gap ${num(r.gap, 3)} · ${r.mode}<br>Wanted ${r.expected} · selected ${r.chosen} · first strike ${r.observed ?? 'none'}${r.retry ? ' · after service ' + r.retry.observed : ''}. ${btn('service', 'Service ' + E.harbor[i].name, i, h.service !== null ? 'disabled' : '')}</div>`).join('')}</div><p>First frozen rule · gap ${h.first.threshold} · ${h.first.effects}/4 first-pass deliveries. Results from replaying these orders are practice.</p>${btn('againHarbor', 'Try another rule')}` : btn('runHarbor', h.first ? 'Run practice shift' : 'Freeze rule and reveal orders')}</section>`;
  }
  function room() {
    const k = B[id],
      i = ids.indexOf(id);
    const flow = MikoFlow.html({
      example: k.example,
      stages: k.steps.map(([label, detail]) => ({ label, detail })),
    });
    return `${nav()}<div class="pg-heading"><small>${k.rank} · Prism Glassworks</small><h1>${k.name}</h1><p>${k.story}</p></div><div class="pg-work"><section class="desk"><div class="play">${{ kiln, sun, rows, parcel, cache: shelves, bells: bell }[id]()}</div><p class="pg-status" role="status">${H(notice)}</p>${s.done ? `<div class="pg-reward"><b>❖ ${names[i]} stamp earned</b><a class="primary" href="#${ids[i + 1] || 'atelier'}">${ids[i + 1] ? B[ids[i + 1]].verb : 'Light your own lantern'} →</a></div>` : ''}</section><aside class="notecard"><div class="card-art"></div><div><h2>Glazier’s notebook</h2>${flow}<a href="${k.ref[1]}">${k.ref[0]} ↗</a></div></aside></div>${btn('restart', 'Replay this room')}`;
  }
  function bytesToCode(bytes) {
    return btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replaceAll('=', '');
  }
  function fromCode(str) {
    if (!/^[A-Za-z0-9_-]{31,103}$/.test(str)) throw Error('Incomplete lantern');
    const bytes = Uint8Array.from(atob(str.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
      c.charCodeAt(0),
    );
    if (bytesToCode(bytes) !== str) throw Error('Damaged link');
    return E.decode(bytes);
  }
  function design() {
    return viewer || { bits, colors };
  }
  function commission(pack) {
    const delivered = Math.min(3, Math.max(0, Number(read('deliveries')) || 0));
    if (delivered === 3)
      return '<div class="order-slip"><strong>❖ Harbor glazier pennant</strong><p>Three lanterns delivered. The skiff, iris signal and conservatory each received a pattern within their color tolerance.</p></div>';
    const c = E.commissions[delivered],
      result = E.inspectGlass(pack, delivered);
    return `<section class="order-slip commission"><small>Harbor orders · ${delivered} / 3 delivered</small><h2>${c.name}</h2><p>Match these panes. Mail at most <b>${c.limit} bytes</b>, with each RGB channel within <b>${c.tolerance}</b> of the requested pigment.</p><ul>${c.marks.map(([i, j], k) => `<li><strong>Pane ${i + 1}</strong> · ${E.swatches[j]} · largest channel error ${result.errors[k]}</li>`).join('')}</ul>${btn('deliverGlass', 'Send this lantern')}</section>`;
  }
  function atelier() {
    const orig = design(),
      pack = E.encode(orig.colors, orig.bits),
      fired = E.decode(pack);
    return `${nav()}<div class="pg-heading"><small>Prism Glassworks · Lantern atelier</small><h1>${viewer ? 'A traveling lantern' : 'Light your own lantern'}</h1></div><div class="atelier"><section><div class="lantern-sky"><div id="lantern" role="img" aria-label="Six-sided glass lantern. Drag to turn it or use the turn buttons."></div></div><div class="turns">${btn('turn', '↶ Turn left', -30)}${btn('turn', 'Turn right ↷', 30)}</div>${viewer ? '' : commission(pack)}</section><section class="desk"><h2>${viewer ? 'Unfold the visiting pattern' : 'Paint the unfolded glass'}</h2><p>${viewer ? 'The visitor carries the fired channel codes for all 24 triangular panes.' : 'Choose a pigment and tap either triangle in a square. The 3D lantern shows the colors that survived packing.'}</p>${viewer ? '' : `<div class="pigments">${E.swatches.map((n, i) => btn('pigment', n, i, `style="--gem:rgb(${E.pigments[i]})" ${pressed(brush === i)}`)).join('')}</div>`}<div class="net-grid">${Array.from(
      { length: 12 },
      (_, square) => {
        const i = square * 2;
        return `<div>${[i, i + 1].map((j, k) => (viewer ? `<i class="triangle t${k}" style="--gem:rgb(${fired.colors[j]})"></i>` : btn('paint', `<span>${j + 1}</span>`, j, `class="triangle t${k}" aria-label="Paint pane ${j + 1}" style="--gem:rgb(${fired.colors[j]})"`))).join('')}</div>`;
      },
    ).join(
      '',
    )}</div>${viewer ? '' : group([2, 4, 8].map((n) => btn('depth', n + ' bits / channel', n, pressed(bits === n))))}<p class="packet-size"><b>${fired.bits} bits per channel</b> · 24 panes × 3 channels · ${fired.payload} packed bytes + 5 header bytes = <b>${pack.length} bytes</b>.</p>${group([btn('glow', 'Download lantern file'), btn('print', 'Print-ready PNG')])}<label>Visiting link<input id="visit-link" readonly value="${H(location.origin + location.pathname + '#light/' + bytesToCode(pack))}"></label>${viewer ? '<a href="#atelier">Return to my own lantern</a>' : '<label>Open a lantern file<input id="open-glow" type="file" accept=".glow,application/octet-stream"></label>'}<p class="pg-status" role="status">${H(notice)}</p></section></div>`;
  }
  function paint() {
    const inStudio = id === 'atelier',
      old = root.querySelector('.lantern-sky');
    if (!inStudio && stage) {
      stage.dispose();
      stage = null;
    }
    root.innerHTML = inStudio
      ? atelier()
      : B[id]
        ? room()
        : (fileWarning ? '<p class="pg-status" role="status">' + H(fileWarning) + '</p>' : '') +
          home();
    if (B[id] && s.done)
      root.querySelectorAll('.play button,.play input').forEach((el) => {
        if (!el.closest('.harbor-shift') && !['bin', 'bellLog'].includes(el.dataset.a))
          el.disabled = true;
      });
    if (inStudio) {
      const holder = root.querySelector('.lantern-sky'),
        d = design(),
        display = E.decode(E.encode(d.colors, d.bits)).colors;
      if (old && stage) {
        holder.replaceWith(old);
        stage.paint(display);
        stage.rotate(angle);
      } else
        stage = PrismStage.mount(holder.querySelector('#lantern'), display, angle, (v) => {
          angle = v;
        });
    }
  }
  function load() {
    const hash = location.hash.slice(1);
    viewer = null;
    fileWarning = '';
    notice = '';
    if (hash.startsWith('light/'))
      try {
        viewer = fromCode(hash.slice(6));
      } catch {
        fileWarning =
          'This visiting link has an incomplete lantern. The atelier can open a complete .glow file.';
      }
    id = viewer ? 'atelier' : Object.hasOwn(B, hash) || hash === 'atelier' ? hash : '';
    if (B[id]) s = { ...structuredClone(defaults[id]), ...read('desk/' + id) };
    const stored = read('lantern');
    try {
      E.encode(stored.colors, stored.bits);
      colors = stored.colors;
      bits = stored.bits;
    } catch {
      colors = E.initial.map((i) => E.pigments[i].slice());
      bits = 4;
    }
    paint();
    scrollTo(0, 0);
  }
  function download(data, name, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type }),
      url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function react(a, v) {
    const n = Number(v);
    notice = '';
    if (a === 'restart') {
      s = structuredClone(defaults[id]);
      notice = 'Fresh workbench ready. Your passport keeps its stamps.';
    }
    if (a === 'cut') {
      const p = E.kiln(E.shards[s.i], 1.4);
      if (s.code !== p.code)
        notice = `Your cut gives ${num(0.2 * s.code)}. Compare the two neighboring rail stops with the clipped target ${num(p.clipped)}.`;
      else {
        s.i++;
        notice = `Fired code ${p.code} to ${num(p.value)}. Error ${num(p.error)}.`;
        s.code = 0;
        if (s.i === 4) win();
      }
    }
    if (a === 'shine') {
      s.read = v;
      if (!s.seen.includes(v)) s.seen.push(v);
    }
    if (a === 'hang') {
      if (s.seen.length !== 2) notice = 'Test both panes under this lamp first.';
      else if (v !== ['wide', 'close', 'wide'][s.i])
        notice = 'Compare both error readings. A smaller magnitude is a closer match.';
      else if (s.i === 2) {
        win();
        notice = 'The best pane changed when the input moved to the other channel.';
      } else {
        s.i++;
        s.seen = [];
        s.read = '';
        notice = 'Pane hung. Test both cuts under the next lamp.';
      }
    }
    if (a === 'axis') {
      s.row = !!n;
      s.cut = null;
    }
    if (a === 'measure') {
      s.cut = E.channels(s.row);
      if (!s.row) s.seenWide = true;
      notice = s.row
        ? 'The faint row transmits light again.'
        : 'Both values in the first strip fell to zero.';
    }
    if (a === 'keepRows') {
      if (!s.seenWide || !s.row || !s.cut)
        notice = 'Cut once with the shared scale, then cut with a separate scale for each row.';
      else {
        s.stage = 1;
        notice = 'Both strips are up. Aim the clear pane at the outlier ray.';
      }
    }
    if (a === 'ray') s.side = s.side.includes(n) ? [] : [n];
    if (a === 'join') {
      const m = E.mixed(s.side);
      if (s.side.length !== 1 || m.sum !== m.target)
        notice = `The joined light is ${num(m.sum)}. Choose the one input beyond the low path’s range.`;
      else {
        win();
        notice = 'Regular path 0 plus clear path −9.75 restores the original light.';
      }
    }
    if (a === 'bit') s.byte ^= 1 << (7 - n);
    if (a === 'sealByte') {
      const pair = s.i === 0 ? [-4, 6] : [1, -7];
      if (s.byte !== E.packPair(...pair))
        notice = 'Compare each nibble with its signed target. The leftmost bit contributes −8.';
      else {
        s.i++;
        s.byte = 0;
        notice =
          s.i === 1
            ? 'First byte sealed. Pack the second pair.'
            : 'Both bytes unpacked correctly. Size the full parcel.';
      }
    }
    if (a === 'group') s.group = n;
    if (a === 'pad') s.pad = !!n;
    if (a === 'weigh') {
      const box = E.parcel(s.group, s.pad);
      if (s.group > 32) notice = 'The receiver requires a fresh scale at least every 32 weights.';
      else if (box.total > 568)
        notice = `Over the limit by ${box.total - 568} bytes. Inspect the scale count and final padding.`;
      else {
        win();
        notice =
          'Loaded 500 code bytes and 64 scale bytes. You can download the actual packed parcel.';
      }
    }
    if (a === 'bin') {
      download(E.parcel(32, false).bytes, 'miko-prism-weights.bin', 'application/octet-stream');
      return false;
    }
    if (a === 'kv' || a === 'weight') {
      const nextWeights = a === 'weight' ? !s.weights : s.weights,
        nextKV = a === 'kv' ? !s.kv : s.kv;
      const bytes = E.cache(s.lengths, nextWeights, nextKV).total;
      if (s.lengths.some(Boolean) && bytes > E.guests[s.i].cap)
        notice = 'The new format would need ' + bytes + ' bytes for tokens already on the shelf.';
      else {
        s.weights = nextWeights;
        s.kv = nextKV;
      }
    }
    if (a === 'load') {
      const g = E.guests[s.i],
        len = s.lengths.slice();
      len[n] = Math.min(g.goal[n], len[n] + 8);
      const c = E.cache(len, s.weights, s.kv);
      if (c.total > g.cap)
        notice = `Admission needs ${c.total} bytes. The shelf holds ${g.cap}. Adjust a format and try again.`;
      else {
        s.lengths = len;
        notice = `Loaded ${len[n]} tokens on ${n ? 'Koko' : 'Michi'}’s shelf.`;
      }
    }
    if (a === 'shelfSeal') {
      const g = E.guests[s.i],
        c = E.cache(s.lengths, s.weights, s.kv);
      if (s.lengths.some((x, i) => x !== g.goal[i]))
        notice = 'Load both guests’ full token histories.';
      else if (
        c.total > g.cap ||
        (g.cache === 'full' && s.kv) ||
        (g.weights === 'full' && s.weights)
      )
        notice = 'Check the byte limit and the precision promised on this order.';
      else if (s.i === 2) {
        win();
        notice = 'Three shelves sealed. Both sessions share one set of weights.';
      } else {
        s.i++;
        s.lengths = [0, 0];
        notice = 'Shelf sealed. The next guests brought new history lengths.';
      }
    }
    if (a === 'policy') s.mode = v;
    if (a === 'rescue') s.rescue = n;
    if (a === 'ring') {
      if (s.baseline && s.rescue === null)
        notice = 'Reserve your clear-glass ticket for one guest before dispatch.';
      else {
        const i = s.runs.length,
          r = E.bell(i, s.baseline && i === s.rescue ? 'full' : s.mode);
        s.runs.push(r);
        notice = r.success
          ? 'The tool rang the requested bell.'
          : 'Both numbers were allowed. Inspect the observed bell and the requested destination.';
        if (s.baseline && s.runs.length === 3 && s.runs.every((x) => x.success)) {
          win();
          notice = 'Three exact deliveries with one full-precision call. Receipts are ready.';
        }
      }
    }
    if (a === 'replay') {
      if (!s.baseline) s.baseline = s.runs.slice();
      s.runs = [];
      s.rescue = null;
      notice = 'Read the baseline receipts and choose one guest for clear glass.';
    }
    if (a === 'openHarbor') s.harbor = { threshold: 0, first: null, result: null, service: null };
    if (a === 'threshold' && !s.harbor.result) s.harbor.threshold = n;
    if (a === 'runHarbor') {
      s.harbor.result = E.harborShift(s.harbor.threshold);
      if (!s.harbor.first) s.harbor.first = s.harbor.result;
      notice = 'Four first-pass receipts are ready. Compare selected bells with actual strikes.';
    }
    if (a === 'service' && s.harbor.service === null) {
      s.harbor.service = n;
      s.harbor.result = E.harborShift(s.harbor.threshold, n);
      notice = s.harbor.result.retries
        ? 'Cleared the stuck clapper after observing no strike. The original argument was retried.'
        : 'This clapper already rang. No second strike was requested.';
    }
    if (a === 'againHarbor') {
      s.harbor.result = null;
      s.harbor.service = null;
    }
    if (a === 'bellLog') {
      download(
        JSON.stringify(
          {
            schema: 'prism-bells-v1',
            mode: s.mode,
            rescue: s.rescue,
            baseline: s.baseline,
            replay: s.runs,
            harbor: s.harbor || null,
          },
          null,
          2,
        ),
        'miko-prism-bells.json',
        'application/json',
      );
      return false;
    }
    if (a === 'deliverGlass' && !viewer) {
      const order = Number(read('deliveries')) || 0;
      if (order < 3) {
        const pack = E.encode(colors, bits),
          r = E.inspectGlass(pack, order),
          c = E.commissions[order];
        if (r.pass) {
          save('deliveries', order + 1);
          notice = c.name + ' delivered with ' + pack.length + ' bytes.';
        } else if (pack.length > c.limit)
          notice = 'The mail tube holds ' + c.limit + ' bytes. Reduce the channel bit depth.';
        else
          notice =
            'Inspect the fired colors on the order. Check the marked panes and their largest channel errors.';
      }
    }
    if (a === 'turn') {
      angle += n;
      stage.rotate(angle);
      return false;
    }
    if (a === 'pigment') brush = n;
    if (a === 'paint' && !viewer) colors[n] = E.pigments[brush].slice();
    if (a === 'depth' && !viewer) bits = n;
    if (a === 'paint' || a === 'depth') save('lantern', { colors, bits });
    if (a === 'glow' || a === 'print') {
      const d = design(),
        b = E.encode(d.colors, d.bits);
      if (a === 'glow') download(b, 'miko-lantern.glow', 'application/octet-stream');
      else PrismStage.net(E.decode(b).colors).toBlob((p) => download(p, 'miko-lantern-net.png'));
      return false;
    }
    keep();
    return true;
  }
  root.addEventListener('input', (ev) => {
    if (ev.target.id === 'cutter') {
      s.code = Number(ev.target.value);
      root.querySelector('#cut-read').textContent = s.code;
      root.querySelector('#cut-value').textContent =
        `Code ${s.code} fires to ${num(s.code * 0.2)}.`;
      keep();
    }
  });
  root.addEventListener('change', async (ev) => {
    if (ev.target.id !== 'open-glow' || !ev.target.files[0]) return;
    const file = ev.target.files[0];
    try {
      if (file.size > 77) throw Error('This file is larger than a 24-pane lantern.');
      const imported = E.decode(new Uint8Array(await file.arrayBuffer()));
      if (id !== 'atelier' || viewer || !ev.target.isConnected) return;
      bits = imported.bits;
      colors = imported.colors;
      save('lantern', { bits, colors });
      notice = 'The packed lantern opened with all 24 fired panes.';
    } catch (e) {
      notice = e.message;
    }
    paint();
  });
  root.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (!el) return;
    const a = el.dataset.a,
      v = el.dataset.v;
    if (react(a, v)) {
      paint();
      const target = Array.from(root.querySelectorAll('[data-a]')).find(
        (x) => x.dataset.a === a && x.dataset.v === v && !x.disabled,
      );
      target?.focus({ preventScroll: true });
    }
  });
  window.addEventListener('hashchange', load);
  load();
})();
