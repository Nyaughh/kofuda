import { card, comma, PAD } from "../lib/card.js";
import { icon } from "../lib/icons.js";
import { streaks } from "../lib/github.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso, withYear) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ""}`;
};
const range = (s) => {
  if (!s.length) return "None yet";
  const sameYear = s.start.slice(0, 4) === s.end.slice(0, 4);
  return s.start === s.end ? day(s.start, true) : `${day(s.start, !sameYear)} – ${day(s.end, true)}`;
};

export function streakCard(p, t, q = {}) {
  const W = 460;
  const H = 158;
  const { current, longest } = streaks(p.days);
  const first = p.days.find((d) => d.count > 0);

  const items = [
    ["flame", "Current Streak", current.length, range(current)],
    ["trophy", "Longest Streak", longest.length, range(longest)],
    ["commit", "Contributions", p.totalContributions, first ? `Since ${day(first.date, true)}` : ""],
  ];
  const colW = (W - PAD * 2) / 3;
  const body = items
    .map(([name, label, value, sub], i) => {
      const x = PAD + i * colW;
      return `${icon(name, x, 59.5, t.accent)}<text class="l" x="${x + 23}" y="72">${label}</text><text class="n" x="${x}" y="106">${comma(value)}</text><text class="m" x="${x}" y="128">${sub}</text>`;
    })
    .join("\n");

  return card({ w: W, h: H, t, title: q.title || "Streak", body });
}
