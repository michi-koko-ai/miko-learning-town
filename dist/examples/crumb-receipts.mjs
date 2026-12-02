import {
  orders,
  modelProposal,
  dispatch,
  checkpoint,
  resume,
} from "./breakfast-order.mjs";

export const windows = [
  { id: "plum-bell", name: "Plum Bell", fault: "source" },
  { id: "rice-bell", name: "Rice Bell", fault: "case" },
  { id: "cream-bell", name: "Cream Bell", fault: "reply" },
];

export function replayWindow(window, repair, order) {
  const active = (component) =>
    window.fault === component && repair !== component;
  const oldTray = { ...order, stock: 1, price: 1 };
  const call = modelProposal(order, null);
  const lookup = dispatch(call, order, [active("source") ? oldTray : order]);
  const observed = {
    ...lookup.observation,
    edition: active("source") ? "Yesterday" : "Today",
  };
  const oldSlip = {
    bun: order.bun,
    stock: oldTray.stock,
    price: oldTray.price,
    edition: "Yesterday",
  };
  const saved = checkpoint(order, active("case") ? oldSlip : observed);
  const received = resume(order, saved);
  const final = active("reply")
    ? { answer: "offer" }
    : modelProposal(order, received);
  // Grade against the guest's budget and the signed tray, independently of the model.
  let expected = "offer";
  if (order.stock === 0) expected = "sold-out";
  else if (order.price > order.budget) expected = "over-budget";
  const matchesLiveTray = (slip) =>
    slip?.edition === "Today" &&
    slip.bun === order.bun &&
    slip.stock === order.stock &&
    slip.price === order.price;
  return {
    call,
    observed,
    received,
    answer: final.answer,
    expected,
    passed:
      matchesLiveTray(observed) &&
      matchesLiveTray(received) &&
      final.answer === expected,
  };
}

export function checkWindow(window, repair) {
  return orders.map((order) => ({
    order,
    run: replayWindow(window, repair, order),
  }));
}
