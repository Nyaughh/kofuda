import { handler } from "../lib/respond.js";
import { getLatestPush, parseLogin } from "../lib/github.js";
import { workingCard } from "../cards/working.js";

export const GET = handler(async (q, t) => workingCard(await getLatestPush(parseLogin(q)), t, q), { cache: 300, stale: 3600 });
