import { handler } from "../lib/respond.js";
import { getProfile, parseLogin } from "../lib/github.js";
import { statsCard } from "../cards/stats.js";

export const GET = handler(async (q, t) => statsCard(await getProfile(parseLogin(q)), t, q));
