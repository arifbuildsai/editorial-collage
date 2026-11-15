# styles/editorial-collage.js — what it is

The reference medium for the Editorial Essay Collage style: palette, paper,
torn edges, halftone prints, clippings, strips, tape, highlighter, red
marker, ink arrows, the 12 fps stepped cutout arrivals, parallax placement,
and the finishing grain + vignette.

## Provenance

The verbatim block inside the file is copied byte-for-byte from
`styles/editorial-collage.js` in the original prompt (2026-11-15), as it
survived in the proven Hawala build (`hawala-style.js`, lines 8–292 — the
part above the "HAWALA CONTENT" banner). Nothing in the block was edited,
renamed, or re-typed. The header and the `window.Collage` exposure at the
bottom are new scaffolding; the block itself is the reference.

Do not edit the block. If the style needs a fix, fix it in a project file —
the next project must start from this exact reference.

## What it contains

| Group | Functions |
|---|---|
| Palette & helpers | `PAPER`, `INK`, `RED`, `CARD`, `NEWS`, `KRAFT`, `q12`, `gs`, `ell`, `pathPoly`, `measure` |
| Paper & texture | `edgePoly`, `sprite`, `drawSpr`, `shadowFill`, `fibre`, `texture`, `grainTiles` |
| Photographs | `treat` (grey scene → halftone duotone print), `makePrint` |
| Cutout sprites | `makeStrip`, `makeClipping`, `greek`, `pin`, `blurred` |
| Live marks | `hilite`, `tape`, `partial`, `marker`, `loopPts`, `linePts`, `quadPts`, `inkArrow` |
| Camera & arrivals | `place`, `POP`, `arrive`, `putSpr`, `bgPaper`, `block`, `finish` |

All of it is exposed as `window.Collage`. Load order: `lib/harness.js`,
then this file, then the project style file.

## The sample topic

The reference style in the original prompt is demonstrated on **"How does
AI learn?"** (the 1958 perceptron). That topic is the style's canonical
sample — and the working demo in `examples/demo/` is built on it.

Rule: do not reuse the sample's props, characters, or compositions unless
the content asks for them. The sample shows how the medium works; your
topic supplies what goes on the page.
