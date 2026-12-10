import { card, esc, fmt, PAD, textWidth, truncate } from "./card.js";
import { icon } from "./icons.js";
import { ago } from "./time.js";

export const clampCount = (q, fallback = 5, max = 8) => Math.min(max, Math.max(1, Number(q.count) || fallback));

/** One clip shape for every picture on a card: the corner is a share of the picture's own size. */
export const thumbClip = (id, corner) => `<clipPath id="${id}" clipPathUnits="objectBoundingBox"><rect width="1" height="1" rx="${corner}"/></clipPath>`;

/**
 * A small square picture, or a plain tile holding `fallback` when there is none.
 *
 * @param {string|null} art  a data URI
 */
export function thumb(art, x, y, size, t, { clip, corner, fallback = "" }) {
  return art
    ? `<image href="${esc(art)}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clip})"/>`
    : `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${corner}" fill="${t.soft}"/>${fallback}`;
}

/**
 * A list of one-line rows: icon, text, and a quiet note on the right. The
 * layout shared by every "latest things" card. With `thumbs`, each row leads
 * with its picture (`row.art`) instead of an icon, and rows sit further apart.
 *
 * @param {object} o
 * @param {object} o.t
 * @param {string} o.title
 * @param {string} [o.subtitle]
 * @param {{icon: string, text: string, note?: string, stars?: number, at?: number, art?: string|null}[]} o.rows
 * @param {string} o.empty   shown when there are no rows
 * @param {boolean} [o.thumbs]
 */
export function listCard({ t, title, subtitle, rows, empty, w = 460, thumbs = false }) {
  if (!rows.length) {
    return card({ w, h: 124, t, title, subtitle, body: `<text class="x" x="${PAD}" y="76">${esc(empty)}</text>` });
  }
  const pitch = thumbs ? 34 : 25;
  const first = thumbs ? 76 : 70;
  const lead = thumbs ? 26 + 12 : 26;
  const body = rows
    .map((row, i) => {
      const y = first + i * pitch;
      const note = truncate(row.note ?? (row.stars !== undefined ? `${fmt(row.stars)} ${row.stars === 1 ? "star" : "stars"}` : row.at ? ago(row.at) : ""), 150, 11.5);
      const room = w - PAD * 2 - lead - (note ? textWidth(note, 11.5) + 16 : 0);
      const mark = thumbs
        ? thumb(row.art, PAD, y - 17.5, 26, t, { clip: "th", corner: 4, fallback: icon(row.icon, PAD + 5, y - 12.5, t.muted) })
        : icon(row.icon, PAD, y - 12.5, t.accent);
      return `${mark}<text class="x" x="${PAD + lead}" y="${y}">${esc(truncate(row.text, room, 13))}</text>${note ? `<text class="m" x="${w - PAD}" y="${y}" text-anchor="end">${esc(note)}</text>` : ""}`;
    })
    .join("\n");
  const h = Math.max(124, first + (rows.length - 1) * pitch + (thumbs ? 28 : 20));
  return card({ w, h, t, title, subtitle, defs: thumbs ? thumbClip("th", 0.16) : "", body });
}
