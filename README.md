# kofuda

小札, "small card".

Minimal stat cards for your GitHub README that stay up. Twelve cards, fourteen
themes, no dependencies, one small Vercel project.

| Card | URL | Shows |
| --- | --- | --- |
| Stats | `/api/stats?user=you` | Stars, commits, PRs, issues, repos contributed to, and a grade |
| Languages | `/api/languages?user=you` | Languages across your public repos |
| Working on | `/api/working?user=you` | Your latest public push: repository, commit message, how long ago |
| Commit clock | `/api/hours?user=you&tz=Asia/Kolkata` | A 24-hour ring of when you commit |
| Local time | `/api/clock?tz=Asia/Kolkata` | A clock in your time zone whose hands keep ticking |
| Artists | `/api/artists?user=your-lastfm-name` | Most played Last.fm artists, in the same layout as languages |
| Streak | `/api/streak?user=you` | Total contributions, current and longest streak |
| Activity | `/api/activity?user=you` | Contributions per day for the last 31 days |
| Heatmap | `/api/heatmap?user=you` | The last year of contributions |
| Calendar | `/api/heatmap?user=you&style=3d` | Half a year of contributions as columns, with streaks and daily figures |
| Now playing | `/api/lastfm?user=your-lastfm-name` | Your current or last Last.fm track, with its cover |
| Repo | `/api/repo?user=you&repo=name` | One repository: description, language, stars, forks |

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

### Options

| Parameter | What it does |
| --- | --- |
| `user` | GitHub username (Last.fm username on the Last.fm card). `username` also works |
| `theme` | One of the themes above |
| `title` | Set the card heading, e.g. `title=Numbers`. Works on every card |
| `bg` | A hex colour, or `transparent` |
| `title_color` `accent` `text_color` `muted_color` `border_color` `soft_color` | Override one theme colour (hex, no `#`) |
| `hide_border=1` | Remove the border |
| `radius` | Corner radius, 0 to 40 |
| `hide_rank=1` | Stats: remove the grade ring |
| `count` `hide` | Languages and artists: how many to show (1 to 10). Languages: a comma list to leave out |
| `style` `range` | Heatmap: `style=3d` draws it as columns with your streaks beside it; `range=year` widens that to the whole year |
| `tz` | Local time and commit clock: an IANA time zone such as `Asia/Kolkata` |
| `label` `sleep` | Local time: the place name to show, and sleeping hours such as `sleep=1-9` or `sleep=off` |
| `period` | Artists: `7day`, `1month`, `3month`, `6month`, `12month` or `overall` |
| `days` | Activity: how far back to chart, 7 to 90 |
| `repo` | Repo: which repository. Defaults to your most starred |

## Host your own

1. Create a [GitHub token](https://github.com/settings/tokens/new) with **no
   scopes**. It only reads public data.
2. Import this repository into Vercel and set `GITHUB_TOKEN`. No build step or
   framework preset is needed.
3. Optional: create a free [Last.fm API key](https://www.last.fm/api/account/create)
   and set `LASTFM_API_KEY` to switch on the now playing card.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | yes | Reads public GitHub data |
| `GITHUB_TOKEN_2`, `_3`, ... | no | Extra tokens to spread rate limits on a busy public instance |
| `LASTFM_API_KEY` | no | Enables `/api/lastfm` |
| `DEFAULT_USER` | no | Used when a URL has no `user`, and whose cards the site shows. Set it to yourself on a fork |
| `DEFAULT_LASTFM_USER` | no | Same, for the Last.fm card |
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

## Develop

```sh
npm run dev   # http://localhost:4321
npm test
```

Needs Node 22 or newer and nothing else. With no `GITHUB_TOKEN` in
`.env.local`, the dev server borrows your GitHub CLI login.

```
api/     one small Vercel function per card
cards/   pure functions: data in, SVG string out
lib/     themes, the shared SVG frame, GitHub and Last.fm clients, caching
public/  the site
```

Adding a theme is one line in `lib/themes.js`.

## License

MIT
