// The reader receives the guest's identifying details and a single printed page.
const requests = {
  first: {
    station: "Tea House",
    sheet: "Festival deliveries",
    subject: "Plum",
    column: 2,
  },
  moon: {
    station: "Moon Tower",
    sheet: "Lantern Night trains",
    edition: "8 June · current",
    subject: "Fox",
    column: 2,
  },
  bloom: {
    station: "Bloom Shrine",
    sheet: "Lantern Night trains",
    subject: "Fox",
    column: 1,
  },
  archive: {
    station: "Moon Tower",
    sheet: "Lantern Night trains",
    edition: "1 June · withdrawn",
    subject: "Crane",
    column: 2,
  },
  absent: {
    station: "Moon Tower",
    sheet: "Lantern Night trains",
    edition: "8 June · current",
    subject: "Heron",
    column: 2,
  },
};

function readPage(request, page, reader) {
  if (
    reader === "row" &&
    (request.station !== page.station ||
      request.sheet !== page.sheet ||
      (request.edition && request.edition !== page.edition))
  ) {
    return {
      kind: "retry",
      text: "This sheet has the wrong station, service or edition. Search again.",
    };
  }
  const inspected = page.rows.map((row) => row[0]);
  const row = reader === "first" ? 0 : inspected.indexOf(request.subject);
  if (row < 0)
    return {
      kind: "absent",
      names: inspected,
      text:
        request.subject +
        " has no entry among " +
        inspected.join(", ") +
        " on this sheet.",
    };
  const value = page.rows[row][request.column];
  return {
    kind: "cell",
    row,
    column: request.column,
    value,
    text: page.rows[row][0] + " → " + value,
  };
}

export function dispatch(study, config, ask) {
  const press = study.workshop[config.plate];
  const job = press.jobs.find((item) => item.id === ask.id);
  const attempt = job.moves[config.capacity - 1];
  const cart = job.order.slice(0, config.capacity);
  const selected = config.ranker === "exact" ? attempt.first : cart[0];
  const page = study.shelf.pages.find((p) => p.id === selected);
  const answer = readPage(requests[ask.id], page, config.reader);
  const rightPage = selected === ask.page;
  const grounded =
    rightPage &&
    (ask.row === null
      ? answer.kind === "absent"
      : answer.kind === "cell" &&
        answer.row === ask.row &&
        answer.column === ask.col &&
        answer.value === page.rows[ask.row][ask.col]);
  return {
    id: ask.id,
    cart,
    selected,
    answer,
    found: cart.includes(ask.page),
    targetPosition: job.order.indexOf(ask.page) + 1,
    rightPage,
    grounded,
    exactPairs: config.ranker === "exact" ? attempt.exact_pairs : 0,
  };
}

export function meetsContract(contract, config, receipts) {
  if (receipts.length !== 5 || !receipts.every((r) => r.grounded)) return false;
  // A uniform trolley holds the same maximum number of candidates for every guest.
  return contract === "pocket"
    ? config.plate === 0 &&
        config.capacity === Math.max(...receipts.map((r) => r.targetPosition))
    : config.capacity === 1;
}
