# THE 6:ZH CLUB — website prototype

Static site for the Zürich Tuesday 06:15 run club. Plain HTML, CSS and JS: no build step, no API keys, CHF 0 hosting.

Open `index.html` through any static server (`python3 -m http.server`) or straight from GitHub Pages.

## What's inside

| Section | Notes |
|---|---|
| Hero + next-run ticket | Live countdown in Europe/Zurich time. It knows about holiday breaks and special runs (see below). Buttons for a weekly calendar file (.ics) and a share/invite. |
| Telemetry bar | Start (Bürkliplatz) and finish (@JUNG) open Google Maps. Distance and pace. |
| **Sunrise gap** | Computes Zürich sunrise in the browser for the next run, plus a 52-Tuesday chart against the 06:15 line. Gives a headlamp tip from Oct to Mar. |
| what / where / when + map | Leaflet 1.9.4 (vendored) + keyless OpenStreetMap tiles, monochrome filter, focus buttons, no scroll trap. |
| Crew | Instagram, Strava, copy button for the AGICHRISTINE promo code, community groups. Set `CONFIG.beholdUrl` in `js/app.js` to show a real Instagram feed. |
| Game: 05:45 → OUT THE DOOR! | Four stations (alarm, espresso, carbs, laces + door), keyboard and touch, procedural sound, personal best, 1080×1920 story PNG with Web Share. |
| **Design Studio** (🎨) | Color picker for the accent and for the light and dark backgrounds, headline font, corners, mode. Shows a live WCAG contrast check. Exports: `theme.css`, `tokens.json`, copy CSS, share link, run poster 4:5, story 9:16. |
| Auto mode | The theme switches to dark before the real Zürich sunrise and after sunset. |

## Editing

- **Brand colors**: open the Studio, pick, click **⬇ theme.css**, and replace `css/theme.css`. Commit.
- **Holidays / special runs**: `SCHEDULE` at the top of `js/time.js` (`breaks` and `specials`, as YYYY-MM-DD).
- **Counts and links**: plain text in `index.html`.
- **Official logo**: save the official white-on-transparent PNG as `assets/logo.png`. Light mode inverts it, and the posters and story exports use it. Until that file exists, the site loads the official hosted PNG; if that fails too, it shows a typed 6:ZH lockup.
- **Round track**: the hero's concentric lanes (with the runner and the rising-sun core) are inline SVG in `index.html`. Posters draw the same lanes in `js/poster.js`.

## Deploy (free)

**GitHub Pages**: in Settings → Pages, deploy from a branch → `main` / root. The site is then live at `https://<user>.github.io/the6zhclub/`.

- Staging: in GoDaddy DNS, add `CNAME proto → <user>.github.io`, then set the custom domain to `proto.the6zhclub.com` and turn on Enforce HTTPS.
- Production: add A records for `@` pointing to `185.199.108.153`, `.109.153`, `.110.153` and `.111.153`, plus `CNAME www → <user>.github.io`. Then set the custom domain to `the6zhclub.com`.

**Cloudflare Pages** also works: framework preset None, empty build command, output dir `.`.

All paths are relative, so the same files work on a subpath, a subdomain or the root domain.


## Map, routes and the Instagram maker

- **Map** (`js/map.js`, data in `js/map-data.js`): a vector map of central Zürich drawn from Overture Maps / OpenStreetMap data (ODbL, credit kept on the map). No tiles, no API key, works offline. Drag to pan, `+`/`−`, pinch, or ctrl + scroll to zoom.
- **Routes**: real Tuesday club runs from Strava, cut to Bürkliplatz → JUNG so no one's home street shows. To add one, append `{date, km, d}` to `routes` in `js/map-data.js` (`d` is an SVG path in map metres, origin top-left).
- **Post the run** (`#visual`, `js/visual.js` + `js/poster.js`): story 9:16, post 4:5 or square; styles Night trails, City map, Track; next run or a route recap. Uses the Studio colors.
  - *Share to Instagram* opens the phone share sheet (pick Instagram → Story/Post). Instagram has no web link that posts an image, so on a laptop it saves the PNG, copies the caption and opens instagram.com.
- Leaflet is no longer used (`vendor/leaflet` removed).


## Club numbers and special Tuesdays (`data/stats.json`)

The page reads `data/stats.json` for the Instagram follower count, the Strava member count, special Tuesdays and break weeks. If the file can't be read, the page shows rounded fallbacks (7K+, 2,700+).

`.github/workflows/stats.yml` refreshes it every Monday and commits it if anything changed. Each source runs only once its secrets exist (repo → Settings → Secrets and variables → Actions):

| Secret | What it is |
|---|---|
| `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` | a Strava API app (strava.com/settings/api) |
| `STRAVA_REFRESH_TOKEN` | refresh token of a club member who authorised that app (scope `read`) |
| `IG_TOKEN`, `IG_USER_ID` | Instagram Graph API: the club account must be a Business/Creator account linked to a Facebook page |

Without secrets nothing breaks; edit the JSON by hand instead.

## Design studio

Hidden from visitors. Open the site with `?studio` to show the color picker and exports.
