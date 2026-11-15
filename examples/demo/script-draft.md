# How does AI learn? — 10-second demo, Editorial Essay Collage

The style's canonical sample topic (the 1958 perceptron), built end to end
with this skill as the working demo. 2 beats, ~10 seconds.

## Script

B1 (0.08–5.32): "In 1958, the perceptron learned to tell shapes apart, by being told when it was wrong."
B2 (6.10–9.04): "Every mistake nudged its wires, until it got it right."

26 words. Voiceover: ElevenLabs stock voice George
(JBFqnCBsd6RMkjVDRZzb), `vo-final.mp3` = 9.43s, last word ends 9.04s.
Word timings in `beatwords-final.json` (ElevenLabs Scribe); BEATS table in
`beats.json`. DURATION = 10.0s (last word + ~1s, on the takeaway).

## Visuals (arrivals land ON their word, may lead ≤0.2s, never lag)

- B1: clipping "THE PERCEPTRON / A machine that learned to tell shapes apart"
  (highlight on "apart" as it is spoken, 3.08–3.48s) · halftone print of the
  machine (lands 1.28s, leads "perceptron" 1.42s) · "1958" strip (lands 0.78s,
  during the year) · red ring on the lens as "wrong" is spoken (4.98–5.32s).
- Transition: sheet slides up in the 0.78s VO gap (5.82–6.10s).
- B2: "EVERY MISTAKE" (6.25s) · "NUDGED ITS WIRES" (6.90s) · ink arrow between
  two nodes, the nudge (7.40–7.80s) · "IT GOT IT RIGHT" with highlighter on
  "RIGHT" sweeping 8.10–8.80s, complete by the key frame · success ding at 9.40s.

## Facts

- 1958: Frank Rosenblatt's perceptron, Cornell Aeronautical Laboratory.
- It learned to distinguish simple visual patterns from examples, adjusting
  its weights when it was wrong.
- "Every mistake nudged its wires" is the perceptron learning rule, simplified
  for a 10-second demo.
- The machine print is an illustration, not a photograph of the real hardware.

## Build

Rendered with the skill's own scripts (see the repo's `scripts/`):

```bash
node scripts/render-storyboard.cjs .   # storyboard/panel-1..2.png
node scripts/render-frames.cjs .       # tmp/frames/ (300 frames)
node scripts/render-fx.cjs .           # tmp/fx.wav
bash scripts/mux.sh . vo-final.mp3 final.mp4
python3 scripts/verify.py --final final.mp4 --vo vo-final.mp3 \
  --duration 10 --keys 5.12:1,8.84:2 --xcorr 1.0:beat1,7.0:beat2
```

## Verification (measured 2026-11-15, skill's own scripts)

- Duration 10.00s, 1280×720, 30fps, H.264 + AAC stereo 48kHz, 15.4MB.
- Loudness −16.16 LUFS, TP −3.55 dB, LRA 3.00 (target −16).
- VO cross-correlation vs `vo-final.mp3`: 0.990 (beat 1, t=1.0s), 0.983
  (beat 2, t=7.0s), lag 0 ms — target > 0.3.
- Key frames vs approved storyboard panels: mean abs diff 0.94 (t=5.12s vs
  panel-1) and 0.98 (t=8.84s vs panel-2) — target ≤ 5.
- Frames: 300 in 0.3 min (~63 ms/frame). FX: 10.0s, peak 0.308.
- VERIFY PASS.
- GIF: `demo.gif`, 360×203, 10fps, 128-colour palette, 4.2MB, loops forever.
  (480px/12fps was also tried — 11MB with a full palette, 9MB at 128 colours.
  The film grain changes every frame, so GIF cannot reuse pixels across
  frames; 360px/10fps is the reasonable-size trade-off. Command in
  `examples/demo/README.md`.)
