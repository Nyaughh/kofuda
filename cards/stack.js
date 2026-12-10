import { card, esc, PAD } from "../lib/card.js";

const TILE = 40;
const GAP = 13;
const PER_ROW = 8;

// A row of brand icons in the theme's own colours.
export function stackCard(icons, t, q = {}) {
  const title = q.title || "Tech Stack";
  const columns = Math.min(PER_ROW, icons.length);
  const W = columns === PER_ROW ? 460 : Math.max(220, PAD * 2 + columns * TILE + (columns - 1) * GAP);
  const rows = Math.ceil(icons.length / PER_ROW);

  const body = icons
    .map((brand, i) => {
      const x = PAD + (i % PER_ROW) * (TILE + GAP);
      const y = 56 + Math.floor(i / PER_ROW) * (TILE + GAP);
      const mark = brand.d
        ? `<path d="${brand.d}" fill="${t.accent}" transform="translate(${x + 9} ${y + 9}) scale(${22 / 24})"/>`
        : `<text class="l" x="${x + TILE / 2}" y="${y + 25}" text-anchor="middle">${esc(brand.name.slice(0, 2))}</text>`;
      return `<g><title>${esc(brand.name)}</title><rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="8" fill="${t.soft}"/>${mark}</g>`;
    })
    .join("\n");

  return card({ w: W, h: 56 + rows * TILE + (rows - 1) * GAP + 20, t, title, label: `${title}: ${icons.map((b) => b.name).join(", ")}`, body });
}
