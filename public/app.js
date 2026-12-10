// Change this if you fork the project.
const REPO = "Nyaughh/kofuda";

// group: the heading the card sits under. source: where its data comes from
// ("lastfm", "none", or GitHub when absent). tz: the card takes a time zone.
// field: the card has an input of its own, and shows sample data until that is
// filled in; with also: true the input adds to the card instead. previews:
// several small images in place of one.
const CARDS = [
  { group: "GitHub", id: "stats", name: "Stats", about: "Stars, commits, pull requests, issues and a grade", alt: "GitHub stats" },
  { group: "GitHub", id: "languages", name: "Languages", about: "Across your public repositories", alt: "Most used languages" },
  { group: "GitHub", id: "bycommits", path: "languages", extra: { by: "commits" }, name: "Languages by commits", about: "Weighted by where the last year's commits went", alt: "Languages by commits" },
  { group: "GitHub", id: "working", name: "Working on", about: "Your latest public push and its commit message", alt: "Working on" },
  { group: "GitHub", id: "recent", name: "Recent activity", about: "Your public events, one line each", alt: "Recent activity" },
  { group: "GitHub", id: "streak", name: "Streak", about: "Current, longest and total", alt: "Contribution streak" },
  { group: "GitHub", id: "activity", name: "Activity", about: "Contributions per day, last 31 days", alt: "Contribution activity" },
  { group: "GitHub", id: "heatmap", name: "Heatmap", about: "The last year", alt: "Contribution heatmap" },
  { group: "GitHub", id: "calendar", path: "heatmap", extra: { style: "3d" }, name: "Calendar", about: "Half a year as columns, with your streaks. Add range=year for the whole year", alt: "Contribution calendar" },
  { group: "GitHub", id: "years", name: "By year", about: "Contributions for each year on GitHub", alt: "Contributions by year" },
  { group: "GitHub", id: "hours", name: "Commit clock", about: "Which hours of the day you commit in", alt: "Commit clock", tz: true },
  { group: "GitHub", id: "habits", name: "Commit habits", about: "Which weekdays and hours you commit in", alt: "Commit habits", tz: true },
  { group: "GitHub", id: "prs", name: "Pull requests", about: "Latest merged pull requests. Add external=1 for other people's repositories only", alt: "Merged pull requests" },
  { group: "GitHub", id: "releases", name: "Releases", about: "Newest releases across your repositories", alt: "Latest releases" },
  { group: "GitHub", id: "starred", name: "Starred", about: "What you starred most recently", alt: "Recently starred" },
  { group: "GitHub", id: "contributed", name: "Contributed to", about: "Other people's repositories you worked in this year", alt: "Contributed to" },
  { group: "GitHub", id: "repo", name: "Repo", about: "Any repository, most starred by default. Shows its GitHub description, or one you write here", alt: "Repository", field: { param: "desc", label: "Your own description", placeholder: "A line about this repository", also: true } },
  { group: "Music", id: "lastfm", name: "Now playing", about: "Current or last track from Last.fm, with its album cover", alt: "Now playing on Last.fm", source: "lastfm" },
  { group: "Music", id: "artists", name: "Artists", about: "Most played artists on Last.fm this week", alt: "Most played artists", source: "lastfm" },
  { group: "Music", id: "faces", path: "artists", extra: { style: "images" }, name: "Artists with pictures", about: "The same artists as names beside their pictures", alt: "Most played artists", source: "lastfm" },
  { group: "Music", id: "tracks", name: "Tracks", about: "Most played tracks on Last.fm this week, with album covers. Add covers=0 for plain rows", alt: "Most played tracks", source: "lastfm" },
  { group: "Elsewhere", id: "ima", name: "Right now", about: "The music, game and app you have open, from ima. Add range=today, week or month for time per app", alt: "What I am doing right now", field: { param: "user", label: "ima handle", placeholder: "your-handle" } },
  { group: "Elsewhere", id: "posts", name: "Posts", about: "Newest posts from an RSS or Atom feed", alt: "Latest posts", field: { param: "feed", label: "Feed address", placeholder: "https://your-blog/rss.xml" } },
  { group: "Elsewhere", id: "wakatime", name: "Coding time", about: "Time per language from WakaTime, when your stats are public", alt: "Coding time", field: { param: "user", label: "WakaTime username", placeholder: "your-name" } },
  { group: "Elsewhere", id: "steam", name: "Steam", about: "What you are playing and your last two weeks, when game details are public", alt: "Recently played on Steam", field: { param: "user", label: "Steam profile name or number", placeholder: "your-profile-name" } },
  { group: "Small pieces", id: "pill", extra: { metric: "followers" }, previews: ["followers", "stars", "commits", "prs", "repos", "contributions", "streak", "years", "today"], name: "Pills", about: "One number each. metric can be followers, stars, commits, prs, issues, repos, contributions, streak, years or today", alt: "Followers" },
  { group: "Small pieces", id: "stack", name: "Tech stack", about: "Brand icons by name, from Simple Icons", alt: "Tech stack", source: "none", field: { param: "icons", label: "Icons", placeholder: "react,typescript,docker", value: "react,typescript,nodejs,python,rust,docker,postgres,git" } },
  { group: "Small pieces", id: "clock", name: "Local time", about: "Your time zone, with hands that keep ticking", alt: "Local time", source: "none", tz: true },
];
const USER = /^[a-z\d](?:[a-z\d-]{0,38})$/i;

const $ = (sel, el = document) => el.querySelector(sel);
const state = { user: "", lastfm: "", siteLastfm: "", tz: "", fields: {}, theme: "light", border: true, transparent: false, lastfmEnabled: false, themes: {} };

// Perceived brightness of a theme background, to pick a backdrop for
// transparent cards.
function isDark(hex = "#ffffff") {
  const n = parseInt(hex.slice(1, 7), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 128;
}

function cardUrl(card, { absolute = false } = {}) {
  const p = new URLSearchParams();
  if (card.source === "lastfm") {
    // Until the instance has a Last.fm key and a username to show, the
    // preview falls back to the built-in sample track.
    const name = state.lastfm || state.siteLastfm;
    if (name && state.lastfmEnabled) p.set("user", name);
    else if (absolute) p.set("user", state.lastfm || "your-lastfm-name");
    else p.set("demo", "1");
  } else if (card.field && !card.field.also) {
    // A card with its own input shows sample data until the input is filled in.
    const value = state.fields[card.id] ?? card.field.value ?? "";
    if (value) p.set(card.field.param, value);
    else if (absolute) p.set(card.field.param, card.field.placeholder);
    else p.set("demo", "1");
  } else if (card.source !== "none") {
    p.set("user", state.user);
  }
  if (card.field?.also && state.fields[card.id]) p.set(card.field.param, state.fields[card.id]);
  if (card.tz && state.tz) p.set("tz", state.tz);
  for (const [k, v] of Object.entries(card.extra || {})) p.set(k, v);
  p.set("theme", state.theme);
  if (!state.border) p.set("hide_border", "1");
  if (state.transparent) p.set("bg", "transparent");
  return `${absolute ? location.origin : ""}/api/${card.path || card.id}?${p}`;
}

function readmeBlock() {
  const img = (id, attrs = "") => {
    const card = CARDS.find((c) => c.id === id);
    return `  <img src="${cardUrl(card, { absolute: true }).replaceAll("&", "&amp;")}" alt="${card.alt}"${attrs} />`;
  };
  const music = state.lastfm || state.siteLastfm;
  return [
    `<p>`,
    img("stats", ' height="190"'),
    img("languages", ' height="190"'),
    `</p>`,
    `<p>`,
    img("working", ' height="124"'),
    music ? img("lastfm", ' height="124"') : null,
    `</p>`,
    `<p>`,
    img("hours", ' height="190"'),
    music ? img("artists", ' height="190"') : null,
    `</p>`,
    `<p>`,
    img("streak", ' height="158"'),
    img("clock", ' height="124"'),
    `</p>`,
    `<p>`,
    img("activity", ' width="100%"'),
    img("heatmap", ' width="100%"'),
    `</p>`,
  ].filter(Boolean).join("\n");
}

function render() {
  const ready = USER.test(state.user);
  const dark = isDark(state.themes[state.theme]?.bg);
  for (const card of CARDS) {
    const el = $(`[data-card="${card.id}"]`);
    const show = ready || Boolean(card.source) || Boolean(card.field && !card.field.also);
    const urls = card.previews ? card.previews.map((metric) => cardUrl({ ...card, extra: { metric } })) : [cardUrl(card)];
    el.querySelectorAll(".preview img").forEach((img, i) => {
      if (show && img.getAttribute("src") !== urls[i]) img.src = urls[i];
    });
    $("code", el).textContent = show ? `![${card.alt}](${cardUrl(card, { absolute: true })})` : "Enter a GitHub username above";
    const preview = $(".preview", el);
    preview.classList.toggle("dark", state.transparent && dark);
    preview.classList.toggle("lightbg", state.transparent && !dark);
  }
  $("#readme-code").textContent = ready ? readmeBlock() : "Enter a GitHub username above";
}

function build() {
  $("#cards").innerHTML = CARDS.map((c, i) => {
    const heading = c.group !== CARDS[i - 1]?.group ? `<h2 class="group">${c.group}</h2>` : "";
    const field = c.field
      ? `<label class="field">${c.field.label}<input data-field="${c.id}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200" placeholder="${c.field.placeholder}" value="${c.field.value || ""}"></label>`
      : "";
    const images = (c.previews || [c.id]).map(() => `<img alt="${c.alt} card preview" loading="lazy">`).join("");
    return `${heading}<article class="card" data-card="${c.id}">
  <div class="head"><h3>${c.name}</h3><span>${c.about}</span></div>${field}
  <div class="preview${c.previews ? " row" : ""}">${images}</div>
  <div class="code"><pre><code></code></pre><button class="copy" type="button">Copy</button></div>
</article>`;
  }).join("");
}

let timer;
const later = () => {
  clearTimeout(timer);
  timer = setTimeout(render, 450);
};

async function copy(button) {
  try {
    await navigator.clipboard.writeText(button.parentElement.querySelector("code").textContent);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Failed";
  }
  setTimeout(() => (button.textContent = "Copy"), 1500);
}

function wire() {
  $("#controls").addEventListener("submit", (e) => e.preventDefault());
  $("#user").addEventListener("input", (e) => {
    state.user = e.target.value.trim().replace(/^@/, "");
    later();
  });
  $("#lastfm").addEventListener("input", (e) => {
    state.lastfm = e.target.value.trim();
    later();
  });
  $("#tz").addEventListener("input", (e) => {
    state.tz = e.target.value.trim();
    later();
  });
  $("#cards").addEventListener("input", (e) => {
    if (!e.target.dataset.field) return;
    state.fields[e.target.dataset.field] = e.target.value.trim();
    later();
  });
  $("#theme").addEventListener("change", (e) => {
    state.theme = e.target.value;
    render();
  });
  $("#opt-border").addEventListener("change", (e) => {
    state.border = e.target.checked;
    render();
  });
  $("#opt-transparent").addEventListener("change", (e) => {
    state.transparent = e.target.checked;
    render();
  });
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".copy");
    if (btn) copy(btn);
  });
}

async function init() {
  for (const a of document.querySelectorAll("[data-repo-link]")) a.href = `https://github.com/${REPO}`;
  $("[data-deploy-link]").href = `https://vercel.com/new/clone?repository-url=${encodeURIComponent(`https://github.com/${REPO}`)}&env=GITHUB_TOKEN&envDescription=${encodeURIComponent("A GitHub token with no scopes. Add LASTFM_API_KEY later for the Last.fm card.")}&project-name=kofuda&repository-name=kofuda`;
  build();
  wire();

  let meta = { themes: { light: { bg: "#ffffff" } } };
  try {
    meta = await (await fetch("/api/meta")).json();
  } catch {
    // The site still works with a single theme.
  }
  state.themes = meta.themes;
  $("#theme").innerHTML = Object.keys(meta.themes).map((name) => `<option>${name}</option>`).join("");
  const params = new URLSearchParams(location.search);
  state.theme = meta.themes[params.get("theme")] ? params.get("theme") : "light";
  $("#theme").value = state.theme;
  state.lastfmEnabled = Boolean(meta.lastfm);
  state.user = params.get("user") || meta.user || "";
  state.siteLastfm = meta.lastfmUser || "";
  // The instance's own time zone if it has one, otherwise the visitor's.
  state.tz = meta.tz || Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  $("#tz").value = state.tz;
  $("#user").value = state.user;
  render();
}

init();
