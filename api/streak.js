import { handler } from "../lib/respond.js";
import { getProfile, parseLogin } from "../lib/github.js";
import { streakCard } from "../cards/streak.js";

export const GET = handler(async (q, t) => streakCard(await getProfile(parseLogin(q)), t, q));
