const FlightLessons = (function () {
  const E = FlightEngine;
  const initial = {
    roost: { take: 0, moves: [], recorded: [], exam: null },
    radio: { pilot: 'student', leg: 0, beat: 0, columns: ['pilot', 'pilot'], tuned: null },
    gusts: { leg: 0, moves: [], scores: [] },
    glow: { temp: 1, round: 0, iterations: 0, loss: 'hard' },
    ribbons: { pattern: '', phase: 0, keep: ['LS'], prefix: '' },
    hangar: { phase: 0, slot: 0, mask: [], fresh: false },
  };
  const btn = (a, label, v = '', extra = '') =>
      `<button type="button" data-a="${a}" data-v="${v}" ${extra}>${label}</button>`,
    group = (items) => `<div class="ff-controls">${items.join('')}</div>`,
    pressed = (val) => `aria-pressed="${!!val}"`,
    lane = (x) => (x < -1 || x > 1 ? 'hedge' : ['left', 'center', 'right'][x + 1]),
    percent = (x) => (x * 100).toFixed(1) + '%',
    fixed = (x) => x.toFixed(4),
    letters = (xs) => xs.map(E.label).join(' · ');
  function cockpit() {
    return '<div class="flight-window" role="img" aria-label="Three-dimensional firefly course over a willow pond"></div>';
  }
  function controls() {
    return group(
      E.names.map((name, i) =>
        btn(
          'steer',
          `${['↶', '↑', '↷'][i]} ${name}`,
          i - 1,
          `aria-label="Steer ${name.toLowerCase()}"`,
        ),
      ),
    );
  }
  function instruments(f, n) {
    const last = f.rows.at(-1);
    return `<div class="ff-instruments"><span>Wingbeats <b>${f.rows.length} / ${n}</b></span><span>Current lane <b>${lane(f.x)}</b></span><span>Last gust <b>${last ? E.names[last.gust + 1] : 'unseen'}</b></span></div>`;
  }
  function mapPolicy(policy) {
    return `<div class="policy-strip">${E.directions.map((x, i) => `<span>${lane(x)} lane <b>${E.names[policy[i] + 1]}</b></span>`).join('')}</div>`;
  }
  function courseSet(rs, pol) {
    const e = E.evaluate(rs, pol);
    return `<div class="result-tapes">${e.flights.map((f, i) => `<span>${f.success ? '✓' : '×'} Flight ${i + 1} · ${letters(f.rows.map((r) => r.action))} · ${lane(f.x)}</span>`).join('')}</div>`;
  }
  function board(id, s) {
    let gusts,
      f,
      ghost = null,
      key = id;
    if (id === 'roost') {
      gusts = E.calm[0];
      f = E.simulate(gusts, E.defaultPolicy, s.moves, s.moves.length);
      key += s.take;
    }
    if (id === 'radio') {
      gusts = E.collect[s.leg];
      f = E.simulate(
        gusts,
        s.pilot === 'student' ? E.defaultPolicy : E.trainedPolicy,
        null,
        s.beat,
      );
      key += s.leg + s.pilot;
    }
    if (id === 'gusts') {
      gusts = E.test[[0, 3][s.leg]];
      f = E.simulate(gusts, E.defaultPolicy, s.moves, s.moves.length);
      ghost = E.simulate(gusts, E.aggregate(['teacher', 'teacher']).policy, null, f.rows.length);
      key += s.leg;
    }
    return f ? { f, ghost, n: gusts.length, key } : null;
  }
  function roost(s) {
    const { f } = board('roost', s);
    return `${cockpit()}${instruments(f, 4)}${s.take < 2 ? `<p><b>Demonstration ${s.take + 1} / 2.</b> Michi calls “straight” in the center lane. Fly four calm beats to record this take.</p>${f.finished && !f.success ? btn('redo', 'Restart this take') : controls()}` : `<p><b>Eight demonstration pairs collected.</b> Fit the student table, freeze it and open the four windy exam orders.</p>${s.exam ? mapPolicy(s.exam.policy) + courseSet(E.test, s.exam.policy) : btn('fit', 'Train and reveal exam')} `}
 ${s.exam ? '<p>Calm label accuracy 8/8 · calm landings 2/2 · windy landings 0/4. Neither side lane appeared in the training set.</p>' : ''}`;
  }
  function radio(s) {
    const { f } = board('radio', s),
      teacher = s.pilot === 'teacher';
    const rows = f.rows;
    return `${cockpit()}${instruments(f, 4)}<p><b>${s.leg ? 'Left' : 'Right'} gust tape.</b> ${teacher ? 'Michi is flying this comparison. The gold bug executes the teacher’s recovery.' : 'Pip holds the controls. The radio records Michi’s label for Pip’s observed lane.'}</p>${group([btn('beat', 'Advance one beat', 1, s.beat === 4 ? 'disabled' : ''), btn('beat', 'Fly the rest of this tape', 4, s.beat === 4 ? 'disabled' : '')])}<div class="ff-roll">${rows.map((r) => `<span>${r.t + 1} · ${lane(r.x)} lane · executed <b>${E.label(r.action)}</b> · radio <b>${E.label(r.teacher)}</b></span>`).join('')}</div>${f.finished ? `<p class="roll-summary">This ${teacher ? 'teacher' : 'learner'}-controlled tape · ${f.success ? 'center landing' : 'missed center'} · side-lane visits ${f.rows.filter((r) => r.x !== 0).length}/4 · radio labels 4.</p>` : ''}${s.beat === 4 && s.leg === 0 ? btn('otherTape', 'Open the other gust tape') : ''}${s.beat === 4 && s.leg === 1 && !teacher ? `<h3>Assemble the training set</h3><p>Start with eight calm examples. Pick the action target for each of the two four-beat collection tapes.</p>${['Right gust', 'Left gust'].map((name, i) => `<div class="tape-choice"><b>${name}</b>${group(['pilot', 'teacher'].map((col) => btn('column', col === 'pilot' ? 'Executed action' : 'Michi’s radio label', i + '-' + col, pressed(s.columns[i] === col))))}</div>`).join('')}${btn('refit', 'Retrain the apprentice')}` : ''}${s.tuned ? `<p>Saved learner dataset · ${s.tuned.examples} training pairs · collection landings 0/2 · apprentice steps 8 · expert labels 8.</p>${mapPolicy(s.tuned.policy)}<p>Windy exam landings <b>${E.evaluate(E.test, s.tuned.policy).landed}/4</b>.</p>` : ''}${s.done ? group([btn('compare', 'Fly a teacher-controlled comparison'), btn('pilotTape', 'Watch learner control again')]) : ''}`;
  }
  function gusts(s) {
    const { f } = board('gusts', s);
    return `${cockpit()}${instruments(f, 4)}<p><b>${s.leg ? 'Willow' : 'Lilac'} flight.</b> Gold is your firefly. Blue follows the learned three-lane table. At each gate, aim back toward center. The next gust stays hidden until after you act.</p>${!f.finished ? controls() : ''}${f.finished && !f.success ? btn('redo', 'Try this course again') : ''}${f.success && !s.done ? btn('land', s.leg ? 'Open four fresh weather reports' : 'Take the second solo flight') : ''}${s.done ? `<h3>Fresh weather reports</h3>${courseSet(E.fresh, E.trainedPolicy)}<p>Three exact landings in four flights. Flight 3 has a gust on the final beat. The trained table chose the expert’s action each time and had zero hedge hits.</p>` : ''}`;
  }
  function bars(ps) {
    return `<div class="glow-bars">${ps.map((p, i) => `<div><b>${E.names[i]}</b><i><em style="width:${p * 100}%"></em></i><span>${percent(p)}</span></div>`).join('')}</div>`;
  }
  function glow(s) {
    const teacher = E.softmax([2, 1, 0], s.temp),
      soft = E.softmax([2, 1, 0], 2);
    if (s.round < 3)
      return `<div class="glow-poster"><span aria-hidden="true">✧</span><b>Michi’s lantern</b><small>Teacher logits · [2, 1, 0]</small></div>${bars(teacher)}${group([1, 2].map((t) => btn('warm', 'Temperature ' + t, t, pressed(s.temp === t) + (s.round ? ' disabled' : ''))))}${s.round === 0 ? `<p>Warm the logits until the teacher puts more than 18% of its light on right. Then capture the target for training.</p>${btn('capture', 'Capture the soft target')}` : `<p>${s.round === 1 ? 'A single hard label says left. Choose the lamp with lower hard-label loss.' : 'Use the full teacher distribution at T=2. Choose the lamp with lower soft-target cross-entropy.'}</p>${E.models.map((m, i) => `<div class="lamp-option"><b>Student ${i ? 'B' : 'A'}</b><span>[${m.join(', ')}] · loss ${fixed(E.ce(s.round === 1 ? E.hard : soft, m))}</span>${btn('lamp', 'Choose ' + (i ? 'B' : 'A'), i)}</div>`).join('')}`}`;
    const t = s.loss === 'soft' ? soft : E.hard,
      student = E.trainGlow(t, s.iterations),
      distance = student.q.reduce((v, q, i) => v + Math.abs(q - soft[i]), 0);
    return `<h3>Train a student lamp</h3><p>Start from equal logits. Compare learning only “left” with learning Michi’s full distribution. Bring the sum of the three absolute probability errors below 0.04.</p>${group(['hard', 'soft'].map((k) => btn('objective', k === 'hard' ? 'Hard left label' : 'Full soft target', k, pressed(k === s.loss))))}${bars(student.q)}<div class="ff-instruments"><span>Updates <b>${s.iterations}</b></span><span>Training loss <b>${fixed(student.curve.at(-1))}</b></span><span>Distribution error <b>${fixed(distance)}</b></span></div>${group([btn('train', 'Train eight steps'), btn('sealLamp', 'Compare with the teacher')])}`;
  }
  function ribbons(s) {
    const p = E.weave(s.keep, s.prefix);
    return `<div class="spools">${E.leaves.map((l) => `<span><b>${l.path}</b>${l.mass} brass beads</span>`).join('')}</div>${s.phase === 0 ? `<p>Weave the single most likely complete ribbon one action at a time.</p><p class="ribbon-made">${s.pattern || 'Empty loom'}</p>${group(E.letters.map((k) => btn('stitch', 'Stitch ' + k, k)))}${group([btn('unpick', 'Unpick last stitch'), btn('hang', 'Hang the top ribbon')])}` : `<p>${s.phase === 1 ? 'Keep the two heaviest ribbons. Inspect the L prefix and preserve the teacher’s ordering of the next moves.' : 'Keep all three ribbons and inspect the S prefix. Recover the less frequent first move as well.'}</p>${group(E.leaves.map((l) => btn('keep', l.path, l.path, pressed(s.keep.includes(l.path)))))}${group(['', 'L', 'S'].map((k) => btn('prefix', k ? 'After ' + k : 'First move', k, pressed(s.prefix === k))))}${bars(p.probs)}<p>Retained teacher mass ${p.coverage}/100 · selected prefix mass ${p.mass}/100. ${p.mass === 0 ? 'This prefix has no observations.' : ''}</p>${btn('sealWeave', 'Seal this pattern')}`}`;
  }
  function dockSwap(s) {
    return `<section class="dock-swap"><h3>The dock signs move</h3><p>The blue key now belongs at the west dock. Compare a pilot that copies the old destination with a pilot that reads the new observation.</p>${group(['memorize', 'lookup'].map((c) => btn('reroute', c === 'memorize' ? 'Copy the old flight' : 'Read the dock locator', c)))}${s.transfer ? `<div class="ff-roll">${s.transfer.records.map((r) => `<span><b>${r.call}</b> · ${JSON.stringify(r.args)} · observed ${JSON.stringify(r.observation)}</span>`).join('')}</div><p>Delivery ${s.transfer.world.delivered ? 'confirmed' : 'still open'} · final position ${s.transfer.world.position}.</p>` : ''}</section>`;
  }
  function hangar(s) {
    const keys =
      s.phase === 0 ? E.traces.gap.slice() : s.fresh ? E.replayCorrection() : E.traces.messy;
    if (s.phase === 0 && s.slot) keys.splice(s.slot, 0, 'east');
    const r = E.inspect(keys, s.mask);
    return `<div class="tool-cards">${keys.map((k, i) => `<div class="role-${E.events[k].role}"><small>${i + 1} · ${E.events[k].role}</small><span>${E.events[k].text}</span>${s.phase === 1 && E.events[k].role === 'agent' ? btn('mask', s.mask.includes(k) ? 'Context only' : 'Action target', k, pressed(!s.mask.includes(k))) : ''}</div>`).join('')}</div>${
      s.phase === 0
        ? `<p>The detached locator slip says “east.” Insert it in the tape so the pilot sees it before choosing a dock.</p>${group(
            [
              [1, 'Before scan'],
              [2, 'After scan'],
              [3, 'After flight'],
            ].map(([i, k]) => btn('insert', k, i, pressed(s.slot === i))),
          )}${btn('audit', 'Replay the evidence')}`
        : s.phase === 1
          ? `<p>The final delivery succeeded. Keep the failed attempt visible to the recovery action, but remove its positive action target.</p><p>Supervised targets · ${r.targets.join(', ')}</p>${btn('audit', 'Inspect the loss mask')}`
          : `<p>Make a clean corrected take. Run the environment again to generate observations for the revised actions.</p>${btn('execute', 'Fly the corrected take', '', s.done ? 'disabled' : '')}${s.done ? '<p>Clean tape · scan, fly and finish are supervised. All tool observations remain input context.</p>' + dockSwap(s) : ''}`
    }`;
  }
  const views = { roost, radio, gusts, glow, ribbons, hangar };
  function apply(id, s, a, v) {
    const n = Number(v);
    let message = '',
      won = false;
    if (a === 'steer') {
      const g = id === 'roost' ? E.calm[0] : E.test[[0, 3][s.leg]];
      const f = E.simulate(g, E.defaultPolicy, s.moves, s.moves.length);
      if (f.finished) return { message: 'This flight has landed.' };
      s.moves.push(n);
      const run = E.simulate(g, E.defaultPolicy, s.moves, s.moves.length);
      message = `Beat ${s.moves.length}: steered ${E.names[n + 1]}, gust ${E.names[g[s.moves.length - 1] + 1]}, reached ${lane(run.x)}.`;
      if (id === 'roost' && run.finished) {
        if (run.success && s.moves.every((a) => a === 0)) {
          s.recorded.push(...run.rows.map((r) => ({ x: r.x, target: r.action })));
          s.take++;
          s.moves = [];
          message = 'Michi signed the calm tape.';
        } else {
          s.moves = [];
          message =
            'Michi needs her calm demonstration on this reel. Start the take again and follow her straight cue.';
        }
      }
    }
    if (a === 'redo') {
      s.moves = [];
      message = 'Pip returned to the start gate.';
    }
    if (a === 'fit') {
      s.exam = E.fit(s.recorded);
      won = true;
      message = 'The policy was frozen before the exam winds were revealed.';
    }
    if (a === 'beat') s.beat = Math.min(4, s.beat + n);
    if (a === 'otherTape') {
      s.leg = 1;
      s.beat = 0;
    }
    if (a === 'column') {
      const [t, c] = v.split('-');
      s.columns[Number(t)] = c;
      s.tuned = null;
    }
    if (a === 'refit') {
      s.tuned = E.aggregate(s.columns);
      const pass = E.evaluate(E.test, s.tuned.policy).landed;
      won = pass === 4;
      message = won
        ? 'Pip learned both recovery moves from the radio labels.'
        : `The new policy landed ${pass} of four. Compare the target column with Michi’s label on the drifting tape.`;
    }
    if (a === 'compare' || a === 'pilotTape') {
      s.pilot = a === 'compare' ? 'teacher' : 'student';
      s.leg = 0;
      s.beat = 0;
      message =
        a === 'compare'
          ? 'Michi now holds the controls. This comparison leaves your learned table intact.'
          : 'Pip holds the controls again.';
    }
    if (a === 'land') {
      s.scores.push(s.moves.slice());
      if (s.leg === 0) {
        s.leg = 1;
        s.moves = [];
        message = 'First solo flight landed.';
      } else {
        won = true;
        message = 'Both solo flights landed. Inspect the last-step gust in the fresh report.';
      }
    }
    if (a === 'warm' && s.round === 0) s.temp = n;
    if (a === 'capture') {
      if (s.temp !== 2) message = 'At T=1, right has about 9%. Try the warmer setting.';
      else {
        s.round = 1;
        message = 'Captured the T=2 distribution.';
      }
    }
    if (a === 'lamp') {
      const correct = s.round === 1 ? 0 : 1;
      if (n !== correct) message = 'Compare the two losses under the stated target.';
      else {
        s.round++;
        message = 'Lamp recorded. The next desk has a different training target.';
      }
    }
    if (a === 'objective') {
      s.loss = v;
      s.iterations = 0;
    }
    if (a === 'train') s.iterations = Math.min(128, s.iterations + 8);
    if (a === 'sealLamp') {
      const soft = E.softmax([2, 1, 0], 2),
        q = E.trainGlow(s.loss === 'soft' ? soft : E.hard, s.iterations).q;
      const error = q.reduce((t, v, i) => t + Math.abs(v - soft[i]), 0);
      won = error < 0.04;
      message = won
        ? 'The student lamp reproduces the teacher’s alternatives.'
        : 'Compare your training target with the teacher, then give the pupil more updates.';
    }
    if (a === 'stitch' && s.pattern.length < 2) s.pattern += v;
    if (a === 'unpick') s.pattern = s.pattern.slice(0, -1);
    if (a === 'hang') {
      if (s.pattern === 'LS') {
        s.phase = 1;
        message = 'Top-one ribbon saved. Its first move is always L.';
      } else message = 'Use the two letters on the complete ribbon with the most brass beads.';
    }
    if (a === 'keep') s.keep = s.keep.includes(v) ? s.keep.filter((k) => k !== v) : [...s.keep, v];
    if (a === 'prefix') s.prefix = v;
    if (a === 'sealWeave') {
      const p = E.weave(s.keep, s.prefix);
      if (s.phase === 1 && p.coverage === 85 && s.prefix === 'L') {
        s.phase = 2;
        message = 'After L, the two next moves have masses 55 and 30 out of 85.';
      } else if (s.phase === 2 && p.coverage === 100 && s.prefix === 'S') {
        won = true;
        message = 'The rare S prefix has one observed continuation, L.';
      } else message = 'Inspect the requested prefix and the mass of your retained ribbon set.';
    }
    if (a === 'insert') s.slot = n;
    if (a === 'mask') s.mask = s.mask.includes(v) ? s.mask.filter((k) => k !== v) : [...s.mask, v];
    if (a === 'audit' && s.phase === 0) {
      const ks = E.traces.gap.slice();
      if (s.slot) ks.splice(s.slot, 0, 'east');
      const r = E.inspect(ks);
      if (r.trainable) {
        s.phase = 1;
        message = 'Locator evidence restored. Inspect a second, longer successful tape.';
      } else message = r.issues[0] || 'Restore the missing observation.';
    } else if (a === 'audit' && s.phase === 1) {
      const r = E.inspect(E.traces.messy, s.mask);
      if (r.trainable && r.targets.join(',') === 'scan,fly,finish') {
        s.phase = 2;
        message = 'Masked only the wrong turn. The recovery still sees its context.';
      } else
        message = 'Keep scan, east flight and finish as targets. Mask the mistaken west flight.';
    }
    if (a === 'reroute') {
      s.transfer = E.delivery('west', v);
      message = s.transfer.world.delivered
        ? 'The new locator reply led to a verified west-dock delivery.'
        : 'The old east action no longer reaches the key’s dock.';
    }
    if (a === 'execute') {
      s.fresh = true;
      s.mask = [];
      won = E.inspect(E.replayCorrection()).trainable;
      message = 'The environment emitted a fresh locator reply and arrival receipt.';
    }
    return { message, won };
  }
  return {
    initial,
    btn,
    group,
    pressed,
    cockpit,
    controls,
    instruments,
    lane,
    board,
    views,
    apply,
  };
})();
