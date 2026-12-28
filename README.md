# BGG Shelf

A static, backend-free table for any public [BoardGameGeek](https://boardgamegeek.com) collection. Type a username, get a sortable, searchable, exportable shelf built with React and [MUI X Data Grid](https://mui.com/x/react-data-grid/).

![React](https://img.shields.io/badge/React-19-149eca)
![Vite](https://img.shields.io/badge/Vite-8-646cff)
![MUI](https://img.shields.io/badge/MUI-9-007fff)

## Features

- **Any BGG user** — collection data comes straight from the BGG XML API 2.
- **MUI X Data Grid** — sortable columns, multi-column sorting, pagination, quick search, status/type filters, and CSV export.
- **Responsive columns** — narrow screens drop the less important columns automatically; use a column menu or **Manage columns** to show or hide any column yourself (choices reset when the layout tier changes).
- **Useful columns** — cover, name, year, your rating, community rating, weight, players, play time, logged plays, BGG rank, and collection status.
- **CSV export** — writes the filtered rows (not just the current page) to `bgg-<user>.csv` with every column, UTF-8 with BOM so Excel opens it cleanly.
- **Collection stats** — counts for games, expansions, owned items, wishlist, total plays, and your average rating.
- **Details drawer** — click any row for a larger cover, full stats, your comment, and a link to BGG.
- **Static and private** — no server, no analytics. Your API token and cached collections live only in `localStorage`.
- **Demo mode** — `?demo=1` loads a sample shelf so you can explore the UI without a BGG account.
- **Light and dark themes** with a persisted preference.

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

To try the UI without a token, open `http://localhost:5173/?demo=1`.

## The API token

Since 2026 the BGG XML API returns `401 Unauthorized` unless the request carries a registered application token. The browser sends it as `Authorization: Bearer <token>`; CORS is allowed.

1. Sign in at [boardgamegeek.com](https://boardgamegeek.com).
2. Go to [boardgamegeek.com/applications](https://boardgamegeek.com/applications).
3. Register an application (a name like “My Shelf Viewer” is fine — personal use counts).
4. Copy the token it generates.
5. In BGG Shelf, click **Add API token** and paste it.

The token is stored in `localStorage` under `bgg-shelf:token` and is only ever sent to `boardgamegeek.com`. It is never placed in the URL. Use **Remove token** in the same dialog to delete it.

> The token is not a password. Never commit it, and don't paste it into a shared browser.

## Building for static hosting

```bash
npm run build
```

The output is in `dist/`. Because `vite.config.js` sets `base: './'`, the same `dist/` works at a domain root or in a subfolder.

Preview the production build locally:

```bash
npm run preview
```

### Deploying

- **GitHub Pages** — publish `dist/` (for example with the `gh-pages` package or an Actions workflow). Relative asset paths mean project pages work without extra config. If you use a SPA router — this app does not — add a `404.html` fallback.
- **Netlify / Vercel / Cloudflare Pages** — build command `npm run build`, publish directory `dist`.
- **Any static host or S3 bucket** — upload the contents of `dist/`.

There is no server-side component and no environment variable to configure.

## How loading works

1. `GET https://boardgamegeek.com/xmlapi2/collection?username=<user>&stats=1` with the bearer token.
2. BGG sometimes answers `202 Accepted` while it prepares a collection. The client retries with a short backoff (up to ~18 attempts).
3. `429 Too Many Requests` is retried respecting `Retry-After`.
4. XML is parsed in the browser with `DOMParser` and enriched with display fields.
5. Results are cached per user in `localStorage` (`bgg-shelf:cache:v1:<user>`) for **6 hours**, up to 4 users. The refresh button bypasses the cache.

### URL parameters

| Parameter | Meaning |
| --- | --- |
| `?user=<username>` | Loads that collection on page open (kept in sync as you search). |
| `?demo=1` | Loads the built-in demo collection. |

Both can be shared; the token is never included.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| `401` / “BGG rejected this API token” | Register a new token at [boardgamegeek.com/applications](https://boardgamegeek.com/applications) and paste it again. Tokens can be revoked. |
| “BGG is preparing this collection…” | Normal for large or rarely requested collections. Wait; the app retries automatically. Reload after a minute if it times out. |
| “BGG is rate limiting requests” | Wait a minute before retrying. Collection requests are limited per token. |
| “That username didn't work” | Check the exact BGG username. Private collections can also come back empty. |
| Empty shelf | The collection may be private in BGG privacy settings, or genuinely empty. |
| Token works, then stops | The app shows a warning and asks for a replacement; revoke the old token on BGG. |

## Project structure

```
index.html                Page shell, meta tags, pre-paint theme script
vite.config.js            React plugin + relative base for static hosting
public/favicon.svg        Meeple favicon
src/main.jsx              React entry point
src/index.css             Document-level styles, focus rings, scrollbars
src/App.jsx               Orchestration: token, load flow, hero, states
src/bgg.js                Fetch with queue/rate-limit retries, XML parsing, cache
src/game.js               Derived fields, formatting, status metadata
src/demoData.js           Sample collection for ?demo=1
src/theme.js              MUI theme (light/dark) and DataGrid overrides
src/components/
  CollectionPanel.jsx     DataGrid, filters, sorting, CSV export
  DetailsDrawer.jsx       Row detail drawer
  StatStrip.jsx           Summary stat cards
  TokenDialog.jsx         Token onboarding dialog
  GameCover.jsx           Cover image and typographic placeholder
  StatusBadges.jsx        Collection status chips
  MeepleLogo.jsx          Brand mark
```

## Notes and limitations

- Only public collection data is available through the XML API. Private notes and private collections are not exposed.
- Cover images are loaded from BGG's image CDN; if one fails, a typographic placeholder is shown.
- The bundle is a single JS chunk (~1 MB, ~327 kB gzipped) because MUI X Data Grid is large. For a bigger app, split routes or lazy-load the grid.
- The demo shelf uses real game names with made-up ratings, plays, and statuses.
- Not affiliated with BoardGameGeek.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with HMR. |
| `npm run build` | Production build into `dist/`. |
| `npm run preview` | Serve the production build locally. |

## License

MIT for this app's code. Board game data and images belong to BoardGameGeek and their respective owners.
