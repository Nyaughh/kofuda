// Pictures for music cards. An <img>-embedded SVG cannot load anything from
// the network, so every picture is fetched here and inlined as a data URI.
import { cached } from "./cache.js";
import { getJson } from "./fetch.js";

const DAY = 24 * 60 * 60 * 1000;
const PLACEHOLDER_ART = "2a96cbd8b46e442fc41c2b86b821562f"; // Last.fm's grey star
const ART_HOSTS = [".fastly.net", ".last.fm", ".lst.fm", ".mzstatic.com", ".dzcdn.net"];
const MAX_ART_BYTES = 400_000;

/** The picture at a known image host as a data URI, or null. */
export async function inlineArt(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !ART_HOSTS.some((h) => u.hostname.endsWith(h)) || url.includes(PLACEHOLDER_ART)) return null;
    const res = await fetch(u, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !/^image\/(png|jpeg|gif|webp)$/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_ART_BYTES) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Names compared without case, accents, spaces or punctuation. */
export const sameName = (a, b) => {
  const plain = (s) => String(s ?? "").normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return plain(a) !== "" && plain(a) === plain(b);
};

const within = (promise, ms) => Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))]).catch(() => null);

// Apple's catalogue search needs no key. Only a result by the same artist
// counts, so a cover is never one for somebody else's song.
async function coverFromCatalogue(artist, track) {
  const { json } = await getJson(`https://itunes.apple.com/search?${new URLSearchParams({ term: `${artist} ${track}`, entity: "song", limit: "5" })}`);
  const hit = (json.results || []).find((r) => sameName(r.artistName, artist) && r.artworkUrl100);
  return hit ? inlineArt(hit.artworkUrl100.replace(/\/\d+x\d+bb\./, "/64x64bb.")) : null;
}

/**
 * A small album cover for a track. `known` loads the cover the music service
 * itself has, when it has one; the catalogue search is the fallback.
 */
export function getTrackCover(artist, track, known) {
  return within(
    cached(`cover:${artist}|${track}`.toLowerCase(), DAY, async () => (known && (await known().catch(() => null))) || (await coverFromCatalogue(artist, track))),
    6000,
  );
}

/** A small picture of an artist, from Deezer's keyless search, or null. */
export function getArtistPicture(name) {
  return within(
    cached(`artistpic:${name}`.toLowerCase(), DAY, async () => {
      const { json } = await getJson(`https://api.deezer.com/search/artist?${new URLSearchParams({ q: name, limit: "5" })}`);
      const hit = (json.data || []).find((a) => sameName(a.name, name));
      // An artist without a picture has an address with no picture id in it.
      const url = hit?.picture_medium || "";
      return url && !url.includes("/artist//") ? inlineArt(url.replace(/\/\d+x\d+-/, "/96x96-")) : null;
    }),
    6000,
  );
}
