import { esc, PAD, textWidth, truncate } from "./card.js";

/**
 * A segmented bar with a two-column legend under it: the layout shared by the
 * languages and artists cards.
 *
 * @param {object} o
 * @param {number} o.w        card width
 * @param {object} o.t        resolved theme
 * @param {{name: string, value: number, note: string, color: string, opacity?: number}[]} o.items
 */
export function shareBar({ w, t, items }) {
  const total = items.reduce((sum, i) => sum + i.value, 0);
  const barW = w - PAD * 2;
  const colW = barW / 2;
  const paint = (i) => `fill="${i.color}"${i.opacity && i.opacity < 1 ? ` fill-opacity="${i.opacity}"` : ""}`;

  let x = 0;
  const segments = items
    .map((i) => {
      const segW = (i.value / total) * barW;
      const rect = `<rect x="${(PAD + x).toFixed(2)}" y="58" width="${segW.toFixed(2)}" height="8" ${paint(i)}/>`;
      x += segW;
      return rect;
    })
    .join("");

  const legend = items
    .map((item, i) => {
      const lx = PAD + (i % 2) * (colW + 4);
      const ly = 98 + Math.floor(i / 2) * 27;
      const name = truncate(item.name, colW - 26 - textWidth(item.note, 11.5), 13);
      return `<circle cx="${lx + 5}" cy="${ly - 4.5}" r="5" ${paint(item)}/><text class="x" x="${lx + 17}" y="${ly}">${esc(name)}<tspan class="m" dx="5">${esc(item.note)}</tspan></text>`;
    })
    .join("\n");

  return {
    h: 109 + Math.max(1, Math.ceil(items.length / 2)) * 27,
    defs: `<clipPath id="bar"><rect x="${PAD}" y="58" width="${barW}" height="8" rx="4"/></clipPath>`,
    body: `<g clip-path="url(#bar)"><rect x="${PAD}" y="58" width="${barW}" height="8" fill="${t.soft}"/>${segments}</g>\n${legend}`,
  };
}
