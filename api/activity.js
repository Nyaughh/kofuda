import { handler } from "../lib/respond.js";
import { getProfile, parseLogin } from "../lib/github.js";
import { activityCard } from "../cards/activity.js";

export const GET = handler(async (q, t) => activityCard(await getProfile(parseLogin(q)), t, q));
