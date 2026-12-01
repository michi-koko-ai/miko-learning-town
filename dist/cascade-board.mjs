// Draw the same route that the discrete model selected. Animation never affects scoring.
let frame = 0;
export function stopBoard() {
  cancelAnimationFrame(frame);
}
const x = { red: 125, blue: 515, spill: 320 };
function point(points, t) {
  const u = 1 - t;
  return [0, 1].map(
    (k) =>
      u * u * u * points[0][k] +
      3 * u * u * t * points[1][k] +
      3 * u * t * t * points[2][k] +
      t * t * t * points[3][k],
  );
}
const top = (lane) => [
  [320, 32],
  [320, 76],
  [x[lane], 46],
  [x[lane], 113],
];
const bottom = (lane, bin) => [
  [x[lane], 113],
  [x[lane], 148],
  [x[bin], 147],
  [x[bin], 183],
];
function star(c, cx, cy, r, angle, color) {
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 + angle,
      rad = i % 2 ? r * 0.66 : r;
    const px = cx + Math.cos(a) * rad,
      py = cy + Math.sin(a) * rad;
    if (i) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = "#694446";
  c.lineWidth = 1.5;
  c.stroke();
}
function pipe(c, points, color, width) {
  c.beginPath();
  c.moveTo(...points[0]);
  c.bezierCurveTo(...points.slice(1).flat());
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.stroke();
}
export function paintBoard(canvas, stars, tally, open, redShare) {
  stopBoard();
  if (!canvas) return;
  const c = canvas.getContext("2d");
  if (!c) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = 640 * ratio;
  canvas.height = 222 * ratio;
  c.scale(ratio, ratio);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = performance.now(),
    duration = 650,
    spread = 32;
  const bins = ["red", "spill", "blue"];
  function paint(now) {
    const t = now - start;
    c.clearRect(0, 0, 640, 222);
    const g = c.createLinearGradient(0, 0, 0, 222);
    g.addColorStop(0, "#e9ddbb");
    g.addColorStop(1, "#d8bf95");
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 222);
    c.strokeStyle = "#8d734a35";
    c.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(i * 83, 0);
      c.lineTo(i * 83 - 5, 222);
      c.stroke();
    }
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = "#a7806544";
        c.beginPath();
        c.arc(35 + i * 95 + (j % 2) * 18, 31 + j * 42, 2.1, 0, 2 * Math.PI);
        c.fill();
      }
    for (const lane of ["red", "blue"]) {
      const color = lane === "red" ? "#c87379" : "#52878e";
      const rails = [top(lane), bottom(lane, lane), bottom(lane, "spill")];
      for (const [i, rail] of rails.entries()) {
        pipe(c, rail, "#846647", 16);
        pipe(c, rail, i === 2 ? (open ? "#a59477" : "#c6b99e") : color, 10);
      }
      if (!open) {
        const [gx, gy] = point(rails[2], 0.38);
        c.fillStyle = "#564a43";
        c.fillRect(gx - 11, gy - 4, 22, 8);
      }
    }
    c.font = "bold 16px system-ui";
    c.textAlign = "center";
    c.fillStyle = "#314b50";
    c.beginPath();
    c.roundRect(265, 5, 110, 32, 10);
    c.fill();
    c.fillStyle = "white";
    c.fillText("Hopper", 320, 26);
    const arrived = { ...tally };
    for (let i = 0; i < stars.length; i++) {
      const a = stars[i],
        f = reduced ? 1 : (t - i * spread) / duration;
      if (f >= 1) continue;
      arrived[a.bin]--;
      if (f < 0) continue;
      const [px, py] =
        f < 0.5
          ? point(top(a.lane), f * 2)
          : point(bottom(a.lane, a.bin), (f - 0.5) * 2);
      star(c, px, py, 9, f * 3, a.lane === "red" ? "#ffa2a0" : "#b8e6ed");
    }
    for (const b of bins) {
      for (let i = 0; i < arrived[b]; i++) {
        const col = i % 8,
          row = Math.floor(i / 8);
        const px = x[b] - 44 + col * 12 + (row % 2) * 4,
          py = 179 - row * 10;
        if (b === "spill") {
          c.fillStyle = "#8d6956";
          c.beginPath();
          c.moveTo(px - 4, py + 2);
          c.lineTo(px + 1, py - 4);
          c.lineTo(px + 4, py + 3);
          c.fill();
        } else
          star(c, px, py, 6, i * 0.64, b === "red" ? "#ffa4ad" : "#a0e3ed");
      }
      c.fillStyle =
        b === "red" ? "#934654" : b === "blue" ? "#355f6d" : "#63564b";
      c.beginPath();
      c.roundRect(x[b] - 63, 181, 126, 31, 11);
      c.fill();
      c.fillStyle = "#fff7e0";
      c.fillText(
        { red: "Red", spill: "Spill", blue: "Blue" }[b] + " · " + arrived[b],
        x[b],
        202,
      );
    }
    for (const [lane, share] of [
      ["red", redShare],
      ["blue", 1 - redShare],
    ]) {
      c.fillStyle = "#322d31";
      c.fillText(Math.round(share * 100) + "%", x[lane], 87);
    }
    if (
      !reduced &&
      t < duration + Math.max(0, stars.length - 1) * spread &&
      stars.length
    )
      frame = requestAnimationFrame(paint);
  }
  paint(start);
}
