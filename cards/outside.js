import { card, PAD } from "../lib/card.js";
import { shareBar } from "../lib/sharebar.js";
import { STEPS } from "./artists.js";

// "14 hrs 25 mins" as "14h 25m", short enough for a two-column legend.
const brief = (text) => text.replace(/ hrs?/, "h").replace(/ mins?/, "m").replace(/ secs?/, "s");

// Coding time per language from WakaTime, drawn like the languages card.
export function codingCard(data, t, q = {}, range = "") {
  const W = 340;
  const count = Math.min(10, Math.max(1, Number(q.count) || 6));
  const top = data.languages.slice(0, count);
  const title = q.title || "Coding Time";
  if (!top.length) {
    return card({ w: W, h: 190, t, title, subtitle: range, body: `<text class="x" x="${PAD}" y="76">No public coding time in this period</text>` });
  }
  const bar = shareBar({
    w: W,
    t,
    items: top.map((l, i) => ({ name: l.name, value: l.percent, color: t.accent, opacity: STEPS[i], note: brief(l.text) || `${l.percent.toFixed(1)}%` })),
  });
  return card({ w: W, h: bar.h, t, title, subtitle: data.total || range, defs: bar.defs, body: bar.body });
}
