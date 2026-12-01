/* Event-driven classroom model. All scheduling occurs on an integer 1/80 ms clock. */
const PortEngine = (() => {
  const ticks = 80,
    periods = [16, 12, 10, 8, 6],
    winds = [1, 2, 4],
    layouts = ['local', 'split'];
  const patterns = {
    festival: [
      ['A', 0, 8, 5],
      ['B', 1, 8, 5],
      ['C', 4, 16, 1],
    ],
    quiet: [['L', 0, 16, 2]],
    queue: [
      ['X', 0, 128, 2],
      ['Y', 1, 4, 2],
    ],
  };
  const labels = {
    festival: 'Festival convoy',
    quiet: 'One quiet passenger',
    queue: 'The crowded cable',
  };
  function kv(tokens, layers = 4, heads = 2, dim = 4, element = 2) {
    return 2 * layers * tokens * heads * dim * element;
  }
  function arrivals(pattern = 'festival', period = 10, batches = 1) {
    if (
      !Object.hasOwn(patterns, pattern) ||
      !Number.isInteger(batches) ||
      batches < 1 ||
      batches > 100 ||
      !Number.isFinite(period) ||
      period <= 0
    )
      throw Error('Invalid manifest');
    const jobs = [];
    for (let round = 0; round < batches; round++)
      for (const [letter, gap, prompt, output] of patterns[pattern]) {
        const id = batches === 1 ? letter : letter + String(round + 1).padStart(2, '0');
        jobs.push({
          id,
          round,
          arrival: Math.round((round * period + (gap * period) / 10) * ticks),
          prompt,
          output,
        });
      }
    return jobs.sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
  }
  function simulate({
    pattern = 'festival',
    layout = 'split',
    bandwidth = 2,
    chunk = 8,
    protect = false,
    period = 10,
    batches = 1,
  } = {}) {
    if (!layouts.includes(layout) || !winds.includes(bandwidth) || ![4, 8, 16].includes(chunk))
      throw Error('Invalid port layout');
    const rows = arrivals(pattern, period, batches).map((j) => ({
      ...j,
      left: j.prompt,
      tokens: [],
      phase: 'future',
      lane: null,
      transfer: null,
      history: [],
    }));
    const tracks = layout === 'split' ? ['P', 'D', 'Link'] : ['G0', 'G1'],
      busy = Object.fromEntries(tracks.map((k) => [k, null])),
      segments = [];
    let now = 0,
      cursor = 0,
      complete = 0;
    function schedule(resource, duration, kind, group, finish) {
      const end = now + duration;
      segments.push({
        resource,
        start: now / ticks,
        end: end / ticks,
        kind,
        ids: group.map((j) => j.id),
      });
      busy[resource] = { end, finish };
    }
    function emit(j, resource, start) {
      j.tokens.push(now / ticks);
      j.history.push({ number: j.tokens.length, at: now / ticks, start: start / ticks, resource });
      if (j.tokens.length === j.output) {
        j.phase = 'done';
        complete++;
      } else j.phase = 'ready';
    }
    function decoding(resource, group) {
      const start = now;
      group.forEach((j) => (j.phase = 'running'));
      schedule(resource, ticks, 'decode', group, () =>
        group.forEach((j) => emit(j, resource, start)),
      );
    }
    function split() {
      const pre = rows.find((j) => j.phase === 'prefill');
      if (!busy.P && pre) {
        pre.phase = 'running';
        const start = now;
        schedule('P', (pre.prompt * ticks) / 4, 'prefill', [pre], () => {
          pre.left = 0;
          emit(pre, 'P', start);
          if (pre.phase !== 'done') {
            pre.phase = 'link waiting';
            pre.transfer = { bytes: kv(pre.prompt), enqueue: now / ticks, start: null, end: null };
          }
        });
      }
      if (!busy.Link) {
        const next = rows
          .filter((j) => j.phase === 'link waiting')
          .sort((a, b) => a.transfer.enqueue - b.transfer.enqueue || a.id.localeCompare(b.id))[0];
        if (next) {
          const f = next.transfer;
          f.start = now / ticks;
          next.phase = 'on link';
          schedule('Link', (f.bytes / (bandwidth * 1024)) * ticks, 'handoff', [next], () => {
            f.end = now / ticks;
            next.phase = 'ready';
          });
        }
      }
      if (!busy.D) {
        const group = rows.filter((j) => j.phase === 'ready');
        if (group.length) decoding('D', group);
      }
    }
    function local(lane) {
      const resource = 'G' + lane;
      if (busy[resource]) return;
      const owned = rows.filter((j) => j.lane === lane),
        decode = owned.filter((j) => j.phase === 'ready'),
        pre = owned.find((j) => j.phase === 'prefill');
      if (!pre || (protect && decode.length)) {
        if (decode.length) decoding(resource, decode);
        return;
      }
      const count = Math.min(pre.left, chunk),
        start = now;
      pre.phase = 'running';
      decode.forEach((j) => (j.phase = 'running'));
      schedule(
        resource,
        Math.max((count * ticks) / 4, decode.length ? ticks : 0),
        decode.length ? 'mixed' : 'prefill',
        [pre, ...decode],
        () => {
          for (const j of decode) emit(j, resource, start);
          pre.left -= count;
          if (pre.left === 0) emit(pre, resource, start);
          else pre.phase = 'prefill';
        },
      );
    }
    while (complete < rows.length) {
      for (const t of tracks) {
        if (busy[t]?.end === now) {
          const task = busy[t];
          busy[t] = null;
          task.finish();
        }
      }
      while (cursor < rows.length && rows[cursor].arrival === now) {
        const j = rows[cursor++];
        j.phase = 'prefill';
        if (layout === 'local') {
          const load = [0, 0];
          for (const x of rows) if (x.lane !== null && x.phase !== 'done') load[x.lane]++;
          j.lane = load[0] <= load[1] ? 0 : 1;
        }
      }
      if (layout === 'split') split();
      else {
        local(0);
        local(1);
      }
      if (complete === rows.length) break;
      const future = [
        cursor < rows.length ? rows[cursor].arrival : Infinity,
        ...Object.values(busy).map((t) => t?.end ?? Infinity),
      ];
      const time = Math.min(...future);
      if (!Number.isFinite(time) || time <= now) throw Error('Schedule cannot advance');
      now = time;
    }
    const results = rows.map((j) => {
      const itls = j.tokens.slice(1).map((t, i) => t - j.tokens[i]);
      return {
        id: j.id,
        round: j.round,
        prompt: j.prompt,
        output: j.output,
        arrival: j.arrival / ticks,
        tokens: j.tokens,
        history: j.history,
        transfer: j.transfer,
        ttft: j.tokens[0] - j.arrival / ticks,
        itls,
        tpot: itls.length ? itls.reduce((a, b) => a + b, 0) / itls.length : null,
      };
    });
    return {
      pattern,
      layout,
      bandwidth,
      chunk,
      protect,
      period,
      batches,
      tracks,
      segments,
      results,
      end: now / ticks,
    };
  }
  function passes(j, ttft = 5, tpot = 1.25) {
    return j.ttft <= ttft && (j.tpot === null || j.tpot <= tpot);
  }
  function qualified(run) {
    return run.results.filter((j) => passes(j)).length;
  }
  function delay(j) {
    if (!j.transfer || j.output < 2) throw Error('No post-first handoff');
    const f = j.transfer,
      d = j.history[1];
    return {
      queue: f.start - f.enqueue,
      payload: f.end - f.start,
      decodeWait: d.start - f.end,
      decodeStep: d.at - d.start,
      total: j.itls[0],
    };
  }
  function sweep({
    layout = 'split',
    target = 0.9,
    bandwidth = 2,
    chunk = 8,
    protect = false,
    ttft = 5,
    tpot = 1.25,
  } = {}) {
    const points = periods.map((period) => {
      const run = simulate({ layout, period, bandwidth, chunk, protect, batches: 16 });
      const measured = run.results.filter((j) => j.round >= 4),
        pass = measured.filter((j) => passes(j, ttft, tpot)).length,
        attain = pass / measured.length;
      return {
        period,
        offered: 3000 / period,
        attempts: measured.length,
        pass,
        attain,
        qualifiedRate: (3000 / period) * attain,
        accepted: attain >= target,
      };
    });
    const best = points.filter((p) => p.accepted).at(-1);
    return { points, best: best?.offered || 0, perGPU: (best?.offered || 0) / 2 };
  }
  const names = Object.keys(patterns),
    defaultFlag = [0, 1, 1, 0];
  function validFlag(c) {
    return (
      Array.isArray(c) &&
      c.length === 4 &&
      c.every((n, i) => Number.isInteger(n) && n >= 0 && n < [3, 3, 3, 2][i])
    );
  }
  function flag(c) {
    if (!validFlag(c)) throw Error('Invalid weather flag');
    return 'b1-' + c.join('');
  }
  function decodeFlag(s) {
    if (!/^b1-\d{4}$/.test(s)) return null;
    const c = Array.from(s.slice(3), Number);
    return validFlag(c) ? c : null;
  }
  function rallyShift(c, leg) {
    if (!validFlag(c) || ![0, 1, 2].includes(leg)) throw Error('Invalid rally leg');
    const pattern = names[(c[0] + leg) % 3],
      bandwidth = winds[c[1]],
      chunk = [4, 8, 16][c[2]],
      protect = Boolean(c[3]);
    const runs = layouts.map((layout) => simulate({ layout, pattern, bandwidth, chunk, protect }));
    return { pattern, bandwidth, chunk, protect, runs, scores: runs.map(qualified) };
  }
  // Three buoy beacons on a real trace. Physical lanes correspond to the active resource signs.
  function buoys(run) {
    const first = run.results[0],
      last = run.results.findLast((j) => j.output > 1);
    const firstMark = {
      label: first.id + ' · token 1',
      resource: first.history[0].resource,
      time: first.tokens[0],
    };
    const hand = last.transfer;
    const mid = hand
      ? { label: last.id + ' · KV arrival', resource: 'Link', time: hand.end }
      : { label: last.id + ' · token 1', resource: last.history[0].resource, time: last.tokens[0] };
    const final = {
      label: last.id + ' · token ' + last.output,
      resource: last.history.at(-1).resource,
      time: last.tokens.at(-1),
    };
    return [firstMark, mid, final];
  }
  function startRally() {
    return {
      leg: 0,
      gate: -1,
      layout: null,
      hearts: 3,
      cleared: 0,
      repairs: 0,
      landed: false,
      course: [],
    };
  }
  function rallyMove(c, state, lane) {
    if (
      !validFlag(c) ||
      !Number.isInteger(lane) ||
      lane < 0 ||
      lane > 2 ||
      state.landed ||
      !state.hearts
    )
      throw Error('Invalid rally move');
    const s = { ...state, course: [...state.course] },
      shift = rallyShift(c, s.leg);
    let hit = false,
      info = '';
    if (s.gate === -1) {
      if (lane === 1) {
        info = 'Middle lookout. Pick the upper split arch or the lower colocated arch.';
        return { state: s, info, hit: false, scout: true };
      }
      const index = lane === 0 ? 1 : 0;
      hit = shift.scores[index] === Math.max(...shift.scores);
      if (hit) {
        s.layout = layouts[index];
        s.gate = 0;
        s.course.push({
          leg: s.leg,
          pattern: shift.pattern,
          layout: s.layout,
          qualified: shift.scores[index],
        });
        info = 'Route secured. Follow the actual dispatch tape to its three resource beacons.';
      } else
        info =
          'This route qualified ' +
          shift.scores[index] +
          ' orders. The other route qualified ' +
          Math.max(...shift.scores) +
          '.';
    } else {
      const run = shift.runs[layouts.indexOf(s.layout)],
        mark = buoys(run)[s.gate],
        lanes = s.layout === 'split' ? ['P', 'Link', 'D'] : ['G0', 'Cable idle', 'G1'];
      hit = lanes[lane] === mark.resource;
      if (hit) {
        s.gate++;
        info = mark.label + ' met ' + mark.resource + ' at ' + mark.time + ' ms.';
        if (s.gate === 3) {
          s.cleared++;
          if (s.leg === 2) {
            s.landed = true;
            info += ' Nimbus hands you the Sunrise Compass.';
          } else {
            s.leg++;
            s.gate = -1;
            s.layout = null;
            info += ' A new weather front is approaching.';
          }
        }
      } else
        info =
          mark.label +
          ' belongs to ' +
          mark.resource +
          ' at ' +
          mark.time +
          ' ms. Read the tape and aim again.';
    }
    if (!hit) s.hearts--;
    return { state: s, info, hit };
  }
  function refit(s) {
    if (s.hearts || s.landed) throw Error('The balloon is still flying');
    return { ...s, hearts: 3, repairs: s.repairs + 1 };
  }
  function replay(c, commands) {
    if (!validFlag(c) || !Array.isArray(commands)) throw Error('Invalid flight log');
    let state = startRally();
    const events = [];
    for (const command of commands) {
      if (command === 'refit') {
        events.push({ leg: state.leg + 1, action: 'refit' });
        state = refit(state);
        continue;
      }
      const before = state,
        result = rallyMove(c, state, command);
      state = result.state;
      const record = {
        leg: before.leg + 1,
        action: before.gate < 0 ? 'route' : 'beacon',
        lane: command,
        hit: result.hit,
        hearts: state.hearts,
      };
      if (before.gate >= 0) {
        const shift = rallyShift(c, before.leg);
        Object.assign(record, buoys(shift.runs[layouts.indexOf(before.layout)])[before.gate]);
      }
      events.push(record);
    }
    return {
      schema: 'miko-cloudberry-flight/v1',
      flag: flag(c),
      config: [...c],
      commands: [...commands],
      events,
      state,
    };
  }
  return {
    ticks,
    periods,
    winds,
    layouts,
    patterns,
    labels,
    kv,
    simulate,
    passes,
    qualified,
    delay,
    sweep,
    defaultFlag,
    flag,
    decodeFlag,
    rallyShift,
    buoys,
    startRally,
    rallyMove,
    refit,
    replay,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PortEngine;
