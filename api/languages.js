import { handler } from "../lib/respond.js";
import { getProfile, parseLogin } from "../lib/github.js";
import { languagesCard } from "../cards/languages.js";

export const GET = handler(async (q, t) => languagesCard(await getProfile(parseLogin(q)), t, q));
