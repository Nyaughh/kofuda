import { THEMES } from "../lib/themes.js";

// Tells the site what this instance is configured for.
export function GET() {
  return Response.json(
    {
      user: process.env.DEFAULT_USER || "Nyaughh",
      lastfmUser: process.env.DEFAULT_LASTFM_USER || "",
      lastfm: Boolean(process.env.LASTFM_API_KEY),
      tz: process.env.DEFAULT_TZ || "",
      themes: Object.fromEntries(Object.entries(THEMES).map(([k, v]) => [k, { bg: v.bg }])),
    },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=300" } },
  );
}
