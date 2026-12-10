// Change this if you fork the project.
const REPO = "Nyaughh/kofuda";

// source: where the card's data comes from. tz: the card takes a time zone.
const CARDS = [
  { id: "stats", name: "Stats", about: "Stars, commits, pull requests, issues and a grade", alt: "GitHub stats" },
  { id: "languages", name: "Languages", about: "Across your public repositories", alt: "Most used languages" },
  { id: "working", name: "Working on", about: "Your latest public push and its commit message", alt: "Working on" },
  { id: "lastfm", name: "Now playing", about: "Current or last track from Last.fm, with its album cover", alt: "Now playing on Last.fm", source: "lastfm" },
  { id: "artists", name: "Artists", about: "Most played artists on Last.fm this week", alt: "Most played artists", source: "lastfm" },
  { id: "hours", name: "Commit clock", about: "Which hours of the day you commit in", alt: "Commit clock", tz: true },
  { id: "clock", name: "Local time", about: "Your time zone, with hands that keep ticking", alt: "Local time", source: "none", tz: true },
  { id: "streak", name: "Streak", about: "Current, longest and total", alt: "Contribution streak" },
  { id: "activity", name: "Activity", about: "Contributions per day, last 31 days", alt: "Contribution activity" },
  { id: "heatmap", name: "Heatmap", about: "The last year", alt: "Contribution heatmap" },
  { id: "calendar", path: "heatmap", extra: { style: "3d" }, name: "Calendar", about: "Half a year as columns, with your streaks. Add range=year for the whole year", alt: "Contribution calendar" },
  { id: "repo", name: "Repo", about: "Any repository, most starred by default", alt: "Repository" },
];
const USER = /^[a-z\d](?:[a-z\d-]{0,38})$/i;

const $ = (sel, el = document) => el.querySelector(sel);
const state = { user: "", lastfm: "", siteLastfm: "", tz: "", theme: "light", border: true, transparent: false, lastfmEnabled: false, themes: {} };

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
  } else if (card.source !== "none") {
    p.set("user", state.user);
  }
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
    const show = ready || Boolean(card.source);
    const img = $("img", el);
    if (show && img.getAttribute("src") !== cardUrl(card)) img.src = cardUrl(card);
    $("code", el).textContent = show ? `![${card.alt}](${cardUrl(card, { absolute: true })})` : "Enter a GitHub username above";
    const preview = $(".preview", el);
    preview.classList.toggle("dark", state.transparent && dark);
    preview.classList.toggle("lightbg", state.transparent && !dark);
  }
  $("#readme-code").textContent = ready ? readmeBlock() : "Enter a GitHub username above";
}

function build() {
  $("#cards").innerHTML = CARDS.map(
    (c) => `<article class="card" data-card="${c.id}">
  <div class="head"><h3>${c.name}</h3><span>${c.about}</span></div>
  <div class="preview"><img alt="${c.alt} card preview" loading="lazy"></div>
  <div class="code"><pre><code></code></pre><button class="copy" type="button">Copy</button></div>
</article>`,
  ).join("");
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
