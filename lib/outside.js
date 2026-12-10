// Public, keyless data from places other than GitHub and Last.fm.
import { cached, CardError } from "./cache.js";
import { getJson } from "./fetch.js";
import { clean, tag } from "./rss.js";

const HOUR = 60 * 60 * 1000;
const HANDLE = /^[\w.-]{1,40}$/;

export function parseHandle(q, site) {
  const name = String(q.user || q.username || "").trim().replace(/^@/, "");
  if (!name) throw new CardError(`add ?user=your-${site}-username`);
  if (!HANDLE.test(name)) throw new CardError("that doesn't look like a username");
  return name;
}

export const WAKA_RANGES = { last_7_days: "Last 7 days", last_30_days: "Last 30 days", last_6_months: "Last 6 months", last_year: "Last year", all_time: "All time" };

/** Coding time per language. Needs the profile's stats to be public on WakaTime. */
export function getCodingTime(user, range) {
  return cached(`waka:${user.toLowerCase()}:${range}`, HOUR, async () => {
    const { status, json } = await getJson(`https://wakatime.com/api/v1/users/${encodeURIComponent(user)}/stats/${range}`);
    if (status === 404) throw new CardError("couldn't find that WakaTime user", { cache: 300 });
    if (status === 401 || status === 403) throw new CardError("that WakaTime profile isn't public", { cache: 300 });
    if (!json.data) throw new Error(`WakaTime ${status}`);
    return {
      total: json.data.human_readable_total || "",
      languages: (json.data.languages || []).filter((l) => l.percent > 0).map((l) => ({ name: l.name, percent: l.percent, text: l.text || "" })),
    };
  });
}

export const DEMO_CODING = {
  total: "31 hrs 12 mins",
  languages: [
    { name: "TypeScript", percent: 46.2, text: "14 hrs 25 mins" },
    { name: "Rust", percent: 21.4, text: "6 hrs 41 mins" },
    { name: "Python", percent: 14.9, text: "4 hrs 39 mins" },
    { name: "CSS", percent: 9.1, text: "2 hrs 50 mins" },
    { name: "Markdown", percent: 5.3, text: "1 hr 39 mins" },
    { name: "TOML", percent: 3.1, text: "58 mins" },
  ],
};

const STEAM_NAME = /^[\w-]{2,32}$/;

/** A Steam profile as its custom URL name, or its 17-digit id. */
export function parseSteam(q) {
  const who = String(q.user || q.username || q.id || "").trim();
  if (!who) throw new CardError("add ?user=your-steam-profile-name");
  if (!STEAM_NAME.test(who)) throw new CardError("use the name or number from your Steam profile address");
  return who;
}

/**
 * Status and recently played games from the profile's public XML, which needs
 * no key. Games only appear when the profile's game details are public.
 */
export function getSteam(who) {
  return cached(`steam:${who.toLowerCase()}`, 15 * 60 * 1000, async () => {
    const path = /^\d{17}$/.test(who) ? `profiles/${who}` : `id/${encodeURIComponent(who)}`;
    const res = await fetch(`https://steamcommunity.com/${path}/?xml=1`, { headers: { "User-Agent": "kofuda" }, signal: AbortSignal.timeout(7000) });
    const xml = await res.text();
    if (/<error>/.test(xml)) throw new CardError("couldn't find that Steam profile", { cache: 300 });
    if (!res.ok || !/<profile>/.test(xml)) throw new Error(`Steam ${res.status}`);
    if (tag(xml, "privacyState") !== "public") throw new CardError("that Steam profile is private", { cache: 300 });

    const state = clean(tag(xml, "onlineState"));
    // "In-Game<br/>Portal 2": the game is the second line of the message.
    const playing = state === "in-game" ? clean(tag(xml, "stateMessage").replace(/<!\[CDATA\[|\]\]>/g, "").split(/<br\s*\/?>/i)[1] ?? "") : "";
    return {
      status: playing ? `Playing ${playing}` : state === "offline" ? "Offline" : "Online",
      games: [...xml.matchAll(/<mostPlayedGame>([\s\S]*?)<\/mostPlayedGame>/g)].map(([, game]) => {
        const link = clean(tag(game, "gameLink"));
        return {
          icon: "game",
          text: clean(tag(game, "gameName")),
          note: `${clean(tag(game, "hoursPlayed"))} hrs · ${clean(tag(game, "hoursOnRecord"))} total`,
          url: link.startsWith("https://steamcommunity.com/app/") ? link : undefined,
        };
      }),
    };
  });
}

export const DEMO_STEAM = {
  status: "Playing Hades II",
  games: [
    { icon: "game", text: "Hades II", note: "11.4 hrs · 86 total" },
    { icon: "game", text: "Balatro", note: "6.2 hrs · 142 total" },
    { icon: "game", text: "Stardew Valley", note: "3.8 hrs · 310 total" },
    { icon: "game", text: "Mini Motorways", note: "0.9 hrs · 27 total" },
  ],
};

// Simple Icons, pinned to a major version so a slug never changes under a README.
const ICONS = "https://cdn.jsdelivr.net/npm/simple-icons@16/icons";
const ALIASES = {
  js: "javascript", ts: "typescript", node: "nodedotjs", nodejs: "nodedotjs", next: "nextdotjs", nextjs: "nextdotjs", nuxt: "nuxt", vue: "vuedotjs", vuejs: "vuedotjs",
  tailwind: "tailwindcss", postgres: "postgresql", mongo: "mongodb", golang: "go", k8s: "kubernetes", cpp: "cplusplus", html: "html5", py: "python", gcp: "googlecloud",
};

/** "Node.js" and "C++" as Simple Icons names them: "nodedotjs", "cplusplus". */
export function iconSlug(name) {
  const slug = String(name).trim().toLowerCase().replace(/\+/g, "plus").replace(/\./g, "dot").replace(/&/g, "and").replace(/#/g, "sharp").replace(/[^a-z0-9]/g, "");
  return Object.hasOwn(ALIASES, slug) ? ALIASES[slug] : slug;
}

const PATH = /^[\dMmLlHhVvCcSsQqTtAaZzEe.,\s-]{1,30000}$/;

/** One brand icon as {name, d} on a 24 by 24 grid, or {name} alone if there is no such icon. */
export function getBrandIcon(name) {
  const slug = iconSlug(name);
  const missing = { name: String(name).trim() };
  if (!slug) return Promise.resolve(missing);
  return cached(`icon:${slug}`, 7 * 24 * HOUR, async () => {
    const res = await fetch(`${ICONS}/${slug}.svg`, { headers: { "User-Agent": "kofuda" }, signal: AbortSignal.timeout(6000) });
    if (res.status === 404) return missing;
    if (!res.ok) throw new Error(`icons ${res.status}`);
    const svg = await res.text();
    const d = svg.match(/<path d="([^"]+)"/)?.[1];
    return d && PATH.test(d) ? { name: svg.match(/<title>([^<]{1,60})<\/title>/)?.[1] ?? missing.name, d } : missing;
  }).catch(() => missing);
}
