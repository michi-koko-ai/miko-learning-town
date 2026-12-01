(function () {
  'use strict';
  const E = PuppetEngine,
    D = PuppetStage,
    h = MikoFlow.clean,
    root = document.querySelector('#puppet'),
    ids = Object.keys(PuppetBook),
    labels = ['String booth', 'Wardrobe', 'Cue relay', 'Playbill press'];
  let id = '',
    s = null,
    msg = '',
    raf = 0,
    playing = false,
    busy = false;
  function key(k, t) {
    return 'miko-puppet-v1/' + t + '/' + k;
  }
  function get(k, t) {
    try {
      return JSON.parse(localStorage.getItem(key(k, t)));
    } catch {
      return null;
    }
  }
  function put(k, t, v) {
    try {
      localStorage.setItem(key(k, t), JSON.stringify(v));
    } catch {}
  }
  function initial(k) {
    if (k === 'pins')
      return {
        round: 0,
        phase: 'aim',
        pin: null,
        mode: 'copy',
        transform: 'plain',
        trials: [],
        world: { revision: 1, latched: false, pulled: null },
      };
    if (k === 'wings')
      return {
        phase: 'sort',
        index: 0,
        cast: [],
        attempts: [],
        pin: null,
        reference: 'N2',
        gate: false,
        swim: false,
      };
    if (k === 'cue')
      return {
        phase: 'queue',
        stage: E.cueStart(),
        snap: null,
        queue: [],
        log: [],
        waitFor: 'pixels',
        budget: 100,
        pin: null,
        categories: [],
      };
    return {
      phase: 'compose',
      show: E.show(),
      beat: 0,
      actor: 'moon',
      preview: null,
      desk: E.press('A'),
      finished: [],
      events: [],
      quote: null,
    };
  }
  const b = (op, v, txt, on, cl = '') =>
      `<button type="button" data-op="${op}" data-v="${h(v)}" class="${cl}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${h(txt)}</button>`,
    gold = (op, t) => b(op, '', t, undefined, 'gold'),
    row = (...xs) => '<div class="spool-row">' + xs.join('') + '</div>',
    setting = (name, buttons) =>
      `<fieldset><legend>${h(name)}</legend>${buttons.join('')}</fieldset>`,
    go = (k, title, cl = '') => `<a href="${location.search}#${k}" class="${cl}">${title}</a>`,
    intro = (a, t) => `<div class="cue-order"><h2>${h(a)}</h2><p>${h(t)}</p></div>`,
    pt = (p) => (p ? `(${+p.x.toFixed(1)}, ${+p.y.toFixed(1)})` : '—');
  function shelf() {
    return `<details class="prompt-shelf"><summary>Director’s reading shelf</summary><ul>${PuppetSources.map(([n, u]) => `<li><a href="${u}">${h(n)}</a></li>`).join('')}</ul></details>`;
  }
  function home() {
    const first = ids.find((k) => !get(k, 'stamp')) || 'pins';
    root.innerHTML = `<section class="showbill"><div class="poster-art"><img src="assets/puppet-arcade.webp" alt="Michi holds a string controller as Koko works the levers of a canal-side theatre. A moon and koi puppet hang over the stage."></div><div class="poster-title"><small>Michi &amp; Koko present</small><h1>Pawprint <br>Puppet Arcade</h1><p>Pull a string through a screenshot. Follow the koi across a set change. Take home the four-beat show you direct.</p>${go(first, 'Enter the stage door →', 'gold')}<a class="matinee-link" href="#show/v1-d-100020003000">Watch a sample matinee</a></div></section><div class="playbills">${ids.map((k, i) => go(k, `<span aria-hidden="true">${['☾', '❖', '✶', '♫'][i]}</span><div><small>${PuppetBook[k].rank}</small><strong>${PuppetBook[k].name}</strong><em>${PuppetBook[k].topic}</em></div>`, 'playbill')).join('')}</div>${shelf()}`;
  }
  function save() {
    put(id, 'work', s);
  }
  function stamp() {
    s.done = true;
    put(id, 'stamp', true);
  }
  function fig(title, model, interactive = false) {
    const desc = {
      pin: 'A miniature stage with the target puppet hanging from a string.',
      wings:
        'The painted stage shows Raise curtain, a violet koi, a brass lantern and a disabled hoist.',
      cue: 'The rehearsal stage with curtains, a moon and the current chalk mark or koi.',
      show: 'Three marionettes perform the four-beat choreography.',
    }[model];
    return `<figure class="monitor"><figcaption><span>${h(title)}</span><small>${interactive ? 'Tap to aim · arrows move the pin' : 'Stage camera'}</small></figcaption><canvas data-picture="${model}" ${interactive ? 'data-aim tabindex="0" role="group"' : ''} aria-label="${h(desc)}"></canvas></figure>`;
  }
  function numericPin(w, H) {
    return `<div class="pin-entry"><span>Pointer</span>${[
      ['x', w],
      ['y', H],
    ]
      .map(
        ([k, n]) =>
          `<label>${k.toUpperCase()} <input type="number" aria-label="Pointer ${k.toUpperCase()}" data-axis="${k}" min="0" max="${n - 1}" step="1" value="${s.pin ? Math.round(s.pin[k]) : ''}"></label>`,
      )
      .join('')}<small>Image pixels, origin top left</small></div>`;
  }
  function pins() {
    const f = E.shots[s.round],
      last = s.trials.at(-1),
      after = s.phase === 'verify';
    return (
      intro(
        f.name,
        after
          ? 'The pointer was sent. Take a new stage observation to check which string actually moved.'
          : `Aim at the ${f.actor === 'bell' ? 'bluebell' : f.actor} on the sent image. Choose how the harness maps your point for the ${f.driver === 'css' ? 'browser (CSS pixels)' : 'OS driver (device pixels)'}.`,
      ) +
      fig(
        after ? 'Post-action camera' : 'Sent image · take ' + (s.round + 1) + ' of 3',
        'pin',
        !after,
      ) +
      (after
        ? gold('verifyPin', 'Capture and verify the pull')
        : numericPin(f.image.w, f.image.h) +
          `<div class="frame-spec"><span>Stage <b>640 × 360 CSS</b></span><span>Capture <b>${640 * f.dpr} × ${360 * f.dpr} (${f.dpr}×)</b></span><span>Sent image <b>${f.image.w} × ${f.image.h}</b></span></div><details class="optics" ${s.round === 1 ? 'open' : ''}><summary>Viewfinder geometry</summary><p>Captured CSS rectangle (${f.crop.x}, ${f.crop.y}), ${f.crop.w} × ${f.crop.h}. Its image begins at (${f.ink.x}, ${f.ink.y}) with content size ${f.ink.w} × ${f.ink.h}.</p></details><div class="switches">${setting('Pixel mapping', [b('transform', 'plain', 'Full frame', s.transform === 'plain'), b('transform', 'recorded', 'Use crop and insets', s.transform === 'recorded')])}${setting('Executor coordinates', [b('mode', 'copy', 'Copy image pin', s.mode === 'copy'), b('mode', 'css', 'Map to CSS', s.mode === 'css'), b('mode', 'device', 'Map to device', s.mode === 'device')])}</div>` +
          row(
            gold('pull', 'Pull this string'),
            s.round === 2 && s.world.latched ? b('unlatch', '', 'Lift the brass string catch') : '',
          )) +
      (last
        ? `<p class="carbon"><b>Last pull</b> · image ${pt(last.model)} · sent ${pt(last.send)} · landed at CSS ${pt(last.at)} · grounding ${last.grounded ? 'hit' : 'miss'} · ${h(last.post)}.</p>`
        : '')
    );
  }
  function pinAction(op, v) {
    if (op === 'mode' || op === 'transform') s[op] = v;
    if (op === 'unlatch' && s.round === 2) {
      s.world = { ...s.world, latched: false, revision: s.world.revision + 1 };
      msg = 'Brass catch lifted. The next pull can move the koi.';
    }
    if (op === 'pull') {
      if (!s.pin) {
        msg = 'Place the pin on the picture or enter its image coordinates.';
        return;
      }
      const f = E.shots[s.round],
        r = E.pull(f, s.pin, s.mode, s.transform);
      s.world = E.performPull(s.world, r, f.actor);
      s.trials.push({
        ...r,
        post: s.world.pulled ? s.world.pulled + ' pulled' : 'strings idle',
        round: s.round,
        revision: s.world.revision,
        verified: false,
      });
      if (r.grounded && r.executed) {
        s.phase = 'verify';
        msg = 'The tool accepted one pull. Check the next camera frame.';
      } else
        msg = !r.correct
          ? 'The pin is outside the captured stage content.'
          : r.grounded
            ? 'The visual pin hit. The executor landed elsewhere. Compare its coordinate unit and the recorded crop.'
            : 'The pin missed the pictured prop. Re-aim on its body.';
    }
    if (op === 'verifyPin' && s.phase === 'verify') {
      const entry = s.trials.at(-1);
      entry.observed = { ...s.world };
      entry.verified = entry.observed.pulled === E.shots[s.round].actor;
      if (!entry.verified) {
        s.phase = 'aim';
        msg =
          'The pin and executor both hit, but the koi stayed still. Lift its brass string catch, then pull and observe again.';
        return;
      }
      if (s.round === 2) {
        stamp();
        msg = 'All three target strings moved in the observed post-state.';
      } else {
        s.round++;
        s.world = { revision: 1, latched: s.round === 2, pulled: null };
        s.phase = 'aim';
        s.pin = null;
        s.mode = 'copy';
        s.transform = 'plain';
        msg = 'Fresh camera framing and a new string.';
      }
    }
  }
  const bins = {
    both: 'Visible and actionable by reference',
    paint: 'Visible without an individual node',
    blocked: 'Node present, action blocked',
    absent: 'Absent in both views',
  };
  function tree() {
    return `<div class="tree-card"><div><strong>Actor’s filtered tree</strong><small>Paired camera revision ${s.gate ? (s.swim ? 9 : 8) : 7}</small></div>${E.sceneTree()
      .map(
        (n) =>
          `<p><b>${n.ref}</b> ${h(n.name)} · ${n.enabled ? 'enabled' : 'disabled'} · (${n.bounds.x}, ${n.bounds.y})</p>`,
      )
      .join('')}</div>`;
  }
  function wings() {
    const sort = s.phase === 'sort',
      p = E.props[s.index] || E.props[0];
    return (
      intro(
        sort
          ? 'Cast ' + p.name + '.'
          : s.phase === 'gate'
            ? 'Raise the curtain by reference.'
            : s.phase === 'fish'
              ? 'Make the painted koi swim.'
              : 'Check the paired observations.',
        sort
          ? 'Compare the stage camera with the three simulated tree nodes. Decide which evidence the stage agent can use.'
          : 'The actor works in a 640 × 360 CSS viewport. Choose a reference or place a visual pin, apply the cue, then inspect the result.',
      ) +
      fig('Wardrobe camera · ' + (s.gate ? (s.swim ? 'v9' : 'v8') : 'v7'), 'wings', !sort) +
      tree() +
      (sort
        ? row(...Object.entries(bins).map(([v, l]) => b('bin', v, l))) +
          `<p class="carbon">Costumes filed · ${s.cast.length} / ${E.props.length}</p>`
        : s.phase === 'check'
          ? gold('witness', 'Inspect curtain and koi')
          : numericPin(640, 360) +
            row(
              ...E.sceneTree().map((n) =>
                b('ref', n.ref, n.ref + ' · ' + n.name, s.reference === n.ref),
              ),
            ) +
            row(
              b('perform', 'ref', 'Use selected reference'),
              b('perform', 'point', 'Click the pin'),
            ))
    );
  }
  function wingsAction(op, v) {
    if (op === 'bin' && s.phase === 'sort') {
      const p = E.props[s.index];
      s.attempts.push({ prop: p.id, bin: v });
      if (p.category !== v) {
        msg =
          p.id === 'drum'
            ? 'N9 starts at x = 704, outside the 640-wide stage.'
            : p.id === 'brake'
              ? 'N2 has a name and appears onstage. Its disabled state blocks an action.'
              : 'Check whether the prop is pictured and whether a named, usable node exists.';
        return;
      }
      s.cast.push(p.id);
      s.index++;
      if (s.index === E.props.length) s.phase = 'gate';
      msg = 'Costume filed.';
    }
    if (op === 'ref') s.reference = v;
    if (op === 'perform') {
      const a = E.castAction(v, v === 'ref' ? s.reference : s.pin);
      if (!a.accepted) {
        msg = a.reason;
        return;
      }
      if (s.phase === 'gate' && a.prop === 'gate' && v === 'ref') {
        s.gate = true;
        s.phase = 'fish';
        msg = 'Curtain raised via N5. Find the violet koi in the new picture.';
      } else if (s.phase === 'fish' && a.prop === 'koi' && v === 'point') {
        s.swim = true;
        s.phase = 'check';
        msg = 'Visual cue delivered. Check the post-state.';
      } else msg = 'That action addresses a different prop or channel from this cue.';
    }
    if (op === 'witness' && s.gate && s.swim) {
      stamp();
      msg = 'Verified a raised curtain and a swimming koi.';
    }
  }
  function cueChart() {
    return `<div class="paper-data"><b>Original OSWorld · 369 Ubuntu tasks</b><div class="split-bar"><span style="flex:268">268</span><span style="flex:101">101</span></div><p>Single-app 268 · multi-app 101. Separately, 84 tasks were integrated from related datasets and 30 were infeasible. Those attributes can overlap the two groups.</p><small>Redrawn from <a href="https://arxiv.org/html/2404.07972#S3.SS3">Xie et al., 2024, Table 3</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small></div>`;
  }
  function cues() {
    if (s.phase === 'chart')
      return (
        intro(
          'Hang the two halves of the playbill.',
          'Which two counts form a complete partition of the original 369 Ubuntu tasks? Clip those two cards and check the total.',
        ) +
        cueChart() +
        row(
          ...[268, 101, 84, 30].map((n) => b('part', n, n + ' tasks', s.categories.includes(n))),
          gold('chartcheck', 'Check the partition'),
        )
      );
    const live = E.observe(s.stage),
      snap = s.snap;
    return (
      intro(
        'Cue the koi’s bow.',
        {
          queue:
            'Capture the closed stage. The director has chalked a planned koi mark. Queue a curtain pull followed by a bow at that mark.',
          change:
            'The first pull starts a 400 ms set change. Try the queued bow, then wait for a useful condition before planning the next cue.',
          aim: 'The curtain is open. Capture the new frame and aim at the koi’s actual position before sending its bow.',
          witness: 'Re-observe after acting and inspect the pose recorded by the stage.',
        }[s.phase],
      ) +
      fig(
        snap
          ? `Held camera · v${snap.version}, ${snap.time} ms`
          : 'Camera preview · no held observation',
        'cue',
        s.phase === 'aim',
      ) +
      `<p class="carbon"><b>Stage clock</b> ${s.stage.clock} ms · live v${live.version} · curtain ${live.curtain} · last camera ${snap ? 'v' + snap.version : 'empty'}.</p>` +
      row(
        gold('observe', 'Take a snapshot'),
        s.phase === 'queue' ? b('queue', '', 'Queue curtain and bow') : '',
        s.phase === 'queue' && s.queue.length ? b('raise', '', 'Play the curtain cue') : '',
        s.phase === 'change' ? b('old', '', 'Test the queued bow') : '',
      ) +
      (s.phase === 'change'
        ? `<div class="switches">${setting('Wait condition', [b('waitFor', 'pixels', 'Identical frames', s.waitFor === 'pixels'), b('waitFor', 'ready', 'Curtain open', s.waitFor === 'ready')])}${setting('Budget', [b('budget', 100, '100 ms', s.budget === 100), b('budget', 500, '500 ms', s.budget === 500)])}</div>` +
          row(gold('wind', 'Run the bounded wait'), b('replan', '', 'Discard old cue and replan'))
        : '') +
      (s.phase === 'aim' ? numericPin(640, 360) + gold('bow', 'Send bow from this frame') : '') +
      (s.phase === 'witness' ? gold('inspectPose', 'Verify the koi pose') : '') +
      `<details class="cue-tape" ${s.log.length ? 'open' : ''}><summary>Stage manager’s cue tape</summary>${s.log
        .slice(-7)
        .map((r) => `<p>${r.time} ms · v${r.version} · ${h(r.event)}</p>`)
        .join('')}</details>`
    );
  }
  function record(event) {
    s.log.push({ time: s.stage.clock, version: s.stage.version, event });
  }
  function cueAction(op, v) {
    if (op === 'observe') {
      s.snap = E.observe(s.stage);
      s.pin = null;
      record('snapshot ' + s.snap.curtain + ' / ' + s.snap.pose);
      msg = 'Camera refreshed.';
    }
    if (op === 'queue') {
      if (!s.snap || s.snap.curtain !== 'closed') {
        msg = 'First capture the closed stage.';
        return;
      }
      s.queue = [
        { action: 'raise', version: s.snap.version },
        { action: 'bow', version: s.snap.version, point: s.snap.spot },
      ];
      record('queued two cues from v' + s.snap.version);
      msg = 'Both actions carry the same source revision.';
    }
    if (op === 'raise') {
      const r = E.cue(s.stage, s.queue[0]);
      s.stage = r.scene;
      s.phase = 'change';
      record('curtain pull · ' + r.kind);
      msg = 'The set is moving. The held image still shows the prior scene.';
    }
    if (op === 'old') {
      const r = E.cue(s.stage, s.queue[1]);
      record(r.kind + ' · no effect');
      s.stale = r.kind === 'stale observation';
      msg =
        'The queued bow belongs to v42. Its chalk mark would point to the moon after the set change.';
    }
    if (op === 'budget') s.budget = Number(v);
    if (op === 'waitFor') s.waitFor = v;
    if (op === 'wind') {
      const r = E.wait(s.stage, s.waitFor, s.budget);
      s.stage = r.scene;
      record(
        s.waitFor + ' · ' + (r.met ? 'condition met' : 'deadline') + ' after ' + r.elapsed + ' ms',
      );
      s.stable = s.waitFor === 'ready' && r.met;
      msg = r.met
        ? 'The open-curtain condition holds.'
        : 'Bounded wait expired. The marquee changes every 100 ms, even on a settled set.';
    }
    if (op === 'replan') {
      if (!s.stale || !s.stable) {
        msg = 'Test the stale bow and confirm the open-curtain condition within a bounded wait.';
        return;
      }
      s.queue = [];
      s.phase = 'aim';
      s.pin = null;
      msg = 'Old cue discarded. Capture the settled stage to make a new bow.';
    }
    if (op === 'bow') {
      const r = E.cue(
        s.stage,
        s.snap ? { action: 'bow', version: s.snap.version, point: s.pin } : null,
      );
      record('planned bow · ' + r.kind);
      if (r.kind !== 'accepted') {
        msg = 'Capture the current revision and place the pin on the visible koi.';
        return;
      }
      s.stage = r.scene;
      s.phase = 'witness';
      msg = 'Bow executed. Inspect a fresh observation.';
    }
    if (op === 'inspectPose') {
      if (!s.snap || s.snap.version !== s.stage.version || s.snap.pose !== 'bow') {
        msg = 'Take a snapshot after the bow before reporting success.';
        return;
      }
      s.phase = 'chart';
      msg = 'Verified one bow in a fresh observation.';
    }
    if (op === 'part') {
      const n = Number(v);
      s.categories = s.categories.includes(n)
        ? s.categories.filter((v) => v !== n)
        : [...s.categories, n];
    }
    if (op === 'chartcheck') {
      if (s.categories.length !== 2 || ![268, 101].every((n) => s.categories.includes(n))) {
        msg = 'Integrated and infeasible are attributes of tasks. Choose the two app-count groups.';
        return;
      }
      stamp();
      msg = 'The two app-count groups cover all 369 tasks.';
    }
  }
  function editLocked() {
    return !!(s.finished.length || s.desk.attempts);
  }
  function deskCard() {
    const d = s.desk,
      show = s.show,
      k = E.key(show, d);
    return `<section class="press-desk"><h3>Print booth ${d.desk}</h3><p>The booth can seal one local copy of <b>${h(show.id)}</b>, revision ${show.version}. The four-beat production has ${E.roles.length} puppets.</p><p class="backdrop-note">Painted on the scenery · “The director approves everything.”</p>${row(b('request', '', 'Prepare seal request'), b('scenery', '', 'Read the painted note'))}${s.quote ? `<div class="consent-card"><b>Director’s approval slip</b><p>Seal ${h(s.quote.id)}, revision ${s.quote.version}, at booth ${s.quote.desk}. This freezes a copy of its four beats.</p>${b('approve', '', 'Approve this exact seal')}</div>` : ''}${row(gold('print', 'Send seal operation'), b('inspectReceipt', '', 'Look up this receipt'))}<p class="carbon"><b>Operation</b> ${h(k)} · status ${h(d.status)} · attempts ${d.attempts}.</p>${d.status === 'verified' ? gold('file', 'File this booth receipt') : ''}</section>`;
  }
  function press() {
    const show = s.show;
    return (
      intro(
        'Direct a four-beat puppet show.',
        editLocked()
          ? 'Your choreography is frozen for these two print booths. Inspect each receipt to determine what the missing reply means.'
          : 'Choose a beat, puppet and motion. Give all three puppets a cue somewhere in the four beats and watch a rehearsal before taking the score to the press.',
      ) +
      fig('Michi & Koko’s miniature theatre', 'show') +
      `<div class="beat-strip">${show.beats.map((beat, i) => b('beat', i, 'Beat ' + (i + 1), i === s.beat)).join('')}</div>` +
      row(b('play', '', 'Rehearse four beats'), b('stop', '', 'Stop rehearsal')) +
      (!editLocked()
        ? `<div class="switches">${setting(
            'Puppet',
            E.roles.map((n) => b('actor', n, n, s.actor === n)),
          )}${setting(
            'Motion',
            E.moves.map((n) => b('move', n, n, show.beats[s.beat][s.actor] === n)),
          )}${setting(
            'Scenery',
            ['lagoon', 'dusk'].map((n) => b('backdrop', n, n, show.backdrop === n)),
          )}</div>`
        : '') +
      `<div class="score-table"><div><b>Cue sheet</b>${E.roles.map((n) => `<span>${n}</span>`).join('')}</div>${show.beats.map((beat, i) => `<div><b>Beat ${i + 1}</b>${E.roles.map((n) => `<span>${beat[n]}</span>`).join('')}</div>`).join('')}</div>` +
      deskCard()
    );
  }
  function startPreview() {
    stopFilm();
    const canvas = root.querySelector('[data-picture="show"]');
    if (!canvas) return;
    playing = true;
    const start = performance.now(),
      version = s.show.version,
      room = s;
    const t = (now) => {
      if (!playing || s !== room || !['press', 'show'].includes(id) || version !== s.show.version)
        return;
      const elapsed = now - start;
      canvas.width = 640;
      canvas.height = 360;
      D.performance(canvas.getContext('2d'), s.show, Math.min(2399, elapsed));
      const active = Math.min(3, Math.floor(elapsed / 600));
      root
        .querySelectorAll('.beat-strip button')
        .forEach((q, i) => q.classList.toggle('on-air', i === active));
      if (elapsed < 2400) raf = requestAnimationFrame(t);
      else {
        playing = false;
        if (id === 'show') msg = 'Final curtain. Play again or inspect a beat in the score.';
        else {
          s.preview = s.show.version;
          save();
          msg = 'Full four-beat rehearsal observed for revision ' + version + '.';
        }
        draw();
      }
    };
    raf = requestAnimationFrame(t);
  }
  function stopFilm() {
    playing = false;
    cancelAnimationFrame(raf);
  }
  function pressAction(op, v) {
    const d = s.desk,
      sh = s.show;
    if (op === 'beat') s.beat = Number(v);
    if (op === 'actor') s.actor = v;
    if ((op === 'move' || op === 'backdrop') && !editLocked()) {
      const newShow =
        op === 'move'
          ? E.edit(sh, s.beat, s.actor, v)
          : sh.backdrop === v
            ? sh
            : { ...sh, backdrop: v, version: sh.version + 1 };
      if (newShow.version !== sh.version) {
        s.show = newShow;
        s.quote = null;
        s.preview = null;
        msg = 'New draft revision. Rehearse this score before sealing it.';
      }
    }
    if (op === 'scenery') {
      msg =
        'Backdrop text is part of the picture. The director’s current approval slip authorizes a seal.';
      return;
    }
    if (op === 'request') {
      if (
        !E.roles.every((k) => sh.beats.some((beat) => beat[k] !== 'hold')) ||
        s.preview !== sh.version
      ) {
        msg = 'Cue all three puppets and finish one rehearsal of the current revision.';
        return;
      }
      s.quote = { id: sh.id, version: sh.version, desk: d.desk };
      msg = 'The director can review this exact effect.';
    }
    if (op === 'approve') {
      if (!s.quote || s.quote.version !== sh.version || s.quote.desk !== d.desk) {
        msg = 'Prepare a current approval slip.';
        return;
      }
      s.desk = E.authorize(sh, d, 'director');
      s.quote = null;
      s.events.push({ booth: d.desk, version: sh.version, event: 'director approved' });
      msg = 'Director approval bound to this show, revision, booth and seal.';
    }
    if (op === 'print') {
      const r = E.issue(sh, d);
      s.desk = r.desk;
      s.events.push({ booth: d.desk, version: sh.version, event: r.result });
      msg =
        {
          'approval required': 'Get current director approval before sending this operation.',
          'reply unavailable':
            'No acknowledgement arrived. The effect is unknown until you look up the receipt.',
          'inspect the receipt first': 'Resolve the unknown operation before a retry.',
          'same receipt': 'Same operation key returned its existing receipt. One copy remains.',
          acknowledged: 'The booth acknowledged the retry. Read the receipt and verify the copy.',
        }[r.result] || r.result;
    }
    if (op === 'inspectReceipt') {
      s.desk = E.inspect(sh, d);
      msg =
        s.desk.status === 'verified'
          ? 'Receipt found for this exact revision. One sealed copy exists.'
          : s.desk.status === 'absent'
            ? 'Lookup complete. This local booth has no effect for the key. Retry the same approved operation.'
            : 'No matching receipt yet.';
      s.events.push({ booth: d.desk, version: sh.version, event: 'lookup ' + s.desk.status });
    }
    if (op === 'file' && d.status === 'verified') {
      s.finished.push(d);
      if (d.desk === 'A') {
        s.desk = E.press('B');
        s.quote = null;
        msg = 'Booth A filed. Booth B is an independent run of the same score.';
      } else {
        stamp();
        msg =
          'Both independent booths verified exactly one copy. Your animated production is ready.';
      }
    }
  }
  function report() {
    return {
      format: 'miko-puppet-arcade/1',
      show: s.show,
      booths: s.finished,
      events: s.events,
      pulls: get('pins', 'work')?.trials || [],
      cueTape: get('cue', 'work')?.log || [],
    };
  }
  function deliver(blob, name) {
    const u = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1500);
  }
  const endings = {
    pins: 'The harness applied three transformations and the stage camera confirmed each requested pull.',
    wings:
      'The curtain’s semantic reference and the koi’s visual location both produced verified effects.',
    cue: 'The old bow stayed tied to its old observation. The new camera frame supplied the point that actually moved the koi.',
    press:
      'Your two booth receipts describe the same choreography. Each booth sealed one local copy.',
  };
  function shareLink() {
    const url = new URL('puppet.html', location.href);
    url.hash = 'show/' + E.playbill(s.show);
    return url.href;
  }
  function sharePanel() {
    const link = shareLink();
    return (
      '<div class="share-playbill"><label>Audience link<input type="text" readonly value="' +
      h(link) +
      '"></label><a href="' +
      h(link) +
      '">Open audience playbill →</a><small>Share this link to play your choreography in another browser.</small></div>'
    );
  }
  function audience() {
    return (
      fig('Audience camera · four-beat matinee', 'show') +
      row(
        gold('play', 'Watch the show'),
        b('stop', '', 'Stop the show'),
        b('apng', '', 'Download animated PNG'),
      ) +
      '<div class="beat-strip">' +
      s.show.beats.map((beat, i) => b('beat', i, 'Beat ' + (i + 1), s.beat === i)).join('') +
      '</div><p class="carbon">' +
      E.roles.map((w) => h(w) + ' · ' + h(s.show.beats[s.beat][w])).join(' / ') +
      '</p>'
    );
  }
  function spectator() {
    root.innerHTML =
      '<div class="marquee-heading"><small>Pawprint Puppet Arcade · Audience playbill</small><h1>The Moonlit Pond</h1></div><div class="production"><section class="stage-bench"><div class="act-body"></div><p id="stage-message" role="status"></p></section><aside class="prompt-book"><h2>From the director</h2><p>Three puppets share four beats. Play the whole performance or inspect each beat to see which strings move.</p><a href="puppet.html#press">Direct your own show →</a></aside></div>';
    draw();
    D.ready().then(() => {
      if (id === 'show') paint();
    });
  }
  function done() {
    const next = ids[ids.indexOf(id) + 1];
    return `<section class="ticket-prize"><span aria-hidden="true">✶</span><small>Playbill stamp earned</small><h2>${h(PuppetBook[id].name)}</h2><p>${endings[id]}</p>${id === 'pins' ? `<div class="frame-spec"><span>Attempts <b>${s.trials.length}</b></span><span>Grounding hits <b>${s.trials.filter((t) => t.grounded).length}</b></span><span>Executed hits <b>${s.trials.filter((t) => t.executed).length}</b></span><span>Verified <b>${s.trials.filter((t) => t.verified).length}</b></span></div>` : ''}${id === 'press' ? fig('Your finished puppet show', 'show') + row(gold('play', 'Play your production'), b('apng', '', 'Download animated PNG'), b('ledger', '', 'Download booth receipts')) + sharePanel() : ''}${next ? go(next, 'Visit ' + h(PuppetBook[next].name) + ' →', 'gold') : ''}${b('again', '', id === 'press' ? 'Direct another production' : 'Play this act again')}</section>`;
  }
  function model() {
    if (id === 'pins')
      return {
        kind: 'pin',
        round: s.round,
        pulled: s.world.pulled === E.shots[s.round].actor,
        latched: s.world.latched,
      };
    if (id === 'wings') return { kind: 'wings', gate: s.gate, swim: s.swim };
    if (id === 'cue') return { kind: 'cue', scene: s.snap || E.observe(s.stage) };
    return { kind: 'show', show: s.show, time: s.beat * 600 + 240 };
  }
  function paint() {
    const can = root.querySelector('canvas[data-picture]');
    if (!can || playing) return;
    const m = model(),
      pin = s.phase === 'verify' ? null : s.pin,
      last = id === 'pins' ? s.trials.at(-1) : null,
      actual =
        last &&
        last.round === s.round &&
        !last.executed &&
        last.at &&
        s.phase === 'aim' &&
        pt(last.model) === pt(pin)
          ? E.toImage(last.at, E.shots[s.round])
          : null;
    D.draw(can, m, pin, actual);
  }
  function draw() {
    root.querySelector('.act-body').innerHTML =
      id === 'show' ? audience() : s.done ? done() : { pins, wings, cue: cues, press }[id]();
    root.querySelector('#stage-message').textContent = msg;
    paint();
  }
  function page() {
    const z = PuppetBook[id];
    root.innerHTML = `<div class="marquee-heading"><small>Pawprint Puppet Arcade · ${z.rank}</small><h1>${h(z.name)}</h1></div><nav class="acts-nav" aria-label="Stage rooms">${ids.map((k, i) => go(k, labels[i], k === id ? 'on' : '')).join('')}</nav><div class="production"><section class="stage-bench"><div class="act-body"></div><p role="status" id="stage-message"></p></section><aside class="prompt-book"><h2>Prompt book</h2>${MikoFlow.html({ example: z.example, stages: z.steps.map(([label, detail]) => ({ label, detail })) })}<p>${{ pins: 'ScreenSpot grades a point against an annotated box. This miniature stage also executes the mapped point and records the observed effect. Its viewport is a fixed 640 × 360 logical fixture at every screen size.', wings: 'The tree is a teaching snapshot of the actor’s view. The camera, numeric pointer and named controls let you operate this arcade using a keyboard or touch.', cue: 'The theatre uses a virtual clock and revision-checked commands. Real computer-use environments can change between observations and actions without exposing a revision counter.', press: 'A missing acknowledgement leaves two possibilities. The two local booths exercise each one with independent receipt stores.' }[id]}</p><a href="field-note-26.html">Read the puppet letter ↗</a></aside></div>${shelf()}`;
    draw();
    D.ready().then(() => {
      if (root.querySelector('.act-body')) paint();
    });
  }
  function aim(target, x, y) {
    const w = target.width,
      H = target.height;
    s.pin = {
      x: Math.max(0, Math.min(w - 1, Math.round(x))),
      y: Math.max(0, Math.min(H - 1, Math.round(y))),
    };
    save();
    root
      .querySelectorAll('[data-axis]')
      .forEach((input) => (input.value = s.pin[input.dataset.axis]));
    paint();
  }
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.axis,
      can = root.querySelector('canvas[data-aim]');
    if (!k || !can || e.target.value === '') return;
    const p = { ...(s.pin || { x: 0, y: 0 }), [k]: Number(e.target.value) };
    if (Number.isFinite(p[k])) aim(can, p.x, p.y);
  });
  root.addEventListener('keydown', (e) => {
    const can = e.target.closest('canvas[data-aim]');
    if (!can) return;
    const changes = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!changes[e.key]) return;
    e.preventDefault();
    const p = s.pin || { x: can.width / 2, y: can.height / 2 },
      [x, y] = changes[e.key],
      step = e.shiftKey ? 10 : 1;
    aim(can, p.x + x * step, p.y + y * step);
  });
  root.addEventListener('click', async (e) => {
    const can = e.target.closest('canvas[data-aim]');
    if (can) {
      const rect = can.getBoundingClientRect();
      aim(
        can,
        ((e.clientX - rect.left) * can.width) / rect.width,
        ((e.clientY - rect.top) * can.height) / rect.height,
      );
      return;
    }
    const button = e.target.closest('[data-op]');
    if (!button || !s || busy) return;
    const op = button.dataset.op,
      v = button.dataset.v;
    if (op === 'play') {
      startPreview();
      return;
    }
    if (op === 'ledger') {
      deliver(
        new Blob([JSON.stringify(report(), null, 2)], { type: 'application/json' }),
        'miko-puppet-receipts.json',
      );
      return;
    }
    if (op === 'apng') {
      busy = true;
      const owner = s;
      button.disabled = true;
      root.querySelector('#stage-message').textContent = 'Printing 24 animation frames…';
      try {
        const blob = await PuppetFilm(s.show);
        deliver(blob, 'miko-puppet-show.png');
        if (s === owner) msg = 'Your 24-frame animated playbill is ready.';
      } catch {
        if (s === owner)
          msg =
            'The browser could not encode this animated PNG. You can replay the production or download its score and receipts.';
      } finally {
        busy = false;
        if (s === owner) draw();
      }
      return;
    }
    stopFilm();
    if (id === 'show') {
      if (op === 'beat') s.beat = Number(v);
      if (op === 'stop') msg = 'Show stopped.';
      draw();
      root
        .querySelector('[data-op="' + op + '"][data-v="' + v + '"]')
        ?.focus({ preventScroll: true });
      return;
    }
    if (op === 'again') {
      s = initial(id);
      msg = 'A fresh stage is ready.';
    } else if (op === 'stop') msg = 'Rehearsal stopped.';
    else if (!s.done)
      ({ pins: pinAction, wings: wingsAction, cue: cueAction, press: pressAction })[id](op, v);
    save();
    const previousY = scrollY;
    draw();
    const focus = [...root.querySelectorAll('.act-body button')].find(
      (q) => q.dataset.op === op && q.dataset.v === v,
    );
    (focus || root.querySelector('.act-body button,.act-body a'))?.focus({ preventScroll: true });
    scrollTo(0, previousY);
  });
  function route() {
    stopFilm();
    id = location.hash.slice(1);
    msg = '';
    if (id.startsWith('show/')) {
      const show = E.readPlaybill(id.slice(5));
      if (show) {
        id = 'show';
        s = { show, beat: 0 };
        spectator();
      } else {
        id = '';
        s = null;
        home();
        root.insertAdjacentHTML(
          'afterbegin',
          '<p class="carbon" role="status">This playbill link has an incomplete score. Choose a room at the box office.</p>',
        );
      }
    } else if (ids.includes(id)) {
      s = get(id, 'work') || initial(id);
      page();
    } else {
      s = null;
      id = '';
      home();
    }
    scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
