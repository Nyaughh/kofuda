import { cached, CardError } from "./cache.js";

const USER = /^[\w-]{2,15}$/;
const PLACEHOLDER_ART = "2a96cbd8b46e442fc41c2b86b821562f"; // Last.fm's grey star
const ART_HOSTS = [".fastly.net", ".last.fm", ".lst.fm"];
const MAX_ART_BYTES = 400_000;

export function parseLastfmUser(q) {
  const user = String(q.user || q.username || process.env.DEFAULT_LASTFM_USER || "").trim();
  if (!user) throw new CardError("add ?user=your-lastfm-username");
  if (!USER.test(user)) throw new CardError("that doesn't look like a Last.fm username");
  return user;
}

// Images inside an <img>-embedded SVG cannot load from the network, so the
// cover is inlined as a data URI.
async function inlineArt(url) {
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

async function lastfm(method, user, extra = "") {
  const key = process.env.LASTFM_API_KEY;
  if (!key) throw new CardError("LASTFM_API_KEY is not set on this instance");

  const url = `https://ws.audioscrobbler.com/2.0/?method=${method}&user=${encodeURIComponent(user)}&api_key=${encodeURIComponent(key)}&format=json${extra}`;
  const res = await fetch(url, { headers: { "User-Agent": "kofuda" }, signal: AbortSignal.timeout(6000) });
  const json = await res.json().catch(() => ({}));
  if (json.error === 6) throw new CardError("couldn't find that Last.fm user", { cache: 300 });
  if (json.error === 17) throw new CardError("that Last.fm user hides their listening", { cache: 300 });
  if (!res.ok || json.error) throw new Error(json.message || `Last.fm ${res.status}`);
  return json;
}

async function loadNowPlaying(user) {
  const json = await lastfm("user.getrecenttracks", user, "&limit=1");

  const list = json.recenttracks?.track;
  const track = Array.isArray(list) ? list[0] : list;
  if (!track) return { empty: true };

  const images = track.image || [];
  const artUrl = (images.find((i) => i.size === "large") || images.at(-1))?.["#text"];
  return {
    name: track.name,
    artist: track.artist?.["#text"] || track.artist?.name || "",
    album: track.album?.["#text"] || "",
    nowPlaying: track["@attr"]?.nowplaying === "true",
    playedAt: track.date?.uts ? Number(track.date.uts) * 1000 : null,
    art: artUrl ? await inlineArt(artUrl) : null,
  };
}

export const getNowPlaying = (user) => cached(`lastfm:${user.toLowerCase()}`, 20_000, () => loadNowPlaying(user));

export const DEMO_TRACK = { name: "Plastic Love", artist: "Mariya Takeuchi", album: "Variety", nowPlaying: true, playedAt: null, art: null };

export const PERIODS = { "7day": "Last 7 days", "1month": "Last month", "3month": "Last 3 months", "6month": "Last 6 months", "12month": "Last year", overall: "All time" };

/** The user's most played artists over a Last.fm period, with play counts. */
export function getTopArtists(user, period) {
  return cached(`artists:${user.toLowerCase()}:${period}`, 30 * 60 * 1000, async () => {
    const json = await lastfm("user.gettopartists", user, `&period=${period}&limit=10`);
    const list = json.topartists?.artist || [];
    return (Array.isArray(list) ? list : [list]).map((a) => ({ name: a.name, plays: Number(a.playcount) || 0 }));
  });
}

/** The user's most played tracks over a Last.fm period, as rows for a list card. */
export function getTopTracks(user, period) {
  return cached(`tracks:${user.toLowerCase()}:${period}`, 30 * 60 * 1000, async () => {
    const json = await lastfm("user.gettoptracks", user, `&period=${period}&limit=10`);
    const list = json.toptracks?.track || [];
    return (Array.isArray(list) ? list : [list])
      .filter((track) => Number(track.playcount) > 0)
      .map((track) => ({
        icon: "note",
        text: [track.name, track.artist?.name].filter(Boolean).join(" · "),
        note: `${Number(track.playcount).toLocaleString("en-US")} plays`,
        url: /^https:\/\/www\.last\.fm\//.test(track.url || "") ? track.url : undefined,
      }));
  });
}

export const DEMO_TOP_TRACKS = [
  { icon: "note", text: "Plastic Love · Mariya Takeuchi", note: "23 plays" },
  { icon: "note", text: "Ride on Time · Tatsuro Yamashita", note: "17 plays" },
  { icon: "note", text: "Remember Summer Days · Anri", note: "14 plays" },
  { icon: "note", text: "Mayonaka no Door · Miki Matsubara", note: "11 plays" },
  { icon: "note", text: "4:00 A.M. · Taeko Onuki", note: "8 plays" },
];

export const DEMO_ARTISTS = [
  { name: "Mariya Takeuchi", plays: 64 },
  { name: "Tatsuro Yamashita", plays: 41 },
  { name: "Anri", plays: 33 },
  { name: "Taeko Onuki", plays: 22 },
  { name: "Miki Matsubara", plays: 17 },
  { name: "Junko Ohashi", plays: 9 },
];
