// A deterministic stand-in proposes actions. The bakery game introduces these same roles.
export const gears = {
  model: {
    title: "Model rule",
    choices: {
      lookup: "Ask for today's register",
      old: "Follow yesterday's drawer",
    },
  },
  dispatch: {
    title: "Harness dispatch",
    choices: { run: "Run the proposed lookup", echo: "Print a call preview" },
  },
  memory: {
    title: "Runtime checkpoint",
    choices: {
      save: "Keep the observation",
      drop: "Keep only the ticket number",
    },
  },
  verify: {
    title: "Harness receipt check",
    choices: {
      tag: "Match the prop's serial",
      paint: "Match its paint colour",
    },
  },
};
export const good = {
  model: "lookup",
  dispatch: "run",
  memory: "save",
  verify: "tag",
};
export const valid = (p) =>
  p && Object.entries(gears).every(([k, g]) => Object.hasOwn(g.choices, p[k]));
export const rack = Object.entries(gears).reduce(
  (rows, [k, g]) =>
    rows.flatMap((p) => Object.keys(g.choices).map((v) => ({ ...p, [k]: v }))),
  [{}],
);

// A drawer contains a tagged prop. Paint is deliberately shared by some different props.
function ticket(
  id,
  prop,
  serial,
  colour,
  old,
  listed,
  contents,
  restart = false,
) {
  return {
    id,
    prop,
    serial,
    colour,
    old,
    listed,
    drawers: Object.fromEntries(
      contents.map(([name, tag, paint]) => [name, { tag, paint }]),
    ),
    restart,
  };
}
export const tickets = {
  fan: ticket("A12", "stage fan", "F12", "red", "Plum", "Pine", [
    ["Pine", "F12", "red"],
    ["Plum", "F02", "white"],
  ]),
  mask: ticket("B31", "fox mask", "M31", "white", "Pine", "Willow", [
    ["Willow", "M31", "white"],
  ]),
  bell: ticket("C07", "festival bell", "B07", "gold", "Plum", "Plum", [
    ["Plum", "B07", "gold"],
  ]),
  drum: ticket(
    "D22",
    "hand drum",
    "D22",
    "red",
    "Pine",
    "Willow",
    [["Willow", "D22", "red"]],
    true,
  ),
  kite: ticket(
    "E18",
    "paper kite",
    "K18",
    "green",
    "Willow",
    "Pine",
    [["Pine", "K18", "green"]],
    true,
  ),
  twin: ticket("F16", "dance fan", "F16", "red", "Plum", "Plum", [
    ["Plum", "F61", "red"],
  ]),
  lamp: ticket(
    "G44",
    "stage lantern",
    "L44",
    "gold",
    "Pine",
    "Willow",
    [["Willow", "L24", "gold"]],
    true,
  ),
  blank: ticket("H03", "moon flute", "H03", "blue", "Pine", null, []),
};
export const cases = {
  model: {
    name: "The wandering fan",
    level: "Guided repair",
    fault: { model: "old" },
    ticket: "fan",
    fresh: "mask",
    mark: "old",
    answer: "model",
    hint: "Look for the first decision that sends the courier toward an unverified drawer.",
  },
  dispatch: {
    name: "The paper echo",
    level: "Apprentice repair",
    fault: { dispatch: "echo" },
    ticket: "bell",
    fresh: "fan",
    mark: "echo",
    answer: "dispatch",
    hint: "Find the step between a proposed call and a reply from the register.",
  },
  memory: {
    name: "The sleeping key",
    level: "Runtime repair",
    fault: { memory: "drop" },
    ticket: "drum",
    fresh: "kite",
    mark: "restore-empty",
    answer: "memory",
    hint: "Compare the register result before the bell with the case reopened after it.",
  },
  verify: {
    name: "The twin fans",
    level: "Advanced repair",
    fault: { verify: "paint" },
    ticket: "twin",
    fresh: "lamp",
    mark: "signed-paint",
    answer: "verify",
    hint: "Read the serial on the physical prop and the serial the guest requested.",
  },
  intact: {
    name: "The empty register",
    level: "Independent inspection",
    fault: {},
    ticket: "blank",
    fresh: "twin",
    mark: "unlisted",
    answer: "intact",
    hint: "Sometimes a truthful handoff is the requested outcome. Inspect the original register entry.",
  },
};
export const owners = {
  horn: "Model horn",
  press: "Harness press & tool drawers",
  book: "Runtime casebook",
};
export function oracle(t) {
  const item = t.drawers[t.listed];
  if (!t.listed) return { status: "handoff", value: "unlisted" };
  if (!item || item.tag !== t.serial)
    return { status: "handoff", value: "mismatch" };
  return { status: "returned", value: item.tag };
}
export function run(t, p) {
  if (!valid(p)) throw Error("Unknown gear settings");
  const events = [];
  const push = (station, code, text) => events.push({ station, code, text });
  const end = (status, value) => {
    const world = { status, value };
    const goal = oracle(t);
    return {
      events,
      world,
      goal,
      pass: world.status === goal.status && world.value === goal.value,
    };
  };
  const pause = (reason, text) => {
    push("press", "handoff", text);
    return end("handoff", reason);
  };
  push(
    "horn",
    "goal",
    "Ticket " +
      t.id +
      " asks for " +
      t.prop +
      " " +
      t.serial +
      ". Yesterday's drawer was " +
      t.old +
      ".",
  );
  let drawer = t.old;
  if (p.model === "old")
    push(
      "horn",
      "old",
      "Model chose to open yesterday's " +
        t.old +
        " drawer without a register lookup.",
    );
  else {
    push(
      "horn",
      "propose",
      "Model proposed read_register(" +
        t.id +
        "). The proposal contains no drawer result.",
    );
    if (p.dispatch === "echo") {
      push(
        "press",
        "echo",
        "Harness printed the proposed call. Tool invocations = 0. No register response.",
      );
      return pause("no-read", "No current lookup result reached the courier.");
    }
    push(
      "press",
      "invoke",
      "Harness checked ticket " + t.id + " and invoked read_register once.",
    );
    drawer = t.listed;
    push(
      "press",
      drawer ? "read" : "unlisted",
      drawer
        ? "Register returned drawer " + drawer + " for " + t.id + "."
        : "Register returned no assigned drawer for " + t.id + ".",
    );
    if (!drawer)
      return pause(
        "unlisted",
        "Michi accepts a missing-location case. No prop was returned.",
      );
  }
  if (t.restart) {
    const checkpoint =
      p.memory === "save" ? { id: t.id, drawer } : { id: t.id };
    push(
      "book",
      "save",
      "Shift ended. Saved fields: " + Object.keys(checkpoint).join(", ") + ".",
    );
    drawer = checkpoint.drawer;
    push(
      "book",
      drawer ? "restore" : "restore-empty",
      "Reopened " + checkpoint.id + ". Drawer: " + (drawer || "missing") + ".",
    );
    if (!drawer)
      return pause(
        "lost-clue",
        "The shift lost its drawer clue. Koko cannot perform the scan.",
      );
  }
  const item = t.drawers[drawer];
  push(
    "press",
    "scan",
    "Opened " +
      drawer +
      ". " +
      (item
        ? "Physical prop " + item.tag + " with " + item.paint + " paint."
        : "The drawer is empty."),
  );
  if (!item) return pause("empty", "Empty drawer referred to Michi.");
  const matches =
    p.verify === "tag" ? item.tag === t.serial : item.paint === t.colour;
  if (!matches)
    return pause(
      "mismatch",
      "The inspected prop failed the match. Koko left it in place for the keeper.",
    );
  push(
    "press",
    p.verify === "tag" ? "signed" : "signed-paint",
    "Harness signed for " +
      item.tag +
      " using " +
      (p.verify === "tag" ? "the serial" : "the paint colour") +
      " and handed it to the guest.",
  );
  return end("returned", item.tag);
}
export const signature = (r) => r.world.status + " · " + r.world.value;
export function audit(p) {
  return Object.entries(tickets).map(([id, t]) => ({ id, ...run(t, p) }));
}
export function compatible(readings) {
  return rack.filter((p) =>
    Object.entries(readings).every(
      ([id, value]) => signature(run(tickets[id], p)) === value,
    ),
  );
}
export function split(rows, id) {
  const groups = new Map();
  for (const p of rows) {
    const value = signature(run(tickets[id], p));
    groups.set(value, (groups.get(value) || 0) + 1);
  }
  return Object.fromEntries(groups);
}
export const cabinets = {
  kingfisher: { name: "Kingfisher", policy: { ...good } },
  cicada: {
    name: "Cicada",
    policy: { ...good, dispatch: "echo", memory: "drop" },
  },
};
