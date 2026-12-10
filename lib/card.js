// Shared SVG frame and text helpers. Cards are served as <img>, so everything
// must be self-contained: no external fonts, images or scripts.

export const FONT = `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif`;
export const PAD = 24;
export const TITLE_Y = 37;

const XML = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) =>
  String(s ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/[&<>"']/g, (c) => XML[c]);

const trim = (x) => x.toFixed(1).replace(/\.0$/, "");
export const fmt = (n) => {
  n = Number(n) || 0;
  if (n >= 1e6) return `${trim(n / 1e6)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (n >= 1e3) return `${trim(n / 1e3)}k`;
  return String(n);
};
export const comma = (n) => (Number(n) || 0).toLocaleString("en-US");

// No font metrics server-side, so widths are estimated per character class.
export function textWidth(str, size = 13) {
  let units = 0;
  for (const ch of String(str)) {
    if (ch.codePointAt(0) > 0x2e80) units += 1;
    else if ("ilIjtf.,:;'|! ".includes(ch)) units += 0.32;
    else if ("mwMW@".includes(ch)) units += 0.88;
    else if (ch >= "A" && ch <= "Z") units += 0.68;
    else units += 0.56;
  }
  return units * size;
}

export function truncate(str, maxPx, size = 13) {
  str = String(str ?? "");
  if (textWidth(str, size) <= maxPx) return str;
  let out = "";
  for (const ch of str) {
    if (textWidth(`${out}${ch}…`, size) > maxPx) break;
    out += ch;
  }
  return `${out.trimEnd()}…`;
}

/**
 * @param {object} o
 * @param {number} o.w
 * @param {number} o.h
 * @param {object} o.t          resolved theme
 * @param {string} [o.title]    heading, top left; the same size on every card
 * @param {number} [o.titleX]   heading x, when an icon or cover sits before it
 * @param {string} [o.subtitle] small muted text, top right
 * @param {string} o.body
 * @param {string} [o.defs]
 * @param {string} [o.label]    accessible name when there is no title
 */
export function card({ w, h, t, title, titleX = PAD, subtitle, body, defs = "", label }) {
  const name = esc(label || title || "card");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="${name}">
<title>${name}</title>${defs.startsWith("<style>") ? `\n${defs}` : defs ? `\n<defs>${defs}</defs>` : ""}
<style>text{font-family:${FONT}}.t{font-weight:600;font-size:16px;fill:${t.title}}.x{font-size:13px;fill:${t.text}}.l{font-weight:600;font-size:13.5px;fill:${t.text}}.m{font-size:11.5px;fill:${t.muted}}.n{font-weight:600;font-size:22px;fill:${t.text}}</style>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${Math.min(t.radius, h / 2)}" fill="${t.bg}" stroke="${t.hideBorder ? "none" : t.border}"/>
${title ? `<text class="t" x="${titleX}" y="${TITLE_Y}">${esc(title)}</text>` : ""}${subtitle ? `<text class="m" x="${w - PAD}" y="${TITLE_Y}" text-anchor="end">${esc(subtitle)}</text>` : ""}
${body}
</svg>`;
}

export function errorCard(t, message) {
  return card({ w: 460, h: 92, t, title: "Unavailable", body: `<text class="x" x="${PAD}" y="66">${esc(truncate(message, 410, 13))}</text>` });
}
