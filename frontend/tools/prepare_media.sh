#!/usr/bin/env bash
# Cuts the supplied portrait film into the pieces the opening needs.
#   tools/prepare_media.sh <portrait.mp4>
# The source is letterboxed (478x850 with a 470x242 picture), so the picture is
# cropped out and resampled. Nothing in the face is redrawn.
set -euo pipefail
SRC="$1"; OUT="$(dirname "$0")/../public/media/portrait"; TMP="$(mktemp -d)"
CROP="crop=470:242:4:304,scale=1128:580:flags=lanczos,unsharp=5:5:0.45:3:3:0"
mkdir -p "$OUT/dolly"; rm -f "$OUT"/dolly/*.webp
# idle: 0-5 s, forwards then backwards, so it loops without a seam
ffmpeg -v error -y -i "$SRC" -an -filter_complex "[0:v]trim=0.1:5.0,setpts=PTS-STARTPTS,$CROP,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1,format=yuv420p" \
  -c:v libx264 -crf 25 -preset slow -movflags +faststart "$OUT/idle.mp4"
ffmpeg -v error -y -ss 0.1 -i "$SRC" -frames:v 1 -vf "$CROP" "$TMP/poster.png"
# dolly: 7.5-12 s, every second frame
ffmpeg -v error -y -ss 7.5 -t 4.5 -i "$SRC" -an -vf "$CROP,fps=12" "$TMP/d%02d.png"
ffmpeg -v error -y -ss 12 -i "$SRC" -frames:v 1 -vf "crop=470:242:4:304,scale=1880:968:flags=lanczos,unsharp=7:7:0.6:3:3:0" "$TMP/eye.png"
python3 - "$TMP" "$OUT" <<'PY'
import sys, glob, os
from PIL import Image
t, o = sys.argv[1:]
for i, f in enumerate(sorted(glob.glob(t + "/d*.png"))):
    Image.open(f).convert("RGB").save(f"{o}/dolly/{i:02d}.webp", quality=68, method=6)
Image.open(t + "/poster.png").convert("RGB").save(o + "/poster.webp", quality=82, method=6)
Image.open(t + "/eye.png").convert("RGB").save(o + "/eye.webp", quality=80, method=6)
PY
rm -rf "$TMP"
