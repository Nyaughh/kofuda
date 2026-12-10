// Every card address, /api/<name>, and how to draw it. One table and one
// function behind it: Vercel's hobby plan caps a deployment at 12 functions,
// and a single warm function shares its cache between cards.
//
// A route is {render, cache?, stale?, link?}. `cache` and `stale` are CDN
// seconds. `link` gives the address that ?open=1 sends a visitor to, which
// makes a "latest thing" card clickable from a README.
import { CardError } from "./cache.js";
import { getCommitLanguages, getCommitTimes, getContributed, getLatestPush, getMergedPrs, getProfile, getRecent, getReleases, getRepo, getStarred, parseLogin } from "./github.js";
import { demoNow, demoTotals, getNow, getTotals, IMA_RANGES, nowRows, parseImaHandle, seen, totalRows } from "./ima.js";
import { demoTopArtists, demoTopTracks, DEMO_TRACK, getNowPlaying, getTopArtists, getTopTracks, parseLastfmUser, PERIODS } from "./lastfm.js";
import { clampCount, listCard } from "./list.js";
import { DEMO_CODING, DEMO_STEAM, getBrandIcon, getCodingTime, getSteam, parseHandle, parseSteam, WAKA_RANGES } from "./outside.js";
import { DEMO_POSTS, getPosts, parseFeed, postLink } from "./rss.js";
import { parseTz } from "./time.js";
import { activityCard } from "../cards/activity.js";
import { artistFacesCard, artistsCard } from "../cards/artists.js";
import { calendarCard } from "../cards/calendar.js";
import { clockCard } from "../cards/clock.js";
import { habitsCard } from "../cards/habits.js";
import { heatmapCard } from "../cards/heatmap.js";
import { hoursCard } from "../cards/hours.js";
import { languagesCard } from "../cards/languages.js";
import { lastfmCard } from "../cards/lastfm.js";
import { codingCard } from "../cards/outside.js";
import { pillCard } from "../cards/pill.js";
import { repoCard } from "../cards/repo.js";
import { stackCard } from "../cards/stack.js";
import { statsCard } from "../cards/stats.js";
import { streakCard } from "../cards/streak.js";
import { workingCard } from "../cards/working.js";
import { yearsCard } from "../cards/years.js";

const REPO_NAME = /^[\w.-]{1,100}$/;
const demo = (q) => q.demo === "1";
const profile = (q) => getProfile(parseLogin(q));
const period = (q) => (Object.hasOwn(PERIODS, q.period) ? q.period : "7day");

// A list card over rows loaded per request. ?open=N answers with a redirect
// to the Nth row instead of the picture.
function list(title, empty, load, options = {}) {
  return {
    ...options,
    render: async (q, t) => listCard({ t, title: q.title || title, rows: (await load(q)).slice(0, clampCount(q)), empty }),
    link: options.link ?? (async (q) => (await load(q))[Math.max(1, Number(q.open) || 1) - 1]?.url),
  };
}

export const ROUTES = {
  stats: { render: async (q, t) => statsCard(await profile(q), t, q) },
  languages: {
    render: async (q, t) =>
      q.by === "commits"
        ? languagesCard({ langs: await getCommitLanguages(parseLogin(q)) }, t, q, { title: "Languages by Commits", empty: "No public commits this year" })
        : languagesCard(await profile(q), t, q),
  },
  streak: { render: async (q, t) => streakCard(await profile(q), t, q) },
  activity: { render: async (q, t) => activityCard(await profile(q), t, q) },
  heatmap: { render: async (q, t) => (q.style === "3d" ? calendarCard : heatmapCard)(await profile(q), t, q) },
  years: { render: async (q, t) => yearsCard(await profile(q), t, q) },
  pill: { render: async (q, t) => pillCard(await profile(q), t, q) },
  repo: {
    render: async (q, t) => {
      const owner = parseLogin(q);
      // Without ?repo= the card shows the user's most starred repository.
      const name = q.repo || (await getProfile(owner)).topRepo;
      if (!name || !REPO_NAME.test(name)) throw new CardError("add ?repo=your-repo-name");
      return repoCard(await getRepo(owner, name), t, q);
    },
  },
  working: { render: async (q, t) => workingCard(await getLatestPush(parseLogin(q)), t, q), cache: 300, stale: 3600 },
  hours: { render: async (q, t) => hoursCard(await getCommitTimes(parseLogin(q)), parseTz(q), t, q), cache: 21600 },
  habits: { render: async (q, t) => habitsCard(await getCommitTimes(parseLogin(q)), parseTz(q), t, q), cache: 21600 },
  // The hands are animated from the moment the card is drawn, so it is never served stale.
  clock: { render: (q, t) => clockCard(Date.now(), parseTz(q), t, q), cache: 15, stale: 0 },

  recent: list("Recent Activity", "Nothing public in the last month", (q) => getRecent(parseLogin(q)), { cache: 300, stale: 3600 }),
  prs: list("Merged Pull Requests", "No merged pull requests yet", async (q) => (await getMergedPrs(parseLogin(q))).filter((pr) => q.external !== "1" || pr.external)),
  releases: list("Latest Releases", "No releases yet", (q) => getReleases(parseLogin(q))),
  starred: list("Recently Starred", "No stars given yet", (q) => getStarred(parseLogin(q))),
  contributed: list("Contributed To", "No outside contributions this year", (q) => getContributed(parseLogin(q)), { cache: 21600 }),
  posts: list("Latest Posts", "No posts in that feed", (q) => (demo(q) ? DEMO_POSTS : getPosts(parseFeed(q))), {
    cache: 1800,
    link: async (q) => postLink(parseFeed(q), (await getPosts(parseFeed(q)))[Math.max(1, Number(q.open) || 1) - 1]?.url),
  }),

  // Short CDN lifetime: this card is only useful if it is close to live.
  lastfm: { render: async (q, t) => lastfmCard(demo(q) ? DEMO_TRACK : await getNowPlaying(parseLastfmUser(q)), t, q), cache: 30, stale: 60 },
  // style=images swaps the bar for the artists' pictures.
  artists: {
    render: async (q, t) => {
      const pictures = q.style === "images";
      const artists = await (demo(q) ? demoTopArtists({ pictures }) : getTopArtists(parseLastfmUser(q), period(q), { pictures }));
      return (pictures ? artistFacesCard : artistsCard)(artists, t, q, PERIODS[period(q)]);
    },
    cache: 1800,
  },
  // Rows lead with the album cover; covers=0 goes back to the plain icon.
  tracks: (() => {
    const load = (q) => {
      const covers = q.covers !== "0";
      return demo(q) ? demoTopTracks({ covers }) : getTopTracks(parseLastfmUser(q), period(q), { covers });
    };
    return {
      render: async (q, t) =>
        listCard({ t, title: q.title || "Most Played Tracks", subtitle: PERIODS[period(q)], rows: (await load(q)).slice(0, clampCount(q)), empty: "Nothing scrobbled in this period", thumbs: q.covers !== "0" }),
      link: async (q) => (await load({ ...q, covers: "0" }))[Math.max(1, Number(q.open) || 1) - 1]?.url,
      cache: 1800,
    };
  })(),

  // What the person is doing right now, or their time per app, from ima.
  ima: {
    render: async (q, t) => {
      const range = Object.hasOwn(IMA_RANGES, q.range) ? q.range : "";
      if (range) {
        const totals = demo(q) ? demoTotals() : await getTotals(parseImaHandle(q), range);
        return listCard({ t, title: q.title || IMA_RANGES[range], subtitle: totals.total, rows: totalRows(totals).slice(0, clampCount(q)), empty: "Nothing tracked in this period" });
      }
      const now = demo(q) ? demoNow() : await getNow(parseImaHandle(q));
      return listCard({ t, title: q.title || "Right Now", subtitle: seen(now), rows: nowRows(now).slice(0, clampCount(q)), empty: "Nothing right now" });
    },
    cache: 20,
    stale: 60,
  },

  wakatime: {
    render: async (q, t) => {
      const range = Object.hasOwn(WAKA_RANGES, q.range) ? q.range : "last_7_days";
      return codingCard(demo(q) ? DEMO_CODING : await getCodingTime(parseHandle(q, "wakatime"), range), t, q, WAKA_RANGES[range]);
    },
  },
  steam: {
    render: async (q, t) => {
      const steam = demo(q) ? DEMO_STEAM : await getSteam(parseSteam(q));
      return listCard({ t, title: q.title || "Recently Played", subtitle: steam.status, rows: steam.games.slice(0, clampCount(q)), empty: "Nothing played lately, or game details are private" });
    },
    link: async (q) => (await getSteam(parseSteam(q))).games[Math.max(1, Number(q.open) || 1) - 1]?.url,
    cache: 900,
  },
  stack: {
    render: async (q, t) => {
      const names = String(q.icons || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 24);
      if (!names.length) throw new CardError("add ?icons=react,typescript,docker", { cache: 3600 });
      return stackCard(await Promise.all(names.map(getBrandIcon)), t, q);
    },
    cache: 86400,
    stale: 604800,
  },
};
