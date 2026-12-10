import { handler } from "../lib/respond.js";
import { DEMO_ARTISTS, getTopArtists, parseLastfmUser, PERIODS } from "../lib/lastfm.js";
import { artistsCard } from "../cards/artists.js";

export const GET = handler(async (q, t) => {
  const period = PERIODS[q.period] ? q.period : "7day";
  const artists = q.demo === "1" ? DEMO_ARTISTS : await getTopArtists(parseLastfmUser(q), period);
  return artistsCard(artists, t, q, PERIODS[period]);
});
