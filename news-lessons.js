const NewsLessons = (() => {
  const E = NewsEngine,
    esc = MikoFlow.clean;
  const button = (a, v, label, attrs = '') =>
    '<button type="button" data-act="' +
    a +
    '" data-val="' +
    esc(v) +
    '" ' +
    attrs +
    '>' +
    esc(label) +
    '</button>';
  const group = (...html) => '<div class="controls">' + html.join('') + '</div>';
  const list = (rows) =>
    '<ol class="tape">' + rows.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ol>';
  const metrics = (pairs) =>
    '<dl class="meters">' +
    pairs.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') +
    '</dl>';
  const choices = (a, values, current) =>
    group(...values.map(([v, t]) => button(a, v, t, 'aria-pressed="' + (current === v) + '"')));
  function init(id) {
    switch (id) {
      case 'copy':
        return { mode: 'whole', step: 0, papers: [] };
      case 'tubes':
        return { slow: 'A', clock: 0, selected: '', slots: {}, pipes: [] };
      case 'notes':
        return { blue: '', archive: '', beat: 0, skin: 'pi' };
      case 'brake':
        return { permission: '', clock: 0, cancel: 0, shifts: [] };
      case 'socket':
        return { step: 0 };
      case 'edition':
        return { order: [...E.defaultOrder], beat: -1, spring: 3, throws: [] };
    }
  }
  const names = { whole: 'Whole wire', cut: 'Cut wire', oversize: 'Eight-copy order' };
  const bins = { headline: 'Headline tray', buffer: 'Call buffer', close: 'Close dispatch' };
  const verdicts = { whole: 'ask', cut: 'incomplete', oversize: 'invalid' };
  const tutorials = {
    pi: [
      'Pi',
      'A turn joins one assistant response to its tool work. Here steering is read before the following model pass. Follow-up is read when the run would otherwise stop.',
    ],
    claude: [
      'Claude Agent SDK',
      'Streaming input can accept another user message during tool work. The SDK delivers it after those tools finish. Wait for the previous ResultMessage when you need a distinct response.',
    ],
    codex: [
      'Codex App Server',
      'A client can steer the active turn using its expectedTurnId. The accepted steer joins that turn. Starting a fresh turn produces another turn/started event.',
    ],
  };
  function panel(id, s) {
    if (id === 'copy') {
      const tape = E.copyTape(s.mode),
        card = tape[s.step],
        state = E.copyState(tape.slice(0, s.step));
      return (
        choices('mode', Object.entries(names), s.mode) +
        '<div class="slip" ' +
        (card ? 'draggable="true" data-cargo="copy"' : '') +
        '><small>' +
        (card ? 'Incoming slip ' + (s.step + 1) + ' of 6' : 'Dispatch closed') +
        '</small><strong>' +
        esc(card ? card.kind : 'Wire report') +
        '</strong><code>' +
        esc(card ? card.value : state.status) +
        '</code></div>' +
        (card
          ? '<div class="bins">' +
            Object.entries(bins)
              .map(([v, t]) => button('bin', v, t, 'data-drop="copy"'))
              .join('') +
            '</div>'
          : group(
              button('verdict', 'ask', 'Request permission'),
              button('verdict', 'incomplete', 'Mark incomplete'),
              button('verdict', 'invalid', 'Reject bad order'),
            )) +
        metrics([
          ['Visible headline', state.text || 'Blank'],
          ['tc_7 argument buffer', state.buffer || 'Empty'],
          ['Call state', state.status],
        ]) +
        '<p class="checks">Filed dispatches · ' +
        esc(s.papers.map((v) => names[v]).join(' · ') || 'None yet') +
        '</p>'
      );
    }
    if (id === 'tubes') {
      const job = E.tubes(s.slow),
        arr = job.arrivals.slice(0, s.clock);
      return (
        '<div class="tube-illustration">' +
        ['A', 'B']
          .map(
            (x, i) =>
              '<div class="pipe pipe-' +
              x +
              '"><b>Page ' +
              x +
              '</b><span></span><i>' +
              esc(s.clock && arr.some((v) => v.receipt === 'sheet_' + x) ? '●' : '○') +
              '</i></div>',
          )
          .join('') +
        '</div>' +
        group(
          button(
            'valve',
            '',
            s.clock === 0
              ? 'Open both valves'
              : s.clock === 1
                ? 'Advance to last arrival'
                : 'Both tubes drained',
            s.clock === 2 ? 'disabled' : '',
          ),
          button('reverse', '', 'Reverse the slow pipe'),
        ) +
        metrics([
          ['Slow pipe', s.slow],
          ['Arrival clock', s.clock === 0 ? '0 ms' : s.clock === 1 ? '55 ms' : '90 ms'],
        ]) +
        '<h3>Incoming receipts</h3>' +
        (!arr.length
          ? '<p>Open the valves to release both orders.</p>'
          : group(
              ...arr.map((r) =>
                button(
                  'receipt',
                  r.callId,
                  r.receipt + ' · ' + r.callId + ' · ' + r.copies + ' copies',
                  'draggable="true" data-cargo="receipt" aria-pressed="' +
                    (s.selected === r.callId) +
                    '"',
                ),
              ),
            )) +
        '<h3>Model context in original call order</h3><div class="bins">' +
        job.calls
          .map((c) =>
            button(
              'slot',
              c.id,
              c.id + ' · page ' + c.page + ' ← ' + (s.slots[c.id] || 'empty'),
              'data-drop="receipt"',
            ),
          )
          .join('') +
        '</div>' +
        group(button('bind', '', 'Seal the result batch', s.clock < 2 ? 'disabled' : '')) +
        '<p class="checks">Verified slow pipes · ' +
        esc(s.pipes.join(' · ') || 'None yet') +
        '</p>'
      );
    }
    if (id === 'notes') {
      const scheduled = s.blue && s.archive,
        plan = scheduled ? E.editorPlan(s.blue, s.archive) : null;
      return (
        '<div class="notes"><div><small>Blue pencil slip</small><strong>Use a blue footer on the next draft.</strong>' +
        choices(
          'blue',
          [
            ['steering', 'Steering basket'],
            ['follow-up', 'Follow-up basket'],
          ],
          s.blue,
        ) +
        '</div><div><small>Archive slip</small><strong>After this edition, file the receipt.</strong>' +
        choices(
          'archive',
          [
            ['steering', 'Steering basket'],
            ['follow-up', 'Follow-up basket'],
          ],
          s.archive,
        ) +
        '</div></div>' +
        group(
          button(
            'ring',
            '',
            'Ring one turn bell',
            !scheduled || s.beat >= plan?.rows.length ? 'disabled' : '',
          ),
          button('remix', '', 'Reschedule notes'),
        ) +
        (s.beat
          ? list(plan.rows.slice(0, s.beat).map((r) => r.body))
          : '<p>The gold order is in the press. Place both slips before ringing.</p>') +
        '<h3>How other harnesses name the boundary</h3>' +
        choices(
          'skin',
          Object.entries(tutorials).map(([k, x]) => [k, x[0]]),
          s.skin,
        ) +
        '<p class="explainer">' +
        esc(tutorials[s.skin][1]) +
        '</p>'
      );
    }
    if (id === 'brake') {
      const job = E.press({ permission: s.permission || 'allow', cancel: s.cancel }),
        events = job.events.filter((e) => e.beat <= s.clock),
        v = E.lamps(events);
      return (
        '<div id="press-stage" class="press-stage"></div>' +
        metrics(Object.entries(v)) +
        (!s.permission
          ? group(
              button('permit', 'allow', 'Allow this press job'),
              button('permit', 'deny', 'Decline this job'),
            )
          : group(
              button(
                'crank',
                '',
                'Turn one beat',
                v.turn === 'completed' || v.turn === 'interrupted' ? 'disabled' : '',
              ),
              button(
                'brake',
                '',
                'Pull red brake',
                !([3, 4].includes(s.clock) && !s.cancel && s.permission === 'allow')
                  ? 'disabled'
                  : '',
              ),
              button('shift', '', 'Start new shift'),
            )) +
        list(
          events.map(
            (e) =>
              e.beat +
              ' · ' +
              e.kind +
              (e.status ? ' · ' + e.status : '') +
              (e.receipt ? ' · ' + (e.receipt.id || e.receipt) : '') +
              (e.error ? ' · ' + e.error : ''),
          ),
        ) +
        '<p class="checks">Filed shifts · ' +
        esc(s.shifts.join(' · ') || 'Decline, early stop and late stop needed') +
        '</p>'
      );
    }
    if (id === 'socket') {
      const trace = socketTrace(s.step),
        v = E.project(trace),
        item = v.items.item_9;
      const asks = [
          [
            'Envelope from the server',
            'Reply to the approval request. Which return address belongs on its envelope?',
            [
              ['402', '402'],
              ['item_8', 'item_8'],
              ['turn_3', 'turn_3'],
            ],
          ],
          [
            'A preview packet went missing',
            'Only “Two sheets” made it to your text buffer. Choose how to rebuild the row from the completed item.',
            [
              ['append', 'Append the final text'],
              ['replace', 'Replace with the final item'],
              ['guess', 'Guess the missing words'],
            ],
          ],
          [
            'The item has finished',
            'The turn terminal arrives with status interrupted. Set the turn lamp.',
            [
              ['completed', 'Completed'],
              ['interrupted', 'Interrupted'],
              ['active', 'Active'],
            ],
          ],
        ],
        task = asks[s.step];
      return (
        metrics([
          ['Pending request', Object.keys(v.pending).join() || 'none'],
          ['Press item_8', v.items.item_8.status],
          ['Copy item_9', item?.status || 'waiting'],
          ['Turn turn_3', v.turn],
        ]) +
        '<div class="slip"><small>Copy preview · item_9</small><strong>' +
        esc(item?.text || 'Awaiting ink') +
        '</strong></div>' +
        (task
          ? '<h3>' +
            esc(task[0]) +
            '</h3><p>' +
            esc(task[1]) +
            '</p>' +
            group(...task[2].map(([a, t]) => button('socket', a, t)))
          : '<h3>Switchboard restored</h3>' +
            group(button('resetSocket', '', 'Replay the torn wire'))) +
        list(
          trace.map(
            (e) =>
              e.kind +
              (e.id ? ' · #' + e.id : '') +
              (e.item ? ' · ' + e.item : '') +
              (e.status ? ' · ' + e.status : ''),
          ),
        )
      );
    }
  }
  function socketTrace(step) {
    const all = E.socketEvents;
    if (step === 0) return all.slice(0, 3);
    const seen = all.slice(0, 7);
    if (step >= 2) seen.push(all[8]); // The second delta never made it to this client.
    if (step >= 3) seen.push(all[9]);
    return seen;
  }
  function add(xs, x) {
    if (!xs.includes(x)) xs.push(x);
  }
  // Return the player's feedback and whether the current station has been earned.
  function act(id, s, a, v) {
    let note = '',
      done = false;
    if (id === 'copy') {
      if (a === 'mode' && Object.hasOwn(names, v)) {
        s.mode = v;
        s.step = 0;
      }
      if (a === 'bin') {
        const card = E.copyTape(s.mode)[s.step];
        if (!card) return {};
        const correct = ['seal', 'cut'].includes(card.kind)
          ? 'close'
          : card.kind === 'text'
            ? 'headline'
            : 'buffer';
        if (v === correct) {
          s.step++;
          note = 'Filed in ' + bins[v] + '.';
        } else
          note =
            'That slip stays on the wire. ' +
            (correct === 'buffer'
              ? 'Keep call identity and arguments in the buffer.'
              : correct === 'headline'
                ? 'Visible text can go directly into the headline.'
                : 'A seal or cut closes this dispatch.');
      }
      if (a === 'verdict' && s.step === 6) {
        if (v === verdicts[s.mode]) {
          add(s.papers, s.mode);
          note =
            'Filed ' +
            names[s.mode] +
            '. ' +
            {
              whole: 'The sealed order can ask permission.',
              cut: 'The cut wire leaves the press idle.',
              oversize: 'Eight copies exceed this press’s limit of four.',
            }[s.mode];
        } else
          note =
            'Check the dispatch status. A valid buffer still needs its terminal seal, a valid count and then permission.';
      }
      done = s.papers.length === 3;
    }
    if (id === 'tubes') {
      const job = E.tubes(s.slow);
      if (a === 'reverse') {
        s.slow = s.slow === 'A' ? 'B' : 'A';
        s.clock = 0;
        s.slots = {};
        s.selected = '';
      }
      if (a === 'valve') s.clock = Math.min(2, s.clock + 1);
      if (a === 'receipt' && job.arrivals.slice(0, s.clock).some((r) => r.callId === v))
        s.selected = v;
      if (a === 'slot' && job.calls.some((c) => c.id === v)) {
        if (!s.selected) note = 'Pick one of the arrived receipts first.';
        else {
          for (const k of Object.keys(s.slots)) if (s.slots[k] === s.selected) delete s.slots[k];
          s.slots[v] = s.selected;
          s.selected = '';
        }
      }
      if (a === 'bind' && s.clock === 2) {
        const batch = E.reassemble(job.calls, job.arrivals);
        if (batch.every((r, i) => s.slots[job.calls[i].id] === r.callId)) {
          add(s.pipes, s.slow);
          note =
            'Model batch sealed · sheet_A (2), then sheet_B (1). ' +
            (s.pipes.length < 2
              ? 'Reverse the slow pipe to test your wiring.'
              : 'Both completion orders verified.');
        } else
          note =
            'A receipt is missing or crossed. Match the call ID printed on the receipt to its outgoing call.';
      }
      done = s.pipes.length === 2;
    }
    if (id === 'notes') {
      if ((a === 'blue' || a === 'archive') && ['steering', 'follow-up'].includes(v)) {
        s[a] = v;
        s.beat = 0;
      }
      if (a === 'remix') {
        s.blue = '';
        s.archive = '';
        s.beat = 0;
      }
      if (a === 'skin' && Object.hasOwn(tutorials, v)) s.skin = v;
      if (a === 'ring' && s.blue && s.archive) {
        const plan = E.editorPlan(s.blue, s.archive);
        s.beat = Math.min(plan.rows.length, s.beat + 1);
        if (s.beat === plan.rows.length) {
          done = plan.correct;
          note = done
            ? 'The blue second draft precedes the archive. The printed first sheet is still gold.'
            : 'Read the draft and filing times. Give the blue slip the next inference and save filing until the otherwise-stop boundary.';
        }
      }
    }
    if (id === 'brake') {
      if (a === 'shift') {
        s.permission = '';
        s.clock = 0;
        s.cancel = 0;
      }
      if (a === 'permit' && !s.permission && ['allow', 'deny'].includes(v)) {
        s.permission = v;
        s.clock = 1;
      }
      if (a === 'crank' && s.permission)
        s.clock = Math.min(
          E.press({ permission: s.permission, cancel: s.cancel }).events.at(-1).beat,
          s.clock + 1,
        );
      if (a === 'brake' && s.permission === 'allow' && !s.cancel) {
        if (s.clock === 3) s.cancel = 3;
        if (s.clock === 4) {
          s.cancel = 5;
          s.clock = 5;
        }
      }
      const job = E.press({ permission: s.permission || 'allow', cancel: s.cancel }),
        events = job.events.filter((e) => e.beat <= s.clock),
        l = E.lamps(events);
      if (events.at(-1)?.kind === 'terminal') {
        const tag =
          l.tool === 'declined'
            ? 'declined'
            : l.tool === 'aborted'
              ? 'early stop'
              : l.turn === 'interrupted'
                ? 'late stop'
                : 'full run';
        add(s.shifts, tag);
        note =
          tag === 'late stop'
            ? 'The turn stopped with sheet_A already committed.'
            : tag === 'early stop'
              ? 'The press observed the brake before commit. The result is an abort with no sheet.'
              : tag === 'declined'
                ? 'The tool returned a denial to the loop. The press never started.'
                : 'The press finished and returned its receipt.';
      }
      done = ['declined', 'early stop', 'late stop'].every((x) => s.shifts.includes(x));
    }
    if (id === 'socket') {
      if (a === 'resetSocket') s.step = 0;
      if (a === 'socket' && s.step < 3) {
        if (['402', 'replace', 'interrupted'][s.step] === v) {
          s.step++;
          note = [
            'Approval #402 resolved. A preview delta went missing.',
            'The authoritative terminal item restored the complete text.',
            'Turn interrupted. The completed press row stays on the board.',
          ][s.step - 1];
        } else
          note = [
            'The server is waiting for the request number. The other IDs scope the view.',
            'Appending would duplicate “Two sheets”. Read the full terminal item.',
            'The turn has its own terminal status. Read its event separately from the item.',
          ][s.step];
      }
      done = s.step === 3;
    }
    return { note, done };
  }
  return { init, panel, act, button, group, metrics, list, choices };
})();
