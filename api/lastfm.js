import { handler } from "../lib/respond.js";
import { DEMO_TRACK, getNowPlaying, parseLastfmUser } from "../lib/lastfm.js";
import { lastfmCard } from "../cards/lastfm.js";

// Short CDN lifetime: this card is only useful if it is close to live.
export const GET = handler(
  async (q, t) => lastfmCard(q.demo === "1" ? DEMO_TRACK : await getNowPlaying(parseLastfmUser(q)), t, q),
  { cache: 30, stale: 60 },
);
