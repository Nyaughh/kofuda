import { card, comma, PAD } from "../lib/card.js";
import { hour12, hourCounts, zoned } from "../lib/time.js";

// Which six-hour stretch holds the most commits.
const PERSONAS = [
  [5, "Early Bird"],
  [11, "Daytime Coder"],
  [17, "Evening Coder"],
  [23, "Night Owl"],
];

export function persona(counts) {
  let best = { name: PERSONAS[0][1], sum: -1 };
  for (const [start, name] of PERSONAS) {
    let sum = 0;
    for (let i = 0; i < 6; i++) sum += counts[(start + i) % 24];
    if (sum > best.sum) best = { name, sum };
  }
  return best.name;
}

export function hoursCard(times, tz, t, q = {}) {
  const W = 340;
  const H = 190;
  const title = q.title || "Commit Clock";
  if (!times.length) {
    return card({ w: W, h: H, t, title, body: `<text class="x" x="${PAD}" y="76">No public commits yet</text>` });
  }

  const counts = hourCounts(times, tz);
  const max = Math.max(...counts);
  const peak = counts.indexOf(max);
  const [cx, cy, r0, len] = [PAD + 62, 116, 18, 30];

  // One spoke per hour, midnight at the top, running clockwise like a clock face.
  const spokes = counts
    .map((c, h) => {
      const l = c ? Math.max(3, (c / max) * len) : 2;
      return `<line y1="${-r0}" y2="${(-r0 - l).toFixed(1)}" stroke="${c ? t.accent : t.soft}" stroke-width="4" stroke-linecap="round"${c && h !== peak ? ` stroke-opacity=".6"` : ""} transform="rotate(${h * 15})"/>`;
    })
    .join("");
  const marks = [[0, 0, -1], [6, 1, 0], [12, 0, 1], [18, -1, 0]]
    .map(([h, dx, dy]) => `<text class="m" x="${dx * (r0 + len + 11)}" y="${dy * (r0 + len + 11) + 4}" text-anchor="middle">${h}</text>`)
    .join("");

  const tx = cx + r0 + len + 34;
  const body = `<g transform="translate(${cx} ${cy})">${spokes}${marks}</g>
<text class="l" x="${tx}" y="92" style="font-size:15px">${persona(counts)}</text>
<text class="x" x="${tx}" y="114">Peak at ${hour12(peak)}</text>
<text class="m" x="${tx}" y="134">${comma(times.length)} recent commits</text>
<text class="m" x="${tx}" y="151">${zoned(Date.now(), tz).offset}</text>`;

  return card({ w: W, h: H, t, title, body });
}
