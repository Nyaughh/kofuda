import { handler } from "../lib/respond.js";
import { parseTz } from "../lib/time.js";
import { clockCard } from "../cards/clock.js";

// Rendered fresh often and never served stale: an old copy would show the
// wrong time. Nothing is fetched, so this is cheap.
export const GET = handler(async (q, t) => clockCard(Date.now(), parseTz(q), t, q), { cache: 15, stale: 0 });
