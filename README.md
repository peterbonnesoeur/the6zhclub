# THE 6:ZH CLUB — website

Static site for the Zürich Tuesday 06:15 run club. Plain HTML, CSS and JS: no build step, no API keys, CHF 0 hosting.
Run it locally with `python3 -m http.server` and open http://localhost:8000.

## What's on the page

| Section | Notes |
|---|---|
| Seasonal banner | Headlamp / reflective season, worked out from Zürich sunrise for each Tuesday. Hidden in summer. Links to the winter FAQ. |
| Hero + next-run card | Live countdown (Europe/Zurich), special runs and holiday breaks, "Add to calendar" (.ics). Follow on Instagram first, Strava second. |
| Route | Static vector map of central Zürich with a heat map of past Tuesday runs, each cut to Bürkliplatz → JUNG. |
| Sunrise | "you or the sun?": minutes of darkness before sunrise and a chart of every Tuesday for 12 months. FAQ below. |
| Crew | Instagram and Strava cards with live counts, the Strava perk link, community groups. |
| Game | "05:45 → out the door": four stations, tap or keyboard, personal best, challenge links (`#beat=12.48`), 9:16 story card. |

## Editing

- **Holidays and special runs**: `data/stats.json` (`events`, `breaks`), or `SCHEDULE` in `js/time.js`.
- **Counts**: `data/stats.json`. `.github/workflows/stats.yml` refreshes it weekly once these repo secrets exist:
  `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `STRAVA_REFRESH_TOKEN` (a club member's token, scope `read`),
  `IG_TOKEN`, `IG_USER_ID` (Instagram Business/Creator account linked to a Facebook page). Without them nothing breaks.
- **Routes**: `python3 scripts/routes_from_strava.py --write <strava exports>` (see `.claude/skills/refresh-routes`).
- **Colors and fonts**: open the site with `?studio` (dev only), pick, export `theme.css`, replace `css/theme.css`.
- **Instagram feed** (optional): set `CONFIG.beholdUrl` in `js/app.js` to a Behold.so JSON feed.

## Promo reel

`tools/reel/build.sh` renders the 9:16 reel (original music, real routes, sunrise data and gameplay) to `tools/reel/out/`.

## Deploy (free)

**GitHub Pages**: Settings → Pages → deploy from a branch, root folder. The `CNAME` file sets the custom domain.

- Staging (now): `CNAME proto → <user>.github.io` in GoDaddy DNS; custom domain `proto.the6zhclub.com`, Enforce HTTPS.
- Production: A records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`,
  plus `CNAME www → <user>.github.io`; change `CNAME` to `the6zhclub.com`. Link previews (`assets/og.png`) expect that domain.

**Cloudflare Pages** also works: framework preset None, empty build command, output directory `.`.

Map data: © OpenStreetMap contributors, Overture Maps (ODbL).
