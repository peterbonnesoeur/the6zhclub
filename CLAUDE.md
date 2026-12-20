# THE 6:ZH CLUB website

Static site for a free Zürich run club: every Tuesday 06:15, Bürkliplatz → coffee at JUNG, ±6 km.
Goal of the site: get people to follow the club (Instagram first, Strava second) and share the game.
Plain HTML/CSS/vanilla JS. No build step, no framework, no API keys. Keep every path relative.

## Layout
- `index.html`: the whole page (hero + seasonal banner, route map, sunrise, crew, game, footer, mobile dock).
- `css/theme.css`: brand tokens (accent #FC4C02, palettes, fonts). `css/style.css`: everything else.
- `js/time.js`: Zürich time, sunrise maths, `SCHEDULE` (breaks, specials). `js/app.js`: ticket, banner, sunrise chart, stats.
- `js/map.js` + `js/map-data.js`: static vector map (Overture/OSM, ODbL credit stays on the map) and the heat-map routes.
- `js/game.js`: "05:45 → out the door". `js/poster.js`: canvas exports (game story card, studio posters).
- `js/studio.js`: color picker and exports, dev only (`?studio`). Visitors never see it.
- `data/stats.json`: follower/member counts and special Tuesdays, refreshed by `.github/workflows/stats.yml`.
- `scripts/routes_from_strava.py`: rebuilds the routes. `tools/reel/`: builds the 9:16 promo reel.

## Rules
- Voice: short, lowercase captions in the club's Instagram-bio tone. Say each thing once. No emoji clutter.
- Look: black/bone, film grain, condensed Archivo caps, orange as the only accent. Nothing that reads as AI-generated: no stock or AI imagery, no fake posts or counters, no hype motion (shake, flashes).
- Routes: only the stretch Bürkliplatz → JUNG of each run. Never publish run starts/ends, names, pace or HR.
- Never show the Strava promo code as text; the perk is a plain link.
- Sport scope: running (marathon prep, trail, ice baths). No cycling or XC skiing.
- The headlamp/reflective banner is computed from Zürich sunrise; it must not show an end date.
- The team reviews on proto.the6zhclub.com (GitHub Pages from the working branch, `CNAME` file) before anything reaches main.

## Check before pushing
Serve with `python3 -m http.server` and load the page in Playwright at 1440 px and 390 px:
no page errors, no horizontal overflow (`scrollWidth - innerWidth === 0`), tap targets ≥ 44 px.
Use `page.clock.install({ time })` to test seasons (December headlamp, March reflective, June none).
