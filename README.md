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
