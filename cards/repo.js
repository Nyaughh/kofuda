import { card, esc, fmt, PAD, textWidth, truncate } from "../lib/card.js";
import { icon } from "../lib/icons.js";

// Greedy word wrap on estimated widths, capped at two lines.
function wrap(text, maxPx, size) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size) <= maxPx) {
      line = next;
    } else if (lines.length === 1) {
      line = truncate(next, maxPx, size);
      break;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(truncate(line, maxPx, size));
  return lines.slice(0, 2);
}

export function repoCard(repo, t, q = {}) {
  const W = 400;
  // desc= gives the card its own description, for a repository without one
  // on GitHub or to say it differently; desc=0 leaves it out.
  const about = q.desc === "0" ? "" : String(q.desc || repo.description || "").trim().slice(0, 200);
  const lines = about ? wrap(about, W - PAD * 2, 13) : [];
  const footY = 68 + lines.length * 19 + (lines.length ? 8 : 0);
  const H = footY + 24;
  const lang = repo.primaryLanguage;

  let x = PAD;
  let footer = "";
  if (lang) {
    footer += `<circle cx="${x + 5}" cy="${footY - 4.5}" r="5" fill="${lang.color || t.muted}"/><text class="x" x="${x + 16}" y="${footY}">${esc(lang.name)}</text>`;
    x += 16 + textWidth(lang.name, 13) + 18;
  }
  for (const [name, value] of [["star", repo.stargazerCount], ["fork", repo.forkCount]]) {
    footer += `${icon(name, x, footY - 11.5, t.accent, 14)}<text class="x" x="${x + 19}" y="${footY}">${fmt(value)}</text>`;
    x += 19 + textWidth(fmt(value), 13) + 16;
  }

  const body = `${icon("repo", PAD, 24, t.accent)}
${lines.map((l, i) => `<text class="x" x="${PAD}" y="${64 + i * 19}">${esc(l)}</text>`).join("")}
${footer}`;

  return card({ w: W, h: H, t, title: truncate(q.title || repo.name, W - PAD * 2 - 24, 16.5), titleX: PAD + 24, body });
}
