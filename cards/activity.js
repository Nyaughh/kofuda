import { card, comma, PAD } from "../lib/card.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Monotone cubic interpolation: a smooth line that never dips below a point,
// so quiet days do not render as negative contributions.
function smoothPath(pts) {
  const n = pts.length;
  if (n < 3) return `M${pts.map((p) => p.join(",")).join("L")}`;
  const slope = [];
  for (let i = 0; i < n - 1; i++) slope.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  const tan = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    tan.push(slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i]));
  }
  tan.push(slope[n - 2]);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (pts[i + 1][0] - pts[i][0]) / 3;
    d += `C${(pts[i][0] + dx).toFixed(1)},${(pts[i][1] + tan[i] * dx).toFixed(1)} ${(pts[i + 1][0] - dx).toFixed(1)},${(pts[i + 1][1] - tan[i + 1] * dx).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}

// Round the top of the scale up so the middle gridline is a whole number.
function niceMax(v) {
  if (v <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(v / 2));
  const unit = [1, 2, 3, 4, 5, 10].find((u) => u * step * 2 >= v);
  return unit * step * 2;
}

export function activityCard(p, t, q = {}) {
  const W = 800;
  const H = 232;
  const span = Math.min(90, Math.max(7, Number(q.days) || 31));
  const days = p.days.slice(-span);
  const total = days.reduce((s, d) => s + d.count, 0);
  const title = q.title || "Activity";
  if (days.length < 2) {
    return card({ w: W, h: H, t, title, body: `<text class="x" x="${PAD}" y="76">Nothing to chart yet</text>` });
  }

  const [x0, x1, y0, y1] = [PAD + 30, W - PAD, 68, 184];
  const max = niceMax(Math.max(...days.map((d) => d.count)));
  const px = (i) => x0 + (i / (days.length - 1)) * (x1 - x0);
  const py = (v) => y1 - (v / max) * (y1 - y0);
  const line = smoothPath(days.map((d, i) => [px(i), py(d.count)]));

  const grid = [0, max / 2, max]
    .map((v) => `<line x1="${x0}" x2="${x1}" y1="${py(v)}" y2="${py(v)}" stroke="${t.soft}"/><text class="m" x="${x0 - 10}" y="${py(v) + 4}" text-anchor="end">${v}</text>`)
    .join("");

  const every = Math.ceil(days.length / 7);
  const labels = days
    .map((d, i) => {
      if ((days.length - 1 - i) % every) return "";
      const [, m, dd] = d.date.split("-").map(Number);
      const anchor = i === days.length - 1 ? "end" : i === 0 ? "start" : "middle";
      return `<text class="m" x="${px(i).toFixed(1)}" y="${y1 + 20}" text-anchor="${anchor}">${MONTHS[m - 1]} ${dd}</text>`;
    })
    .join("");

  const body = `${grid}${labels}
<path d="${line}" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

  return card({ w: W, h: H, t, title, subtitle: `${comma(total)} in the last ${days.length} days`, body });
}
