---
name: refresh-routes
description: Rebuild the route heat map (js/map-data.js) from Strava runs, cut to Bürkliplatz → JUNG. Use when asked to refresh, add or change the routes on the map or in the reel.
---

1. With the Strava connector, call `search_activities` with `point_radius` {lat 47.3663, lng 8.5413, radius_km 4},
   `sport_types` ["Run"], `include_polyline` true, `first` 100, and page with `offset` until `has_next_page` is false.
   Large pages are saved to files; collect those file paths.
2. Run `python3 scripts/routes_from_strava.py <files…>` to see how many routes qualify, then again with `--write`.
   `--radius` (default 150 m) sets how close a run must pass Bürkliplatz and JUNG.
3. Check the map in Playwright (dark and light, 1440 and 390 px). The map frames central Zürich (`allBox` in `js/map.js`).
4. Rebuild the reel if it is in use (`tools/reel/build.sh`); its "N past tuesdays" label counts the routes.

Privacy: the script keeps only Bürkliplatz → JUNG. Do not loosen that, and do not add names, pace or HR.
The routes are the session owner's own runs: say so when the map is shown to the team.
