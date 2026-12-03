const { createReadTool } = await import(
  process.env.PI_READ_ENTRY || "@earendil-works/pi-coding-agent"
);
import { mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const dir = await mkdtemp(join(tmpdir(), "fude-pi-"));
const file = join(dir, "parade.txt");
await writeFile(file, "Lantern parade meets at Willow Bridge");
const disk = createReadTool(dir);
let draft = "Lantern parade meets at Koi Pond";
const editor = createReadTool(dir, {
  operations: {
    access: async (p) => assert.equal(p, file),
    readFile: async (p) => {
      assert.equal(p, file);
      return Buffer.from(draft);
    },
  },
});
const read = async (tool) =>
  (await tool.execute("menu-ticket", { path: "parade.txt" })).content[0].text;
const records = [await read(disk), await read(editor)];
draft = "Lantern parade meets at Moon Garden";
records.push(await read(editor), await read(disk));
await writeFile(file, draft);
records.push(await read(disk));
assert.deepEqual(records, [
  "Lantern parade meets at Willow Bridge",
  "Lantern parade meets at Koi Pond",
  "Lantern parade meets at Moon Garden",
  "Lantern parade meets at Willow Bridge",
  "Lantern parade meets at Moon Garden",
]);
console.log(JSON.stringify(records));
