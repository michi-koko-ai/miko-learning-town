import { bridges, has, places } from "./examples/chidori.mjs";
export function paths(open) {
  const ctx = document
    .getElementById("basin")
    .querySelector("canvas")
    .getContext("2d");
  ctx.clearRect(0, 0, 1200, 800);
  for (const [i, [a, b]] of bridges.entries()) {
    const [ax, ay] = places[a],
      [bx, by] = places[b];
    let x = ax * 12,
      y = ay * 8,
      u = bx * 12,
      v = by * 8;
    const len = Math.hypot(u - x, v - y),
      dx = (u - x) / len,
      dy = (v - y) / len;
    const offset = i === 4 || i === 5 ? 17 : 0;
    x += dx * 29 - dy * offset;
    y += dy * 29 + dx * offset;
    u -= dx * 37 + dy * offset;
    v -= dy * 37 - dx * offset;
    const closed = !has(open, i);
    ctx.strokeStyle = closed ? "#923d4b" : "#674e34";
    ctx.lineWidth = 13;
    ctx.setLineDash(closed ? [12, 17] : []);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!closed) {
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#c4915c";
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#ffe0a6";
      ctx.setLineDash([3, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const cx = (x + u) / 2,
      cy = (y + v) / 2;
    ctx.lineWidth = closed ? 10 : 5;
    ctx.strokeStyle = closed ? "#ffe3c8" : "#fff4b5";
    ctx.beginPath();
    if (closed) {
      ctx.moveTo(cx - 10, cy - 10);
      ctx.lineTo(cx + 10, cy + 10);
      ctx.moveTo(cx - 10, cy + 10);
      ctx.lineTo(cx + 10, cy - 10);
    } else {
      ctx.moveTo(cx - dx * 12 - dy * 7, cy - dy * 12 + dx * 7);
      ctx.lineTo(cx + dx * 6, cy + dy * 6);
      ctx.lineTo(cx - dx * 12 + dy * 7, cy - dy * 12 - dx * 7);
    }
    ctx.stroke();
  }
}
