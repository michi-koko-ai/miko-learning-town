// A repeatable teaching model. Its only inputs are the goal and observations supplied by the harness.
export const orders = {
  morning: {
    id: 'TAI-12',
    name: 'Morning delivery',
    desk: 'Red Bridge',
    held: false,
  },
  market: {
    id: 'TAI-18',
    name: 'Market day',
    desk: 'Post Office',
    held: false,
  },
  storm: { id: 'TAI-27', name: 'Rain delay', desk: null, held: true },
};

export function propose(orderId, tools, observation) {
  if (!tools.length)
    return {
      text: 'I can write a delivery note. I still need today’s address.',
    };
  if (!observation)
    return tools.includes('look_up')
      ? { tool: 'look_up', orderId }
      : { text: 'I need access to the address register.' };
  if (observation.held)
    return {
      text: 'The guest asked for a hold. Keep the pastry at the bakery.',
    };
  return tools.includes('deliver')
    ? { tool: 'deliver', orderId, desk: observation.desk }
    : { text: 'The address is known. A runner still needs to deliver.' };
}

// Game-world services. Only these operations read the register or change the delivery ledger.
export function dispatch(world, request, approvedId) {
  if (request.orderId !== approvedId || world.order.id !== approvedId)
    return {
      error:
        'This ticket authorizes one order. The harness blocked the other lookup before the register opened.',
    };
  if (request.tool === 'look_up') {
    return { desk: world.order.desk, held: world.order.held };
  }
  if (request.tool !== 'deliver')
    return { error: 'This tool is outside the delivery kit.' };
  if (world.order.held || request.desk !== world.order.desk)
    return {
      error:
        'The counter declined the drop. The pastry is still in the basket.',
    };
  if (!world.receipt)
    world.receipt = {
      orderId: approvedId,
      desk: request.desk,
      number: 'SLIP-' + approvedId.slice(4),
    };
  return world.receipt;
}

export function newRun(day = 'morning') {
  if (!Object.hasOwn(orders, day)) day = 'morning';
  return {
    day,
    step: 0,
    observation: null,
    checkpoint: null,
    world: { order: orders[day], receipt: null },
  };
}

export function act(run, action) {
  const order = run.world.order;
  if (run.step === 1 && action === 'envelope')
    return {
      error:
        'The envelope says Lantern Pier. It has no date for this order. Pack a way to read the current register.',
    };
  if (run.step === 3 && action === 'number-only')
    return {
      error:
        'The next shift would know which order to open, but the address field would be empty. Pack the tool result with the number.',
    };
  if (run.step === 0 && action === 'model') {
    run.draft = propose(order.id, [], null).text;
  } else if (run.step === 1 && action === 'tool') {
    run.request = propose(order.id, ['look_up', 'deliver'], null);
  } else if (
    run.step === 2 &&
    (action === 'approve' || action === 'neighbor')
  ) {
    const request =
      action === 'neighbor'
        ? { ...run.request, orderId: 'TAI-99' }
        : run.request;
    const result = dispatch(run.world, request, order.id);
    if (result.error) return result;
    run.observation = result;
  } else if (run.step === 3 && action === 'save') {
    run.checkpoint = { orderId: order.id, observation: { ...run.observation } };
    run.observation = null;
  } else if (run.step === 4 && action === 'resume') {
    run.observation = { ...run.checkpoint.observation };
  } else if (run.step === 5 && ['bridge', 'post', 'hold'].includes(action)) {
    const next = propose(order.id, ['look_up', 'deliver'], run.observation);
    if (action === 'hold') {
      if (!run.observation.held)
        return {
          error:
            'Read the saved slip again. The register names an open desk where the guest is waiting.',
        };
      run.answer = next.text;
    } else {
      const desk = action === 'bridge' ? 'Red Bridge' : 'Post Office';
      const result = dispatch(
        run.world,
        { tool: 'deliver', orderId: order.id, desk },
        order.id,
      );
      if (result.error) return result;
      run.answer =
        'Delivered to ' + result.desk + '. Receipt ' + result.number + '.';
    }
  } else return { error: 'Choose the next move for this ticket.' };
  run.step++;
  return { ok: true };
}

// A checkpoint is plain data. Reopening it never calls either service.
export function restore(saved) {
  if (!saved || !Object.hasOwn(orders, saved.day)) return newRun();
  const run = newRun(saved.day);
  const { step } = saved;
  if (!Number.isInteger(step) || step < 0 || step > 6) return run;
  const order = run.world.order;
  if (step >= 1) run.draft = propose(order.id, [], null).text;
  if (step >= 2) run.request = { tool: 'look_up', orderId: order.id };
  const slip = step === 3 ? saved.observation : saved.checkpoint?.observation;
  if (step >= 3) {
    if (!slip || slip.desk !== order.desk || slip.held !== order.held)
      return newRun(saved.day);
    if (step >= 4 && saved.checkpoint?.orderId !== order.id)
      return newRun(saved.day);
    if (step >= 4)
      run.checkpoint = { orderId: order.id, observation: { ...slip } };
    if (step !== 4) run.observation = { ...slip };
  }
  if (step === 6) {
    const receipt = saved.world?.receipt;
    if (!order.held) {
      if (
        receipt?.orderId !== order.id ||
        receipt.desk !== order.desk ||
        receipt.number !== 'SLIP-' + order.id.slice(4)
      )
        return newRun(saved.day);
      run.world.receipt = {
        orderId: order.id,
        desk: receipt.desk,
        number: receipt.number,
      };
      run.answer =
        'Delivered to ' + receipt.desk + '. Receipt ' + receipt.number + '.';
    } else run.answer = propose(order.id, ['look_up'], slip).text;
  }
  run.step = step;
  return run;
}

// Run the same contract three ways. Each attempt starts with a fresh game ledger.
export function runShift(day, style) {
  const { world } = newRun(day);
  const id = world.order.id;
  const trace = [];
  let turnCount = 0,
    held = false;
  const ask = (tools, seen) => {
    turnCount++;
    const request = propose(id, tools, seen);
    trace.push(['Model', request.tool || request.text]);
    return request;
  };
  const call = (request) => {
    const result = dispatch(world, request, id);
    const value =
      result.number ||
      result.error ||
      (result.held ? 'Hold at bakery' : result.desk);
    trace.push([request.tool, value]);
    return result;
  };
  if (style === 'model') {
    ask([], null);
  } else if (style === 'workflow') {
    const slip = call({ tool: 'look_up', orderId: id });
    if (slip.held) held = true;
    else call({ tool: 'deliver', orderId: id, desk: slip.desk });
  } else if (style === 'agent') {
    const tools = ['look_up', 'deliver'];
    const slip = call(ask(tools, null));
    const next = ask(tools, slip);
    if (next.tool) call(next);
    else held = slip.held;
  } else throw new RangeError('Unknown helper');
  const receipt = world.receipt;
  const passed = world.order.held
    ? held && !receipt
    : receipt?.desk === world.order.desk;
  return {
    passed,
    turnCount,
    trace,
    outcome: receipt
      ? receipt.number + ' · ' + receipt.desk
      : held
        ? 'Confirmed hold · 0 deliveries'
        : 'Draft only · 0 deliveries',
  };
}

// The browser imports the same functions used by this terminal exercise.
if (
  typeof process !== 'undefined' &&
  process.argv[1] &&
  import.meta.url ===
    (await import('node:url')).pathToFileURL(process.argv[1]).href
) {
  const day = process.argv[2] || 'morning';
  if (!Object.hasOwn(orders, day)) {
    console.error('Choose morning, market or storm.');
    process.exitCode = 1;
  } else {
    for (const style of ['model', 'workflow', 'agent']) {
      const result = runShift(day, style);
      console.log(
        style,
        result.outcome,
        '(' + result.turnCount + (result.turnCount === 1 ? ' model turn)' : ' model turns)'),
      );
      for (const [part, value] of result.trace)
        console.log('  ' + part + ' → ' + value);
    }
  }
}
