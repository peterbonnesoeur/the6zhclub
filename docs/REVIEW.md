# Review: artistic, links and user experience (11 Dec 2026)

Checked in a headless browser at 1440 px and 390 px, in dark and light mode, with a full game run and a challenge link.

## Links

| Link | Where | Status |
|---|---|---|
| instagram.com/the6zhclub | nav, hero, crew, game, footer | correct handle; opens in a new tab |
| strava.com/clubs/1153380 | hero, crew, footer | correct club id (2,790 members on 11 Dec) |
| strava.com/subscribe/checkout?code=AGICHRISTINE | crew | **to confirm**: this looks like one person's referral code |
| Google Maps: Bürkliplatz, Bäckerei JUNG Schanzengraben | stats, footer | correct places; plain search links |
| hoka.com, instagram.com/peaqhydration, linktr.ee/the6zhclub | partners, footer | correct |
| in-page anchors (#map, #sunrise, #crew, #play, #top, #main) | nav, dock | all 12 resolve |
| challenge link `…#beat=12.48` | game | works, also when opened on the same page |

Not checked live: the sandbox blocks Instagram, Strava, Linktree and Google, so none of the external pages were opened. Check them once by hand on a phone before launch.

## Good

- **One clear story**: Tuesday, 06:15, Bürkliplatz, coffee at JUNG, said in the club's own bio voice.
- **Calm, premium look**: bone on near-black, film grain, tall condensed type, orange used sparingly.
- **"You or the sun?"** is the strongest idea on the page: useful (headlamp or not) and very shareable.
- **The real route map** proves it's a living club: 11 different Tuesdays, all from Bürkliplatz.
- **The game is the social hook**: 30 seconds, a story card worth posting, and a "beat my time" link without any database.
- **No fake content**: no mock posts, no fake counters.
- **Technically clean**: no horizontal scroll, no console errors, works offline, keyboard focus visible, every button has a name.

## Bad, and what to do

**Must fix before launch**
1. **Logo**: `assets/logo.png` is missing. The site borrows the PNG from the old GoDaddy site, so **it breaks when GoDaddy is cancelled**. Add the official PNG to the repo.
2. **Hard-coded numbers**: "7.5K followers" will go stale, so drop it or update it by hand. "2,790 members" is correct today.
3. **Promo code**: confirm AGICHRISTINE is meant to be public on the club site.

**Should fix**

4. **Third color**: the yellow headlamp badge and chart bands add a third color next to orange and bone. Try bone or an outline instead.
5. **Emoji vs type**: the ☕ + 🥐 in the stats row and the emoji gauges in the game break the clean type system. Replace them with small line icons or words.
6. **Duplicate logo**: the nav logo plus the big hero logo show the mark twice above the fold. Keep one, or hide the nav logo until you scroll.
7. **Too much empty space**: the gaps between sections, about 150 px on desktop, make the page feel unfinished. Tighten them, or add a small section label (01 route, 02 sunrise…).
8. **Map section**: the what/where/when text floats in the middle with empty space above it, and the caption sits on the map. Align them to the top, or move the caption under the map.
9. **Sunrise chart on phones**: the month labels are too small to read, and "DEC" is cut off on the right. Show fewer bars, or scroll the chart sideways on mobile.
10. **Small tap targets**: the footer and partner links are 15–16 px tall, and the header buttons and "Copy code" are 38 px. Aim for 44 px.
11. **Repeated copy**: the game's intro text repeats the section subtitle ("Tram 11 leaves at 06:02"). Keep one.

**Nice to have**

12. **Instagram stories can't click text**: the story card says "play at the6zhclub.com". On the result screen, tell players to "add a link sticker" with the copied challenge link.
13. **Link previews**: the site now has a preview image (assets/og.png, timeless, no date). It only shows once the site is live at the6zhclub.com, so check it with the WhatsApp or Instagram DM preview.
14. **Page weight**: about 580 KB before compression. The map data is 300 KB; simplifying the map outside the route area would halve it.

## Learnings

- Real data beats decoration: the route map and the sunrise chart got the best reactions, and they're both real.
- The site sounds most like the club when it reuses the club's own Instagram bio wording.
- A club site shouldn't look like one person's run log. Keep personal sharing to the game.
- Socials need a reason to share (a score to beat) and a way back (the link); "share our run" alone isn't enough.
- Keep the design tools (studio) out of the public site; review links should show exactly what visitors will see.

## Status after the fixes (11 Dec, evening)

Done: official logo in the repo (no more dependency on the GoDaddy site) · promo shown as "20% off Strava" without the code · follower and member counts read from `data/stats.json` · weekly refresh job · no yellow (headlamp in bone/ink) · coffee emoji and game emoji gauges replaced by words · one logo above the fold · tighter sections with 01–04 labels · map text aligned to the top, caption under a full-bleed map · sunrise chart swipes on phones · tap targets 44 px · game intro copy no longer repeated · "add a link sticker" hint after the game.

Still open: items 13–14 (check link previews once live; lighter map data).
