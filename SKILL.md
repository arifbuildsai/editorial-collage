---
name: editorial-collage
description: Build an Editorial Essay Collage documentary video — warm grainy paper, archival halftone prints, newspaper clippings, yellow highlighter and red marker — with every visual timed to its own spoken word. Use when someone wants a paper-collage explainer, visual essay, or documentary in this style. Takes a topic and a voiceover with word-level timing, and delivers a finished MP4.
---

# Editorial Essay Collage

A documentary told on paper: archival prints, newspaper clippings, masking
tape, big cut-out headlines — and a voiceover carrying the timeline. Not a
slideshow that fades between ideas: one sheet of paper at a time, cutouts
dropping in on the beat, a highlighter sweeping the phrase that matters, a red
marker ringing the detail you are meant to remember.

You are the agent. The user gives you a topic and a voiceover; you deliver a
finished video. This file is the conversation and the build, in order.

---

## Where things are

The skill lives at a fixed path and is **read-only in use**. Every video is
built in its own working folder, which is a copy of the skill. Do not edit the
skill's own `my-style.js` — that overwrites the shipped skeleton and leaves
the next project starting from your last one.

Set the skill root once, then scaffold one folder per video:

```bash
SKILL="$HOME/.claude/skills/editorial-collage"   # or wherever this SKILL.md lives
PROJ="$HOME/Videos/my-documentary"               # one folder per video

bash "$SKILL/scripts/new-project.sh" "$PROJ"
```

That copies `lib/`, `styles/`, `fonts/` and the starter templates into
`$PROJ`, and renames the starters to `my-style.js`, `my-anim.js` and
`explainer.html`. From then on every command runs from `$PROJ`. Confirm with
`pwd` before building.

In the project folder you write exactly **two** files — `my-style.js` (the
compositions) and `my-anim.js` (the transitions and the sound score) — and you
replace `beats.json` with your own BEATS table. Everything under `lib/` and
`styles/` is the medium and must not be edited. If a render ever needs a
change to those files, stop: that is a bug in the skill, not something to
patch per project.

## Part 1 — The conversation

Work through this in order. Do not skip to building.

### 1. Get the content

If the user has not stated a topic, ask what the video is about — one short
question, not a questionnaire. Then ask for the two things the build cannot
start without:

> **"Give me the content and the voiceover timing: the script as it will be
> read, the voiceover audio, and the word-level timing for it."**

This skill takes the voiceover as supplied audio. It has no TTS dependency
and picks no voice: any voice, any tool, as long as the audio and its
word timings arrive together. If the user wants you to produce the narration,
say which voice you will use and get their yes first — never pick a voice
for them without saying which one it is.

What you need, before anything is drawn (in the original prompt these
arrive as two blanks — **MY CONTENT** and **MY VOICEOVER TIMING** — and the
prompt's rule is to ask for them before building):

| You need | Shape |
|---|---|
| The narration audio | `vo-final.mp3` in the project root — one continuous take, exactly as long as the piece |
| Word-level timing | `beatwords-final.json`: `[{ "t": 0.16, "e": 0.28, "w": "Two" }, ...]` — start, end, word as spoken |
| The BEATS table | `beats.json`: one entry per beat — `start` (first word's start), `end` (last word's end), `words` |

**Never invent word timings.** Every time in the piece comes from the
transcript. Fabricated timings produce a video that looks broken and is hard
to diagnose. If the audio changes, re-transcribe: a transcript from a
different take is the single most common cause of "everything is in the wrong
place".

### 2. Write the script, and stop for approval

Write the narration as plain spoken sentences — 6–10 beats for a 60-second
piece (longer pieces take more beats, same workflow). One idea per beat.
Show it to the user exactly as it will be read, numbered by beat, alongside
what will be on screen for each one:

```
1. HOOK — "Every day, money moves into Pakistan that no bank ever sees."
   On screen: dark paper, "MONEY MOVES" / "NO BANK SEES IT", a 1000-rupee note.
2. WHAT — "It's called hawala. Or hundi..."
   On screen: newspaper clipping "HAWALA / HUNDI", "TRUST" highlighted.
```

**Wait for approval before generating anything or building.** A re-record
invalidates every timing in the piece, which is why this gate exists.

### 3. Build the storyboard, and stop for approval

One HTML page, `storyboard/index.html`: a grid of panels, one per beat. Each
panel is a canvas key frame drawn in this style, using the H library and the
reference drawing functions — the key frame is the beat at `key = end − 0.2s`,
the finished state. Under each panel:

- beat number and start/end times (from the VO timing)
- the exact on-screen text
- how it gets there from the previous panel — continuous, or a scene change,
  and why
- the key sounds

Below the grid: the facts and numbers assumed, with sources. Render it with:

```bash
node scripts/render-storyboard.cjs   # -> storyboard/panel-N.png + storyboard.png
```

**Wait for approval before building the animation.** Then build the full
animation **exactly as storyboarded**, reusing the storyboard's drawing code
(`my-style.js`). The storyboard is the contract: a finished beat in the
animation must be pixel-identical to its approved panel. If a panel needs to
change, change the storyboard first and get it re-approved.

### 4. Build, then deliver

Once the storyboard is approved, build without further questions:

```bash
node scripts/render-frames.cjs --test   # 30 frames, speed check
node scripts/render-frames.cjs          # all frames -> tmp/frames/
node scripts/render-fx.cjs             # synthesised effects -> tmp/fx.wav
bash scripts/mux.sh . vo-final.mp3 final.mp4
python3 scripts/verify.py --final final.mp4 --vo vo-final.mp3 \
  --duration 60 --keys 3.53:1,22.39:3 --xcorr 1.0:beat1,33.0:beat5
```

Deliver the file path, its duration, and the verify output. If a check fails,
fix the composition — never silence the gate.

### 5. What "done" means

A single MP4, 1280×720, 30 fps, with the narration mixed over synthesised
paper sounds, at −16 LUFS integrated, plus a one-line note of what changed if
you had to cut something to make the sync work. The default format is 60
seconds; a 7–8 minute piece is the same workflow with more beats.

---

## Part 2 — How the medium works

## The one idea that makes it work

**The voiceover is the master clock, and the BEATS table is the timeline.**

There is no animation timeline in the usual sense. Every cutout, headline,
highlighter sweep and sound is placed by reading a time from BEATS, which
comes from the transcript:

```js
const BEATS = [
  { n: 1, start: 0.05, end: 3.73, key: 3.53, text: 'Every day, money moves...' },
  { n: 2, start: 4.58, end: 11.60, key: 11.40, text: "It's called hawala..." },
];
```

Record a new take and the whole piece re-times itself, correctly, in one pass.
That is the entire reason this medium looks expensive and costs nothing.

### The two rules, both learned by shipping the defect

**1. A visual may LEAD its word by up to 0.2 s. It must NEVER LAG it.**

Audio ahead of picture reads as a broken player; the viewer's brain does not
file it under style. Early is invisible, late is fatal. If your cutouts do
not fit their words, **remove content** — never let a visual trail its
sentence into silence.

**2. Sound is scheduled from the same times the picture uses.**

Not from a parallel list. In `my-anim.js` the score reads the same BEATS
table and the same local arrival times `drawBeat` uses. Two independent time
lists drift, and nothing in either one will show you where.

## The architecture, and why it is split this way

| File | Is | You touch it |
|---|---|---|
| `lib/harness.js` | H: seeded noise, easing, render loop, fonts | **never** |
| `lib/sound.js` | SOUND: synthesiser — named sounds, beds, music, offline render, live playback | **never** |
| `styles/editorial-collage.js` | The reference medium: palette, paper, torn edges, halftone prints, clippings, strips, tape, highlighter, marker, route lines, stepped arrivals, finishing grain | **never** |
| `my-style.js` | Your topic: BEATS, sprite init, `drawBeat` compositions | **this is the file you write** |
| `my-anim.js` | Your transitions + sound score | **and this one** |
| `beats.json` | The BEATS table from your voiceover | regenerate per take |
| `beatwords-final.json` | The word-timed transcript | regenerate per take |

`styles/editorial-collage.js` knows what paper looks like. It knows nothing
about your topic. The coupling between them is one line in `my-style.js`:

```js
const { makeStrip, makeClipping, putSpr, hilite, finish } = window.Collage;
```

### Determinism is not a nicety

Every drawing call is a pure function of `t`; all randomness comes from
`H.rng(seed)` / `H.makeNoise(seed)`, never `Math.random()`. This is what lets
the renderer ask the browser for frame 412 and get the same pixels as anyone
else would. If you introduce `Math.random()` anywhere in the drawing path,
the render becomes non-reproducible and the checks stop meaning anything.

## What it looks like on the page

The medium's real vocabulary, straight from the reference build:

- **Warm grainy paper.** The background is never flat: fibre texture
  multiplied over the paper colour, film grain on 12 fps steps, a soft
  vignette at the end (`finish()`).
- **Archival halftone prints.** Grey scenes painted in code, then `treat()`ed
  — soft blur, grain, contrast, coarse halftone duotone — with dust and a
  hairline scratch, like an old print. Torn white border, soft shadow.
- **Newspaper clippings.** Serif headline, italic deck with the key phrase
  (the highlight rectangle is returned for the sweep), greeked columns, aged
  edges.
- **Big cut-out condensed headlines.** Anton, re-cut on paper strips, torn or
  scissor-cut edges, drop shadows. Key numbers bigger still.
- **Masking tape.** Torn translucent strips holding a print or a slip down.
- **Emphasis is always the same two moves:** a yellow highlighter sweep
  (left to right, felt streaks, pooled ink where the tip landed) and a red
  marker ring or cross on the detail that matters.
- **Thin ink route lines + red marker arrows** for journeys and connections.
  Re-cut condensed numerals on paper strips for figures.
- **Flat colour blocks** (usually the red) to break up a paper-heavy frame.

### Motion

- **Cutouts arrive on 12 fps hand-animated steps** — drop, slide in from a
  side, slide up. Four stepped frames, then settled. The steps are the
  hand-made feel; do not smooth them.
- **The camera pushes smoothly** through parallax layers (`place()` with a
  depth factor). Stepped cutouts, smooth camera — that contrast is the look.
- **Scene changes are the medium's own moves:** a fast blurred camera whip
  hiding the cut, or a new paper sheet slid up on steps, with a lifted-paper
  shadow on its leading edge.
- **Continuous when the idea builds** on the last (elements carry over or
  transform); **a scene change when the story really moves on** — new topic,
  time, place, before-after, reveal.

### Characters and objects

People and things appear as paper cutouts in the same medium — a halftone
print of a person (grey scene painted in code, then `treat()`ed), or a flat
sprite drawn in code. No realism: everything stays paper, ink and halftone,
in the style's palette. A cutout slides in, drops on the page, gets circled
in red marker, or the camera pushes in on it. It does not walk, talk or act
— the style is paper, not a cartoon. Keep a small recurring cast where it
helps: the same cutout of a person appearing across videos reads as a
character in a series.

### On-screen text

Key words, labels and numbers only — **no subtitles**. The narration says
the sentence; the screen shows the words worth remembering. Phone legibility
at 1280×720: headlines ≥ 44 px, labels ≥ 28 px, key numbers ≥ 64 px.

### The hook and the end

The hook starts with the first line — no title card, no preamble. The piece
ends ~1 s after the last word, on the takeaway.

## The build, step by step

Part 1 is the conversation. This is what you actually type once the
storyboard is approved.

### 0. Prerequisites

```bash
node --version        # 18 or newer (fetch + WebSocket are built in)
ffmpeg -version && ffprobe -version
python3 --version     # verify.py needs numpy: pip install numpy
```

The scripts find Chrome themselves (`CHROME_PATH` overrides the search).
Fonts are bundled in `fonts/` — the renderer never needs the network.

### 1. Get the transcript

`beatwords-final.json` is `[{ "t": 0.16, "e": 0.28, "w": "Two" }, ...]` —
start, end, word as spoken. Any word-level timestamping produces the same
shape; the vendor is not the contract, the shape is. Then build `beats.json`
from it: one entry per beat, `start` = first word's start, `end` = last
word's end, `words` = the beat's words as spoken (numbers spoken out:
"thirty-eight point three", "1947").

### 2. Write the BEATS table into my-style.js

```js
const BEATS = [
  { n: 1, start: 0.05, end: 3.73, key: 3.53, text: 'Every day, ...' },
];
const DURATION = 60.0; // last word's end + ~1s
```

`key = end − 0.2` is the storyboard key frame: the beat's finished state.
**Every time used anywhere in the piece comes from here.**

### 3. Write the compositions

One `drawBeat(ctx, i, t)` branch per beat. `u = t − B.start` is seconds into
the beat, `uq = q12(u)` is `u` on the 12 fps grid. Every element reads its
arrival from these local times, so the same code drives the storyboard panels
and the animation:

```js
putSpr(c, cam, 1, C.h1, -260, -85, -0.022, 1, uq, 0.45, 'drop');
putSpr(c, cam, 1, C.h2, -160, 60, 0.012, 1, uq, 0.95, 'drop', (cc) => {
  hilite(cc, C.h2.hl, (u - 1.6) / 0.7, 5);
});
```

- `putSpr` is the only way a sprite appears: it applies the stepped arrival
  (`drop`, `slideL/R/U/D`) and returns false before the sprite lands.
- `extra` callbacks draw the live marks on a sprite *after* it lands:
  highlighter sweeps, tape, marker rings.
- `finish(c, t, vig)` runs last in every beat: grain + vignette.

Keep frames fast (< 100 ms). Cache sprites in `init()` — `makeStrip`,
`makeClipping`, `treat()` and `makePrint` are built once, then drawn.

### 4. Join the beats in my-anim.js

`TRANS` is one entry per beat boundary, in storyboard order. The window sits
inside the VO gap: `[prev.end + 0.5, next.start]`.

```js
const TRANS = [
  { from: 0, to: 1, t0: 4.23, t1: 4.58, kind: 'sheet' },
  { from: 1, to: 2, t0: 12.10, t1: 12.45, kind: 'whip' },
  { from: 5, to: 6, t0: 50.76, t1: 51.11, kind: 'xfade' },
];
```

Transitions land exactly on the next beat's start, so every beat's finished
state is pixel-identical to its approved panel. `explainer()` checks the
transition windows first, then falls through to `drawBeat` for the beat that
contains `t`.

### 5. Score the sound, from the same times

`scoreSound(k)` receives the kit and schedules against BEATS and the local
arrival times in `drawBeat` — a sound starts on the exact frame its event
appears:

```js
const put = (t, gain = 1, pan = 0, minor = false) => { ... }; // cutout lands
const hl = (a, b, gain = 1, pan = 0, minor = false) => { ... }; // highlighter
const mark = (a, b, gain = 1, pan = 0, minor = false) => { ... }; // red marker
k.bed('room', 0, DURATION, { gain: 0.35 });
k.music('pad', 0, DURATION, { bpm: 70, gain: 0.22, chords: [...] });
```

Score fully. Small frequent sounds get `{ minor: true }` (they play at 0.6×
in voiceover mode). Big hits — stamp, impact, ding — go full volume, in
pauses or on stressed words. Voiceover mode drops beds and music entirely if
you call `SOUND.live` / `renderOffline` without `{ voiceover: true }` — always
pass it for a narrated piece.

## Sound

Fully synthesised — no sample files. `SOUND.renderOffline(fn, duration,
48000, { voiceover: true })` returns interleaved stereo floats for the WAV;
`SOUND.live(fn, fromT, { voiceover: true })` plays it in the browser and
returns `stop()` for scrubbing.

The kit's named sounds cover the medium: `pop`, `tick`, `click`, `tock`,
`blip`, `whoosh`, `swish`, `riser`, `thud`, `impact`, `stamp`, `ding`,
`success`, `error`, `buzz`, `sparkle`, `glitch`, `shutter`, `count`,
`stroke` (marker/chalk/pencil/pen/brush/sharpie), `paper`, `slap`, `tape`,
`press`, `roller`, `erase`, `key`, `typing`, `typebar`, `bell`, `boot`,
`crtOn`, `neon`, `coin`, `jump`, `hurt`, `powerup`, `select`, `text`.
Plus `k.tone` / `k.noise` primitives, `k.bed` (`room`, `hiss`, `hum`,
`rain`, `projector`, `vinyl`) and `k.music` (`pad`, `pulse`, `chip`).
Everything is seeded, so every render is identical.

## Mux, and three numbers you should not "fix"

`scripts/mux.sh` carries the whole graph and a comment on each stage. Three
values look fussy and are not:

- **Explicit `aformat=channel_layouts=stereo` after each loudnorm.**
  `amix` with mixed channel layouts can silently drop a mono input.
- **The `asplit` structure is kept intact.** Never reuse the same `[label]`
  as both the sidechain key and the mix input — that made the voice vanish
  in an earlier build.
- **Explicit `aresample=48000` after the final loudnorm.** loudnorm runs
  internally at 192 kHz and leaks a 96 kHz stream into the AAC otherwise.
- **`apad` on the voiceover branch.** The VO is often shorter than the
  piece (the tail after the last word is silence by design). Without it,
  amix ends the mix when the voice ends and `-shortest` cuts the video
  short — a 10.00 s demo came out at 9.57 s. apad pads the VO with silence;
  `-shortest` still caps the output at the video length.
- **No `alimiter` anywhere in a voiceover mix.** In this environment it
  silently erases the voice track.

The delivered file lands at −16 LUFS integrated. Platforms lift −16 to their
−14 target; anything hotter gets turned back down.

## Verify

`scripts/verify.py` measures the delivered file, because the picture and the
mix fail in ways you cannot see while you are writing them:

1. **Container** — duration ≈ DURATION, 1280×720, 30 fps.
2. **Loudness** — integrated LUFS within 1.5 LU of −16.
3. **Voiceover present** — cross-correlation of the final audio against
   `vo-final.mp3` in two speaking windows, target > 0.3. `volumedetect`
   alone is misleading; correlation against the known voice is the check
   that the narration actually survived the mix.
4. **Key frames vs approved panels** — mean absolute difference, target ≤ 5
   (of 255). A finished beat must match its storyboard panel.

If a check fails, fix the composition — never silence the gate.

## Environment

Lessons from the machine this skill was built on. They are in the scripts
already; this section is here so you know why, and what to change on a
different machine.

| Fact | Consequence |
|---|---|
| Headless Chrome runs as root | scripts always pass `--no-sandbox` |
| Egress goes through an authenticated proxy Chrome ignores from env vars | scripts pass `--proxy-server` explicitly (from `HTTPS_PROXY`), with `--proxy-bypass-list=127.0.0.1,localhost` so the local file server still works |
| Google Fonts do NOT load in headless Chrome here | fonts are bundled in `fonts/` (OFL, see `fonts/FONTS-LICENSE`) and loaded with local `@font-face`; the renderer never needs the network |
| `/tmp` is tiny (~0.5 GB) | renders go to the project's own `tmp/` dir, never `/tmp` |
| Output-side `-ss` seeks to the wrong position here | measurements use input-side `-ss` (before `-i`), or `atrim` inside `-af` |
| `volume='expr':eval=frame` does not evaluate per-frame in this ffmpeg build | bake gain envelopes with Python/numpy instead, or use the fixed mux chain |
| CDP `Runtime.evaluate` on a promise | pass `awaitPromise: true` — without it the first FX render comes back empty |

## Common failures

| Symptom | Cause |
|---|---|
| `page never became ready` / `window.__error` set | an undefined symbol in `my-style.js` or `my-anim.js`; the boot code aborted. Open `explainer.html` in Chrome and read the console |
| every visual lands in the wrong place | `beatwords-final.json` is from a different take than the audio |
| a panel renders blank in the storyboard | `drawBeat` for that beat throws, or its sprites never initialise — check the page console |
| FX file is empty / silent | `renderFX()` was evaluated without `awaitPromise: true` (fixed in `scripts/cdp.cjs` — do not remove it) |
| final audio has no voice | the mux chain was changed — read the "three numbers" section above; check `alimiter` is nowhere in the chain |
| final audio is 96 kHz | `aresample=48000` missing after the final loudnorm |
| text in a fallback font | `fonts/fonts-local.css` not linked, or a woff2 file missing — the bundled fonts are the only source |
| a transition lands late / a beat starts mid-change | the transition window must sit inside the VO gap: `[prev.end + 0.5, next.start]` |
| render is slow | frames are ~150 ms each for 2D canvas — a 60 s piece is ~5 min. If a frame is much slower, a sprite is being rebuilt per frame instead of cached in `init()` |

## What is deliberately not here

No lip-sync, no camera footage, no music bed over the narration, no
realistic characters, no 3D. One paper world, one take, one voice. The
restraint is the format — the moment the piece needs a second medium, it
stops being an Editorial Essay Collage and this method stops being the right
tool.

## Reference

The style's canonical sample topic is **"How does AI learn?"** (the 1958
perceptron) — see `styles/REFERENCE.md` and the working demo in
`examples/demo/`. Do not reuse the sample's props or characters unless the
content asks for them.
