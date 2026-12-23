#!/bin/bash
# The two officers of The Silo as camera feeds: small silent loops and their first pictures.
#   scripts/stage/loops_silo.sh <folder with commander-idle.mp4, commander-talk.mp4, deputy-idle.mp4, deputy-talk.mp4> [out folder]
# The originals (1920x1080, 6 s, made with ElevenLabs flow JmOiP5ovb1aMyJ8CGPpe from two invented faces) are kept outside the repo.
# Each loop runs forward and back, so its end meets its start. Three for each man:
#   work  looking down at the console (the first part of his idle clip)
#   look  eyes up, mouth shut (the tail of his talk clip)
#   talk  speaking (the body of his talk clip). Lips are never matched to words: the picture is a small monitor with scan lines.
# 4:3, 400x300, 12 pictures a second, cold black and white with a little green, no sound track.
set -euo pipefail
SRC=${1:?folder with the four clips}; OUT=${2:-$(dirname "$0")/../../assets/ember/stage/places/silo}
LOOK="crop=1440:1080:240:0,fps=12,scale=400:300:flags=lanczos,hue=s=0,eq=contrast=1.10:brightness=0.035:gamma=1.42,colorchannelmixer=rr=0.84:gg=1.0:bb=0.90,vignette=PI/7"
cut() {   # name source start end, and where in the loop its still picture is taken
  ffmpeg -v error -y -ss "$3" -to "$4" -i "$SRC/$2.mp4" -filter_complex "[0:v]${LOOK},split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1,format=yuv420p[v]" -map "[v]" -an \
    -c:v libx264 -preset veryslow -crf 29 -profile:v main -movflags +faststart -g 240 "$OUT/$1.mp4"
  ffmpeg -v error -y -ss "$5" -i "$OUT/$1.mp4" -frames:v 1 -q:v 6 "$OUT/$1.jpg"
  echo "$1 $(stat -c %s "$OUT/$1.mp4") $(stat -c %s "$OUT/$1.jpg") $(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$OUT/$1.mp4") frames"
}
cut cmd-work commander-idle 0.30 4.00 2.4
cut cmd-look commander-talk 4.90 6.10 0.5
cut cmd-talk commander-talk 0.10 4.60 1.0
cut dep-work deputy-idle 0.30 3.70 2.9
cut dep-look deputy-talk 3.60 6.10 1.5
cut dep-talk deputy-talk 0.10 3.10 0.25
