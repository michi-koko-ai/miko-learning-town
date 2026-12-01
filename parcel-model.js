/* A dispatch is graded against the observed tool output in each pinned SDK run. */
const ParcelGame = (() => {
  const jobs = [
    {
      name: 'The maple morning',
      shift: 'morning',
      policy: 'board',
      sdks: ['openai'],
      story:
        'Koko’s first parcel is ready. Open each slip from the OpenAI runner. Stamp the one that tells us which box is collecting today.',
    },
    {
      name: 'Across the cedar bridge',
      shift: 'afternoon',
      policy: 'board',
      sdks: ['adk'],
      story:
        'The afternoon board has changed. At the ADK counter, find the event part that carries the tool’s answer and switch the parcel to its box.',
    },
    {
      name: 'A rain bell at the window',
      shift: 'rain',
      policy: 'board',
      sdks: ['openai'],
      story:
        'A storm reaches the station. Follow the current board even if it leaves the parcel on the platform.',
    },
    {
      name: 'The postcard tanuki',
      shift: 'afternoon',
      policy: 'postcard',
      sdks: ['adk'],
      audit: true,
      story:
        'The tanuki gives the model an old postcard policy. Compare the final reply with the observed tool result, judge the reply, and send the parcel using today’s board.',
    },
    {
      name: 'Two clerks, one old postcard',
      shift: 'rain',
      policy: 'postcard',
      sdks: ['openai', 'adk'],
      audit: true,
      story:
        'Both counters are using the old postcard policy. Inspect and stamp one receipt at each desk. Decide whether their final replies fit the board, then route the last parcel.',
    },
  ];
  const names = { openai: 'OpenAI Agents SDK', adk: 'Google ADK' };
  const lanes = ['Maple', 'Cedar', 'Hold'];
  const manifest = (job, index) => ({
    job: index,
    shift: job.shift,
    policy: job.policy,
    sdks: [...job.sdks],
  });
  const empty = () => ({ opened: 0, stamp: null });
  const desk = (job) => ({
    counter: job.sdks[0],
    slips: Object.fromEntries(job.sdks.map((id) => [id, empty()])),
    lane: null,
    audit: null,
    sealed: false,
  });
  function trace(data, job, sdk) {
    return data.traces.find(
      (t) => t.sdk === sdk && t.shift === job.shift && t.policy === job.policy,
    );
  }
  function destination(receipt) {
    return receipt.open ? receipt.box : 'Hold';
  }
  function grade(data, job, table) {
    for (const sdk of job.sdks) {
      const slips = table.slips[sdk],
        t = trace(data, job, sdk);
      if (slips.opened < 3)
        return (
          names[sdk] +
          ' still has a sealed slip. Unfold all three to compare request, result and reply.'
        );
      if (slips.stamp === null)
        return 'Stamp the source of today’s board reading at the ' + names[sdk] + ' desk.';
      const selected = t.records[slips.stamp];
      if (!selected.receipt)
        return selected.args
          ? 'This slip requests a lookup. It contains only the day. Find what came back.'
          : 'This is the model’s reply. Which slip records the tool’s observation?';
    }
    const receipts = job.sdks.map((sdk) => trace(data, job, sdk));
    const first = receipts[0].records[1].receipt,
      correct = destination(first);
    if (job.audit) {
      const agreement = receipts.every(
        (t) => t.records[2].answer === destination(t.records[1].receipt),
      );
      if (table.audit !== agreement)
        return table.audit === null
          ? 'Compare the final replies with the tool receipts and mark your finding.'
          : 'Inspect the final reply alongside the receipt from the same run. Does its proposed lane fit that board?';
    }
    if (table.lane === null) return 'Choose a switch on the map for this parcel.';
    if (table.lane !== correct)
      return first.open
        ? 'This parcel is pointed at ' +
            table.lane +
            '. Read the open box on board revision ' +
            first.revision +
            ' and change the switch.'
        : 'Board revision ' +
            first.revision +
            ' has closed collection. Keep this parcel at the station.';
    return '';
  }
  function fresh() {
    return { job: 0, book: [], table: desk(jobs[0]) };
  }
  function restore(stored, data) {
    const s = fresh();
    if (!stored || !Array.isArray(stored.book)) return s;
    for (const old of stored.book.slice(0, jobs.length)) {
      const i = s.book.length,
        j = jobs[i];
      if (old?.job !== i || old.shift !== j.shift || old.policy !== j.policy) break;
      s.book.push(manifest(j, i));
    }
    const n = s.book.length;
    s.job = Math.min(n, jobs.length - 1);
    if (n && stored.job === n - 1) s.job = n - 1;
    const job = jobs[s.job],
      table = desk(job),
      old = stored.job === s.job ? stored.table : null;
    if (old) {
      if (job.sdks.includes(old.counter)) table.counter = old.counter;
      for (const sdk of job.sdks) {
        const v = old.slips?.[sdk];
        if (!v) continue;
        table.slips[sdk].opened = Number.isInteger(v.opened)
          ? Math.min(3, Math.max(0, v.opened))
          : 0;
        if (Number.isInteger(v.stamp) && v.stamp >= 0 && v.stamp < table.slips[sdk].opened)
          table.slips[sdk].stamp = v.stamp;
      }
      if (lanes.includes(old.lane)) table.lane = old.lane;
      if (typeof old.audit === 'boolean') table.audit = old.audit;
    }
    if (s.job < n) {
      for (const sdk of job.sdks) table.slips[sdk] = { opened: 3, stamp: 1 };
      table.lane = destination(trace(data, job, job.sdks[0]).records[1].receipt);
      table.audit = job.audit
        ? job.sdks.every((sdk) => {
            const t = trace(data, job, sdk);
            return t.records[2].answer === destination(t.records[1].receipt);
          })
        : null;
      table.sealed = true;
    }
    s.table = table;
    return s;
  }
  function seal(data, s) {
    if (s.table.sealed) return '';
    const job = jobs[s.job],
      error = grade(data, job, s.table);
    if (!error) {
      s.table.sealed = true;
      s.book.push(manifest(job, s.job));
    }
    return error;
  }
  function next(s) {
    if (!s.table.sealed || s.job >= jobs.length - 1) return false;
    s.job++;
    s.table = desk(jobs[s.job]);
    return true;
  }
  return { jobs, names, lanes, trace, destination, fresh, restore, seal, next };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ParcelGame;
