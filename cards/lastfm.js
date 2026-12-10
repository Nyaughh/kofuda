import { card, esc, PAD, truncate } from "../lib/card.js";
import { icon } from "../lib/icons.js";

function ago(ms) {
  const mins = Math.max(1, Math.round((Date.now() - ms) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function lastfmCard(track, t, q = {}) {
  const W = 460;
  const H = 124;
  if (track.empty) {
    return card({ w: W, h: H, t, title: q.title || "Last.fm", body: `<text class="x" x="${PAD}" y="76">Nothing scrobbled yet</text>` });
  }

  // The album cover sits on the left; a plain tile stands in when Last.fm has none.
  const size = 84;
  const [ax, ay] = [PAD - 4, 20];
  const tx = ax + size + 18;
  const room = W - tx - PAD;
  const status = track.nowPlaying ? "Now Playing" : track.playedAt ? `Last Played · ${ago(track.playedAt)}` : "Last Played";

  const cover = track.art
    ? `<image href="${esc(track.art)}" x="${ax}" y="${ay}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#art)"/>`
    : `<rect x="${ax}" y="${ay}" width="${size}" height="${size}" rx="6" fill="${t.soft}"/>${icon("note", ax + size / 2 - 14, ay + size / 2 - 14, t.muted, 28)}`;

  const body = `${cover}
${icon("note", tx, 24, t.accent)}
<text class="l" x="${tx}" y="68" style="font-size:15px">${esc(truncate(track.name, room, 15.5))}</text>
<text class="x" x="${tx}" y="89">${esc(truncate(track.artist, room, 13))}</text>
<text class="m" x="${tx}" y="107">${esc(truncate(track.album, room, 11.5))}</text>`;

  return card({
    w: W,
    h: H,
    t,
    title: q.title || status,
    titleX: tx + 23,
    label: `${status}: ${track.name} by ${track.artist}`,
    defs: track.art ? `<clipPath id="art"><rect x="${ax}" y="${ay}" width="${size}" height="${size}" rx="6"/></clipPath>` : "",
    body,
  });
}
