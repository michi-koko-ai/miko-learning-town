import {
  counters,
  ends,
  parse,
  quiet,
  quietRoute,
  returnRoute,
  rejoinRoute,
  explore,
} from "./yoru-quay.mjs";
export const routes = {
  cross: [...quietRoute, ...returnRoute],
  rejoin: rejoinRoute,
};
function request(worker, message, node) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      if (node) {
        worker.off("message", reply);
        worker.off("error", fail);
        worker.off("exit", exited);
      } else {
        worker.removeEventListener("message", receive);
        worker.removeEventListener("error", fail);
      }
    };
    const reply = (data) => {
      cleanup();
      if (data.error) reject(Error(data.error));
      else resolve(data);
    };
    const receive = (e) => reply(e.data),
      fail = (e) => {
        cleanup();
        reject(Error(e.message || "The worker stopped."));
      };
    const exited = () =>
      fail(Error("The worker closed before returning a receipt."));
    const timer = setTimeout(
      () => fail(Error("The night counter did not answer.")),
      12000,
    );
    if (node) {
      worker.once("message", reply);
      worker.once("error", fail);
      worker.once("exit", exited);
    } else {
      worker.addEventListener("message", receive);
      worker.addEventListener("error", fail);
    }
    try {
      worker.postMessage(message);
    } catch (error) {
      fail(error);
    }
  });
}
export async function runCrew(which = "cross") {
  if (!Object.hasOwn(routes, which)) throw Error("Choose cross or rejoin");
  const node =
    typeof process !== "undefined" && Boolean(process.versions?.node);
  const WorkerClass = node
    ? (await import("node:worker_threads")).Worker
    : globalThis.Worker;
  const workers = {},
    desks = {},
    river = [],
    receipts = [];
  let mayClose = false;
  try {
    for (const n of counters) {
      const worker = new WorkerClass(
        new URL("./yoru-worker.mjs", import.meta.url),
        { type: "module", name: n },
      );
      workers[n] = worker;
      const ready = await request(worker, { init: n }, node);
      desks[n] = ready.desk;
    }
    for (const move of routes[which]) {
      const { kind } = parse(move),
        name = ends(move)[1];
      if (kind !== "run") {
        const i = river.indexOf(move);
        if (i < 0) throw Error("Cannot deliver a letter outside the river");
        river.splice(i, 1);
      }
      const ack = await request(workers[name], { move }, node);
      desks[name] = ack.desk;
      river.push(...ack.sent);
      if (name === "bell") mayClose = ack.mayClose;
      receipts.push({
        move,
        name,
        sent: ack.sent,
        desks: structuredClone(desks),
        river: [...river],
        applicationQuiet: quiet({ desks, river }),
        keeperMayClose: mayClose,
      });
    }
    return {
      runtime: node ? "Node worker threads" : "browser module workers",
      route: which,
      workers: counters.length,
      receipts,
    };
  } finally {
    await Promise.all(Object.values(workers).map((w) => w.terminate()));
  }
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  const { realpath } = await import("node:fs/promises");
  const entry = await realpath(process.argv[1]).catch(() => null);
  if (entry && import.meta.url === pathToFileURL(entry).href)
    console.log(
      JSON.stringify(
        process.argv.includes("--atlas")
          ? explore()
          : await runCrew(
              process.argv.includes("--rejoin") ? "rejoin" : "cross",
            ),
        null,
        2,
      ),
    );
}
