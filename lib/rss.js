// Latest posts from an RSS or Atom feed. A small tolerant parser: feeds in
// the wild are rarely valid XML, and only three fields are needed.
import { cached, CardError } from "./cache.js";
import { fetchPublicText } from "./fetch.js";

const NAME = /^[\w.-]{1,40}$/;
const SHORTCUTS = {
  devto: (name) => `https://dev.to/feed/${name}`,
  medium: (name) => `https://medium.com/feed/@${name}`,
};

/** The feed address a card URL asks for: ?feed=, or ?devto= / ?medium= with a username. */
export function parseFeed(q) {
  for (const [param, address] of Object.entries(SHORTCUTS)) {
    if (!q[param]) continue;
    const name = String(q[param]).trim().replace(/^@/, "");
    if (!NAME.test(name)) throw new CardError("that doesn't look like a username");
    return address(name);
  }
  if (!q.feed) throw new CardError("add ?feed=https://your-blog/rss.xml");
  try {
    const url = new URL(q.feed);
    if (url.protocol === "https:") return url.href;
  } catch {
    // Falls through to the same message.
  }
  throw new CardError("the feed needs to be an https address", { cache: 3600 });
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, e) => {
    if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? whole;
    const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });
export const clean = (raw) =>
  decode(String(raw).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"))
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
export const tag = (block, name) => block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"))?.[1] ?? "";

/** Rows for a list card from RSS <item>s or Atom <entry>s, in feed order. */
export function parseItems(xml) {
  return [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)]
    .slice(0, 12)
    .map(([, , block]) => {
      // Atom links are attributes; prefer the one for readers over rel="self".
      const links = [...block.matchAll(/<link\b([^>]*)>/gi)].map((m) => m[1]).filter((attrs) => /href=/i.test(attrs));
      const link = links.find((a) => /rel=["']alternate["']/i.test(a)) ?? links.find((a) => !/rel=/i.test(a)) ?? links[0];
      const at = Date.parse(clean(tag(block, "pubDate") || tag(block, "published") || tag(block, "updated") || tag(block, "dc:date")));
      return {
        icon: "doc",
        text: clean(tag(block, "title")),
        url: clean(link?.match(/href=["']([^"']+)["']/i)?.[1] ?? tag(block, "link")),
        at: Number.isNaN(at) ? undefined : at,
      };
    })
    .filter((item) => item.text);
}

export const getPosts = (feed) => cached(`rss:${feed}`, 30 * 60 * 1000, async () => parseItems(await fetchPublicText(feed)));

const site = (host) => host.split(".").slice(-2).join(".");

/**
 * A post's link, but only when it stays on the feed's own site. Card URLs can
 * name any feed, so without this the redirect would send people anywhere.
 */
export function postLink(feed, link) {
  try {
    const url = new URL(link);
    return /^https?:$/.test(url.protocol) && site(url.hostname) === site(new URL(feed).hostname) ? url.href : null;
  } catch {
    return null;
  }
}

export const DEMO_POSTS = [
  { icon: "doc", text: "Serving README cards from one small function", at: Date.now() - 3 * 864e5 },
  { icon: "doc", text: "What a contribution graph does not tell you", at: Date.now() - 19 * 864e5 },
  { icon: "doc", text: "Notes on caching things you do not control", at: Date.now() - 47 * 864e5 },
  { icon: "doc", text: "A year of scrobbling everything", at: Date.now() - 95 * 864e5 },
];
