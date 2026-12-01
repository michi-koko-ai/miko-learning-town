/* Bakery Lane runs the same local tools and scripted model as the full classroom. */
(() => {
  const lesson = BakerySchool;
  const dialog = document.getElementById('breakfast');
  const stage = document.getElementById('breakfast-game');
  const launch = document.getElementById('breakfast-launch');
  const key = 'miko-breakfast-order-v1';
  const mornings = ['market', 'festival'];
  const names = { market: 'Market morning', festival: 'Festival morning' };
  const escape = (value) =>
    String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  function unpack() {
    let stored;
    try {
      stored = JSON.parse(localStorage.getItem(key));
    } catch {}
    const orders = {};
    for (const name of mornings) {
      const state = lesson.fresh();
      lesson.startCase(state, name === 'market' ? 1 : 0);
      const moves = stored?.orders?.[name];
      if (Array.isArray(moves)) {
        for (const action of moves.slice(0, 15)) {
          if (
            !['model', 'tool', 'recover', 'verify'].includes(action) ||
            state.run.phase === 'done' ||
            !lesson.op(state, action)
          )
            break;
        }
      }
      orders[name] = state;
    }
    return {
      orders,
      earned: stored?.earned === true,
      morning: mornings.includes(stored?.morning) ? stored.morning : 'market',
      pinned:
        stored?.pinned === true && mornings.every((name) => orders[name].run.phase === 'done'),
    };
  }
  const book = unpack();
  let hint = '';
  let builderOpen = false;
  try {
    builderOpen = localStorage.getItem('miko-breakfast-show-code') === 'yes';
  } catch {}
  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          orders: Object.fromEntries(mornings.map((name) => [name, book.orders[name].moves])),
          morning: book.morning,
          pinned: book.pinned,
          earned: book.earned,
        }),
      );
    } catch {}
    labelLaunch();
  }
  function labelLaunch() {
    launch.textContent = book.pinned
      ? 'Revisit Koko’s breakfast pin'
      : mornings.some((name) => book.orders[name].moves.length)
        ? 'Continue Koko’s breakfast order'
        : 'Play Koko’s breakfast order';
  }
  const button = (action, label, secondary = false) =>
    '<button type="button" class="breakfast-action' +
    (secondary ? ' secondary' : '') +
    '" data-breakfast="' +
    action +
    '">' +
    escape(label) +
    '</button>';
  function prompt(run, otherDone) {
    const stock = run.observations.find((o) => o.name === 'read_stock');
    switch (run.phase) {
      case 'model':
        if (!stock)
          return [
            'Model',
            'What should Koko do first?',
            '“Please hold one sesame bun if there’s one left.” A language model can suggest the next step from that request. The old menu is all it has seen.',
            [
              ['model', 'Ask the model for a next step'],
              ['draft', 'Tell Koko “Reserved!”'],
            ],
          ];
        if (run.receipt)
          return [
            'Model',
            'What can the model tell Koko now?',
            'The receipt is back in the conversation. Ask the model to turn that evidence into an answer.',
            [['model', 'Read the receipt and draft a reply']],
          ];
        return [
          'Model',
          'What changes after checking the tray?',
          'The shop returned ' +
            stock.result.count +
            ' bun' +
            (stock.result.count === 1 ? '' : 's') +
            '. Give the result to the model so it can decide whether to request a hold or finish.',
          [
            ['model', 'Give the tray count to the model'],
            ['menu', 'Use yesterday’s menu'],
          ],
        ];
      case 'tool':
        if (run.pending.name === 'read_stock')
          return [
            'Harness + tool',
            'Who can actually check the tray?',
            'The model proposed read_stock("sesame"). The harness checks the tool name and arguments. The stock tool can now read today’s tray.',
            [
              ['tool', 'Ring the bell and check stock'],
              ['draft', 'Send a reservation confirmation'],
            ],
          ];
        return [
          'Harness + tool',
          'Can Michi put a bun aside?',
          'The model proposed reserving one bun. Run its checked request and watch the shop ledger. Only the bakery can issue an order receipt.',
          [
            ['tool', 'Ask the bakery to hold one bun'],
            ['draft', 'Print a receipt ourselves'],
          ],
        ];
      case 'recover':
        return [
          'Runtime',
          'The bakery held it. Where is the reply?',
          'The worker went offline just after the bakery recorded the order. The runtime keeps the order ID so another worker can look up its receipt.',
          [
            ['recover', 'Resume the same order'],
            ['duplicate', 'Start another order'],
          ],
        ];
      case 'verify':
        return [
          'Harness',
          'Which clue proves the answer?',
          run.initial
            ? 'Koko wants proof that a bun is waiting under her order. Hand her the piece of evidence that shows the hold happened.'
            : 'The agent says the shop is sold out. Which clue supports that answer for this morning?',
          [
            ['menu', 'Yesterday’s menu'],
            ['receipt', 'The bakery’s hold receipt'],
            ['observation', 'Today’s tray count'],
          ],
        ];
      case 'done':
        if (book.pinned)
          return [
            'Reward',
            'Koko’s breakfast pin',
            'You traced a proposal into a checked tool call, watched the next action change with the evidence, and recovered an interrupted order. Your pin is saved on this device.',
            [['replay', 'Play both mornings again']],
          ];
        if (otherDone)
          return [
            'Transfer',
            'One more guest at the ferry',
            'Fig asks whether a ferry seat is booked. The model drafted “all aboard” and the seat map shows two free places. What should Fig ask to see?',
            [
              ['ferry-receipt', 'The booking record for Fig’s seat'],
              ['ferry-map', 'The number of free seats'],
            ],
          ];
        return [
          'Result',
          run.initial ? 'One bun held for Koko' : 'Koko found an empty tray',
          run.pending.text +
            ' Try the same request on the other morning. Predict which action will change.',
          [
            [
              'other',
              'Play ' + (book.morning === 'market' ? 'festival morning' : 'market morning'),
            ],
          ],
        ];
    }
  }
  function currentLesson(r) {
    if (r.phase === 'recover') return 'recover';
    if (r.phase === 'verify' || r.phase === 'done') return 'proof';
    if (r.phase === 'tool') return r.pending.name === 'read_stock' ? 'read' : 'hold';
    if (r.receipt) return 'reply';
    const stock = r.observations.find((o) => o.name === 'read_stock');
    if (stock) return stock.result.count === 0 ? 'empty' : 'available';
    return 'propose';
  }
  function builderView(lens) {
    return '<details class="breakfast-builder"' + (builderOpen ? ' open' : '') +
      '><summary>See how to build this step in Python</summary><p>' + escape(lens.elsewhere) +
      '</p><small>bakery_agent.py · line ' + lens.line + '</small><pre><code>' +
      escape(lens.code) + '</code></pre><p>Run both mornings with Python 3. The model follows a teaching script. The shop reads and writes a SQLite database.</p>' +
      '<code class="builder-command">python3 bakery_agent.py --case available</code> ' +
      '<code class="builder-command">python3 bakery_agent.py --case empty</code>' +
      '<a href="examples/bakery_agent.py" download>Download the complete bakery agent</a></details>';
  }
  function draw(focus = false) {
    const state = book.orders[book.morning],
      r = state.run;
    const other = mornings.find((n) => n !== book.morning);
    const [role, title, description, actions] = prompt(r, book.orders[other].run.phase === 'done');
    const lens = BreakfastLenses[currentLesson(r)];
    const observed = r.observations.some((x) => x.name === 'read_stock');
    const flow = [
      'Model proposes',
      'Harness checks → tool runs',
      'Observation ↻ model',
      'Runtime recovers',
      'Harness verifies',
    ];
    const step =
      r.phase === 'done'
        ? -1
        : r.phase === 'recover'
          ? 3
          : r.phase === 'verify'
            ? 4
            : r.phase === 'tool'
              ? 1
              : observed
                ? 2
                : 0;
    const ticket = r.receipt ? r.receipt.receipt : 'No receipt';
    const scene =
      '<div class="breakfast-counter"><img class="breakfast-art" src="assets/bakery-agent-school.webp" alt="Michi and Koko at the wooden bakery counter."><div class="breakfast-docket"><span>Bakery order book</span><strong>' +
      escape(ticket) +
      '</strong><small>' +
      (r.receipt ? '1 bun held for Koko' : '0 buns held for Koko') +
      '</small></div></div>';
    const note =
      '<div class="breakfast-facts"><span>Yesterday’s menu <b>2 buns</b></span><span>Tray now <b>' +
      (observed ? r.stock + ' left' : 'Not checked') +
      '</b></span></div>';
    const choices = actions.map(([a, l], i) => button(a, l, i > 0)).join('');
    const trace =
      '<details class="breakfast-trace"><summary>Order trail · ' +
      r.trace.length +
      ' entries</summary><ol>' +
      r.trace.map((e) => '<li><b>' + escape(e.by) + '</b> ' + escape(e.text) + '</li>').join('') +
      '</ol><p>This browser lesson uses a scripted model. The inventory, tool calls and receipts run locally.</p><a href="https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure" target="_blank" rel="noopener">Hugging Face course on the agent loop ↗</a></details>';
    const pin = book.pinned
      ? '<span class="breakfast-pin" aria-label="Earned breakfast pin">✦</span>'
      : '';
    stage.innerHTML =
      '<div class="breakfast-spread"><div>' +
      scene +
      note +
      '</div><section class="breakfast-turn"><span class="breakfast-chapter">' +
      names[book.morning] +
      ' · ' +
      role +
      '</span><h3 tabindex="-1">' +
      pin +
      escape(title) +
      '</h3><p class="breakfast-objective"><strong>What you’re learning</strong> ' +
      escape(lens.objective) + '</p><p>' +
      escape(description) +
      '</p><div class="breakfast-choices">' +
      choices +
      '</div><p class="breakfast-hint" role="status">' +
      escape(hint) +
      '</p>' +
      (book.pinned
        ? '<a class="breakfast-school" href="school.html#first-agent">Build the full agent at school →</a>'
        : '') +
      '</section></div><div class="breakfast-route"><b>Agent loop and recovery</b><ol aria-label="The agent loop and recovery">' +
      flow
        .map((name, i) => '<li ' + (i === step ? 'aria-current="step"' : '') + '>' + name + '</li>')
        .join('') +
      '</ol><small>After a tool result the model chooses again. An empty tray leads to a sold-out reply. The runtime recovers the order if a worker stops.</small></div>' +
      builderView(lens) + trace +
      (book.earned && !book.pinned
        ? '<p class="breakfast-keepsake">✦ Your breakfast pin is in your collection.</p>'
        : '');
    if (focus) stage.querySelector('h3').focus({ preventScroll: true });
  }
  function act(action) {
    const state = book.orders[book.morning],
      r = state.run;
    hint = '';
    switch (action) {
      case 'draft':
        hint =
          'Check the order book. It still says “No receipt.” Words alone haven’t set a bun aside.';
        break;
      case 'menu':
        hint =
          'Yesterday’s two buns tell us about yesterday. Find the evidence from this morning’s order.';
        break;
      case 'duplicate':
        hint =
          'The shop already recorded one hold. Use its order ID to find that result before asking it to do anything else.';
        break;
      case 'receipt':
      case 'observation':
        if (r.phase !== 'verify') return;
        if ((r.initial === 1) === (action === 'receipt')) lesson.op(state, 'verify');
        else
          hint = r.initial
            ? 'A count of one showed a bun was available. Which clue records that Koko actually got the hold?'
            : 'The shop never issued a hold receipt. Which observation showed an empty tray?';
        break;
      case 'ferry-map':
        hint =
          'Two free seats tell Fig she might get one. Which record would show that one now belongs to her?';
        break;
      case 'ferry-receipt':
        if (mornings.every((n) => book.orders[n].run.phase === 'done')) {
          book.pinned = true;
          book.earned = true;
        }
        break;
      case 'other':
        if (r.phase === 'done') book.morning = mornings.find((n) => n !== book.morning);
        break;
      case 'replay':
        if (!book.pinned) return;
        for (const name of mornings) {
          book.orders[name] = lesson.fresh();
          lesson.startCase(book.orders[name], name === 'market' ? 1 : 0);
        }
        book.morning = 'market';
        book.pinned = false;
        break;
      default:
        if (!lesson.op(state, action)) return;
    }
    save();
    draw(!hint);
    if (hint)
      stage.querySelector('[data-breakfast="' + action + '"]')?.focus({ preventScroll: true });
  }
  function open() {
    draw();
    dialog.showModal();
    dialog.scrollTop = 0;
    stage.querySelector('h3').focus({ preventScroll: true });
  }
  stage.addEventListener('click', (e) => {
    const b = e.target.closest('[data-breakfast]');
    if (b) act(b.dataset.breakfast);
  });
  stage.addEventListener('toggle', (e) => {
    if (!e.target.matches('.breakfast-builder') || !stage.contains(e.target)) return;
    builderOpen = e.target.open;
    try {
      localStorage.setItem('miko-breakfast-show-code', builderOpen ? 'yes' : 'no');
    } catch {}
  }, true);
  launch.addEventListener('click', open);
  document.getElementById('breakfast-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    const url = new URL(location.href);
    if (url.searchParams.get('lesson') === 'breakfast') {
      url.searchParams.delete('lesson');
      history.replaceState(null, '', url);
    }
    if (launch.offsetParent !== null) launch.focus({ preventScroll: true });
  });
  labelLaunch();
  if (new URLSearchParams(location.search).get('lesson') === 'breakfast') open();
})();
