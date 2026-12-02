const reader = document.getElementById("reader");
const station = document.getElementById("reader-station");
let model,
  loading = false;
function setup() {
  station.innerHTML =
    '<div class="ink-bench"><div><div id="digit-grid" class="digit-grid" role="img"></div><p id="digit-label"></p></div><div><label>Claim slip <select id="digit-choice">' +
    model.samples
      .map((r, i) => '<option value="' + i + '">Ticket ' + r.row + "</option>")
      .join("") +
    '</select></label><label>Paper shutter <input id="shutter" type="range" min="0" max="6" step="2" value="0"></label><output for="shutter" id="width"></output><div id="digit-scores"></div></div></div><div id="reader-result" class="receipt" role="status"></div>';
  function paint() {
    const sample =
      model.samples[Number(document.getElementById("digit-choice").value)];
    const width = Number(document.getElementById("shutter").value);
    const visible = sample.pixels.map((p, i) => (i % 8 < width ? 0 : p));
    const weights = model.centers.map((center) =>
      Math.exp(
        -center.reduce((sum, c, i) => sum + (visible[i] - c) ** 2, 0) /
          (64 * model.temperature),
      ),
    );
    const total = weights.reduce((a, b) => a + b, 0);
    const scores = weights.map((w) => Math.floor((1000 * w) / total));
    const set = scores.flatMap((score, i) =>
      score >= model.cutoff ? [i] : [],
    );
    const grid = document.getElementById("digit-grid");
    grid.innerHTML = visible
      .map((x, i) =>
        i % 8 < width
          ? '<i class="paper"></i>'
          : '<i style="--ink:' + x / 16 + '"></i>',
      )
      .join("");
    grid.setAttribute(
      "aria-label",
      "Handwritten digit " +
        sample.label +
        " with " +
        width +
        " left columns covered",
    );
    document.getElementById("digit-label").textContent =
      "Verified digit · " + sample.label;
    document.getElementById("width").textContent =
      width + " of 8 columns covered";
    document.getElementById("digit-scores").innerHTML = scores
      .map(
        (v, i) =>
          '<div data-score="' +
          v +
          '">Digit ' +
          i +
          ' <meter aria-label="Digit ' +
          i +
          ' score" min="0" max="1000" value="' +
          v +
          '"></meter> <b>' +
          v +
          "</b></div>",
      )
      .join("");
    const shift = model.totals.find((t) => t.width === width);
    const action =
      set.length === 0
        ? "Empty set → call the clerk"
        : set.length === 1
          ? "One digit → send to locker " + set[0]
          : "Several digits → ask the guest";
    document.getElementById("reader-result").innerHTML =
      "<b>" +
      action +
      ".</b><p>Shift ledger · " +
      shift.covered +
      " of " +
      model.split[2] +
      " covered · " +
      shift.solo +
      " solo · " +
      shift.ask +
      " ask · " +
      shift.clerk +
      " clerk.</p>";
  }
  station.addEventListener("input", paint);
  paint();
}
async function load() {
  if (model || loading) return;
  loading = true;
  try {
    const response = await fetch(
      new URL("suzune-reader.json", import.meta.url),
    );
    if (!response.ok) throw Error("model");
    model = await response.json();
    setup();
  } catch {
    model = null;
    station.innerHTML =
      '<p role="status">The reader data could not be opened.</p><button type="button" class="tile">Reopen the ticket tray</button>';
    station.querySelector("button").onclick = load;
  } finally {
    loading = false;
  }
}
reader.addEventListener("toggle", () => {
  if (reader.open) load();
});
if (reader.open) load();
