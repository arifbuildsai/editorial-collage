# Editorial Essay Collage

**Documentary videos told on paper — warm grainy paper, archival halftone
prints, newspaper clippings, yellow highlighter and red marker — with every
visual timed to its own spoken word.**

Give an agent a topic and a voiceover. It writes the script for your
approval, storyboards every beat for your approval, then delivers a finished
MP4.

![The 10-second demo: "How does AI learn?" — a newspaper clipping about the 1958 perceptron, a halftone print of the machine, and the year 1958](examples/demo/demo.gif)

*The demo, rendered with this skill — 2 beats, 10 seconds, no cuts, one
paper world, one take of narration. See
[`examples/demo/`](examples/demo/) for the script, the storyboard panels,
and the verification numbers.*

**Works on macOS, Windows and Linux.** No paid services, no stock footage,
no animation software: the picture is drawn in code, the sound is
synthesised in the browser, and the voiceover is audio you supply.

---

## Contents

- [Using it with an agent](#using-it-with-an-agent)
- [What this is](#what-this-is)
- [How it works in one paragraph](#how-it-works-in-one-paragraph)
- [Install](#install)
  - [Muse](#muse)
  - [Claude Code](#claude-code)
  - [Any other agent](#any-other-agent)
- [Quick start](#quick-start)
- [Make your own video](#make-your-own-video)
  - [a. Get a voiceover](#a-get-a-voiceover)
  - [b. Get word timestamps](#b-get-word-timestamps)
  - [c. Write the script and the storyboard](#c-write-the-script-and-the-storyboard)
  - [d. Render, mux, verify](#d-render-mux-verify)
- [Commands](#commands)
- [Previewing without rendering](#previewing-without-rendering)
- [The demo](#the-demo)
- [Repo layout](#repo-layout)
- [Licence](#licence)

---

## Using it with an agent

**This is how the repo is meant to be used.** You do not write code, draw
diagrams or edit a timeline. You give an agent a topic and answer one
question.

Open the folder in Claude Code (or any agent that can run commands) and say
what you want, using this prompt:

```
Make an Editorial Essay Collage video about MY CONTENT.

MY CONTENT: <your topic — what the video should explain, in a few sentences>

MY VOICEOVER TIMING: <the voiceover audio file, plus its word-level timings>
(or: "produce the voiceover for me with <voice you name>" — the agent will
ask which voice to use before generating anything)

Storyboard first. Show me every beat as a panel with the exact on-screen
text, and wait for my approval before you build the animation.
```

The agent reads [`SKILL.md`](SKILL.md), and this is what happens:

1. **It asks one question** — *"Are you giving me the voiceover, transcript
   and word-level timing yourself, or should I produce them for you?"* Your
   answer decides the whole workflow, so it asks before doing anything else.
2. **It writes the script and stops.** You get the narration numbered by
   beat, alongside what will be drawn for each one. **Nothing is generated
   until you approve it.** A re-record invalidates every timing in the
   piece, which is why this gate exists.
3. **It builds the storyboard and stops.** One page, one panel per beat,
   each a canvas key frame in the style, with the exact on-screen text, how
   it gets there from the previous panel, and the key sounds. **Nothing is
   animated until you approve it.** The animation is then built exactly as
   storyboarded — a finished beat is pixel-identical to its approved panel.
4. **It builds and delivers one MP4.** 60 seconds by default; longer if the
   material needs it (a 7–8 minute piece is the same workflow with more
   beats). It verifies the file — duration, loudness, voiceover present by
   cross-correlation, key frames against the panels — and hands you the
   file.

### Want a specific voice?

Say so — *"use my ElevenLabs clone, voice ID …"*, or *"use a stock voice"*.
The agent uses what you name rather than choosing, and tells you which
voice it used. The skill itself has no TTS dependency: the voiceover is
audio you supply, from any voice, any tool.

### Want to supply everything yourself?

Hand the agent two files and it skips straight to writing the script:

| You provide | Goes where |
|---|---|
| The narration audio | `vo-final.mp3` in the project root |
| A word-timed transcript | `beatwords-final.json` — `[{ "t": 0.16, "e": 0.28, "w": "Two" }, ...]` |

---

## What this is

A complete, working paper-collage documentary pipeline with no editor, no
stock footage, no animation software and no paid services:

- **The paper** is drawn in code — warm grainy fibre, film grain on 12 fps
  steps, a soft vignette, torn edges and masking tape.
- **The prints** are archival halftone: grey scenes painted in code, then
  treated — soft blur, grain, contrast, coarse halftone duotone — with dust
  and a hairline scratch, like an old print.
- **The words** are newspaper clippings in serif type, big cut-out condensed
  headlines, and re-cut numerals on paper strips. On-screen text is key
  words, labels and numbers only — no subtitles.
- **The emphasis** is always the same two moves: a yellow highlighter sweep
  and a red marker ring on the detail that matters.
- **The motion** is cutouts dropping and sliding in on 12 fps steps while
  the camera pushes smoothly through parallax layers. Scene changes are a
  blurred camera whip or a fresh paper sheet slid up.
- **The timing** comes from the transcript. Every visual is anchored to a
  specific spoken word.
- **The sound** is synthesised in the browser: paper slides and slaps, tape
  tears, marker squeaks, stamp thuds. Mixed under the voice automatically.

What it is **not**: a template you fill in a web form, a stock-footage
assembler, or a tool with a GUI. It is a small codebase you write two files
in.

## How it works in one paragraph

`explainer.html` loads three libraries and your `my-style.js`, and asks the
browser to draw a picture at time `t`. That picture is a pure function of
`t` — the same `t` always gives the same pixels, because all randomness is
seeded. So the renderer can step through frames one at a time and pipe them
straight into ffmpeg, and the same files can also play live in the browser
with sound, scrubbing included. Your `my-style.js` says *what is drawn
when*; `styles/editorial-collage.js` says *what paper looks like*. They meet
in one line.

---

## Install

Nothing here is paid. You need Node 18+, a Chromium browser, ffmpeg, and
Python 3 with numpy (for the verifier).

### Muse

Clone it into your custom skills folder:

```bash
git clone https://github.com/arifbuildsai/editorial-collage.git ~/workspace/custom-skills/editorial-collage
```

(Use the actual repo URL if it lives elsewhere — any local copy works the
same.) Muse picks the skill up whenever a paper-collage or visual-essay
video is mentioned.

### Claude Code

```bash
git clone https://github.com/arifbuildsai/editorial-collage.git ~/.claude/skills/editorial-collage
```

The agent will then pick it up whenever the style is mentioned, from any
project.

### Any other agent

Copy the whole checkout into the agent's skills folder — the skill drives
the scripts beside it, so `SKILL.md` on its own is not enough:

```bash
git clone https://github.com/arifbuildsai/editorial-collage.git
```

Or paste `SKILL.md` as a system prompt and keep `lib/`, `styles/`,
`fonts/`, `scripts/` and `templates/` next to the project — the skill
names the files it needs by path.

**The skill folder is read-only in use.** Each video gets its own working
folder, copied from the skill, so a project never overwrites the shipped
example and the next one does not inherit the last one's story:

```bash
bash <skill>/scripts/new-project.sh ~/Videos/my-documentary
```

The agent does this step for you when you start a new video — that is the
point of the skill.

### Requirements

| Need | Check |
|---|---|
| Node 18+ | `node --version` (fetch + WebSocket are built in; no npm install) |
| Chromium / Chrome | scripts find it themselves; `CHROME_PATH` overrides the search |
| ffmpeg + ffprobe | `ffmpeg -version` — needed for encoding, muxing, verification |
| Python 3 + numpy | `python3 -c "import numpy"` — the verifier |
| Fonts | bundled in `fonts/` (Anton, Oswald, Libre Baskerville — SIL OFL) |

---

## Quick start

Render the included 10-second demo end to end (from a copy of the demo
project with its `vo-final.mp3` beside it):

```bash
# 1. storyboard first (2 panels)
node scripts/render-storyboard.cjs .

# 2. frame-step 10 s of video + synthesise the effects
node scripts/render-frames.cjs .
node scripts/render-fx.cjs .

# 3. bring in the voiceover and mux everything together
bash scripts/mux.sh . vo-final.mp3 final.mp4

# 4. verify before reporting
python3 scripts/verify.py --final final.mp4 --vo vo-final.mp3 \
  --duration 10 --keys 5.12:1,8.84:2 --xcorr 1.0:beat1,7.0:beat2
```

Expected verify output on the demo:

```
duration=10.000s size=15434507 bytes
video: h264 1280x720 fps=30/1 audio: aac ch=2 sr=48000
loudness: input_i=-16.16 LUFS input_tp=-3.55 input_lra=3.00 target_offset=-0.03
VO xcorr beat1 t=1.0s: corr=0.990 lag=0 samples (0 ms)
VO xcorr beat2 t=7.0s: corr=0.983 lag=0 samples (0 ms)
key frame t=5.12s vs panel-1.png: mean abs diff=0.94 (of 255)
key frame t=8.84s vs panel-2.png: mean abs diff=0.98 (of 255)
VERIFY PASS
```

---

## Make your own video

You write **two files**: `my-style.js` (the compositions) and `my-anim.js`
(the transitions and the sound score). Everything else is shared machinery.

### a. Get a voiceover

Any voice, any tool — including the agent producing it for you. Two
constraints:

- **One continuous take**, or a file you have already joined, exactly as
  long as the piece. The animation clock is the audio clock; gaps and drift
  show up as desync.
- **Put it at `vo-final.mp3`** in the project root.

Aim for ~60 seconds for a short piece; a few minutes works for a full
explainer, because the workflow is per-beat and the paper is cheap.

### b. Get word timestamps

You need a transcript with a timestamp **per word**. The contract is this
file, `beatwords-final.json`:

```json
[
  { "t": 0.16, "e": 0.28, "w": "Two" },
  { "t": 0.36, "e": 0.82, "w": "numbers," },
  { "t": 1.40, "e": 1.60, "w": "both" }
]
```

- `t` — start, seconds
- `e` — end, seconds
- `w` — the word as spoken, punctuation included

Any word-level timestamping produces the same shape — ElevenLabs Scribe,
whisper with word timestamps, or any commercial transcription service. Map
its field names to `t`/`e`/`w`.

> **Re-transcribe whenever the audio changes.** A transcript from a
> different take is the single most common cause of "everything is in the
> wrong place".

Then build `beats.json` from it — one entry per beat, `start` = first
word's start, `end` = last word's end, `words` = the beat's words as spoken
(numbers spoken out: "thirty-eight point three", "1947").

### c. Write the script and the storyboard

Open `my-style.js`. Section 1 is the BEATS table — **every time used
anywhere in the file comes from here**:

```js
const BEATS = [
  { n: 1, start: 0.05, end: 3.73, key: 3.53, text: 'Every day, ...' },
];
const DURATION = 60.0; // last word's end + ~1s
```

`key = end − 0.2` is the storyboard key frame: the beat's finished state.
Then one `drawBeat` branch per beat. `u = t − B.start` is seconds into the
beat, `uq = q12(u)` is `u` on the 12 fps grid:

```js
putSpr(c, cam, 1, C.h1, -260, -85, -0.022, 1, uq, 0.45, 'drop');
putSpr(c, cam, 1, C.h2, -160, 60, 0.012, 1, uq, 0.95, 'drop', (cc) => {
  hilite(cc, C.h2.hl, (u - 1.6) / 0.7, 5);
});
```

The storyboard page (`storyboard/index.html`) draws the same `drawBeat`
code at each beat's key time. Render it, show it, wait for approval, then
build the animation exactly as storyboarded.

**The rule that governs all of this:**

> **A visual may lead its word by up to 0.2 s. It must never lag it.**

Leading is invisible. Lagging reads as a broken player. If your cutouts
cannot fit inside their words, **cut something** — do not let a visual
trail its sentence into silence.

### d. Render, mux, verify

```bash
node scripts/render-frames.cjs --test   # 30 frames, speed check
node scripts/render-frames.cjs          # all frames -> tmp/frames/
node scripts/render-fx.cjs             # synthesised effects -> tmp/fx.wav
bash scripts/mux.sh . vo-final.mp3 final.mp4
python3 scripts/verify.py --final final.mp4 --vo vo-final.mp3 \
  --duration 60 --keys 3.53:1,22.39:3 --xcorr 1.0:beat1,33.0:beat5
```

## Commands

| Command | Does |
|---|---|
| `bash scripts/new-project.sh <dir>` | Scaffold a fresh project folder |
| `node scripts/render-storyboard.cjs [dir]` | Storyboard panels + full page |
| `node scripts/render-frames.cjs [dir] --test` | 30 frames, speed check |
| `node scripts/render-frames.cjs [dir]` | All frames to `tmp/frames/` (resume-safe) |
| `node scripts/render-fx.cjs [dir]` | Effects to `tmp/fx.wav` |
| `bash scripts/mux.sh [dir] [vo.mp3] [out.mp4]` | Picture + voice + effects → delivery |
| `python3 scripts/verify.py --final … --vo …` | The four checks; exits 1 on failure |

Every one of these takes the project dir as an argument (default: the
current directory) and works unchanged on Windows, macOS and Linux. They
find Chrome and ffmpeg themselves; `CHROME_PATH`, `FFMPEG_PATH` and
`FFPROBE_PATH` override the search when you need them to. Ports are
overridable with `EC_HTTP_PORT` / `EC_CDP_PORT`.

## Previewing without rendering

Open `explainer.html` in Chrome. You get the piece playing in real time
with sound: play/pause, a scrub bar, loop, and a sound toggle. Drag any
audio file onto the window and it plays against that instead. Load your
voiceover with the "Load voiceover" button — once loaded, the audio is the
clock.

This is the fast loop. Render only when the preview looks right.

## The demo

[`examples/demo/`](examples/demo/) is the style's canonical sample —
"How does AI learn?" (the 1958 perceptron), 2 beats, 10 seconds, built end
to end with this skill. It shows the whole workflow in miniature: script,
word timings, BEATS table, storyboard panels, compositions, transitions,
sound score, verification numbers, and the looping GIF above. Start there
before writing your own.

## Repo layout

```
editorial-collage/
├── SKILL.md                the method and the agent conversation
├── README.md               this file
├── LICENSE                 MIT
├── .gitignore              render outputs are never committed
├── lib/
│   ├── harness.js          H: seeded noise, easing, render loop, fonts (verbatim)
│   └── sound.js            SOUND: the synthesiser (verbatim)
├── styles/
│   ├── editorial-collage.js  the reference medium (verbatim block + exposure)
│   └── REFERENCE.md        what the reference file contains
├── fonts/                  Anton, Oswald, Libre Baskerville (OFL) + FONTS-LICENSE
├── scripts/
│   ├── cdp.cjs             shared headless-Chrome driver
│   ├── render-frames.cjs   frames -> tmp/frames/
│   ├── render-fx.cjs       effects -> tmp/fx.wav
│   ├── render-storyboard.cjs  storyboard panels
│   ├── mux.sh              picture + voice + effects -> delivery
│   ├── verify.py           the four checks
│   └── new-project.sh      scaffold a fresh project
├── templates/
│   ├── explainer.html      the player
│   ├── style-skeleton.js   my-style.js starter (BEATS + drawBeat)
│   ├── anim-skeleton.js    my-anim.js starter (TRANS + scoreSound)
│   └── storyboard/
│       └── index.html      storyboard page starter
└── examples/
    └── demo/               "How does AI learn?" — 10 s, verified, with GIF
```

Rendered intermediates — `final.mp4`, `tmp/`, `frames/` — are generated
and git-ignored.

## Licence

MIT. See [LICENSE](LICENSE).

The reference style and the demo script are yours to build on. The demo's
voiceover is a stock voice; the narration text is original.
