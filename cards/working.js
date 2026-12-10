import { card, esc, PAD, truncate } from "../lib/card.js";
import { icon } from "../lib/icons.js";

function ago(ms) {
  const mins = Math.max(1, Math.round((Date.now() - ms) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days}d ago` : `${Math.round(days / 30)}mo ago`;
}

export function workingCard(push, t, q = {}) {
  const W = 460;
  const H = 124;
  const title = q.title || "Working On";
  if (push.empty) {
    return card({ w: W, h: H, t, title, body: `<text class="x" x="${PAD}" y="76">No recent public pushes</text>` });
  }

  const room = W - PAD * 2;
  const where = [`Pushed ${ago(push.at)}`, push.branch].filter(Boolean).join(" · ");
  const body = `${icon("repo", PAD, 55.5, t.accent)}
<text class="l" x="${PAD + 24}" y="68" style="font-size:15px">${esc(truncate(push.repo, room - 24, 15.5))}</text>
<text class="x" x="${PAD}" y="89">${esc(truncate(push.message || "Commit details unavailable", room, 13))}</text>
<text class="m" x="${PAD}" y="107">${esc(truncate(where, room, 11.5))}</text>`;

  return card({ w: W, h: H, t, title, label: `${title}: ${push.repo}`, body });
}
