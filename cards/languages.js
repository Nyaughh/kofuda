import { card, PAD } from "../lib/card.js";
import { shareBar } from "../lib/sharebar.js";

export function languagesCard(p, t, q = {}, { title: heading = "Most Used Languages", empty = "No public code yet" } = {}) {
  const W = 340;
  const hide = new Set(String(q.hide || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean));
  const count = Math.min(10, Math.max(1, Number(q.count) || 6));
  const langs = p.langs.filter((l) => !hide.has(l.name.toLowerCase())).slice(0, count);
  const total = langs.reduce((sum, l) => sum + l.size, 0);
  const title = q.title || heading;

  if (!total) {
    return card({ w: W, h: 190, t, title, body: `<text class="x" x="${PAD}" y="76">${empty}</text>` });
  }
  const bar = shareBar({
    w: W,
    t,
    items: langs.map((l) => ({ name: l.name, value: l.size, color: l.color, note: `${((l.size / total) * 100).toFixed(2)}%` })),
  });
  return card({ w: W, h: bar.h, t, title, defs: bar.defs, body: bar.body });
}
