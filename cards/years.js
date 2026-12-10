import { card, comma, fmt, PAD } from "../lib/card.js";

// One bar per year on GitHub.
export function yearsCard(p, t, q = {}) {
  const W = 340;
  const H = 190;
  const title = q.title || "Contributions by Year";

  const byYear = new Map();
  for (const d of p.days) byYear.set(d.date.slice(0, 4), (byYear.get(d.date.slice(0, 4)) || 0) + d.count);
  const years = [...byYear].slice(-10);
  const total = years.reduce((s, [, n]) => s + n, 0);
  if (!total) {
    return card({ w: W, h: H, t, title, body: `<text class="x" x="${PAD}" y="76">Nothing here yet</text>` });
  }

  const max = Math.max(...years.map(([, n]) => n));
  const slot = Math.min(52, (W - PAD * 2) / years.length);
  const bar = Math.min(36, slot - 8);
  const [base, tallest] = [156, 76];
  const body = years
    .map(([year, n], i) => {
      const x = PAD + i * slot;
      const mid = (x + bar / 2).toFixed(1);
      const h = n ? Math.max(2, (n / max) * tallest) : 0;
      return `<rect x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${bar.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, h / 2)}" fill="${t.accent}"/>
<text class="m" x="${mid}" y="${(base - h - 6).toFixed(1)}" text-anchor="middle">${fmt(n)}</text><text class="m" x="${mid}" y="${base + 17}" text-anchor="middle">${slot < 36 ? `'${year.slice(2)}` : year}</text>`;
    })
    .join("\n");

  return card({ w: W, h: H, t, title, subtitle: years.length > 1 ? `${comma(total)} total` : "", body });
}
