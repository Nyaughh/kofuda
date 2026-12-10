import { card, comma, esc, PAD, truncate } from "../lib/card.js";
import { thumb, thumbClip } from "../lib/list.js";
import { shareBar } from "../lib/sharebar.js";

// Artists have no colour of their own, so they take steps of the accent.
export const STEPS = [1, 0.82, 0.66, 0.52, 0.4, 0.3, 0.24, 0.19, 0.15, 0.12];

const TITLE = "Most Played Artists";
const none = (w, t, title) => card({ w, h: 190, t, title, body: `<text class="x" x="${PAD}" y="76">Nothing scrobbled in this period</text>` });

export function artistsCard(artists, t, q = {}, period = "") {
  const W = 340;
  const count = Math.min(10, Math.max(1, Number(q.count) || 6));
  const top = artists.filter((a) => a.plays > 0).slice(0, count);
  const title = q.title || TITLE;

  if (!top.length) return none(W, t, title);
  const bar = shareBar({
    w: W,
    t,
    items: top.map((a, i) => ({ name: a.name, value: a.plays, color: t.accent, opacity: STEPS[i], note: comma(a.plays) })),
  });
  return card({ w: W, h: bar.h, t, title, subtitle: period, defs: bar.defs, body: bar.body });
}

/**
 * The same artists as names beside their pictures, in two columns and in
 * order of plays: no bar and no counts. An artist without a picture gets a
 * plain round tile with their initial.
 */
export function artistFacesCard(artists, t, q = {}, period = "") {
  const W = 460;
  const SIZE = 32;
  const PITCH = 42;
  const count = Math.min(8, Math.max(1, Number(q.count) || 6));
  const top = artists.filter((a) => a.plays > 0).slice(0, count);
  const title = q.title || TITLE;

  if (!top.length) return none(W, t, title);
  const column = (W - PAD * 2) / 2;
  const rows = Math.ceil(top.length / 2);
  const body = top
    .map((a, i) => {
      const x = PAD + (i % 2) * column;
      const y = 58 + Math.floor(i / 2) * PITCH;
      const initial = `<text class="m" x="${x + SIZE / 2}" y="${y + SIZE / 2 + 4}" text-anchor="middle">${esc([...a.name][0]?.toUpperCase() ?? "")}</text>`;
      return `${thumb(a.art, x, y, SIZE, t, { clip: "face", corner: SIZE / 2, fallback: initial })}<text class="x" x="${x + SIZE + 12}" y="${y + SIZE / 2 + 4.5}">${esc(truncate(a.name, column - SIZE - 24, 13))}</text>`;
    })
    .join("\n");
  return card({ w: W, h: Math.max(124, 58 + rows * PITCH + 6), t, title, subtitle: period, defs: thumbClip("face", 0.5), body });
}
