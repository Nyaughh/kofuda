import { card, comma, PAD } from "../lib/card.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKS = 53;
const STEP = 14;
const CELL = 11;

const utc = (iso) => new Date(`${iso}T00:00:00Z`);

export function heatmapCard(p, t, q = {}) {
  const W = 800;
  const H = 200;
  const title = q.title || "Contributions";
  const last = p.days.at(-1);
  if (!last) return card({ w: W, h: H, t, title, body: `<text class="x" x="${PAD}" y="76">Nothing here yet</text>` });

  // Columns are Sunday-first weeks; the last column is the current week.
  const end = utc(last.date);
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - end.getUTCDay() - (WEEKS - 1) * 7);
  const startIso = start.toISOString().slice(0, 10);
  const days = p.days.filter((d) => d.date >= startIso);
  const total = days.reduce((s, d) => s + d.count, 0);

  // Levels are quartiles of the active days, so one huge day does not flatten
  // the rest of the year into the palest shade.
  const active = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const cut = [0.25, 0.5, 0.75].map((f) => active[Math.floor(active.length * f)] ?? 0);
  const level = (c) => (c === 0 ? 0 : 1 + cut.filter((v) => c > v).length);
  const opacity = [1, 0.35, 0.55, 0.78, 1];
  const cell = (x, y, lv) => `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2" fill="${lv ? t.accent : t.soft}"${lv && lv < 4 ? ` fill-opacity="${opacity[lv]}"` : ""}/>`;

  const x0 = W - PAD - (WEEKS - 1) * STEP - CELL;
  const y0 = 70;
  let cells = "";
  let months = "";
  let lastMonth = -1;
  let lastLabelCol = -4;
  for (const d of days) {
    const date = utc(d.date);
    const col = Math.floor((date - start) / 6048e5);
    const x = x0 + col * STEP;
    cells += cell(x, y0 + date.getUTCDay() * STEP, level(d.count));
    if (date.getUTCMonth() !== lastMonth) {
      // Skip a label that would collide with the previous one.
      if (lastMonth !== -1 && col - lastLabelCol >= 3) {
        months += `<text class="m" x="${x}" y="${y0 - 8}">${MONTHS[date.getUTCMonth()]}</text>`;
        lastLabelCol = col;
      }
      lastMonth = date.getUTCMonth();
    }
  }

  const ly = y0 + 7 * STEP + 6;
  const lx = W - PAD - 30 - 5 * STEP;
  const legend = `<text class="m" x="${lx - 6}" y="${ly + 9.5}" text-anchor="end">Less</text>${opacity.map((_, i) => cell(lx + i * STEP, ly, i)).join("")}<text class="m" x="${W - PAD}" y="${ly + 9.5}" text-anchor="end">More</text>`;

  return card({ w: W, h: H, t, title, subtitle: `${comma(total)} in the last year`, body: `${months}${cells}${legend}` });
}
