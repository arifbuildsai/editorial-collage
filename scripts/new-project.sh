#!/bin/bash
# new-project.sh — scaffold a new Editorial Essay Collage video project.
# Usage: scripts/new-project.sh <dest-dir>
# Copies the skill's machinery (lib/, styles/, fonts/) and the starter
# templates into a fresh folder, one per video. The skill folder itself is
# read-only in use: never build a video inside it, or the next project starts
# from your last one.
set -euo pipefail
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:?usage: new-project.sh <dest-dir>}"
mkdir -p "$DEST"/{tmp,storyboard}
cp -R "$SKILL/lib" "$SKILL/styles" "$SKILL/fonts" "$DEST/"
cp "$SKILL/templates/explainer.html" "$DEST/explainer.html"
cp "$SKILL/templates/style-skeleton.js" "$DEST/my-style.js"
cp "$SKILL/templates/anim-skeleton.js" "$DEST/my-anim.js"
cp "$SKILL/templates/storyboard/index.html" "$DEST/storyboard/index.html"
cat > "$DEST/beats.json" <<'EOF'
[
  { "beat": 1, "start": 0.05, "end": 3.73, "words": "TODO: first beat words" },
  { "beat": 2, "start": 4.58, "end": 11.60, "words": "TODO: second beat words" }
]
EOF
echo "Project scaffolded at $DEST"
echo "Next: read SKILL.md — write the script, get the voiceover + word timings,"
echo "fill in beats.json + my-style.js, build the storyboard, get approval, render."
