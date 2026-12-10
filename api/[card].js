// The only function: /api/stats, /api/streak and the rest all land here.
import { CardError } from "../lib/cache.js";
import { respond } from "../lib/respond.js";
import { ROUTES } from "../lib/routes.js";
import { THEMES } from "../lib/themes.js";

// Tells the site what this instance is configured for.
function meta() {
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

const unknown = {
  render: () => {
    throw new CardError("there's no card at this address", { cache: 3600 });
  },
};

export function GET(request) {
  const url = new URL(request.url);
  // The card's name is the last part of the path; Vercel also passes the
  // matched segment as a query parameter.
  const last = url.pathname.split("/").filter(Boolean).pop() ?? "";
  const name = last.startsWith("[") || /^%5B/i.test(last) ? (url.searchParams.get("card") ?? "") : last;
  if (name === "meta") return meta();
  return respond(Object.hasOwn(ROUTES, name) ? ROUTES[name] : unknown, request);
}
