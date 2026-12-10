// What someone is doing right now, from ima (https://ima.lh3k.dev): a small
// tracker on each of their devices reports the music, game and app in front.
// The host is fixed by this instance, never taken from a visitor.
import { cached, CardError } from "./cache.js";
import { getJson } from "./fetch.js";
import { ago } from "./time.js";

const HANDLE = /^[a-z0-9][a-z0-9_-]{1,23}$/;
const host = () => (process.env.IMA_HOST || "https://ima.lh3k.dev").replace(/\/+$/, "");

export const IMA_RANGES = { today: "Today", week: "This Week", month: "This Month" };
const ICONS = { music: "note", game: "game", app: "app" };

export function parseImaHandle(q) {
  const handle = String(q.user || q.username || process.env.DEFAULT_IMA_USER || "").trim().replace(/^@/, "").toLowerCase();
  if (!handle) throw new CardError("add ?user=your-ima-handle");
  if (!HANDLE.test(handle)) throw new CardError("that doesn't look like an ima handle");
  return handle;
}

async function load(handle, file, privateMessage) {
  const { status, json } = await getJson(`${host()}/u/${encodeURIComponent(handle)}/${file}`);
  if (status === 404) throw new CardError("no one on ima by that name", { cache: 60 });
  if (status === 403) throw new CardError(privateMessage, { cache: 60 });
  if (status !== 200 || !json.handle) throw new Error(`ima ${status}`);
  return json;
}

/** What is live for a handle: {online, lastSeen, at, activities}. */
export const getNow = (handle) => cached(`ima:now:${handle}`, 10_000, () => load(handle, "now.json"));

/** Time per app over today, the week or the month. Only for a shared history. */
export function getTotals(handle, range) {
  return cached(`ima:${range}:${handle}`, 60_000, async () => {
    const json = await load(handle, `history.json?range=${range}&limit=1`, "that history is not shared");
    return { total: span(json.totalMs), apps: json.apps || [] };
  });
}

/** "2h 14m", "25m", or "under 1m". */
export function span(ms) {
  const mins = Math.floor((Number(ms) || 0) / 60000);
  if (mins < 1) return "under 1m";
  return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ""}`;
}

/** Top right of the card: nothing while they are around, else when they last were. */
export const seen = (now) => (now.online || !now.lastSeen ? "" : `Last seen ${ago(now.lastSeen)}`);

/** Live activities as list rows: the track, game or app, and how long it has been going. */
export function nowRows(now) {
  const order = ["music", "game", "app"];
  return [...(now.activities || [])]
    .filter((a) => a.end == null && order.includes(a.category))
    .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category))
    .map((a) => ({
      icon: ICONS[a.category],
      text: a.category === "music" ? [a.title || a.name, a.detail].filter(Boolean).join(" · ") : [a.name, a.title].filter(Boolean).join(" · "),
      note: a.category === "music" ? a.name : `for ${span((now.at || Date.now()) - a.start)}`,
    }));
}

/** Time per app as list rows, longest first. */
export const totalRows = (totals) =>
  [...totals.apps].sort((a, b) => b.ms - a.ms).map((app) => ({ icon: ICONS[app.category] || "app", text: app.name, note: span(app.ms) }));

export function demoNow() {
  const at = Date.now();
  return {
    online: true,
    lastSeen: at,
    at,
    activities: [
      { category: "music", name: "Spotify", title: "Plastic Love", detail: "Mariya Takeuchi", start: at - 2 * 60000, end: null },
      { category: "game", name: "Hollow Knight", title: null, detail: null, start: at - 47 * 60000, end: null },
      { category: "app", name: "Visual Studio Code", title: null, detail: null, start: at - 12 * 60000, end: null },
    ],
  };
}

export function demoTotals() {
  const m = 60000;
  return {
    total: "6h 41m",
    apps: [
      { category: "app", name: "Visual Studio Code", ms: 172 * m },
      { category: "music", name: "Spotify", ms: 118 * m },
      { category: "game", name: "Hollow Knight", ms: 64 * m },
      { category: "app", name: "Firefox", ms: 39 * m },
      { category: "app", name: "Windows Terminal", ms: 8 * m },
    ],
  };
}
