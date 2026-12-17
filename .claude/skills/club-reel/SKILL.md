---
name: club-reel
description: Build or edit the 9:16 promo reel for the club (run-club / Satisfy mood, original music, real site data and gameplay). Use when asked for the video, a new cut, a caption change or another format.
---

Run `tools/reel/build.sh` (needs python3 with numpy+scipy, node with playwright, ffmpeg). Output: `tools/reel/out/6zh_reel_9x16.mp4`, 1080×1920, 30 fps, about 27 s, −14 LUFS.

- `track.py` (uses `synth.py`): original tune "06:15", 124 BPM, 13 bars; one bar ≈ 1.935 s. Arrangement flags per bar at the top.
- `capture-game.js`: plays the real game on the local site with a paused fake clock and saves frames to `.work/game/`.
- `video.html`: every scene is drawn by `render(t, frame)`; scenes switch on bar boundaries. Captions live in its HTML.
- `render.js`: screenshots each frame and pipes to ffmpeg with the music. `node render.js 0 4.2,16.9` renders stills only.

House style (from the owner's feedback): sentence-case captions (capital first letter); no camera shake, flashes or hype edits; cuts on the beat; each shot at least one bar so captions can be read; phone 9:16 first; offer a few tune samples before changing the music; check stills before a full render.
