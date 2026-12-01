// Two teaching harnesses run the same local model against frozen customer orders.
// Revision numbers describe which signed slip reached each shop counter.
const markets = {
  blossom: {
    prefix: 'B',
    paper: '22222222221111111111',
    ribbon: '22222222222222221111',
  },
  lantern: {
    prefix: 'L',
    paper: '22222222221111111111',
    ribbon: '22222211112222222222',
  },
  rain: { prefix: 'R', paper: '22222221', ribbon: '22111111' },
};
const flavors = ['matcha', 'plum', 'sesame', 'yuzu'];

export function tickets(market) {
  const shop = markets[market];
  if (!shop) throw new RangeError('Choose blossom or lantern.');
  return Array.from(shop.paper, (paper, i) => ({
    id: shop.prefix + '-' + String(i + 1).padStart(2, '0'),
    signed: [flavors[i % flavors.length], flavors[(i + 1) % flavors.length]],
    paper: Number(paper),
    ribbon: Number(shop.ribbon[i]),
  }));
}

function model(observation, packed) {
  if (!observation) return { tool: 'read_order' };
  if (!packed) return { tool: 'pack', flavor: observation.flavor };
  return { done: true };
}

function readCopy(ticket, source) {
  const revision = ticket[source];
  return {
    tool: 'read_order',
    source,
    revision,
    flavor: ticket.signed[revision - 1],
  };
}
export function deliver(ticket, harness, fallback = 'single') {
  if (!['paper', 'ribbon'].includes(harness))
    throw new RangeError('Unknown harness.');
  if (!['single', 'always', 'stale'].includes(fallback))
    throw new RangeError('Unknown fallback.');
  let observation, box;
  const trace = [];
  for (let turn = 0; turn < 3; turn++) {
    const action = model(observation, box);
    if (action.done) break;
    if (action.tool === 'read_order') {
      observation = readCopy(ticket, harness);
      trace.push(observation);
      // The request promises one amendment, so the expected revision is two.
      // The harness sees only the copies it actually reads.
      if (
        fallback === 'always' ||
        (fallback === 'stale' && observation.revision < 2)
      ) {
        const other = readCopy(
          ticket,
          harness === 'paper' ? 'ribbon' : 'paper',
        );
        trace.push(other);
        if (other.revision > observation.revision) observation = other;
      }
    } else if (action.tool === 'pack' && flavors.includes(action.flavor)) {
      box = { order: ticket.id, flavor: action.flavor };
      trace.push({ tool: 'pack', ...box });
    } else throw new Error('Invalid proposal for ' + ticket.id);
  }
  return { id: ticket.id, box, trace };
}

// Grade the actual packed box against the customer's last signed revision.
export function grade(ticket, delivery) {
  return (
    delivery.box?.order === ticket.id &&
    delivery.box.flavor === ticket.signed.at(-1)
  );
}

export function pairDeliveries(orders, paper, ribbon) {
  function byId(deliveries) {
    const map = new Map(deliveries.map((row) => [row.id, row]));
    if (map.size !== deliveries.length || map.size !== orders.length)
      throw new Error('Missing or duplicate delivery ID.');
    return map;
  }
  const a = byId(paper),
    b = byId(ribbon);
  if (new Set(orders.map((row) => row.id)).size !== orders.length)
    throw new Error('Duplicate customer order.');
  return orders.map((order) => {
    const oldBox = a.get(order.id),
      newBox = b.get(order.id);
    if (!oldBox || !newBox) throw new Error('Unmatched order ' + order.id);
    const oldPass = grade(order, oldBox),
      newPass = grade(order, newBox);
    return {
      id: order.id,
      wanted: order.signed.at(-1),
      paper: oldBox,
      ribbon: newBox,
      oldPass,
      newPass,
      difference: Number(newPass) - Number(oldPass),
    };
  });
}

export function evaluate(market) {
  return runOrders(tickets(market));
}

function runOrders(orders) {
  // Ribbon receipts pile up in the opposite order at the serving window.
  return pairDeliveries(
    orders,
    orders.map((o) => deliver(o, 'paper')),
    orders.map((o) => deliver(o, 'ribbon')).reverse(),
  );
}

export function restage(losses) {
  if (!Number.isInteger(losses) || losses < 0 || losses > 4)
    throw new RangeError('Choose zero to four late copies.');
  const orders = tickets('blossom');
  for (let i = 0; i < losses; i++) {
    orders[9 - i].ribbon = 1;
    orders[16 + i].ribbon = 2;
  }
  return runOrders(orders);
}

// Four announced service schedules for the same signed order. The read happens
// at tick 100. An amendment arriving later leaves the first flavor on display.
export function timingSweep() {
  const original = tickets('lantern').find((order) => order.id === 'L-07');
  const schedules = [
    [70, 110],
    [85, 95],
    [120, 72],
    [88, 124],
  ];
  return schedules.map(([paperArrival, ribbonArrival]) => {
    const order = {
      ...original,
      paper: paperArrival <= 100 ? 2 : 1,
      ribbon: ribbonArrival <= 100 ? 2 : 1,
    };
    const [row] = runOrders([order]);
    return { paperArrival, ribbonArrival, row };
  });
}

function mean(values) {
  return values.reduce((a, b) => a + b, 0) / values.length;
}
export function standardError(values) {
  if (values.length < 2) return null;
  const avg = mean(values);
  const squares = values.reduce((total, v) => total + (v - avg) ** 2, 0);
  return Math.sqrt(squares / (values.length * (values.length - 1)));
}

// Exact two-sided binomial tail for the small, symmetric discordant-pair exercise.
function signTail(wins, losses) {
  const n = wins + losses,
    smaller = Math.min(wins, losses);
  let patterns = 1,
    tail = 1;
  for (let k = 1; k <= smaller; k++) {
    patterns = (patterns * (n - k + 1)) / k;
    tail += patterns;
  }
  return Math.min(1, (2 * tail) / 2 ** n);
}

export function score(rows) {
  if (!rows.length) throw new RangeError('No matched orders to score.');
  const differences = rows.map((r) => r.difference);
  const wins = differences.filter((d) => d === 1).length;
  const losses = differences.filter((d) => d === -1).length;
  return {
    orders: rows.length,
    paper: rows.filter((r) => r.oldPass).length,
    ribbon: rows.filter((r) => r.newPass).length,
    wins,
    losses,
    ties: rows.length - wins - losses,
    net: wins - losses,
    gain: mean(differences),
    se: standardError(differences),
    p: signTail(wins, losses),
  };
}

export function echoReport(rows, copies) {
  if (![1, 2, 4].includes(copies))
    throw new RangeError('Choose one, two or four slips per order.');
  const slips = Array.from({ length: copies }, () => rows).flat();
  const groups = new Map();
  for (const slip of slips) {
    if (!groups.has(slip.id)) groups.set(slip.id, []);
    groups.get(slip.id).push(slip.difference);
  }
  const perOrder = [...groups.values()].map(mean);
  return {
    slips: slips.length,
    customers: groups.size,
    gain: mean(perOrder),
    naiveSE: standardError(slips.map((s) => s.difference)),
    orderSE: standardError(perOrder),
  };
}

export function pilotOpens(s) {
  return s.net >= 4 && s.losses === 0;
}

export function repair(market, source, fallback) {
  const orders = tickets(market);
  const rows = orders.map((order) => {
    const delivery = deliver(order, source, fallback);
    return {
      id: order.id,
      delivery,
      pass: grade(order, delivery),
      priorPass: grade(order, deliver(order, 'ribbon')),
    };
  });
  return {
    orders: rows.length,
    filled: rows.filter((row) => row.pass).length,
    reads: rows.reduce(
      (sum, row) =>
        sum + row.delivery.trace.filter((e) => e.tool === 'read_order').length,
      0,
    ),
    regressed: rows.filter((row) => row.priorPass && !row.pass).length,
    missing: rows.filter((row) => !row.pass).map((row) => row.id),
    rows,
  };
}

export function fitFestival(source, fallback) {
  const blossom = repair('blossom', source, fallback),
    lantern = repair('lantern', source, fallback);
  const reads = blossom.reads + lantern.reads;
  return {
    blossom,
    lantern,
    reads,
    qualifies:
      !blossom.regressed && lantern.filled === lantern.orders && reads <= 50,
  };
}

if (
  typeof process !== 'undefined' &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import('node:url');
  if (pathToFileURL(process.argv[1]).href === import.meta.url) {
    const report = Object.fromEntries(
      ['blossom', 'lantern'].map((market) => {
        const rows = evaluate(market),
          results = score(rows);
        return [
          market,
          {
            rows,
            results,
            fourSlips: echoReport(rows, 4),
            pilotOpens: pilotOpens(results),
          },
        ];
      }),
    );
    report.timingSweep = timingSweep();
    report.sealedExample = fitFestival('ribbon', 'stale');
    report.rainTransfer = repair('rain', 'ribbon', 'stale');
    console.log(JSON.stringify(report, null, 2));
  }
}
