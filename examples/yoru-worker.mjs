// Each instance owns one desk and learns about other desks only through messages.
import { applyAt, canRing, counters, newCounter } from "./yoru-quay.mjs";
const node = typeof process !== "undefined" && Boolean(process.versions?.node);
const port = node
  ? (await import("node:worker_threads")).parentPort
  : globalThis;
let name, desk;
port.addEventListener("message", ({ data }) => {
  try {
    let sent = [];
    if (data.init) {
      if (name || !counters.includes(data.init))
        throw Error("Unknown or already open counter");
      name = data.init;
      desk = newCounter(name);
    } else {
      if (!desk) throw Error("Open the counter first");
      const next = applyAt(name, desk, data.move);
      desk = next.desk;
      sent = next.sent;
    }
    port.postMessage({
      name,
      desk,
      sent,
      mayClose: name === "bell" && canRing(desk),
    });
  } catch (e) {
    port.postMessage({ error: e.message });
  }
});
port.start?.();
