import { handler } from "../lib/respond.js";
import { getProfile, parseLogin } from "../lib/github.js";
import { heatmapCard } from "../cards/heatmap.js";
import { calendarCard } from "../cards/calendar.js";

// style=3d is the same data as a block of columns instead of a flat grid.
export const GET = handler(async (q, t) => (q.style === "3d" ? calendarCard : heatmapCard)(await getProfile(parseLogin(q)), t, q));
