import { race } from "./examples/komichi.mjs";
self.onmessage = ({ data }) => self.postMessage(race(data));
