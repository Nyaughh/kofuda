import { handler } from "../lib/respond.js";
import { getCommitTimes, parseLogin } from "../lib/github.js";
import { parseTz } from "../lib/time.js";
import { hoursCard } from "../cards/hours.js";

export const GET = handler(async (q, t) => hoursCard(await getCommitTimes(parseLogin(q)), parseTz(q), t, q), { cache: 21600 });
