import test from "node:test";
import assert from "node:assert/strict";
import { GET } from "../api/[card].js";
import { sameName } from "../lib/art.js";
import { fetchPublicText } from "../lib/fetch.js";
import { nowRows, parseImaHandle, seen, span, totalRows } from "../lib/ima.js";
import { listCard } from "../lib/list.js";
import { iconSlug, parseSteam } from "../lib/outside.js";
import { ROUTES } from "../lib/routes.js";
import { parseFeed, parseItems, postLink } from "../lib/rss.js";
import { resolveTheme } from "../lib/themes.js";
import { weekGrid } from "../lib/time.js";
import { artistFacesCard } from "../cards/artists.js";
import { habitsCard } from "../cards/habits.js";
import { languagesCard } from "../cards/languages.js";
import { pillCard } from "../cards/pill.js";
import { repoCard } from "../cards/repo.js";
import { stackCard } from "../cards/stack.js";
import { yearsCard } from "../cards/years.js";

const t = resolveTheme({});
const profile = {
  followers: 24,
  stars: 1200,
  createdAt: "2020-03-01T00:00:00Z",
  days: [
    { date: "2024-12-30", count: 4 },
    { date: "2025-06-01", count: 10 },
    { date: "2026-01-02", count: 0 },
    { date: "2026-01-03", count: 3 },
  ],
};

test("a list card draws one row per item and shortens long text", () => {
  const svg = listCard({
    t,
    title: "Things",
    empty: "Nothing",
    rows: [
      { icon: "pr", text: "x".repeat(200), note: "repo" },
      { icon: "star", text: "one/two", stars: 1 },
      { icon: "star", text: "three/four", stars: 12345 },
    ],
  });
  assert.equal(svg.match(/class="x"/g).length, 3);
  assert.match(svg, /x+…<\/text>/);
  assert.match(svg, />1 star</);
  assert.match(svg, />12k stars</);
  assert.match(svg, /height="140"/);
});

test("an empty list says so", () => {
  assert.match(listCard({ t, title: "Things", empty: "Nothing here", rows: [] }), />Nothing here</);
});

test("RSS items give title, link and date", () => {
  const items = parseItems(`<rss><channel><title>Blog</title>
    <item><title><![CDATA[Tom & Jerry <em>again</em>]]></title><link>https://blog.example/a</link><pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate></item>
    <item><title>Less &lt; more &#8212; a note</title><link>https://blog.example/b</link></item>
  </channel></rss>`);
  assert.deepEqual(items.map((i) => i.text), ["Tom & Jerry again", "Less < more — a note"]);
  assert.equal(items[0].url, "https://blog.example/a");
  assert.equal(items[0].at, Date.UTC(2026, 11, 7, 10));
  assert.equal(items[1].at, undefined);
});

test("Atom entries use the link meant for readers", () => {
  const [entry] = parseItems(`<feed><entry><title type="html">Hello</title>
    <link rel="self" href="https://blog.example/feed/1.atom"/><link rel="alternate" href="https://blog.example/hello"/>
    <updated>2026-12-01T00:00:00Z</updated></entry></feed>`);
  assert.equal(entry.url, "https://blog.example/hello");
  assert.equal(entry.at, Date.UTC(2026, 11, 1));
});

test("a post link only opens on the feed's own site", () => {
  assert.equal(postLink("https://dev.to/feed/ben", "https://dev.to/ben/post-1"), "https://dev.to/ben/post-1");
  assert.equal(postLink("https://medium.com/feed/@a", "https://a.medium.com/post"), "https://a.medium.com/post");
  assert.equal(postLink("https://blog.example/rss.xml", "https://evil.example.org/"), null);
  assert.equal(postLink("https://blog.example/rss.xml", "javascript:alert(1)"), null);
});

test("feed addresses must be https, and usernames are checked", () => {
  assert.equal(parseFeed({ devto: "@ben" }), "https://dev.to/feed/ben");
  assert.equal(parseFeed({ feed: "https://blog.example/rss.xml" }), "https://blog.example/rss.xml");
  assert.throws(() => parseFeed({ feed: "http://blog.example/rss.xml" }), /https/);
  assert.throws(() => parseFeed({ medium: "a/b" }), /username/);
  assert.throws(() => parseFeed({}), /feed=/);
});

test("feeds are never fetched from this machine or a private network", async () => {
  for (const address of ["https://127.0.0.1/feed", "https://localhost/feed", "https://[::1]/feed", "https://printer.local/feed", "https://blog.example:8443/feed", "http://blog.example/feed"]) {
    await assert.rejects(fetchPublicText(address), /can't be fetched/, address);
  }
});

test("a Steam profile is a custom name or a 17-digit number", () => {
  assert.equal(parseSteam({ user: "robinwalker" }), "robinwalker");
  assert.equal(parseSteam({ id: "76561197960435530" }), "76561197960435530");
  assert.throws(() => parseSteam({ user: "a/../b" }), /profile address/);
  assert.throws(() => parseSteam({}), /user=/);
});

test("icon names follow Simple Icons", () => {
  assert.equal(iconSlug("Node.js"), "nodedotjs");
  assert.equal(iconSlug("C++"), "cplusplus");
  assert.equal(iconSlug(" ts "), "typescript");
  assert.equal(iconSlug("../../etc"), "dotdotdotdotetc");
});

test("commits land on their weekday and hour", () => {
  // Monday 7 Dec 2026, 23:30 UTC is Tuesday 05:00 in Kolkata.
  const at = Date.UTC(2026, 11, 7, 23, 30);
  assert.equal(weekGrid([at], "UTC")[0][23], 1);
  assert.equal(weekGrid([at], "Asia/Kolkata")[1][5], 1);
});

test("commit habits draws a cell for every hour of the week", () => {
  const svg = habitsCard([Date.UTC(2026, 11, 7, 9), Date.UTC(2026, 11, 7, 9), Date.UTC(2026, 11, 9, 14)], "UTC", t);
  assert.equal(svg.match(/<rect x="[\d.]+" y="[\d.]+" width="12.5"/g).length, 168);
  assert.match(svg, /Mostly Mondays, around 9 AM/);
});

test("contributions by year has a bar per year", () => {
  const svg = yearsCard(profile, t);
  assert.equal(svg.match(/<rect x="[\d.]+" y="[\d.]+" width="36.0"/g).length, 3);
  assert.match(svg, />2024</);
  assert.match(svg, /17 total/);
});

test("a pill shows one metric and refuses unknown ones", () => {
  assert.match(pillCard(profile, t, { metric: "stars" }), /aria-label="Stars 1.2k"/);
  assert.match(pillCard(profile, t, { metric: "followers", label: "Fans" }), /aria-label="Fans 24"/);
  assert.match(pillCard(profile, t, { metric: "streak" }), /1 day</);
  assert.throws(() => pillCard(profile, t, { metric: "constructor" }), /metric can be/);
});

test("a missing brand icon falls back to its initials", () => {
  const svg = stackCard([{ name: "React", d: "M0 0h24v24H0z" }, { name: "nope" }], t);
  assert.match(svg, /<path d="M0 0h24v24H0z"/);
  assert.match(svg, />no<\/text>/);
});

test("languages can carry another heading", () => {
  const svg = languagesCard({ langs: [{ name: "Rust", color: "#dea584", size: 3 }] }, t, {}, { title: "Languages by Commits" });
  assert.match(svg, /Languages by Commits/);
  assert.match(svg, /100\.00%/);
});

test("list rows can lead with a picture, and fall back to a tile without one", () => {
  const svg = listCard({ t, title: "Tracks", thumbs: true, empty: "", rows: [{ icon: "note", text: "One", art: "data:image/png;base64,AAAA" }, { icon: "note", text: "Two", art: null }] });
  assert.equal(svg.match(/<image /g).length, 1);
  assert.match(svg, /href="data:image\/png;base64,AAAA"[^>]*clip-path="url\(#th\)"/);
  assert.match(svg, /<clipPath id="th" clipPathUnits="objectBoundingBox">/);
  assert.match(svg, /<rect x="24" y="92.5" width="26" height="26" rx="4"/);
  assert.match(svg, /height="138"/);
});

test("artists can be shown as names beside pictures, with no bar or counts", () => {
  const artists = [{ name: "Anri", plays: 9, art: "data:image/jpeg;base64,BBBB" }, { name: "taeko", plays: 4, art: null }, { name: "Silent", plays: 0 }];
  const svg = artistFacesCard(artists, t, {}, "Last 7 days");
  assert.equal(svg.match(/<image /g).length, 1);
  assert.match(svg, />Anri</);
  assert.match(svg, /text-anchor="middle">T</);
  assert.doesNotMatch(svg, /Silent|>9<|>4</);
  assert.match(artistFacesCard([], t), /Nothing scrobbled/);
});

test("names match across case, accents and punctuation, and nothing else", () => {
  assert.ok(sameName("Beyoncé", "beyonce"));
  assert.ok(sameName("AC/DC", "ac dc"));
  assert.ok(!sameName("Anri", "Anri Kumaki"));
  assert.ok(!sameName("", ""));
});

test("a repo card takes its own description, or none", () => {
  const repo = { name: "kofuda", description: "From GitHub", stargazerCount: 2, forkCount: 0, primaryLanguage: null };
  assert.match(repoCard(repo, t), />From GitHub</);
  assert.match(repoCard(repo, t, { desc: "Written here" }), />Written here</);
  assert.doesNotMatch(repoCard(repo, t, { desc: "Written here" }), /From GitHub/);
  assert.doesNotMatch(repoCard(repo, t, { desc: "0" }), /From GitHub/);
  assert.match(repoCard({ ...repo, description: null }, t, { desc: "Written here" }), />Written here</);
});

test("ima activity becomes rows: music first, then how long the rest has run", () => {
  const at = 1_800_000_000_000;
  const now = {
    online: true,
    lastSeen: at,
    at,
    activities: [
      { category: "app", name: "Editor", title: null, detail: null, start: at - 75 * 60000, end: null },
      { category: "music", name: "Player", title: "Song", detail: "Singer", start: at - 60000, end: null },
      { category: "game", name: "Done", title: null, detail: null, start: at - 60000, end: at },
    ],
  };
  assert.deepEqual(nowRows(now), [
    { icon: "note", text: "Song · Singer", note: "Player" },
    { icon: "app", text: "Editor", note: "for 1h 15m" },
  ]);
  assert.equal(seen(now), "");
  assert.match(seen({ online: false, lastSeen: Date.now() - 3 * 3600000 }), /^Last seen 3h ago$/);
  assert.equal(span(0), "under 1m");
  assert.equal(span(120 * 60000), "2h");
  assert.deepEqual(totalRows({ apps: [{ category: "app", name: "A", ms: 60000 }, { category: "game", name: "B", ms: 3600000 }] }).map((r) => r.text), ["B", "A"]);
  assert.equal(parseImaHandle({ user: "@Aarin" }), "aarin");
  assert.throws(() => parseImaHandle({ user: "a/b" }), /ima handle/);
});

test("every route can be drawn, and unknown addresses get a card, not an error", async () => {
  for (const [name, route] of Object.entries(ROUTES)) assert.equal(typeof route.render, "function", name);

  const missing = await GET(new Request("https://kofuda.test/api/nope"));
  assert.equal(missing.status, 200);
  assert.match(await missing.text(), /no card at this address/);

  for (const address of ["https://kofuda.test/api/posts?demo=1", "https://kofuda.test/api/%5Bcard%5D?card=posts&demo=1"]) {
    const res = await GET(new Request(address));
    assert.equal(res.headers.get("content-type"), "image/svg+xml; charset=utf-8");
    assert.match(await res.text(), /Latest Posts/);
  }
  assert.equal((await (await GET(new Request("https://kofuda.test/api/meta"))).json()).themes.light.bg, "#ffffff");
});
