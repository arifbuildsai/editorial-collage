#!/bin/bash
# mux.sh — encode frames to video, then mux voiceover + FX per the style's chain.
# Usage: scripts/mux.sh [project-dir] [vo.mp3] [out.mp4]
#   project-dir  default: current directory (must contain tmp/frames/ and tmp/fx.wav)
#   vo.mp3       default: vo-final.mp3 in the project dir
#   out.mp4      default: final.mp4 in the project dir
#
# The mix chain (from the original prompt, kept intact):
#   voice  -> loudnorm I=-17 TP=-2 -> split into mix input + sidechain key
#   FX     -> loudnorm I=-26 TP=-4 LRA=20 -> sidechain-ducked by the voice
#   mix    -> loudnorm I=-16 TP=-1.5 LRA=11 -> 48 kHz -> AAC 160 kbps
#
# Three things in here look fussy and are deliberate — do not "fix" them:
#  - explicit `aformat=channel_layouts=stereo` after EACH loudnorm: amix with
#    mixed channel layouts can silently drop a mono input.
#  - the prompt's `asplit` structure is kept intact: never reuse the same
#    [label] as both sidechain key and mix input (that made the voice vanish
#    in an earlier build — see SKILL.md).
#  - explicit `aresample=48000` after the final loudnorm: loudnorm runs
#    internally at 192 kHz and leaks a 96 kHz stream into the AAC otherwise.
#  - `apad` on the voiceover branch: the VO is often shorter than the piece
#    (the tail after the last word is silence by design). Without it, amix
#    ends the mix when the voice ends and `-shortest` then cuts the video
#    short — a 10.00s piece came out at 9.57s. apad pads the VO with silence
#    to the video length; -shortest still caps the output at the video.
#  - NO `alimiter` anywhere in a voiceover mix: in this environment it
#    silently erases the voice track.
set -euo pipefail
PROJ="${1:-.}"
VO="${2:-vo-final.mp3}"
OUT="${3:-final.mp4}"
cd "$PROJ"

echo "== VO probe =="
ffprobe -v error -show_entries stream=codec_name,channels,sample_rate -of default=nw=1 "$VO"
echo "== FX probe =="
ffprobe -v error -show_entries stream=codec_name,channels,sample_rate,duration -of default=nw=1 tmp/fx.wav
echo "== frame count =="
ls tmp/frames/frame-*.jpg | wc -l

echo "== encode video (frames -> tmp/video.mp4) =="
ffmpeg -y -v error -framerate 30 -i tmp/frames/frame-%04d.jpg \
  -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -movflags +faststart \
  tmp/video.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of default=nw=1 tmp/video.mp4

echo "== mux VO + FX =="
ffmpeg -y -v error -i tmp/video.mp4 -i "$VO" -i tmp/fx.wav -filter_complex \
  "[1:a]apad,loudnorm=I=-17:TP=-2,aformat=channel_layouts=stereo,asplit=2[v1][v2];[2:a]loudnorm=I=-26:TP=-4:LRA=20,aformat=channel_layouts=stereo[fx0];[fx0][v1]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[fx];[v2][fx]amix=inputs=2:normalize=0,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -shortest \
  "$OUT"

echo "== final probe =="
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate,channels,sample_rate -of default=nw=1 "$OUT"
ls -la "$OUT"
echo MUX-OK
