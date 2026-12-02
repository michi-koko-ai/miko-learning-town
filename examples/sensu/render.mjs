import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { stripVTControlCharacters } from "node:util";
import assert from "node:assert/strict";
const base = process.argv[2];
if (!base)
  throw new Error(
    "Pass the absolute directory of your pi-coding-agent 0.79.3 installation.",
  );
const imp = (rel) => import(pathToFileURL(path.join(base, rel)));
const { ToolExecutionComponent } = await imp(
  "dist/modes/interactive/components/tool-execution.js",
);
const { initTheme } = await imp("dist/modes/interactive/theme/theme.js");
const { Text } = await imp("node_modules/@earendil-works/pi-tui/dist/index.js");
initTheme("dark", false);
const cases = JSON.parse(
  fs.readFileSync(new URL("captures.json", import.meta.url), "utf8"),
);
const displays = [];
for (const wiring of ["details", "content"]) {
  const c = cases.find((x) => x.wiring === wiring);
  for (const view of ["fallback", "custom"]) {
    const def =
      view === "custom"
        ? {
            name: "read_gate",
            label: "Gate slip",
            renderResult(result, options) {
              const d = result.details;
              return new Text(
                options.isPartial
                  ? "Turning " + d.animation
                  : "Ticket " + d.ticket + " · stamp " + d.stamp,
                0,
                0,
              );
            },
          }
        : undefined;
    const tool = new ToolExecutionComponent(
      "read_gate",
      "call_0",
      {},
      { showImages: false },
      def,
      { requestRender() {} },
      process.cwd(),
    );
    tool.setArgsComplete();
    tool.markExecutionStarted();
    tool.updateResult({ ...c.updates[0], isError: false }, true);
    const lines = () =>
      tool
        .render(65)
        .map(stripVTControlCharacters)
        .map((s) => s.trim())
        .filter(Boolean);
    const partial = lines();
    tool.updateResult({ ...c.ends[0], isError: false }, false);
    const complete = lines();
    if (view === "custom") {
      assert(partial.some((x) => x.includes("PAPER_SPIN")));
      assert(
        complete.some(
          (x) => x.includes("GATE_PEAR") && x.includes("PAW_WISTERIA"),
        ),
      );
    } else {
      assert.equal(
        complete.join("").includes("GATE_PEAR"),
        wiring === "content",
      );
      assert(!complete.join("").includes("PAW_WISTERIA"));
    }
    displays.push({ wiring, view, partial, complete });
  }
}
fs.writeFileSync(
  new URL("renders.json", import.meta.url),
  JSON.stringify(displays, null, 2),
);
console.log(
  "PASS 4 real Pi tool component renders at 65 columns, fallback vs custom, partial vs final.",
);
