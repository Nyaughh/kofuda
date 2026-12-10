# kofuda

小札, "small card".

Minimal stat cards for your GitHub README that stay up. Fourteen themes, no
dependencies, one small Vercel project.

### GitHub

| Card | URL | Shows |
| --- | --- | --- |
| Stats | `/api/stats?user=you` | Stars, commits, PRs, issues, repos contributed to, and a grade |
| Languages | `/api/languages?user=you` | Languages across your public repos. `by=commits` weighs them by the last year's commits |
| Working on | `/api/working?user=you` | Your latest public push: repository, commit message, how long ago |
| Recent activity | `/api/recent?user=you` | Your public events, one line each |
| Streak | `/api/streak?user=you` | Total contributions, current and longest streak |
| Activity | `/api/activity?user=you` | Contributions per day for the last 31 days |
| Heatmap | `/api/heatmap?user=you` | The last year of contributions |
| Calendar | `/api/heatmap?user=you&style=3d` | Half a year of contributions as columns, with streaks and daily figures |
| By year | `/api/years?user=you` | One bar per year on GitHub |
| Commit clock | `/api/hours?user=you&tz=Asia/Kolkata` | A 24-hour ring of when you commit |
| Commit habits | `/api/habits?user=you&tz=Asia/Kolkata` | A week of commits: a row per weekday, a cell per hour |
| Pull requests | `/api/prs?user=you` | Latest merged pull requests. `external=1` keeps only other people's repositories |
| Releases | `/api/releases?user=you` | Newest releases across your repositories |
| Starred | `/api/starred?user=you` | What you starred most recently |
| Contributed to | `/api/contributed?user=you` | Other people's repositories you worked in this year, most starred first |
| Repo | `/api/repo?user=you&repo=name` | One repository: description, language, stars, forks. `desc=Your words` writes the description yourself |

### Music

| Card | URL | Shows |
| --- | --- | --- |
| Now playing | `/api/lastfm?user=your-lastfm-name` | Your current or last Last.fm track, with its cover |
| Artists | `/api/artists?user=your-lastfm-name` | Most played Last.fm artists, in the same layout as languages |
| Artists with pictures | `/api/artists?user=your-lastfm-name&style=images` | The same artists as names beside their pictures: no bar, no counts |
| Tracks | `/api/tracks?user=your-lastfm-name` | Most played Last.fm tracks, each with its album cover |

### Elsewhere

No keys needed; each reads the site's public data.

| Card | URL | Shows |
| --- | --- | --- |
| Right now | `/api/ima?user=your-handle` | The music, game and app you have open, from [ima](https://ima.lh3k.dev). `range=today`, `week` or `month` shows time per app instead, when your history is shared |
| Posts | `/api/posts?feed=https://your-blog/rss.xml` | Newest posts from an RSS or Atom feed. `devto=name` and `medium=name` are shortcuts |
| Coding time | `/api/wakatime?user=your-name` | Time per language from WakaTime, when your stats are public there |
| Steam | `/api/steam?user=your-profile-name` | What you are playing now and over the last two weeks. `user` is the end of your profile address: a custom name or a 17-digit number. Games show only when your game details are public |

### Small pieces

| Card | URL | Shows |
| --- | --- | --- |
| Pill | `/api/pill?user=you&metric=stars` | One number on one line. `metric` is `followers`, `stars`, `commits`, `prs`, `issues`, `repos`, `contributions`, `streak`, `years` or `today` |
| Tech stack | `/api/stack?icons=react,typescript,docker` | Brand icons by name, from [Simple Icons](https://simpleicons.org), in the theme's colours |
| Local time | `/api/clock?tz=Asia/Kolkata` | A clock in your time zone whose hands keep ticking |

Live previews and copy-paste snippets: **[kofuda.lh3k.dev](https://kofuda.lh3k.dev)**.
Use that instance, or host your own (below).

## Use it

```md
![GitHub stats](https://kofuda.lh3k.dev/api/stats?user=you&theme=light)
```

Themes: `light` (default), `dark`, `cute`, `cute-dark`, `matcha`, `lavender`,
`omni`, `dracula`, `tokyonight`, `catppuccin`, `latte`, `nord`, `gruvbox`,
`rosepine`.

To follow the viewer's GitHub light or dark mode, use two themes:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://kofuda.lh3k.dev/api/stats?user=you&theme=dark" />
  <img src="https://kofuda.lh3k.dev/api/stats?user=you&theme=light" alt="GitHub stats" />
</picture>
```

An image in a README cannot carry a link of its own, so the list cards (recent
activity, pull requests, releases, starred, contributed to, posts, tracks, Steam) also
answer `open=1` with a redirect to their first row. Wrap the image in that
address and the card opens your newest post or release:

```md
[![Latest posts](https://kofuda.lh3k.dev/api/posts?devto=you)](https://kofuda.lh3k.dev/api/posts?devto=you&open=1)
```

### Options

| Parameter | What it does |
| --- | --- |
| `user` | GitHub username. On the Last.fm, WakaTime, Steam and ima cards, your name there. `username` also works |
| `theme` | One of the themes above |
| `title` | Set the card heading, e.g. `title=Numbers`. Works on every card |
| `bg` | A hex colour, or `transparent` |
| `title_color` `accent` `text_color` `muted_color` `border_color` `soft_color` | Override one theme colour (hex, no `#`) |
| `hide_border=1` | Remove the border |
| `radius` | Corner radius, 0 to 40 |
| `hide_rank=1` | Stats: remove the grade ring |
| `count` `hide` | Languages, artists and coding time: how many to show (1 to 10). Lists: how many rows (1 to 8). Languages: a comma list to leave out |
| `by=commits` | Languages: weigh them by the last year's commits, not by bytes of code |
| `open=1` | Lists: redirect to the first row (`open=2` for the second) instead of drawing the card |
| `external=1` | Pull requests: only ones merged into other people's repositories |
| `metric` `label` | Pill: which number to show, and the words before it |
| `icons` | Tech stack: a comma list of names, up to 24. `node`, `ts`, `postgres` and similar short names work |
| `feed` `devto` `medium` | Posts: an https feed address, or a dev.to or Medium username |
| `style` `range` | Heatmap: `style=3d` draws it as columns with your streaks beside it; `range=year` widens that to the whole year. Artists: `style=images` shows pictures instead of the bar |
| `covers=0` | Tracks: plain rows without album covers |
| `desc` | Repo: your own description in place of the one on GitHub, or `desc=0` for none |
| `tz` | Local time, commit clock and commit habits: an IANA time zone such as `Asia/Kolkata` |
| `label` `sleep` | Local time: the place name to show, and sleeping hours such as `sleep=1-9` or `sleep=off` |
| `period` | Artists and tracks: `7day`, `1month`, `3month`, `6month`, `12month` or `overall` |
| `range` | Coding time: `last_7_days`, `last_30_days`, `last_6_months`, `last_year` or `all_time`. Right now: `today`, `week` or `month` |
| `days` | Activity: how far back to chart, 7 to 90 |
| `repo` | Repo: which repository. Defaults to your most starred |

## Host your own

1. Create a [GitHub token](https://github.com/settings/tokens/new) with **no
   scopes**. It only reads public data.
2. Import this repository into Vercel and set `GITHUB_TOKEN`. No build step or
   framework preset is needed.
3. Optional: create a free [Last.fm API key](https://www.last.fm/api/account/create)
   and set `LASTFM_API_KEY` to switch on the Last.fm cards.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | yes | Reads public GitHub data |
| `GITHUB_TOKEN_2`, `_3`, ... | no | Extra tokens to spread rate limits on a busy public instance |
| `LASTFM_API_KEY` | no | Enables the Last.fm cards |
| `DEFAULT_USER` | no | Used when a URL has no `user`, and whose cards the site shows. Set it to yourself on a fork |
| `DEFAULT_LASTFM_USER` | no | Same, for the Last.fm card |
| `DEFAULT_IMA_USER`, `IMA_HOST` | no | The ima handle used when a URL has no `user`, and the ima server to read from when it is not ima.lh3k.dev |
| `DEFAULT_TZ` | no | Time zone used when a URL has no `tz`, and on the site |
| `ALLOWED_USERS` | no | Comma list of GitHub usernames. When set, everyone else is refused |

## How it stays up

- Every card is cached on Vercel's CDN for an hour and then served stale while
  it refreshes in the background, so a README view almost never waits on
  GitHub. The Last.fm card is cached for 30 seconds.
- The stats, languages, streak, activity and heatmap cards share one cached
  GitHub lookup per user.
- The local time card is drawn at the right time and then animated at real
  speed, so it stays correct while the page is open without any refetching.
- If GitHub is down or rate limited, a warm instance keeps serving the last
  good data instead of an error.
- Only public repositories are ever read, whatever the token can see.
- A feed address is fetched only over https from a public host, and `open=1`
  on the posts card only redirects to the feed's own site.

## Develop

```sh
npm run dev   # http://localhost:4321
npm test
```

Needs Node 22 or newer and nothing else. With no `GITHUB_TOKEN` in
`.env.local`, the dev server borrows your GitHub CLI login.

```
api/     one Vercel function that every card address lands on
cards/   pure functions: data in, SVG string out
lib/     the route table, themes, the shared SVG frame, data clients, caching
public/  the site
```

Adding a theme is one line in `lib/themes.js`. Adding a card is a function in
`cards/` and a line in `lib/routes.js`.

## License

MIT
