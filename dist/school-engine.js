/* The model is a small scripted policy so students can inspect both branches without a key. */
const BakerySchool = (() => {
  const jobs = [
    {
      label: 'Post the bakery hours every morning at nine.',
      best: 'workflow',
      why: 'The time and steps are fixed. A timer can publish the stored hours.',
    },
    {
      label: 'Rewrite the bakery sign in a warmer tone.',
      best: 'model',
      why: 'All the words are in the request. One model response can finish the writing task.',
    },
    {
      label:
        'Help a traveler find food they can eat before departure. Ask about allergies, check live menus and adapt when a shop is sold out.',
      best: 'agent',
      why: 'The next action depends on answers and changing inventory. A tool-using loop can choose what to check next.',
    },
  ];
  const roles = [
    {
      name: 'Model',
      key: 'model',
      task: 'Choose a next step from Koko’s request and the observations.',
      why: 'The model produces a proposed tool call or a final answer.',
    },
    {
      name: 'Harness',
      key: 'harness',
      task: 'Check the proposed call against the allowed tools and arguments, run it, and feed its result back.',
      why: 'The harness is the software around the model. It owns the tool loop, validation, budgets and stopping rules.',
    },
    {
      name: 'Tool',
      key: 'tool',
      task: 'Read the bakery’s actual inventory or reserve one bun.',
      why: 'A tool connects the loop to the outside world. Its result supplies evidence.',
    },
    {
      name: 'Runtime',
      key: 'runtime',
      task: 'Save the run and its receipt so a restarted worker can finish the same order.',
      why: 'The runtime manages execution over time, including state, cancellation and recovery. Frameworks may bundle it with the harness.',
    },
  ];
  const goal = 'Reserve one sesame bun if the bakery has one. Otherwise tell Koko it is sold out.';
  const order = 'koko-breakfast-7';
  function fresh() {
    return {
      version: 1,
      mode: 'fit',
      fit: 0,
      wired: 0,
      completed: [],
      run: null,
      feedback: '',
      moves: [],
    };
  }
  function plan(r) {
    const held = r.observations.find((x) => x.name === 'reserve_bun'),
      stock = r.observations.find((x) => x.name === 'read_stock');
    if (held)
      return {
        kind: 'final',
        text: 'Reserved one sesame bun. Receipt ' + held.result.receipt + '.',
      };
    if (!stock) return { kind: 'tool', name: 'read_stock', args: { item: 'sesame' } };
    if (stock.result.count === 0)
      return { kind: 'final', text: 'The live tray is empty. No bun was reserved.' };
    return { kind: 'tool', name: 'reserve_bun', args: { item: 'sesame', quantity: 1, order } };
  }
  function allowed(c) {
    if (c?.kind !== 'tool' || c.args?.item !== 'sesame') return false;
    if (c.name === 'read_stock') return Object.keys(c.args).length === 1;
    return (
      c.name === 'reserve_bun' &&
      Object.keys(c.args).length === 3 &&
      c.args.quantity === 1 &&
      c.args.order === order
    );
  }
  function startCase(s, count) {
    s.mode = 'run';
    s.run = {
      initial: count,
      stock: count,
      observations: [],
      pending: null,
      receipt: null,
      phase: 'model',
      calls: 0,
      trace: [{ by: 'Goal', text: goal }],
    };
    s.feedback =
      'The old menu says two buns. Only the bakery tool can tell you what is on the tray now.';
  }
  function op(s, action) {
    let ok = true;
    if (s.mode === 'fit') {
      if (!['model', 'workflow', 'agent'].includes(action)) return false;
      const job = jobs[s.fit];
      if (action === job.best) {
        s.fit++;
        s.feedback = job.why;
        if (s.fit === jobs.length) s.mode = 'wire';
      } else s.feedback = job.why + ' Try the approach that fits these steps.';
    } else if (s.mode === 'wire') {
      const slot = roles[s.wired];
      if (!roles.some((r) => r.key === action)) return false;
      if (slot.key === action) {
        s.wired++;
        s.feedback = slot.why;
        if (s.wired === roles.length) s.mode = 'cases';
      } else
        s.feedback =
          roles.find((r) => r.key === action).why + ' Match the component to this particular job.';
    } else if (s.mode === 'cases' || s.mode === 'graduate') {
      if (!['available', 'empty'].includes(action)) return false;
      startCase(s, action === 'available' ? 1 : 0);
    } else if (s.mode === 'run') {
      const r = s.run;
      switch (action) {
        case 'guess':
          s.feedback =
            'A model using yesterday’s menu might say “Reserved!” The bakery ledger has ' +
            (r.receipt ? 'one receipt' : 'zero receipts') +
            '. A prediction cannot reserve stock.';
          break;
        case 'model':
          if (r.phase !== 'model' || r.calls >= 4) return false;
          r.calls++;
          r.pending = plan(r);
          r.trace.push({
            by: 'Model',
            text:
              r.pending.kind === 'tool'
                ? 'Proposes ' + r.pending.name + ' ' + JSON.stringify(r.pending.args)
                : r.pending.text,
          });
          r.phase = r.pending.kind === 'final' ? 'verify' : 'tool';
          s.feedback =
            r.phase === 'tool'
              ? 'The model proposed a call. Check it before granting access to the bakery.'
              : 'Check the proposed answer against the run’s observations.';
          break;
        case 'tool': {
          if (r.phase !== 'tool' || !allowed(r.pending)) return false;
          const c = r.pending;
          if (c.name === 'read_stock') {
            const result = { count: r.stock };
            r.observations.push({ name: c.name, result });
            r.trace.push({
              by: 'Harness → tool',
              text: 'Validated read_stock. The live tray returned ' + r.stock + '.',
            });
            r.phase = 'model';
            r.pending = null;
            s.feedback =
              'The tool result goes into context. Ask the model to choose again with this fresh evidence.';
          } else {
            if (!r.receipt) {
              if (r.stock < 1) return false;
              r.stock--;
              r.receipt = { order, receipt: 'BUN-7' };
            }
            r.trace.push({
              by: 'Bakery',
              text:
                'Reserved one bun and recorded receipt BUN-7 under ' +
                order +
                '. The worker disconnected before adding the reply to the conversation.',
            });
            r.phase = 'recover';
            s.feedback =
              'The bun is already reserved. The model has not seen the tool output. The runtime must recover the recorded outcome.';
          }
          break;
        }
        case 'new-order':
          if (r.phase !== 'recover') return false;
          s.feedback =
            'A new order ID could apply the effect again. Look up the original order and its receipt first.';
          break;
        case 'recover':
          if (r.phase !== 'recover' || !r.receipt) return false;
          r.observations.push({ name: 'reserve_bun', result: { ...r.receipt } });
          r.trace.push({
            by: 'Runtime → harness',
            text: 'Resumed the same run, looked up BUN-7 and added that tool result. No second reservation.',
          });
          r.pending = null;
          r.phase = 'model';
          s.feedback = 'The model can now answer from the receipt.';
          break;
        case 'verify': {
          if (r.phase !== 'verify') return false;
          const evidence = r.initial
            ? !!r.receipt &&
              r.observations.some(
                (x) => x.name === 'reserve_bun' && x.result.receipt === r.receipt.receipt,
              )
            : !r.receipt &&
              r.observations.some((x) => x.name === 'read_stock' && x.result.count === 0);
          if (!evidence) return false;
          r.phase = 'done';
          r.trace.push({
            by: 'Harness',
            text: 'Checked the final answer against the tool observations and stopped.',
          });
          const label = r.initial ? 'available' : 'empty';
          if (!s.completed.includes(label)) s.completed.push(label);
          s.mode = s.completed.length === 2 ? 'graduate' : 'cases';
          s.feedback = r.pending.text;
          break;
        }
        default:
          ok = false;
      }
    } else ok = false;
    if (ok) s.moves.push(action);
    return ok;
  }
  function resume(moves) {
    const s = fresh();
    if (Array.isArray(moves))
      for (const a of moves.slice(0, 20000)) {
        if (!op(s, a)) break;
      }
    return s;
  }
  return { jobs, roles, goal, order, fresh, startCase, plan, allowed, op, resume };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BakerySchool;
