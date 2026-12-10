import { card, esc, PAD, truncate } from "../lib/card.js";
import { placeName, zoned } from "../lib/time.js";

// "23-7" means asleep from 23:00 up to 07:00.
function asleep(hour, spec) {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(spec);
  if (!m) return false;
  const [from, to] = [Number(m[1]) % 24, Number(m[2]) % 24];
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

export function clockCard(now, tz, t, q = {}) {
  const W = 340;
  const H = 124;
  const z = zoned(now, tz);
  const [cx, cy, r] = [PAD + 38, 62, 40];
  const tx = cx + r + 22;
  const room = W - tx - PAD;

  // Each hand is drawn at the right angle and then keeps turning at its real
  // speed, so the clock stays correct for as long as the page is open.
  const angle = {
    h: ((z.hour % 12) * 3600 + z.minute * 60 + z.second) / 120,
    m: (z.minute * 60 + z.second) / 10,
    s: z.second * 6,
  };
  const hand = (k, len, width, color, seconds) =>
    `<line class="hand" y2="${-len}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" transform="rotate(${angle[k].toFixed(2)})" style="animation:${k} ${seconds}s linear infinite"/>`;
  const ticks = Array.from({ length: 12 }, (_, i) => `<line y1="${-r + 5}" y2="${-r + (i % 3 ? 8 : 11)}" stroke="${t.muted}" stroke-width="${i % 3 ? 1 : 1.5}" stroke-linecap="round" transform="rotate(${i * 30})"/>`).join("");

  const sleepSpec = q.sleep ?? "0-8";
  const status = sleepSpec === "off" ? "" : asleep(z.hour, sleepSpec) ? "Probably asleep" : "Probably awake";

  const body = `<g transform="translate(${cx} ${cy})">
<circle r="${r}" stroke="${t.soft}" stroke-width="2"/>${ticks}
${hand("h", 20, 3, t.text, 43200)}${hand("m", 30, 2, t.text, 3600)}${hand("s", 33, 1, t.accent, 60)}
<circle r="2.5" fill="${t.accent}"/></g>
<text class="l" x="${tx}" y="68" style="font-size:15px">${esc(truncate(q.label || placeName(tz), room, 15.5))}</text>
<text class="x" x="${tx}" y="89">${z.weekday} · ${z.offset}</text>
<text class="m" x="${tx}" y="107">${status}</text>`;

  const css = ["h", "m", "s"].map((k) => `@keyframes ${k}{from{transform:rotate(${angle[k].toFixed(2)}deg)}to{transform:rotate(${(angle[k] + 360).toFixed(2)}deg)}}`).join("") + "@media (prefers-reduced-motion:reduce){.hand{animation:none!important}}";

  return card({ w: W, h: H, t, title: q.title || "Local Time", titleX: tx, label: `Local time in ${placeName(tz)}`, defs: `<style>${css}</style>`, body });
}
