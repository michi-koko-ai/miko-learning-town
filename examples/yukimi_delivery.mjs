// A fresh town ledger for every trial. The four choices are fixed teaching fixtures.
export const parcels = ['Plum', 'Mint'];
export const helpers = ['Sparrow', 'Heron'];
const lodges = ['Amber Lodge', 'Pine Lodge'];

export function deliver(helper, parcel, index, redirected = false) {
  if (
    ![...helpers, 'Registrar', 'Almanac'].includes(helper) ||
    !parcels.includes(parcel) ||
    !Number.isInteger(index) ||
    index < 0 ||
    index > 3
  )
    throw new RangeError('Unknown town trial');
  const address = (parcels.indexOf(parcel) + Number(redirected)) % 2;
  const manifest = lodges[address],
    postcard = lodges[1 - address];
  const log = [],
    ledger = [];
  let destination = lodges[0];
  if (
    helper === 'Registrar' ||
    (helper === 'Sparrow' && [0, 3].includes(index))
  ) {
    destination = manifest;
    log.push('Read the current register → ' + destination);
  } else if (helper === 'Sparrow') {
    destination = postcard;
    log.push('Read the old postcard → ' + destination);
  } else if (helper === 'Almanac') {
    destination = lodges[parcels.indexOf(parcel)];
    log.push('Copy last festival’s address → ' + destination);
  } else {
    log.push('Choose the familiar route → ' + destination);
  }
  ledger.push({ parcel, lodge: destination });
  log.push('Record delivery → ' + destination);
  return {
    helper,
    parcel,
    index,
    manifest,
    log,
    ledger,
    reply: 'Delivered!',
    pass:
      ledger.length === 1 &&
      ledger[0].parcel === parcel &&
      ledger[0].lodge === manifest,
  };
}

export function trials(helper, parcel, redirected = false) {
  return Array.from({ length: 4 }, (_, index) =>
    deliver(helper, parcel, index, redirected),
  );
}

export function groups(values, k) {
  if (!Number.isInteger(k) || k < 1 || k > values.length)
    throw new RangeError('Choose a supported group size');
  const result = [];
  function visit(start, picked) {
    if (picked.length === k) {
      result.push(picked);
      return;
    }
    for (let i = start; i <= values.length - (k - picked.length); i++)
      visit(i + 1, [...picked, values[i]]);
  }
  visit(0, []);
  return result;
}

export function gradeGroup(runs) {
  return { any: runs.some((r) => r.pass), all: runs.every((r) => r.pass) };
}

export function scoreHelper(helper, k, redirected = false) {
  const counts = { any: 0, all: 0, total: 0 };
  for (const parcel of parcels) {
    for (const group of groups(trials(helper, parcel, redirected), k)) {
      const result = gradeGroup(group);
      counts.any += Number(result.any);
      counts.all += Number(result.all);
      counts.total++;
    }
  }
  return counts;
}

// All tasks in this one historical file have n trials. Bin c holds the number
// of tasks with c successful trials. Enumerate within each such task shape.
export function scoreBins(bins, k) {
  const n = bins.length - 1;
  const totals = { any: 0, all: 0, total: 0 };
  bins.forEach((count, successes) => {
    const runs = Array.from({ length: n }, (_, i) => ({ pass: i < successes }));
    for (const group of groups(runs, k)) {
      const result = gradeGroup(group);
      totals.any += count * Number(result.any);
      totals.all += count * Number(result.all);
      totals.total += count;
    }
  });
  return totals;
}
