import { cached, CardError } from "./cache.js";

const PROFILE_TTL = 15 * 60 * 1000;

const USER_QUERY = `
query ($login: String!) {
  user(login: $login) {
    login
    createdAt
    followers { totalCount }
    repositoriesContributedTo(contributionTypes: [COMMIT, PULL_REQUEST, ISSUE, REPOSITORY]) { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: {field: STARGAZERS, direction: DESC}) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

const REPO_QUERY = `
query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    name
    isPrivate
    description
    stargazerCount
    forkCount
    primaryLanguage { name color }
  }
}`;

function tokens() {
  const list = Object.entries(process.env)
    .filter(([k, v]) => /^GITHUB_TOKEN(_\d+)?$/.test(k) && v)
    .map(([, v]) => v);
  if (!list.length) throw new CardError("GITHUB_TOKEN is not set on this instance");
  // Start at a random token so load spreads across them.
  const start = Math.floor(Math.random() * list.length);
  return [...list.slice(start), ...list.slice(0, start)];
}

// Runs a request with each token in turn until one is not rate limited.
async function github(path, init) {
  let lastError;
  for (const token of tokens()) {
    const res = await fetch(`https://api.github.com${path}`, {
      ...init,
      headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "kofuda" },
      signal: AbortSignal.timeout(9000),
    });
    const json = await res.json().catch(() => ({}));
    const limited = res.status === 401 || res.status === 403 || res.status === 429 || json.errors?.some?.((e) => e.type === "RATE_LIMITED");
    if (limited) {
      lastError = new Error(`GitHub API ${res.status}`);
      continue; // try the next token
    }
    if (res.status === 404 || json.errors?.some?.((e) => e.type === "NOT_FOUND")) throw new CardError("couldn't find that on GitHub", { cache: 300 });
    if (!res.ok || json.errors) throw new Error(json.errors?.[0]?.message || `GitHub API ${res.status}`);
    return json;
  }
  throw lastError;
}

const graphql = async (query, variables) => (await github("/graphql", { method: "POST", body: JSON.stringify({ query, variables }) })).data;
const rest = (path) => github(path);

const LOGIN = /^[a-z\d](?:[a-z\d-]{0,38})$/i;

export function parseLogin(q) {
  const allowed = (process.env.ALLOWED_USERS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const login = String(q.user || q.username || process.env.DEFAULT_USER || "").trim();
  if (!login) throw new CardError("add ?user=your-github-username");
  if (!LOGIN.test(login)) throw new CardError("that doesn't look like a GitHub username");
  if (allowed.length && !allowed.includes(login.toLowerCase())) throw new CardError("this instance only serves its owner", { cache: 3600 });
  return login;
}

// One selection on the user, as its own request.
const userField = async (login, selection) => (await graphql(`query ($login: String!) { user(login: $login) { ${selection} } }`, { login })).user;

// One year of contributions, so streaks and commit totals cover the whole
// account rather than the last 12 months.
async function contributionYear(login, y, now) {
  const end = y === now.getUTCFullYear() ? now.toISOString() : `${y}-12-31T23:59:59Z`;
  const user = await userField(
    login,
    `c: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${end}") {
      totalCommitContributions restrictedContributionsCount totalPullRequestReviewContributions
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }`,
  );
  return user.c;
}

// GitHub takes seconds to count pull requests and issues, and GitHub's image
// proxy gives up on a card that takes too long. So the parts are asked for at
// once, and each year on its own, rather than one large query after another.
async function loadProfile(login) {
  const now = new Date();
  const [{ user }, pulls, issues, yearly] = await Promise.all([
    graphql(USER_QUERY, { login }),
    userField(login, "pullRequests { totalCount }"),
    userField(login, "issues { totalCount }"),
    userField(login, "contributionsCollection { contributionYears }").then(async (u) => {
      const list = [...(u?.contributionsCollection.contributionYears ?? [])].sort();
      const blocks = await Promise.all(list.map((y) => contributionYear(login, y, now)));
      return Object.fromEntries(list.map((y, i) => [`y${y}`, blocks[i]]));
    }),
  ]);
  if (!user) throw new CardError("couldn't find that on GitHub", { cache: 300 });
  const years = Object.keys(yearly).map((k) => Number(k.slice(1)));

  const today = now.toISOString().slice(0, 10);
  const days = [];
  let commits = 0;
  let reviews = 0;
  let totalContributions = 0;
  for (const y of years) {
    const c = yearly[`y${y}`];
    commits += c.totalCommitContributions + c.restrictedContributionsCount;
    reviews += c.totalPullRequestReviewContributions;
    totalContributions += c.contributionCalendar.totalContributions;
    for (const week of c.contributionCalendar.weeks) {
      for (const d of week.contributionDays) {
        if (d.date <= today && d.date.startsWith(String(y))) days.push({ date: d.date, count: d.contributionCount });
      }
    }
  }

  const langs = new Map();
  let stars = 0;
  for (const repo of user.repositories.nodes) {
    stars += repo.stargazerCount;
    for (const { size, node } of repo.languages.edges) {
      const entry = langs.get(node.name) || { name: node.name, color: node.color || "#9aa0a6", size: 0 };
      entry.size += size;
      langs.set(node.name, entry);
    }
  }

  return {
    login: user.login,
    createdAt: user.createdAt,
    repos: user.repositories.totalCount,
    followers: user.followers.totalCount,
    prs: pulls.pullRequests.totalCount,
    issues: issues.issues.totalCount,
    contributedTo: user.repositoriesContributedTo.totalCount,
    stars,
    commits,
    reviews,
    totalContributions,
    days,
    langs: [...langs.values()].sort((a, b) => b.size - a.size),
    topRepo: user.repositories.nodes[0]?.name || null,
  };
}

export const getProfile = (login) => cached(`gh:${login.toLowerCase()}`, PROFILE_TTL, () => loadProfile(login));

export function getRepo(owner, name) {
  return cached(`repo:${owner}/${name}`.toLowerCase(), PROFILE_TTL, async () => {
    const { repository } = await graphql(REPO_QUERY, { owner, name });
    // Never render a private repo, whatever the token can see.
    if (!repository || repository.isPrivate) throw new CardError("couldn't find that on GitHub", { cache: 300 });
    return repository;
  });
}

/** Current and longest streak over an ascending list of {date, count}. */
export function streaks(days) {
  let longest = { length: 0, start: null, end: null };
  let run = { length: 0, start: null, end: null };
  for (const d of days) {
    if (d.count > 0) {
      run = run.length ? { ...run, length: run.length + 1, end: d.date } : { length: 1, start: d.date, end: d.date };
      if (run.length > longest.length) longest = run;
    } else {
      run = { length: 0, start: null, end: null };
    }
  }
  // Today may simply not have happened yet for the user, so an empty today
  // does not break the streak.
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let current = { length: 0, start: null, end: null };
  for (; i >= 0 && days[i].count > 0; i--) {
    current = { length: current.length + 1, start: days[i].date, end: current.end || days[i].date };
  }
  return { current, longest };
}

// A letter grade from how the account compares with typical ones. Each stat is
// squashed to 0..1 around a median, then weighted; stars and PRs count most.
const expCdf = (x) => 1 - 2 ** -x;
const logCdf = (x) => x / (1 + x);
const GRADES = [[1, "S"], [12.5, "A+"], [25, "A"], [37.5, "A-"], [50, "B+"], [62.5, "B"], [75, "B-"], [87.5, "C+"], [100, "C"]];

export function rank(p) {
  const score =
    2 * expCdf(p.commits / 1000) +
    3 * expCdf(p.prs / 50) +
    1 * expCdf(p.issues / 25) +
    1 * expCdf((p.reviews || 0) / 2) +
    4 * logCdf(p.stars / 50) +
    1 * logCdf(p.followers / 10);
  const percentile = (1 - score / 12) * 100;
  return { grade: GRADES.find(([limit]) => percentile <= limit)[1], percentile };
}

// The user's public events, newest first. GitHub keeps about a month of them.
const getEvents = (login) =>
  cached(`events:${login.toLowerCase()}`, 5 * 60 * 1000, async () => {
    const events = await rest(`/users/${encodeURIComponent(login)}/events/public?per_page=100`);
    return Array.isArray(events) ? events : [];
  });

const COMMIT_QUERY = `
query ($owner: String!, $name: String!, $oid: GitObjectID!) {
  repository(owner: $owner, name: $name) {
    isPrivate
    object(oid: $oid) { ... on Commit { messageHeadline } }
  }
}`;

/**
 * The user's most recent public push. The events feed names the repository and
 * the commit but no longer carries the message, so that is a second lookup.
 */
export function getLatestPush(login) {
  return cached(`push:${login.toLowerCase()}`, 5 * 60 * 1000, async () => {
    const push = (await getEvents(login)).find((e) => e.type === "PushEvent" && e.payload?.head && e.repo?.name);
    if (!push) return { empty: true };

    const [owner, name] = push.repo.name.split("/");
    let message = null;
    try {
      const { repository } = await graphql(COMMIT_QUERY, { owner, name, oid: push.payload.head });
      if (repository && !repository.isPrivate) message = repository.object?.messageHeadline ?? null;
    } catch {
      // The branch may have been deleted since; the card still names the repo.
    }
    return {
      repo: owner.toLowerCase() === login.toLowerCase() ? name : push.repo.name,
      branch: String(push.payload.ref || "").replace("refs/heads/", ""),
      message,
      at: Date.parse(push.created_at),
    };
  });
}

const HOURS_QUERY = `
query ($login: String!, $id: ID!) {
  user(login: $login) {
    repositories(first: 20, privacy: PUBLIC, isFork: false, ownerAffiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER], orderBy: {field: PUSHED_AT, direction: DESC}) {
      nodes {
        defaultBranchRef {
          target { ... on Commit { history(first: 100, author: {id: $id}) { nodes { authoredDate } } } }
        }
      }
    }
  }
}`;

/** When the user's recent public commits were written, as epoch milliseconds. */
export function getCommitTimes(login) {
  return cached(`hours:${login.toLowerCase()}`, 6 * 60 * 60 * 1000, async () => {
    const { user } = await graphql(`query ($login: String!) { user(login: $login) { id } }`, { login });
    if (!user) throw new CardError("couldn't find that on GitHub", { cache: 300 });
    const data = await graphql(HOURS_QUERY, { login, id: user.id });
    const times = [];
    for (const repo of data.user.repositories.nodes) {
      for (const c of repo.defaultBranchRef?.target?.history?.nodes || []) times.push(Date.parse(c.authoredDate));
    }
    return times;
  });
}

const HOUR = 60 * 60 * 1000;

// "owner/name", or just "name" when the repository is the user's own.
const short = (login, nameWithOwner) => {
  const [owner, name] = nameWithOwner.split("/");
  return owner.toLowerCase() === login.toLowerCase() ? name : nameWithOwner;
};

// One cached lookup of fields on the user, shaped into rows for a list card.
// Rows are {icon, text, url} with `at` (a time), `stars` or `note`.
function userData(kind, ttlMs, selection, shape) {
  return (login) =>
    cached(`${kind}:${login.toLowerCase()}`, ttlMs, async () => {
      const { user } = await graphql(`query ($login: String!) { user(login: $login) { ${selection} } }`, { login });
      if (!user) throw new CardError("couldn't find that on GitHub", { cache: 300 });
      return shape(user, login);
    });
}

export const getMergedPrs = userData(
  "prs",
  HOUR,
  `pullRequests(first: 50, states: MERGED, orderBy: {field: CREATED_AT, direction: DESC}) { nodes { title url mergedAt repository { nameWithOwner isPrivate } } }`,
  (user, login) =>
    user.pullRequests.nodes
      .filter((pr) => pr && !pr.repository.isPrivate)
      .map((pr) => {
        const repo = short(login, pr.repository.nameWithOwner);
        return { icon: "pr", text: pr.title, note: repo, external: repo.includes("/"), at: Date.parse(pr.mergedAt), url: pr.url };
      }),
);

export const getReleases = userData(
  "releases",
  HOUR,
  `repositories(first: 40, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: {field: PUSHED_AT, direction: DESC}) { nodes { name releases(first: 3, orderBy: {field: CREATED_AT, direction: DESC}) { nodes { tagName publishedAt isDraft url } } } }`,
  (user) =>
    user.repositories.nodes
      .flatMap((repo) =>
        repo.releases.nodes
          .filter((r) => r && !r.isDraft && r.publishedAt)
          .map((r) => ({ icon: "tag", text: `${repo.name} ${r.tagName}`, at: Date.parse(r.publishedAt), url: r.url })),
      )
      .sort((a, b) => b.at - a.at)
      .slice(0, 10),
);

export const getStarred = userData(
  "starred",
  HOUR,
  `starredRepositories(first: 12, orderBy: {field: STARRED_AT, direction: DESC}) { nodes { nameWithOwner stargazerCount isPrivate url } }`,
  (user) => user.starredRepositories.nodes.filter((r) => r && !r.isPrivate).map((r) => ({ icon: "star", text: r.nameWithOwner, stars: r.stargazerCount, url: r.url })),
);

// Other people's repositories the user has landed commits or pull requests
// in. GitHub only reports the last year here.
export const getContributed = userData(
  "contributed",
  6 * HOUR,
  `repositoriesContributedTo(first: 30, privacy: PUBLIC, includeUserRepositories: false, contributionTypes: [COMMIT, PULL_REQUEST], orderBy: {field: STARGAZERS, direction: DESC}) { nodes { nameWithOwner stargazerCount isPrivate url } }`,
  (user) => user.repositoriesContributedTo.nodes.filter((r) => r && !r.isPrivate).map((r) => ({ icon: "repo", text: r.nameWithOwner, stars: r.stargazerCount, url: r.url })),
);

/** Languages weighted by where the last year's commits went, not by bytes. */
export const getCommitLanguages = userData(
  "commitlangs",
  6 * HOUR,
  `contributionsCollection { commitContributionsByRepository(maxRepositories: 100) { contributions { totalCount } repository { isPrivate primaryLanguage { name color } } } }`,
  (user) => {
    const langs = new Map();
    for (const { contributions, repository } of user.contributionsCollection.commitContributionsByRepository) {
      const lang = repository.primaryLanguage;
      if (repository.isPrivate || !lang) continue;
      const entry = langs.get(lang.name) || { name: lang.name, color: lang.color || "#9aa0a6", size: 0 };
      entry.size += contributions.totalCount;
      langs.set(lang.name, entry);
    }
    return [...langs.values()].sort((a, b) => b.size - a.size);
  },
);

const VERBS = {
  PushEvent: () => ["commit", "Pushed to"],
  PullRequestEvent: (p) =>
    p.action === "opened" ? ["pr", "Opened a pull request in"] : p.action === "merged" || (p.action === "closed" && p.pull_request?.merged) ? ["pr", "Merged a pull request in"] : null,
  PullRequestReviewEvent: () => ["check", "Reviewed a pull request in"],
  IssuesEvent: (p) => (p.action === "opened" ? ["issue", "Opened an issue in"] : null),
  IssueCommentEvent: () => ["comment", "Commented in"],
  WatchEvent: () => ["star", "Starred"],
  ForkEvent: () => ["fork", "Forked"],
  CreateEvent: (p) => (p.ref_type === "repository" ? ["repo", "Created"] : null),
  ReleaseEvent: () => ["tag", "Published a release in"],
};

/** What the user has been doing in public, as one line per event. */
export async function getRecent(login) {
  const rows = [];
  for (const e of await getEvents(login)) {
    const hit = Object.hasOwn(VERBS, e.type) && e.repo?.name ? VERBS[e.type](e.payload || {}) : null;
    if (!hit) continue;
    const text = `${hit[1]} ${short(login, e.repo.name)}`;
    // Ten pushes to one repository read as one line.
    if (rows.at(-1)?.text === text) continue;
    rows.push({ icon: hit[0], text, at: Date.parse(e.created_at), url: `https://github.com/${e.repo.name}` });
  }
  return rows;
}
