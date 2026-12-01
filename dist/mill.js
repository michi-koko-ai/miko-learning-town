(function () {
  const E = MillEngine,
    B = MillBook,
    root = document.querySelector('#mill'),
    ids = Object.keys(B),
    icons = ['✉', '◈', '▦', '✂', '⚓'],
    motifs = ['✦', '❋', '◇', '☾'];
  const short = ['Chutes', 'Glaze', 'Racks', 'Aprons', 'Ferry'],
    h = MikoFlow.clean;
  let id = '',
    s = {},
    notice = '',
    dispose = () => {},
    viewer = '',
    brush = 0,
    art = E.pattern;
  function get(k) {
    try {
      return JSON.parse(localStorage.getItem('miko-mill-v1/' + k));
    } catch {
      return null;
    }
  }
  function put(k, v) {
    try {
      localStorage.setItem('miko-mill-v1/' + k, JSON.stringify(v));
    } catch {}
  }
  const initial = {
    gate: { count: 0 },
    glaze: { round: 0, pair: [], copper: 5 },
    racks: { round: 0, n: 0, guess: 0 },
    aprons: { phase: 0, clip: 0, gate: 0 },
    ferry: { round: 0, phase: 0, guess: 6, crowded: true },
  };
  const cleared = (k) => get('stamp/' + k) === true;
  function complete() {
    s.done = true;
    put('stamp/' + id, true);
  }
  function button(a, title, v = '', attrs = '') {
    return `<button type="button" data-act="${a}" data-val="${v}" ${attrs}>${title}</button>`;
  }
  function home() {
    const next = ids.find((k) => !cleared(k)) || 'gate';
    return `<section class="cover"><div class="cover-art"><img src="assets/mosaic-mill.webp" alt="Michi turns the sorting wheel while Koko catches finished tiles beneath four potters’ benches."></div><div class="cover-copy"><span class="seal" aria-hidden="true">❖</span><h1>Mosaic <br>Mill</h1><p>One tile, two potters. Help Michi and Koko fill a mosaic order at the watermill and find out how a mixture-of-experts model shares the work.</p><a class="launch" href="#${next}">${cleared('ferry') ? 'Visit the chutes' : B[next].action} →</a><a href="#studio">Open the mosaic studio</a></div></section><section class="stops"><h2>Walk the mill floor</h2><div class="stop-list">${ids.map((k, i) => `<a href="#${k}"><b class="station-icon">${icons[i]}</b><span>${B[k].rank}</span><strong>${B[k].name}</strong><small>${cleared(k) ? '✓ Stamped' : B[k].action + ' →'}</small></a>`).join('')}</div></section>`;
  }
  function nav() {
    return `<nav class="mill-nav" aria-label="Mill stations"><a href="mill.html">Mill yard</a>${ids.map((k, i) => `<a href="#${k}" ${k === id ? 'aria-current="page"' : ''}>${short[i]}</a>`).join('')}<a href="#studio" ${id === 'studio' ? 'aria-current="page"' : ''}>Studio</a></nav>`;
  }
  function chutes(pair) {
    return `<div class="machine" data-rails="${pair.join(',')}" role="img" aria-label="Glaze rails to ${pair.length ? pair.map((i) => E.names[i]).join(' and ') : 'four expert bowls'}"></div><div class="rail-labels">${E.names.map((n, i) => `<span class="${pair.includes(i) ? 'lit' : ''}">${n}</span>`).join('')}</div>`;
  }
  function gate() {
    const ticket = E.tickets[s.count];
    let pair = s.count === 2 ? [0, 1] : s.count >= 3 ? [2, 3] : [];
    return `${chutes(pair)}<div class="order"><small>${ticket ? 'Incoming slip ' + (s.count + 1) + ' of 4' : 'Delivery ledger'}</small><p>${ticket ? ticket.label : 'The librarian owns the whole request. Inside the model, the same token visited two different pairs.'}</p></div>${ticket ? `<div class="controls">${button('sort', '✉ Agent desk', 'request')}${button('sort', '◈ Expert chutes', 'token')}</div>` : ''}<ul class="slips">${E.tickets
      .slice(0, s.count)
      .map((t) => `<li>✓ ${t.mark}</li>`)
      .join('')}</ul>`;
  }
  function dial(a, label, n, min, max, unit = '') {
    return `<div class="dial"><strong>${label}</strong>${button(a, '−', -1, `aria-label="Decrease ${label}" ${n === min ? 'disabled' : ''}`)}<output>${n}${unit}</output>${button(a, '+', 1, `aria-label="Increase ${label}" ${n === max ? 'disabled' : ''}`)}</div>`;
  }
  function glaze() {
    const m = E.mass(s.round === 1),
      choice = s.pair;
    return `${chutes(choice)}<div class="order"><small>${s.round === 1 ? 'Koko swaps the Rose and Mint scores' : 'Michi’s first firing'}</small><p>Choose the two heaviest bowls. Set Copper’s share of the ten scoops, then spin the wheel.</p></div><div class="pots">${E.names.map((n, i) => button('bowl', `<b>${n}</b><small>Mass ${m[i]} · output ${E.outputs[i]}</small>`, i, `aria-pressed="${choice.includes(i)}"`)).join('')}</div>${dial('scoop', 'Copper scoops', s.copper, 0, 10)}${button('fire', 'Spin the glaze wheel', '', s.done ? 'disabled' : '')}<div class="receipts">${s.round > 0 || s.done ? '<span>First tile <b>5.6</b></span>' : ''}${s.done ? '<span>Swapped tile <b>8.8</b></span><span>Change <b>+3.2</b></span>' : ''}</div>`;
  }
  function racks() {
    const policy = s.round === 0 ? 'fixed' : 'dropless',
      r = E.rack(policy, s.n);
    return `<div class="order"><small>${policy === 'fixed' ? 'Four slots per expert' : 'Unfolded dropless racks'}</small><p>Send the eight tokens down the belt. Count the expert branches that skip the rack.</p></div><div class="belt" aria-label="Eight arriving tokens">${E.stream.map((e, i) => `<i class="${i < s.n ? 'sent' : ''} ${e ? 'rose' : 'copper'}" title="${E.names[e]}">${i + 1}</i>`).join('')}</div><div class="racks">${[0, 1].map((e) => `<div><strong>${E.names[e]}</strong><div class="slots">${Array.from({ length: policy === 'fixed' ? 4 : 6 }, (_, i) => `<i class="${i < r.done[e] ? 'filled' : ''}">${i < r.done[e] ? '◆' : '·'}</i>`).join('')}</div></div>`).join('')}</div><p class="residual">Residual-only lane · ${
      r.paths
        .map((t, i) => (t.skipped ? '#' + (i + 1) : ''))
        .filter(Boolean)
        .join('  ') || 'empty'
    }</p><div class="controls">${button('roll', 'Roll one tile', 1, s.n === 8 ? 'disabled' : '')}${button('roll', 'Roll remaining tiles', 8, s.n === 8 ? 'disabled' : '')}</div>${dial('skip', 'Skipped branches', s.guess, 0, 8)}${button('rackCheck', 'Stamp this batch', '', s.n !== 8 || s.done ? 'disabled' : '')}<p>${s.round || s.done ? 'First batch · 6 of 8 expert branches served. All 8 positions continued.' : ''} ${s.done ? 'Unfolded · all 8 served. The busiest bench did 6 units of work.' : ''}</p>`;
  }
  function aprons() {
    const b = E.balance(s.clip / 100);
    return `<div class="order"><small>${s.phase ? 'Inference shift · clips frozen' : 'Training shift · six assignments'}</small><p>${s.phase ? 'Pin the shared apron for this token, then send its selected expert’s original affinity to the glaze mixer.' : 'Copper received 5 assignments. Rose received 1. Target 3 each. Move one 0.05 clip toward the underused bench.'}</p></div><table><thead><tr><th>Potter</th><th>Affinity</th><th>Clip</th><th>Selection</th></tr></thead><tbody>${E.names
      .slice(0, 2)
      .map(
        (n, i) =>
          `<tr><th>${n}</th><td>${b.affinity[i].toFixed(2)}</td><td>${b.bias[i].toFixed(2)}</td><td>${b.scores[i].toFixed(2)}</td></tr>`,
      )
      .join(
        '',
      )}</tbody></table>${s.phase === 0 ? `<div class="controls">${button('clip', 'Favor Copper', -5, `aria-pressed="${s.clip === -5}"`)}${button('clip', 'Favor Rose', 5, `aria-pressed="${s.clip === 5}"`)}${button('freeze', 'Freeze for inference')}</div>` : `<div class="controls">${button('shared', s.shared ? '✓ Shared apron pinned' : 'Pin shared apron', '', `aria-pressed="${!!s.shared}"`)}${button('affinity', 'Use Rose’s 0.48 affinity', 48, `aria-pressed="${s.gate === 48}"`)}${button('affinity', 'Use Rose’s 0.53 score', 53, `aria-pressed="${s.gate === 53}"`)}</div>${button('apronCheck', 'Deliver the apron ticket', '', s.done ? 'disabled' : '')}`}<p class="margin-note">This small selector exposes the input to the combine stage. DeepSeek-V3 activates a shared expert and eight routed experts and normalizes the selected affinities.</p>`;
  }
  function ferry() {
    const f = E.ferry(s.crowded),
      labels = ['Send the activations', 'Run the four benches', 'Bring the pieces home'];
    return `<div class="order"><small>${s.round ? 'Second crossing · repair the bottleneck' : 'First crossing · crowded manifest'}</small><p>${s.round ? 'Change B4’s second assignment, sail again and find the shorter clock.' : 'B4 visits Copper and Rose, both across the water. Send each activation, wait for the busiest bench, then return the pieces.'}</p></div>${MillDock.boat(s.phase)}<div class="docks">${[
      0, 1,
    ]
      .map(
        (d) =>
          `<div><strong>Dock ${d ? 'B' : 'A'}</strong><small>Houses ${E.names.slice(2 * d, 2 * d + 2).join(' + ')}</small>${f.manifest
            .slice(4 * d, 4 * d + 4)
            .map(
              (t) =>
                `<span><b>${t.ticket}</b> ${t.expert.map((i) => E.names[i]).join(' + ')} <i>${t.crossing} ↗</i></span>`,
            )
            .join('')}</div>`,
      )
      .join(
        '',
      )}</div>${s.round && !s.done ? button('switch', s.crowded ? 'Keep B4’s second piece at Mint' : 'Send B4’s second piece to Rose', '', s.phase ? 'disabled' : '') : ''}<div class="river" aria-label="Ferry clock"><span class="${s.phase >= 1 ? 'on' : ''}">⚓ Out <b>${s.phase >= 1 ? f.trip : '·'}</b></span><span class="${s.phase >= 2 ? 'on' : ''}">⚙ Work <b>${s.phase >= 2 ? f.compute : '·'}</b></span><span class="${s.phase >= 3 ? 'on' : ''}">⚓ Home <b>${s.phase >= 3 ? f.trip : '·'}</b></span></div>${s.phase ? `<p>Remote dispatches ${f.remote} / ${f.assignments}. ${s.phase >= 2 ? 'Bench loads ' + f.loads.join(' · ') + '. ' : ''}${s.phase >= 3 ? 'Remote returns ' + f.remote + '.' : ''}</p>` : ''}${s.phase < 3 ? button('sail', labels[s.phase]) : `${dial('clock', 'Mill ticks', s.guess, 0, 16)}${button('arrival', 'Ring the arrival bell', '', s.done ? 'disabled' : '')}`}<p class="margin-note">Each trip carries four logical payloads per tick. Benches run in parallel, one tile per tick. Our three stages run in sequence.</p>${s.done ? MillDock.view(s.dock, button) : ''}`;
  }
  function room() {
    const k = B[id],
      i = ids.indexOf(id),
      flow = MikoFlow.html({
        example: k.example,
        stages: k.steps.map(([label, detail]) => ({ label, detail })),
      });
    return `${nav()}<div class="bench-head"><div><small>${k.rank} · Mosaic Mill</small><h1>${k.name}</h1></div><span class="bench-icon">${icons[i]}</span></div><div class="bench-grid"><section class="workbench"><div id="play">${{ gate, glaze, racks, aprons, ferry }[id]()}</div><p class="feedback" role="status">${h(notice)}</p>${s.done ? `<div class="reward-strip"><b>❖ ${short[i]} stamp earned</b><a href="#${ids[i + 1] || 'studio'}">${ids[i + 1] ? B[ids[i + 1]].action : 'Paint your mosaic'} →</a></div>` : ''}</section><aside class="manual"><img src="assets/mosaic-mill.webp" alt=""><div><h2>At the bench</h2>${flow}<a href="field-note-27.html">Read the mill letter and research →</a></div></aside></div>${button('reset', 'Replay this bench')}`;
  }
  function studio() {
    const design = viewer || art,
      tiles = E.ledger(design).tiles;
    return `${nav()}<div class="bench-head"><div><small>Michi &amp; Koko · Tile press</small><h1>${viewer ? 'The visiting mosaic' : 'The mosaic studio'}</h1></div><span class="bench-icon">❖</span></div><div class="studio"><section class="panel-grid" aria-label="Six by six tile panel">${tiles.map((t) => (viewer ? `<span style="--tile:rgb(${t.color})">${motifs[t.motif]}</span>` : button('paint', motifs[t.motif], t.position - 1, `aria-label="Paint row ${Math.ceil(t.position / 6)} column ${((t.position - 1) % 6) + 1}" style="--tile:rgb(${t.color})"`))).join('')}</section><section class="studio-card"><h2>${viewer ? 'From another miller' : 'Fire a tile panel'}</h2><p>${viewer ? 'Each mark reproduces a tile’s input and its pair of expert colors.' : 'Choose a motif, then stamp squares on the panel. Each motif is a token with its own router scores. Two expert RGB vectors make its finished glaze.'}</p>${
      viewer
        ? '<a class="launch" href="#studio">Back to my own studio</a>'
        : `<div class="brushes">${motifs.map((m, i) => button('brush', m, i, `aria-label="Select ${['star', 'flower', 'diamond', 'moon'][i]} motif" aria-pressed="${i === brush}"`)).join('')}</div><p class="recipe">${(() => {
            const r = E.recipe(E.palettes[brush]);
            return `${motifs[brush]} &nbsp; ${r.pair.map((e, i) => E.names[e] + ' ' + Math.round(r.weights[i] * 100) + '%').join(' + ')} → RGB ${r.color.join(', ')}`;
          })()}</p>`
    }<div class="controls">${button('png', 'Download mosaic PNG')}${button('ledger', 'Download tile ledger')}</div><label class="share">Visiting link<input readonly id="visiting" value="${h(location.origin + location.pathname + '#panel/' + design)}"></label><p class="feedback" role="status">${h(notice)}</p></section></div>`;
  }
  function render() {
    const old = root.querySelector('[data-rails]');
    root.innerHTML =
      id === 'studio'
        ? studio()
        : B[id]
          ? room()
          : (notice ? '<p class="feedback" role="status">' + h(notice) + '</p>' : '') + home();
    if (B[id] && s.done) {
      for (const b of root.querySelectorAll('#play button'))
        if (!b.closest('.harbor-master')) b.disabled = true;
    }
    const rail = root.querySelector('[data-rails]');
    if (old && rail && old.dataset.rails === rail.dataset.rails) {
      rail.replaceWith(old);
      return;
    }
    dispose();
    dispose = () => {};
    if (rail)
      dispose = MillStage.animate(rail, rail.dataset.rails.split(',').filter(Boolean).map(Number));
  }
  function loadRoom() {
    const hash = location.hash.slice(1);
    viewer = hash.startsWith('panel/') && E.design(hash.slice(6)) ? hash.slice(6) : '';
    id = viewer ? 'studio' : Object.hasOwn(B, hash) || hash === 'studio' ? hash : '';
    art = get('design');
    if (!E.design(art)) art = E.pattern;
    notice =
      hash.startsWith('panel/') && !viewer
        ? 'This visiting link needs 36 tile motifs. Open the studio to make a fresh panel.'
        : '';
    if (B[id]) s = { ...structuredClone(initial[id]), ...get('bench/' + id) };
    render();
    scrollTo(0, 0);
  }
  function saveDownload(blob, name) {
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  root.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const a = btn.dataset.act,
      v = btn.dataset.val,
      n = Number(v);
    notice = '';
    if (a === 'reset') {
      s = structuredClone(initial[id]);
      notice = 'Fresh bench ready. Your passport keeps earned stamps.';
    }
    if (a === 'sort') {
      const t = E.tickets[s.count];
      if (t.scope !== v)
        notice =
          t.scope === 'token'
            ? 'This slip names one token and one model layer. Try the expert chutes.'
            : 'This slip assigns a whole job. Try the agent desk.';
      else {
        s.count++;
        notice = t.mark;
        if (s.count === 4) complete();
      }
    }
    if (a === 'bowl' && !s.done) {
      if (s.pair.includes(n)) s.pair = s.pair.filter((e) => e !== n);
      else if (s.pair.length < 2) s.pair.push(n);
      else notice = 'Lift one selected bowl before choosing another.';
    }
    if (a === 'scoop' && !s.done) s.copper = Math.max(0, Math.min(10, s.copper + n));
    if (a === 'fire') {
      const m = E.mass(!!s.round),
        r = E.recipe(m);
      if (s.pair.length !== 2 || !r.pair.every((i) => s.pair.includes(i)))
        notice = 'Trace the two largest masses on this ticket.';
      else if (s.copper / 10 !== r.weights[0])
        notice = 'Copper owns 3 of the 5 selected mass units. Weigh ten scoops in that proportion.';
      else if (s.round === 0) {
        s.round = 1;
        s.pair = [];
        notice = 'Fired 5.6. Koko swapped two scores. Keep the outputs fixed and mix again.';
      } else {
        complete();
        notice = 'Fired 8.8. The same weights produced a different glaze.';
      }
    }
    if (a === 'roll') s.n = Math.min(8, s.n + n);
    if (a === 'skip') s.guess = Math.max(0, Math.min(8, s.guess + n));
    if (a === 'rackCheck') {
      const r = E.rack(s.round ? 'dropless' : 'fixed', s.n);
      if (s.guess !== r.overflow)
        notice =
          'Count only the numbered tiles in the residual lane that skipped expert computation.';
      else if (s.round === 0) {
        s.round = 1;
        s.n = 0;
        s.guess = 2;
        notice = 'Two skipped branches. Unfold the drying racks and replay the identical batch.';
      } else {
        complete();
        notice = 'Every tile received expert work. Copper still had the longer queue.';
      }
    }
    if (a === 'clip' && !s.phase) s.clip = n;
    if (a === 'freeze') {
      if (s.clip === 5) {
        s.phase = 1;
        notice = 'Clips frozen. This new token uses the saved biases.';
      } else notice = 'Copper is overloaded. Lower Copper’s selection bias and raise Rose’s.';
    }
    if (a === 'shared') s.shared = !s.shared;
    if (a === 'affinity') s.gate = n;
    if (a === 'apronCheck') {
      if (!s.shared) notice = 'Every token also needs the shared apron.';
      else if (s.gate !== 48)
        notice = 'The clip changes the ranking. Read Rose’s original affinity in the first column.';
      else {
        complete();
        notice =
          'Shared apron and routed Rose ticket delivered. The merge receives raw affinity 0.48.';
      }
    }
    if (a === 'switch' && !s.phase) s.crowded = !s.crowded;
    if (a === 'sail') s.phase = Math.min(3, s.phase + 1);
    if (a === 'clock') s.guess = Math.max(0, Math.min(16, s.guess + n));
    if (a === 'arrival') {
      const f = E.ferry(s.crowded);
      if (s.guess !== f.clock)
        notice = 'Add outward trips, the busiest bench’s work, and return trips.';
      else if (!s.round) {
        s.round = 1;
        s.phase = 0;
        s.guess = 6;
        notice = 'Eleven ticks. Keep B4’s second assignment on its home dock and try again.';
      } else if (s.crowded) {
        s.phase = 0;
        notice = 'The first manifest still costs eleven ticks. Change B4 before dispatch.';
      } else {
        complete();
        notice = 'Eight ticks. One fewer crossing each way and one less job at the busiest bench.';
      }
    }
    if (a === 'openDock') s.dock = MillDock.start();
    if (s.dock && ['seat', 'testDock', 'nextDock'].includes(a))
      notice = MillDock.action(s.dock, a, n);
    if (a === 'brush') brush = n;
    if (a === 'paint' && !viewer) {
      art = art.slice(0, n) + brush + art.slice(n + 1);
      put('design', art);
    }
    if (a === 'png') {
      MillStage.picture(viewer || art).toBlob((blob) => saveDownload(blob, 'miko-mosaic.png'));
      return;
    }
    if (a === 'ledger') {
      saveDownload(
        new Blob([JSON.stringify(E.ledger(viewer || art), null, 2)], { type: 'application/json' }),
        'miko-mosaic.json',
      );
      return;
    }
    if (B[id]) put('bench/' + id, s);
    render();
    const target = Array.from(root.querySelectorAll('[data-act]')).find(
      (el) => el.dataset.act === a && el.dataset.val === v && !el.disabled,
    );
    if (target) target.focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', loadRoom);
  loadRoom();
})();
