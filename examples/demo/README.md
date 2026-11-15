# Demo — "How does AI learn?" (10 seconds)

A working demo rendered end to end with this skill. It is the style's
canonical sample topic: the 1958 perceptron, in 2 beats and ~10 seconds.

![The demo: a newspaper clipping about the perceptron, a halftone print of the machine, and the year 1958](demo.gif)

## What is here

| File | What it is |
|---|---|
| `demo.gif` | The finished 10 s piece as a looping GIF (360×203, 10 fps, 4.2 MB) |
| `script-draft.md` | The script, the visual plan, the facts, and the verification numbers |
| `beats.json`, `beatwords-final.json` | The BEATS table and the word-level VO timings |
| `my-style.js`, `my-anim.js` | The demo's compositions, transitions, and sound score |
| `explainer.html` | The player (same as `templates/explainer.html`) |
| `storyboard/` | The storyboard page + the 2 approved panels + full page |

The voiceover MP3 is not in the repo (audio is user-supplied per video).
It was ElevenLabs stock voice George, 9.43 s, 26 words — timings in
`beatwords-final.json`. To re-render, drop a `vo-final.mp3` next to these
files and run the skill's scripts from the repo root.

## How it was built

```bash
node scripts/render-storyboard.cjs /path/to/demo   # storyboard/panel-1..2.png
node scripts/render-frames.cjs /path/to/demo       # 300 frames, ~63 ms/frame
node scripts/render-fx.cjs /path/to/demo           # tmp/fx.wav, peak 0.308
bash scripts/mux.sh /path/to/demo vo-final.mp3 final.mp4
python3 scripts/verify.py --final final.mp4 --vo vo-final.mp3 \
  --duration 10 --keys 5.12:1,8.84:2 --xcorr 1.0:beat1,7.0:beat2
# VERIFY PASS
```

## Verification (measured)

- Duration 10.00 s, 1280×720, 30 fps, H.264 + AAC stereo 48 kHz.
- Loudness −16.16 LUFS, TP −3.55 dB (target −16).
- VO cross-correlation: 0.990 (beat 1) / 0.983 (beat 2), lag 0 ms (target > 0.3).
- Key frames vs approved panels: mean abs diff 0.94 / 0.98 (target ≤ 5).

## The GIF

Made from the finished MP4 (which is git-ignored and not in the repo):

```bash
ffmpeg -i final.mp4 -vf "fps=10,scale=360:-1:flags=lanczos,palettegen=max_colors=128" -y palette.png
ffmpeg -i final.mp4 -i palette.png -lavfi "fps=10,scale=360:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4" -loop 0 demo.gif
```

Why 360 px / 10 fps and not 480 px / 12 fps: the film grain changes every
frame, so GIF cannot reuse pixels across frames — 480 px / 12 fps came out
at 11 MB (9 MB at 128 colours). 360 px / 10 fps is 4.2 MB and still reads
clearly. The MP4 is the deliverable; the GIF is only the preview.

## Previewing

The demo's HTML points at the repo-root `lib/`, `styles/`, and `fonts/`,
so serve the repo root and open the demo:

```bash
python3 -m http.server 8080   # from the repo root
# open http://127.0.0.1:8080/examples/demo/explainer.html
```
