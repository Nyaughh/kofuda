import { card, comma, PAD } from "../lib/card.js";
import { icon } from "../lib/icons.js";
import { streaks } from "../lib/github.js";
import { mix } from "../lib/themes.js";

const utc = (iso) => new Date(`${iso}T00:00:00Z`);
const n = (v) => Number(v.toFixed(1));
const days = (count) => `${comma(count)} ${count === 1 ? "day" : "days"}`;

/**
 * The contribution calendar drawn as a city block: one tile per day, weeks
 * running away to the lower right, and a column on every active day whose
 * height is how much happened. Streaks and daily figures sit beside it.
 * Half a year by default; `range=year` draws the whole year, wider.
 */
export function calendarCard(p, t, q = {}) {
  const year = q.range === "year";
  const WEEKS = year ? 53 : 26;
  const W = year ? 800 : 460;
  const H = year ? 300 : 190;
  // Half the width and half the height of one tile, and the tallest column.
  const A = year ? 6.4 : 6.2;
  const B = A / 2;
  const TALLEST = year ? 40 : 22;
  const title = q.title || "Contributions";
  const last = p.days.at(-1);
  if (!last) return card({ w: W, h: H, t, title, body: `<text class="x" x="${PAD}" y="76">Nothing here yet</text>` });

  // Sunday-first weeks, the current week last.
  const end = utc(last.date);
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - end.getUTCDay() - (WEEKS - 1) * 7);
  const startIso = start.toISOString().slice(0, 10);
  const shown = p.days.filter((d) => d.date >= startIso);
  const total = shown.reduce((s, d) => s + d.count, 0);
  const most = Math.max(...shown.map((d) => d.count));

  // Colour steps are quartiles of the active days, as on the flat heatmap.
  const active = shown.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const cut = [0.25, 0.5, 0.75].map((f) => active[Math.floor(active.length * f)] ?? 0);
  const level = (c) => (c === 0 ? 0 : 1 + cut.filter((v) => c > v).length);
  // Heights are measured against a busy day, not the busiest, so one enormous
  // day does not leave every other day flat.
  const busy = active[Math.floor(active.length * 0.97)] || 1;
  // Solid colours, not opacity: a see-through column would show the ones behind it.
  const tops = [0, 0.45, 0.62, 0.8, 1].map((k) => mix(t.soft, t.accent, k));
  const css = tops.map((c, i) => `.a${i}{fill:${c}}.b${i}{fill:${mix(c, "#000000", 0.16)}}.c${i}{fill:${mix(c, "#000000", 0.3)}}`).join("");

  // Tiles are drawn back to front. A hair of space is left around each one.
  const [a, b] = [n(A - 0.6), n(B - 0.3)];
  let tiles = "";
  let [top, bottom] = [Infinity, -Infinity];
  for (const d of shown) {
    const date = utc(d.date);
    const week = Math.floor((date - start) / 6048e5);
    const day = date.getUTCDay();
    const [cx, cy] = [(week - day) * A, (week + day) * B];
    const lv = level(d.count);
    const h = lv ? n(Math.max(2, TALLEST * Math.min(1, d.count / busy) ** 0.85)) : 0;
    if (h) {
      tiles += `<path class="b${lv}" d="M${n(cx - a)} ${n(cy - h)}l${a} ${b}v${h}l${-a} ${-b}z"/><path class="c${lv}" d="M${n(cx + a)} ${n(cy - h)}l${-a} ${b}v${h}l${a} ${-b}z"/>`;
    }
    tiles += `<path class="a${lv}" d="M${n(cx)} ${n(cy - b - h)}l${a} ${b} ${-a} ${b} ${-a} ${-b}z"/>`;
    top = Math.min(top, cy - b - h);
    bottom = Math.max(bottom, cy + b);
  }
  // Centred in the space under the heading.
  const ox = PAD + 7 * A;
  const oy = 48 + (H - 18 - 48 - (bottom - top)) / 2 - top;

  const run = streaks(p.days);
  const tx = PAD + (WEEKS + 7) * A + (year ? 48 : 22);
  const ty = year ? 128 : 72;
  const group = (y, name, label, rows) =>
    `${icon(name, tx, y - 12.5, t.accent)}<text class="l" x="${tx + 24}" y="${y}">${label}</text>` +
    rows.map(([k, v], i) => `<text class="m" x="${tx + 24}" y="${y + 19 + i * 17}">${k}</text><text class="x" x="${tx + 84}" y="${y + 19 + i * 17}">${v}</text>`).join("");

  const body = `<g transform="translate(${n(ox)} ${n(oy)})">${tiles}</g>
${group(ty, "flame", "Streak", [["Current", days(run.current.length)], ["Best", days(run.longest.length)]])}
${group(ty + 62, "commit", "Per day", [["Highest", comma(most)], ["Average", (total / shown.length).toFixed(2)]])}`;

  return card({ w: W, h: H, t, title, subtitle: `${comma(total)} in the last ${year ? "year" : "6 months"}`, defs: `<style>${css}</style>`, body });
}
