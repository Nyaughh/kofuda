import { getArtistPicture, getTrackCover, inlineArt } from "./art.js";
import { cached, CardError } from "./cache.js";

const USER = /^[\w-]{2,15}$/;

export function parseLastfmUser(q) {
  const user = String(q.user || q.username || process.env.DEFAULT_LASTFM_USER || "").trim();
  if (!user) throw new CardError("add ?user=your-lastfm-username");
  if (!USER.test(user)) throw new CardError("that doesn't look like a Last.fm username");
  return user;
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

  const artUrl = largest(track.image, "large");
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

const largest = (images, size) => ((images || []).find((i) => i.size === size) || (images || []).at(-1))?.["#text"];

/**
 * The user's most played artists over a Last.fm period, with play counts.
 * With `pictures`, each of the first eight also gets a picture, or null.
 */
export function getTopArtists(user, period, { pictures = false } = {}) {
  return cached(`artists:${user.toLowerCase()}:${period}:${pictures}`, 30 * 60 * 1000, async () => {
    const json = await lastfm("user.gettopartists", user, `&period=${period}&limit=10`);
    const list = json.topartists?.artist || [];
    const artists = (Array.isArray(list) ? list : [list]).map((a) => ({ name: a.name, plays: Number(a.playcount) || 0 }));
    if (pictures) await Promise.all(artists.slice(0, 8).map(async (a) => (a.art = await getArtistPicture(a.name))));
    return artists;
  });
}

// Last.fm's own cover for a track is the one on the album it files it under.
async function knownCover(user, artist, track) {
  const json = await lastfm("track.getInfo", user, `&artist=${encodeURIComponent(artist)}&track=${encodeURIComponent(track)}&autocorrect=1`);
  const url = largest(json.track?.album?.image, "medium");
  // The same picture as a JPEG is a fraction of the PNG's size.
  return url ? inlineArt(url.replace(/\.png$/, ".jpg")) : null;
}

/**
 * The user's most played tracks over a Last.fm period, as rows for a list
 * card. With `covers`, each of the first eight rows has `art`: a cover, or
 * null when none was found.
 */
export function getTopTracks(user, period, { covers = false } = {}) {
  return cached(`tracks:${user.toLowerCase()}:${period}:${covers}`, 30 * 60 * 1000, async () => {
    const json = await lastfm("user.gettoptracks", user, `&period=${period}&limit=10`);
    const list = json.toptracks?.track || [];
    const tracks = (Array.isArray(list) ? list : [list]).filter((track) => Number(track.playcount) > 0);
    const art = covers ? await Promise.all(tracks.slice(0, 8).map((track) => getTrackCover(track.artist?.name || "", track.name, () => knownCover(user, track.artist?.name || "", track.name)))) : [];
    return tracks.map((track, i) => ({
      icon: "note",
      text: [track.name, track.artist?.name].filter(Boolean).join(" · "),
      note: `${Number(track.playcount).toLocaleString("en-US")} plays`,
      url: (track.url || "").startsWith("https://www.last.fm/") ? track.url : undefined,
      ...(covers ? { art: art[i] ?? null } : {}),
    }));
  });
}

const SAMPLE_TRACKS = [
  ["Plastic Love", "Mariya Takeuchi", 23],
  ["Ride on Time", "Tatsuro Yamashita", 17],
  ["Remember Summer Days", "Anri", 14],
  ["Mayonaka no Door", "Miki Matsubara", 11],
  ["4:00 A.M.", "Taeko Onuki", 8],
];

const SAMPLE_ARTISTS = [
  { name: "Mariya Takeuchi", plays: 64 },
  { name: "Tatsuro Yamashita", plays: 41 },
  { name: "Anri", plays: 33 },
  { name: "Taeko Onuki", plays: 22 },
  { name: "Miki Matsubara", plays: 17 },
  { name: "Junko Ohashi", plays: 9 },
];

/** Sample rows for an instance with no Last.fm key, shaped like getTopTracks. */
export async function demoTopTracks({ covers = false } = {}) {
  const art = covers ? await Promise.all(SAMPLE_TRACKS.map(([name, artist]) => getTrackCover(artist, name))) : [];
  return SAMPLE_TRACKS.map(([name, artist, plays], i) => ({ icon: "note", text: `${name} · ${artist}`, note: `${plays} plays`, ...(covers ? { art: art[i] ?? null } : {}) }));
}

/** Sample artists, shaped like getTopArtists. */
export async function demoTopArtists({ pictures = false } = {}) {
  const art = pictures ? await Promise.all(SAMPLE_ARTISTS.map((a) => getArtistPicture(a.name))) : [];
  return SAMPLE_ARTISTS.map((a, i) => ({ ...a, ...(pictures ? { art: art[i] ?? null } : {}) }));
}
