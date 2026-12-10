import { esc, fmt, FONT, textWidth } from "../lib/card.js";
import { CardError } from "../lib/cache.js";
import { icon } from "../lib/icons.js";
import { streaks } from "../lib/github.js";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const yearsSince = (iso) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / (365.25 * 864e5)));

// [icon, label, value]
export const METRICS = {
  followers: ["people", "Followers", (p) => fmt(p.followers)],
  stars: ["star", "Stars", (p) => fmt(p.stars)],
  commits: ["commit", "Commits", (p) => fmt(p.commits)],
  prs: ["pr", "Pull Requests", (p) => fmt(p.prs)],
  issues: ["issue", "Issues", (p) => fmt(p.issues)],
  repos: ["repo", "Repositories", (p) => fmt(p.repos)],
  contributions: ["chart", "Contributions", (p) => fmt(p.totalContributions)],
  streak: ["flame", "Streak", (p) => plural(streaks(p.days).current.length, "day")],
  years: ["calendar", "On GitHub", (p) => plural(yearsSince(p.createdAt), "year")],
  today: ["check", "Today", (p) => plural(p.days.at(-1)?.count ?? 0, "contribution")],
};

// One number on one line: a card small enough to sit in a sentence.
export function pillCard(p, t, q = {}) {
  if (!Object.hasOwn(METRICS, q.metric)) throw new CardError(`metric can be ${Object.keys(METRICS).join(", ")}`, { cache: 3600 });
  const [name, defaultLabel, read] = METRICS[q.metric];
  const label = String(q.label ?? defaultLabel).slice(0, 40);
  const value = read(p);

  const H = 30;
  const SIZE = 12.5;
  const lx = 11 + 14 + 7;
  const vx = lx + (label ? textWidth(label, SIZE) + 6 : 0);
  const W = Math.ceil(vx + textWidth(value, SIZE) * 1.06 + 12);
  const say = esc(`${label} ${value}`.trim());

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" role="img" aria-label="${say}">
<title>${say}</title>
<style>text{font-family:${FONT};font-size:${SIZE}px}</style>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${Math.min(t.radius, H / 2)}" fill="${t.bg}" stroke="${t.hideBorder ? "none" : t.border}"/>
${icon(name, 11, 8, t.accent, 14)}
${label ? `<text x="${lx}" y="19.5" fill="${t.muted}">${esc(label)}</text>` : ""}<text x="${vx.toFixed(1)}" y="19.5" fill="${t.text}" font-weight="600">${esc(value)}</text>
</svg>`;
}
