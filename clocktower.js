(() => {
  const T = Clocktower,
    $ = (id) => document.getElementById(id);
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem('miko-clocktower-v1/' + key));
    } catch {
      return null;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem('miko-clocktower-v1/' + key, JSON.stringify(value));
    } catch {}
  }
  let { s, log } = T.replay(read('steps'));
  const labels = {
    claimed: (r) =>
      'Work claimed with seal ' + r.epoch + ' through the ticks before ' + r.until + '.',
    busy: () => 'The queue already has a live worker. Koko must wait.',
    advanced: (r) => 'The town clock reads ' + r.now + '.',
    renewed: (r) => 'Michi’s heartbeat extended her lease deadline to tick ' + r.until + '.',
    no_live_lease: () =>
      'The queue rejected that worker ticket. Its owner, epoch or time window no longer matches.',
    fenced: (r) =>
      'The bell keeper has now seen seal ' + r.highest + '. Older commands will be rejected here.',
    stale_epoch: (r) =>
      'The bell keeper refused the older seal. Its highest observed number is ' + r.highest + '.',
    rang: (r) => 'One plum chime rang. The bell committed receipt ' + r.receipt + '.',
    replayed: (r) =>
      'The matching order already rang. The bell returned its original receipt ' + r.receipt + '.',
    intent_conflict: () =>
      'Same order ID, different tone. The bell refused the change and preserved the original plum receipt.',
    missing_matching_receipt: () =>
      'The requested tone has no matching receipt. The queue kept the job open.',
    acked: (r) =>
      'The current worker acknowledged the original plum receipt ' +
      r.receipt +
      '. The job is complete.',
    rewind: () =>
      'Practice replay. The clock, queue and bell are back at the handoff. Your comparison seal stays in the log.',
    proceed: () =>
      'Both timelines end with one plum chime. The echo chamber starts from their shared state.',
  };
  function describe(r) {
    return labels[r.status](r);
  }
  function btn(key, name) {
    return '<button type="button" data-command="' + key + '">' + name + '</button>';
  }
  function render(focus = false) {
    const room = T.book[s.room],
      state = room.state,
      job = state.job,
      notes = state.chimes;
    $('floor').textContent =
      'Floor ' +
      room.level +
      ' of 3 · ' +
      ['', 'Clock room', 'Messenger race', 'Echo chamber'][room.level];
    $('room-title').textContent = room.title;
    $('mission').textContent = room.prompt;
    $('tick').textContent =
      'Tick ' +
      job.tick +
      ' · ' +
      (job.done
        ? 'Job acknowledged'
        : !job.worker
          ? 'Waiting for a worker'
          : job.tick >= job.deadline
            ? 'Lease expired'
            : 'Lease active');
    $('hand').style.transform = 'rotate(' + job.tick * 45 + 'deg)';
    $('lease').textContent = job.worker
      ? 'Ticket owner ' +
        (job.worker === 'michi' ? 'Michi' : 'Koko') +
        ' · seal ' +
        job.epoch +
        ' · deadline ' +
        job.deadline
      : 'No seal issued yet.';
    $('observed').textContent = 'Highest seal seen here · ' + state.highest_seen_by_bell;
    $('effects').textContent = notes.length
      ? '1 chime · ' + notes[0].tone + ' · receipt ' + notes[0].receipt
      : '0 chimes · no receipt';
    $('actions').innerHTML =
      T.choices(s)
        .map((c) => btn(c.command, c.label))
        .join('') +
      (s.room === 'done'
        ? btn('download', 'Save both race timelines') + btn('restart', 'Start a new tower run')
        : '');
    $('response').textContent = log.length ? describe(log.at(-1).result) : '';
    $('evidence').innerHTML =
      (room.level >= 2
        ? '<div class="tower-seals" aria-label="Races completed">' +
          Object.entries(T.branches)
            .map(
              ([id, label]) =>
                '<span class="seal ' +
                (s.visits.includes(id) ? 'on' : '') +
                '">' +
                (s.visits.includes(id) ? '✓ ' : '○ ') +
                label +
                '</span>',
            )
            .join('') +
          '</div>'
        : '') +
      (s.room === 'done'
        ? '<p class="won"><b>Clock spirit tamed.</b> You can now explain the two jobs of the runtime. A lease controls who can claim the queue job. The resource checks the seal and the order ID before committing its own effect.</p>'
        : '') +
      (log.length
        ? '<details><summary>Inspect the event log · ' +
          log.length +
          ' moves</summary><ol>' +
          log
            .map(
              (row) => '<li><b>' + row.result.status + '</b> · ' + describe(row.result) + '</li>',
            )
            .join('') +
          '</ol></details>'
        : '');
    if (focus) $('room-title').focus({ preventScroll: true });
  }
  $('climb').onclick = () => {
    $('tower').scrollIntoView();
    $('room-title').focus({ preventScroll: true });
  };
  $('actions').addEventListener('click', (e) => {
    const b = e.target.closest('[data-command]');
    if (!b) return;
    const cmd = b.dataset.command;
    if (cmd === 'restart') {
      s = T.begin();
      log = [];
      save('steps', []);
      render(true);
      return;
    }
    if (cmd === 'download') {
      const a = document.createElement('a'),
        url = URL.createObjectURL(
          new Blob(
            [
              JSON.stringify(
                { game: 'Plum Bell Clocktower', commands: s.steps, timelines: log },
                null,
                2,
              ),
            ],
            { type: 'application/json' },
          ),
        );
      a.href = url;
      a.download = 'plum-bell-timelines.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    const result = T.act(s, cmd);
    if (!result) return;
    log.push(result);
    save('steps', s.steps);
    if (s.room === 'done') save('stamp/bell', true);
    render(result.from !== s.room);
    if (result.from === s.room)
      $('actions')
        .querySelector('[data-command="' + cmd + '"]')
        ?.focus({ preventScroll: true });
  });
  $('tower-flow').innerHTML = MikoFlow.html({
    example: 'The clock spirit pauses Michi, and Koko claims the same bell order.',
    stages: [
      {
        label: 'Claim',
        detail:
          'The queue grants Michi a temporary lease and a numbered seal. Her heartbeat before expiry extends the deadline.',
      },
      {
        label: 'Reassign',
        detail:
          'At the deadline the queue can give Koko a newer seal. The bell still knows only the seals it has received.',
      },
      {
        label: 'Apply once',
        detail:
          'The bell checks its highest seal, compares a stable order ID and payload, and records the chime together with its receipt.',
      },
      {
        label: 'Acknowledge',
        detail:
          'The live worker uses the matching receipt to finish the queue job. A retry can recover that receipt after a lost reply.',
      },
    ],
  });
  render();
})();
