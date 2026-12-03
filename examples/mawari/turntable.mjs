export const paradeOrders = [
  { words: ["Michi", "follows", "Koko"], leader: "Koko", follower: "Michi" },
  { words: ["Koko", "follows", "Michi"], leader: "Michi", follower: "Koko" },
  { words: ["Koko", "leads", "Michi"], leader: "Koko", follower: "Michi" },
];

export function quarterTurn(vector, steps) {
  if (!Number.isInteger(steps))
    throw new TypeError("Choose a whole quarter turn.");
  const [x, y] = vector;
  return [
    [x, y],
    [-y, x],
    [-x, -y],
    [y, -x],
  ][((steps % 4) + 4) % 4];
}

export function pairScore(query, key, queryPosition, keyPosition) {
  const [qx, qy] = quarterTurn(query, queryPosition);
  const [kx, ky] = quarterTurn(key, keyPosition);
  return qx * kx + qy * ky;
}

// A serving prefix may be reused only within a compatible model and cache setup.
// Here the workshop fixes that setup and returns the shared ordered token count.
export function commonPrefixLength(left, right) {
  const limit = Math.min(left.length, right.length);
  let shared = 0;
  while (shared < limit && left[shared] === right[shared]) shared++;
  return shared;
}

export function redeemCheckpoint(writeAt, readAt) {
  const earlier = ["tool menu", "Willow"];
  const current = ["tool menu", "Cedar"];
  const endpoints = { menu: 1, gate: 2 };
  if (!Object.hasOwn(endpoints, writeAt) || !Object.hasOwn(endpoints, readAt))
    throw Error("Choose a menu or gate endpoint.");
  const saved = earlier.slice(0, endpoints[writeAt]);
  const wanted = current.slice(0, endpoints[readAt]);
  if (saved.length !== wanted.length)
    return {
      hit: false,
      reason:
        "The reader asked for an endpoint the earlier request never stored.",
    };
  if (commonPrefixLength(saved, wanted) !== wanted.length)
    return {
      hit: false,
      reason:
        "The saved endpoint includes Willow, while the new one includes Cedar.",
    };
  return {
    hit: true,
    reason:
      "Both checkpoints end at the same saved tool menu. The runtime can process Cedar as the new continuation.",
  };
}
