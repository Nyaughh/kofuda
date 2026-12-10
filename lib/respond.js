import { resolveTheme } from "./themes.js";
import { errorCard } from "./card.js";

function svg(body, cacheControl) {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": cacheControl,
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Answers a request for one route. `cache` is the CDN lifetime in seconds;
 * after it expires the CDN keeps serving the old card while it fetches a new
 * one, so a README never waits on GitHub.
 *
 * Errors come back as a 200 with an error card (GitHub's image proxy shows a
 * broken image for anything else) and are not cached unless they are permanent.
 */
export async function respond({ render, link, cache = 3600, stale = 86400 }, request) {
  const q = Object.fromEntries(new URL(request.url).searchParams);
  const t = resolveTheme(q);
  try {
    if (q.open && link) {
      const to = await link(q);
      // With nothing to open, the card itself is the answer.
      if (to) return new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "public, max-age=0, s-maxage=300" } });
    }
    return svg(await render(q, t), `public, max-age=0, s-maxage=${cache}${stale ? `, stale-while-revalidate=${stale}` : ""}`);
  } catch (err) {
    if (!err.public) console.error(err);
    const message = err.public ? err.message : "couldn't load this right now, try again in a bit";
    return svg(errorCard(t, message), err.cache ? `public, max-age=0, s-maxage=${err.cache}` : "no-store");
  }
}
