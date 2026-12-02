import {
  ticket,
  readScan,
  dispatch,
  propose,
  moves,
  describe,
  snapshot,
  resume,
  runDesk,
} from "./examples/parcel-desk.mjs";

const desk = document.querySelector("#parcel-desk");
const local = new Map();
const key = (name) => "miko-bakery-parcel-desk-v1/" + name;
function get(name) {
  try {
    return localStorage.getItem(key(name)) ?? local.get(name);
  } catch {
    return local.get(name);
  }
}
function put(name, value) {
  local.set(name, value);
  try {
    localStorage.setItem(key(name), value);
  } catch {}
}
const jobs = {
  Model: {
    prompt: "Koko wants her parcel. Read the scan and propose one next move.",
    choices: ["follow", "ask", "close"],
    practice: [
      "teahouse.html?study=route-01#counter",
      "Predict the next word at the Token Teahouse",
    ],
  },
  Harness: {
    prompt:
      "Koko owns ticket K17. Choose which proposed lookup to send to the scanner.",
    choices: ["K71", "K17"],
    practice: [
      "first-turn.html?study=route-01#counter",
      "Check a proposed lookup at the lunchbox register",
    ],
  },
  Tool: {
    prompt:
      "Yesterday’s parcel was at Pier 2. Which record answers the customer’s question about today?",
    choices: ["today", "archive"],
    practice: [
      "potting.html?study=route-01#bench",
      "Read a soil sensor at Koko’s potting bench",
    ],
  },
  Runtime: {
    prompt:
      "The day clerk is leaving. Pack a case file, then hand it to the night clerk.",
    choices: ["ticket", "scan", "reopen"],
    practice: [
      "delivery.html?study=route-01#counter",
      "Reopen a saved order at Taiyaki Delivery School",
    ],
  },
};
const labels = {
  ...moves,
  K17: "Look up K17",
  K71: "Look up K71",
  today: "Read today’s scanner",
  archive: "Read yesterday’s sheet",
  ticket: "Pack ticket only",
  scan: "Pack ticket and scan",
  reopen: "Hand over the file",
};
const slipNames = {
  ferry: "Locker scan",
  blank: "Missing scan",
  signed: "Signed pickup",
};
let role, shift;
const part = (id) => desk.querySelector("#desk-" + id);
function paintMarks() {
  const roles = Object.keys(jobs);
  const count = roles.filter((r) => get("stamp/" + r) === "earned").length;
  part("marks").textContent = count + " of 4 job stamps";
  part("finish").hidden = count !== roles.length;
  for (const el of part("strip").children) {
    const has = get("stamp/" + el.textContent) === "earned";
    el.classList.toggle("inked", has);
    el.setAttribute(
      "aria-label",
      el.textContent + (has ? " earned" : " still to earn"),
    );
  }
}
function play(choice) {
  let earned = false,
    message;
  if (role === "Model") {
    const observation = readScan(shift, ticket);
    earned = choice === propose(observation);
    message = earned
      ? "Michi proposes “" +
        moves[choice] +
        ".” The scan supports that next step."
      : "Look again. " +
        describe(observation) +
        " Which move does that evidence support?";
  } else if (role === "Harness") {
    const result = dispatch(shift, choice);
    earned = result.reads === 1;
    message = earned
      ? "One scanner read. The harness returns “" +
        describe(result.observation) +
        "” to the model."
      : "Zero scanner reads. K71 belongs to a different guest. The harness blocks the call before it reaches the tool.";
  } else if (role === "Tool") {
    const scan = readScan(shift, ticket, choice);
    earned = scan.source === "today";
    message = earned
      ? "Today’s scanner returns “" +
        describe(scan) +
        "” Michi can use that observation."
      : "Yesterday’s sheet returned Pier 2. That was yesterday’s location. Read the current scanner to check this shift.";
  } else {
    const slot = "file/" + shift;
    if (choice === "reopen") {
      const restored = resume(get(slot), shift);
      earned = !!restored;
      message = earned
        ? "The night clerk reopened K17. " +
          describe(restored) +
          " Next move → " +
          moves[propose(restored)] +
          "."
        : "The night clerk has no saved scan for this shift. Pack the ticket with its observation, then hand it over.";
    } else {
      put(
        slot,
        snapshot(shift, choice === "scan" ? readScan(shift, ticket) : null),
      );
      message =
        choice === "scan"
          ? "Packed K17 and today’s scan. Hand the file to the next clerk to test it."
          : "Packed K17 alone. Hand it over to see what the next clerk can recover.";
    }
  }
  if (earned) put("stamp/" + role, "earned");
  part("reply").textContent = message;
  paintMarks();
}
part("choices").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-choice]");
  if (button) play(button.dataset.choice);
});
part("run").addEventListener("click", () => {
  const steps = runDesk(shift).map((text) => {
    const li = document.createElement("li");
    li.textContent = text;
    return li;
  });
  part("runlog").replaceChildren(...steps);
  part("runlog").hidden = false;
  part("runlog").focus();
});
export function showDesk(selectedRole, selectedShift) {
  role = selectedRole;
  shift = selectedShift;
  const job = jobs[role];
  part("heading").textContent = "Try the " + role.toLowerCase() + "’s job";
  part("prompt").textContent = job.prompt;
  part("clue").textContent =
    role === "Model" || role === "Runtime"
      ? slipNames[shift] + " · " + describe(readScan(shift, ticket))
      : "Customer · Koko    Pickup ticket · K17";
  part("choices").replaceChildren(
    ...job.choices.map((id) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.choice = id;
      b.textContent = labels[id];
      return b;
    }),
  );
  part("practice").href = job.practice[0];
  part("practice").textContent = job.practice[1] + " →";
  part("reply").textContent = "";
  part("runlog").replaceChildren();
  part("runlog").hidden = true;
  paintMarks();
}
