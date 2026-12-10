import { handler } from "../lib/respond.js";
import { getProfile, parseLogin } from "../lib/github.js";
import { heatmapCard } from "../cards/heatmap.js";

export const GET = handler(async (q, t) => heatmapCard(await getProfile(parseLogin(q)), t, q));
