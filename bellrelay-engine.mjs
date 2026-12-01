const reading = (duration, edition) => ({ duration, edition });
function slip(title, edition, gate, main, canal, hill, oldHill = false) {
  return {
    title,
    edition,
    gate,
    main: reading(main, edition),
    canal: reading(canal, edition),
    hill: reading(hill, edition - (oldHill ? 1 : 0)),
  };
}
export const routes = {
  main: "Michi · canal roof",
  canal: "Koko · canal twin",
  hill: "Koko · ridge tower",
};
export const rounds = [
  {
    job: slip("The first ferry", 7, 7, 2, 2, 2),
    goal: "Bring edition 7 to the gate using one reader.",
    problem:
      "A second messenger could help a slow lookup, but every extra runner uses a worker.",
    example:
      "Michi returns on bell 2. A second launch planned for bell 3 would add nothing.",
    hint: "Start Michi, then advance a bell at a time. See whether Koko needs to run.",
  },
  {
    job: slip("Fog on the canal", 8, 7, 9, 8, 2),
    goal: "Bring edition 8 back by bell 5. Give Michi two bells alone first.",
    problem:
      "The canal tower is silent. Another window at the same tower waits behind the same fog.",
    example:
      "At bell 2, dispatch a reader to the ridge. A two-bell lookup can return on bell 4. Call the waiting canal reader home.",
    hint: "Wait for bell 2. Try the canal twin, then run the same shift with the ridge tower.",
  },
  {
    job: slip("The stale pennant", 9, 7, 6, 6, 1, true),
    goal: "Inspect an early ridge reply and let the passenger hear edition 9.",
    problem:
      "The ridge prints quickly, but its first reply can carry yesterday’s edition.",
    example:
      "The ridge offers edition 8 on bell 3. With a current-edition check, the run continues until Michi brings edition 9 on bell 6.",
    hint: "Choose a reply rule, start Michi and send Koko to the ridge before bell 5. Watch which reading ends the job.",
  },
];
export const fresh = () => ({
  tick: 0,
  delay: null,
  route: null,
  verify: true,
  started: false,
});
export function simulate(job, policy, until = job.gate) {
  if (
    !Number.isInteger(until) ||
    until < 0 ||
    !Number.isInteger(job.gate) ||
    job.gate < 1
  )
    throw RangeError("Invalid gate clock.");
  const delayed = policy.delay !== null;
  if (
    delayed &&
    (!["canal", "hill"].includes(policy.route) ||
      !Number.isInteger(policy.delay) ||
      policy.delay < 0)
  )
    throw RangeError("Invalid spare dispatch.");
  const lanes = [],
    events = [];
  let result = null;
  function start(name, t) {
    lanes.push({ name, start: t, end: null, status: "running" });
    events.push({ t, kind: "start", name });
  }
  function recall(t) {
    for (const lane of lanes.filter((l) => l.status === "running")) {
      lane.end = t;
      lane.status = "recalled";
      events.push({ t, kind: "recall", name: lane.name });
    }
  }
  start("main", 0);
  for (let t = 0; t <= Math.min(job.gate, until); t++) {
    // Deliver same-bell replies before the deadline or the planned spare dispatch.
    for (const lane of lanes) {
      if (
        lane.status !== "running" ||
        lane.start + job[lane.name].duration !== t
      )
        continue;
      const edition = job[lane.name].edition,
        match = edition === job.edition;
      lane.end = t;
      lane.status = match || !policy.verify ? "delivered" : "old";
      events.push({ t, kind: lane.status, name: lane.name, edition });
      if (lane.status === "delivered") {
        result = {
          kind: match ? "served" : "wrong",
          t,
          name: lane.name,
          edition,
        };
        break;
      }
    }
    if (result) {
      recall(t);
      break;
    }
    if (t === job.gate) {
      result = { kind: "late", t };
      events.push({ kind: "gate", t });
      recall(t);
      break;
    }
    if (delayed && t === policy.delay) start(policy.route, t);
  }
  const t = result?.t ?? Math.min(until, job.gate);
  return {
    t,
    lanes,
    events,
    result,
    work: lanes.reduce((sum, l) => sum + (l.end ?? t) - l.start, 0),
  };
}
export function qualifies(i, plan, r) {
  if (r.result?.kind !== "served") return false;
  if (i === 0) return r.lanes.length === 1;
  if (i === 1)
    return plan.delay >= 2 && r.lanes.length === 2 && r.result.t <= 5;
  return r.events.some((e) => e.kind === "old");
}
export const tickets = Array.from({ length: 100 }, (_, i) => {
  const n = (i * 37 + 11) % 100,
    e = 10 + i;
  if (n < 85) return slip("Morning board", e, 8, 2, 2, 2);
  if (n < 92) return slip("Busy counter", e, 8, 3, 3, 2);
  if (n < 97) return slip("Canal fog", e, 8, 9, 9, 2);
  if (n < 99) return slip("Previous edition", e, 8, 6, 6, 1, true);
  return slip("Both towers closed", e, 8, 12, 12, 12);
});
export function festival(policy) {
  const runs = tickets.map((job) => simulate(job, policy));
  const times = runs.map((r) => r.t).sort((a, b) => a - b);
  const count = (k) => runs.filter((r) => r.result.kind === k).length;
  const score = {
    valid: count("served"),
    wrong: count("wrong"),
    late: count("late"),
    spares: runs.filter((r) => r.lanes.length > 1).length,
    work: runs.reduce((a, r) => a + r.work, 0),
    p95: times[94],
  };
  return {
    runs,
    score,
    pass: score.valid >= 99 && score.spares <= 8 && score.p95 <= 5,
  };
}
export function fanout(n, p) {
  return { independent: -Math.expm1(n * Math.log1p(-p)), shared: p };
}

// The expert shift shares two workers across three independent passenger jobs.
// Returns and deadlines are processed before admissions on the same bell.
export function nightShift(moves) {
  const jobs = [
    { id: "A", arrive: 0, gate: 6, main: 5, spare: 3 },
    { id: "B", arrive: 2, gate: 4, main: 2 },
    { id: "C", arrive: 6, gate: 12, main: 9, spare: 2 },
  ];
  const until = [1, 2, 7, 12][Math.min(moves.length, 3)],
    pending = [],
    active = [],
    results = {},
    events = [],
    history = [];
  let work = 0;
  function event(t, kind, job, worker = "") {
    events.push({ t, kind, job: job.id, worker });
  }
  function launch(t, job, kind) {
    active.push({ job, kind, due: t + job[kind] });
    event(t, "start", job, kind);
  }
  function remove(t, match, reason) {
    for (const task of active.filter(match)) {
      active.splice(active.indexOf(task), 1);
      event(t, reason, task.job, task.kind);
    }
  }
  for (let t = 0; t <= until; t++) {
    if (t > 0) work += active.length;
    for (const task of [...active]) {
      if (task.due !== t || results[task.job.id] || !active.includes(task))
        continue;
      results[task.job.id] = { t, served: true };
      remove(t, (a) => a === task, "return");
      remove(t, (a) => a.job === task.job, "recall");
    }
    for (const job of jobs) {
      if (job.gate === t && !results[job.id]) {
        results[job.id] = { t, served: false };
        event(t, "gate", job);
        remove(t, (a) => a.job === job, "recall");
      }
      if (job.arrive === t) {
        pending.push(job);
        event(t, "arrive", job);
      }
    }
    if (t === 1 && moves[0] === true) launch(t, jobs[0], "spare");
    if (t === 2 && moves[1] === true)
      remove(t, (a) => a.job === jobs[0] && a.kind === "spare", "yield");
    if (t === 7 && moves[2] === true) launch(t, jobs[2], "spare");
    while (active.length < 2 && pending.length) {
      const job = pending.shift();
      if (!results[job.id]) launch(t, job, "main");
    }
    history.push({
      t,
      active: active.map((a) => a.job.id + " " + a.kind),
      queue: pending.filter((j) => !results[j.id]).map((j) => j.id),
    });
  }
  const finished = Object.keys(results).length === jobs.length;
  return {
    history,
    events,
    results,
    work,
    until,
    finished,
    pass: finished && jobs.every((j) => results[j.id].served),
  };
}
