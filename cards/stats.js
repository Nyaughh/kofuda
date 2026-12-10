import { card, esc, fmt, PAD } from "../lib/card.js";
import { icon } from "../lib/icons.js";
import { rank } from "../lib/github.js";

export function statsCard(p, t, q = {}) {
  const W = 460;
  const H = 190;
  const rows = [
    ["star", "Total Stars Earned:", p.stars],
    ["commit", "Total Commits:", p.commits],
    ["pr", "Total PRs:", p.prs],
    ["issue", "Total Issues:", p.issues],
    ["repo", "Contributed to:", p.contributedTo],
  ];
  let body = rows
    .map(([name, label, value], i) => {
      const y = 70 + i * 25;
      return `${icon(name, PAD, y - 12.5, t.accent)}<text class="l" x="${PAD + 26}" y="${y}">${label}</text><text class="l" x="${PAD + 196}" y="${y}">${esc(fmt(value))}</text>`;
    })
    .join("\n");

  if (q.hide_rank !== "1") {
    const { grade, percentile } = rank(p);
    const [cx, cy, r] = [W - PAD - 52, 112, 40];
    body += `
<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${t.soft}" stroke-width="6"/>
<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${t.title}" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="${(100 - percentile).toFixed(1)} 100" transform="rotate(-90 ${cx} ${cy})"/>
<text x="${cx}" y="${cy + 8}" text-anchor="middle" style="font-weight:700;font-size:24px;fill:${t.text}">${grade}</text>`;
  }

  return card({ w: W, h: H, t, title: q.title || "GitHub Stats", body });
}
