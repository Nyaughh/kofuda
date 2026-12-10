import { card, PAD } from "../lib/card.js";
import { hour12, weekGrid, WEEKDAYS } from "../lib/time.js";

const sum = (list) => list.reduce((a, b) => a + b, 0);
const busiest = (list) => list.indexOf(Math.max(...list));

// A week of commits: one row per weekday, one cell per hour.
export function habitsCard(times, tz, t, q = {}) {
  const W = 460;
  const H = 190;
  const title = q.title || "Commit Habits";
  if (!times.length) {
    return card({ w: W, h: H, t, title, body: `<text class="x" x="${PAD}" y="76">No public commits yet</text>` });
  }

  const grid = weekGrid(times, tz);
  // Shades are quartiles of the busy cells, as on the heatmap.
  const active = grid.flat().filter(Boolean).sort((a, b) => a - b);
  const cut = [0.25, 0.5, 0.75].map((f) => active[Math.floor(active.length * f)] ?? 0);
  const opacity = [1, 0.35, 0.55, 0.78, 1];

  const CELL = 12.5;
  const x0 = PAD + 34;
  const y0 = 56;
  const step = (W - PAD - x0 - CELL) / 23;

  let cells = "";
  grid.forEach((row, day) => {
    const y = (y0 + day * step).toFixed(1);
    cells += `<text class="m" x="${PAD}" y="${(y0 + day * step + 10).toFixed(1)}">${WEEKDAYS[day].slice(0, 3)}</text>`;
    row.forEach((count, hour) => {
      const level = count === 0 ? 0 : 1 + cut.filter((v) => count > v).length;
      cells += `<rect x="${(x0 + hour * step).toFixed(1)}" y="${y}" width="${CELL}" height="${CELL}" rx="2" fill="${level ? t.accent : t.soft}"${level && level < 4 ? ` fill-opacity="${opacity[level]}"` : ""}/>`;
    });
  });
  const hours = [0, 6, 12, 18].map((h) => `<text class="m" x="${(x0 + h * step).toFixed(1)}" y="${(y0 + 7 * step + 9).toFixed(1)}">${hour12(h)}</text>`).join("");

  const day = WEEKDAYS[busiest(grid.map(sum))];
  const peak = busiest(grid[0].map((_, hour) => sum(grid.map((row) => row[hour]))));
  return card({ w: W, h: H, t, title, subtitle: `Mostly ${day}s, around ${hour12(peak)}`, body: `${cells}${hours}` });
}
