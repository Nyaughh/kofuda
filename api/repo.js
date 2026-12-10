import { handler } from "../lib/respond.js";
import { CardError } from "../lib/cache.js";
import { getProfile, getRepo, parseLogin } from "../lib/github.js";
import { repoCard } from "../cards/repo.js";

const NAME = /^[\w.-]{1,100}$/;

export const GET = handler(async (q, t) => {
  const owner = parseLogin(q);
  // Without ?repo= the card shows the user's most starred repository.
  const name = q.repo || (await getProfile(owner)).topRepo;
  if (!name || !NAME.test(name)) throw new CardError("add ?repo=your-repo-name");
  return repoCard(await getRepo(owner, name), t, q);
});
