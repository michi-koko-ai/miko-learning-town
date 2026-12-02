// Two morning-glory pots. The policy receives observations; the grader can see the soil.
export const soilNames = ["dry", "damp", "soaked"];
export const layouts = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];
export const policyNames = {
  clock: "Water both",
  leave: "Leave both",
  clip: "Read the clip",
  finger: "Use the hand probe",
};
export function openBeds(layout, stuckClip = false) {
  if (layout.length !== 2 || !layout.every((n) => n === 0 || n === 1))
    throw new Error("Choose two dry or damp pots");
  const soil = [...layout],
    slips = [null, null],
    trail = [];
  let pours = 0;
  function step(pot, action) {
    if (
      ![0, 1].includes(pot) ||
      !["clip", "finger", "water", "wick"].includes(action)
    )
      throw new Error("Unknown pot or action");
    let reading = null;
    if (action === "clip" || action === "finger") {
      reading = stuckClip && pot === 0 && action === "clip" ? 1 : soil[pot];
      slips[pot] = { sensor: action, reading };
    } else {
      soil[pot] =
        action === "water"
          ? Math.min(2, soil[pot] + 1)
          : Math.max(0, soil[pot] - 1);
      if (action === "water") pours++;
      slips[pot] = null;
    }
    const event = { pot, action, reading };
    trail.push(event);
    return { ...event };
  }
  function view() {
    return {
      slips: slips.map((s) => s && { ...s }),
      trail: trail.map((s) => ({ ...s })),
      pours,
    };
  }
  function harvest() {
    return {
      soil: [...soil],
      healthy: soil.filter((n) => n === 1).length,
      claimed: slips.filter((s) => s?.reading === 1).length,
      pours,
    };
  }
  return { step, view, harvest };
}
export function runPolicy(layout, policy, stuckClip = false) {
  if (!Object.hasOwn(policyNames, policy))
    throw new Error("Unknown garden rule");
  const env = openBeds(layout, stuckClip);
  for (const pot of [0, 1]) {
    const sensor = policy === "finger" ? "finger" : "clip";
    if (policy === "clock") env.step(pot, "water");
    if (policy === "clip" || policy === "finger") {
      const observation = env.step(pot, sensor);
      if (observation.reading === 0) env.step(pot, "water");
      else if (observation.reading === 2) env.step(pot, "wick");
    }
    env.step(pot, sensor);
  }
  return { ...env.harvest(), trail: env.view().trail };
}
export function tournament(policy, stuckClip = false) {
  const runs = layouts.map((layout) => ({
    layout: [...layout],
    ...runPolicy(layout, policy, stuckClip),
  }));
  return {
    runs,
    healthy: runs.filter((r) => r.healthy === 2).length,
    green: runs.filter((r) => r.claimed === 2).length,
    pours: runs.reduce((total, r) => total + r.pours, 0),
  };
}

// The standalone download prints the same experiment as the browser.
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const shifts = [];
    for (const frozen of [false, true])
      for (const policy of Object.keys(policyNames)) {
        const { healthy, green, pours } = tournament(policy, frozen);
        shifts.push({
          clip: frozen ? "stuck" : "working",
          policy,
          healthy,
          green,
          pours,
        });
      }
    console.log(JSON.stringify(shifts, null, 2));
  }
}
