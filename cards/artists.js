import { card, comma, PAD } from "../lib/card.js";
import { shareBar } from "../lib/sharebar.js";

// Artists have no colour of their own, so they take steps of the accent.
export const STEPS = [1, 0.82, 0.66, 0.52, 0.4, 0.3, 0.24, 0.19, 0.15, 0.12];

export function artistsCard(artists, t, q = {}, period = "") {
  const W = 340;
  const count = Math.min(10, Math.max(1, Number(q.count) || 6));
  const top = artists.filter((a) => a.plays > 0).slice(0, count);
  const title = q.title || "Most Played Artists";

  if (!top.length) {
    return card({ w: W, h: 190, t, title, body: `<text class="x" x="${PAD}" y="76">Nothing scrobbled in this period</text>` });
  }
  const bar = shareBar({
    w: W,
    t,
    items: top.map((a, i) => ({ name: a.name, value: a.plays, color: t.accent, opacity: STEPS[i], note: comma(a.plays) })),
  });
  return card({ w: W, h: bar.h, t, title, subtitle: period, defs: bar.defs, body: bar.body });
}
