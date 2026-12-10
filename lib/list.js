import { card, esc, fmt, PAD, textWidth, truncate } from "./card.js";
import { icon } from "./icons.js";
import { ago } from "./time.js";

const ROW = 25;
const FIRST = 70;
const heightFor = (n) => Math.max(124, FIRST + (Math.max(1, n) - 1) * ROW + 20);

export const clampCount = (q, fallback = 5, max = 8) => Math.min(max, Math.max(1, Number(q.count) || fallback));

/**
 * A list of one-line rows: icon, text, and a quiet note on the right. The
 * layout shared by every "latest things" card.
 *
 * @param {object} o
 * @param {object} o.t
 * @param {string} o.title
 * @param {string} [o.subtitle]
 * @param {{icon: string, text: string, note?: string, stars?: number, at?: number}[]} o.rows
 * @param {string} o.empty   shown when there are no rows
 */
export function listCard({ t, title, subtitle, rows, empty, w = 460 }) {
  if (!rows.length) {
    return card({ w, h: 124, t, title, subtitle, body: `<text class="x" x="${PAD}" y="76">${esc(empty)}</text>` });
  }
  const body = rows
    .map((row, i) => {
      const y = FIRST + i * ROW;
      const note = truncate(row.note ?? (row.stars !== undefined ? `${fmt(row.stars)} ${row.stars === 1 ? "star" : "stars"}` : row.at ? ago(row.at) : ""), 150, 11.5);
      const room = w - PAD * 2 - 26 - (note ? textWidth(note, 11.5) + 16 : 0);
      return `${icon(row.icon, PAD, y - 12.5, t.accent)}<text class="x" x="${PAD + 26}" y="${y}">${esc(truncate(row.text, room, 13))}</text>${note ? `<text class="m" x="${w - PAD}" y="${y}" text-anchor="end">${esc(note)}</text>` : ""}`;
    })
    .join("\n");
  return card({ w, h: heightFor(rows.length), t, title, subtitle, body });
}
