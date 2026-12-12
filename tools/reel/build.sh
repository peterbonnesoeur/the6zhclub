#!/usr/bin/env bash
# Builds the 9:16 club reel: original music + real site data + captured gameplay.
# Needs: python3 (numpy, scipy), node with playwright, ffmpeg. Output: tools/reel/out/6zh_reel_9x16.mp4
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; HERE="$ROOT/tools/reel"; WORK="$HERE/.work"
mkdir -p "$WORK/game" "$HERE/out"
cp "$HERE"/{synth.py,track.py,video.html,render.js,capture-game.js} "$WORK/"
cp "$ROOT/js/map-data.js" "$ROOT/js/time.js" "$ROOT/assets/logo.png" "$WORK/"
cd "$WORK"
python3 track.py                                   # music: tune B "06:15", 124 BPM, 13 bars
python3 -m http.server 8765 --directory "$ROOT" >/dev/null 2>&1 & S1=$!
python3 -m http.server 8766 --directory "$WORK" >/dev/null 2>&1 & S2=$!
trap 'kill $S1 $S2 2>/dev/null' EXIT; sleep 1
rm -f game/*.png && node capture-game.js           # real gameplay frames from the site, fake clock
OUT="$HERE/out/6zh_reel_9x16.mp4" node render.js 27.6
echo "done: $HERE/out/6zh_reel_9x16.mp4"
