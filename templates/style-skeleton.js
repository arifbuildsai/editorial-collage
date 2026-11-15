// my-style.js — YOUR topic, in the Editorial Essay Collage medium.
// Load order: lib/harness.js, styles/editorial-collage.js, THIS file, my-anim.js, lib/sound.js.
// The reference helpers live on window.Collage — everything in this file is
// your composition: BEATS, sprite init, and drawBeat. Do NOT edit
// styles/editorial-collage.js; if a drawing primitive is missing, add the
// composition here instead.
//
// HOW TO FILL THIS IN (see SKILL.md for the full workflow):
//   1. Replace BEATS with your beats from the voiceover word timings:
//      start = first word's start, end = last word's end, key = end - 0.2
//      (the storyboard key frame). DURATION = last word's end + ~1s.
//   2. Replace init() sprites with your strips, clippings, prints and maps.
//   3. Replace drawBeat() with one composition per beat. Every element reads
//      its arrival from local times (u = seconds into the beat, uq = u on the
//      12fps grid), so the same code drives both the storyboard panels and
//      the animation.
//   4. Keep on-screen text to key words / labels / numbers only — no subtitles.
//      Headlines >= 44px, labels >= 28px, key numbers >= 64px at 1280x720.
//   5. Visuals land ON their word: they may lead by <= 0.2s, never lag.
//   6. Frames are a pure function of t: seeded H.rng / H.makeNoise only,
//      never Math.random().
(function () {
  const { PAPER, INK, RED, CARD, NEWS, q12, makeStrip, makeClipping, makePrint,
    treat, bgPaper, block, putSpr, hilite, tape, marker, loopPts, linePts,
    quadPts, inkArrow, place, finish, measure } = window.Collage;
  const CAM0 = { x: 0, y: 0, z: 1 }; // static camera; motion comes from stepped arrivals

  // TODO: replace with your beats (from beats.json / the VO word timings).
  const BEATS = [
    { n: 1, start: 0.05, end: 3.73, key: 3.53, text: 'TODO: first beat — the hook, one idea.' },
    { n: 2, start: 4.58, end: 11.60, key: 11.40, text: 'TODO: second beat — the next idea.' },
  ];
  const DURATION = 12.0; // TODO: last word's end + ~1s

  // TODO: replace with your sprites. One makeStrip / makeClipping / makePrint
  // per element on screen; seeds keep each torn edge and texture unique.
  const C = {};
  const init = () => {
    if (C.ready) return; C.ready = true;
    C.h1 = makeStrip('YOUR HEADLINE', '400 96px "Anton"', { seed: 5 });
    C.h2 = makeStrip('GOES HERE', '400 96px "Anton"', { seed: 6, hl: 'HERE' });
    C.clip = makeClipping({ w: 430, h: 480, seed: 41, kicker: 'TODO · KICKER',
      head: ['Your', 'Clipping'], headPx: 40,
      deck: ['A short serif deck line', 'with the |key phrase| highlighted'], deckPx: 18, cols: 2 });
    C.num = makeStrip('42', '400 170px "Anton"', { seed: 21 });
    C.numTag = makeStrip('YOUR NUMBER · UNIT', '700 28px "Oswald"', { seed: 23, bg: INK, fg: '#f3efe5', sh: 0.6, padX: 12, padY: 7 });
  };

  // Each beat draws its key-frame composition. u = seconds into the beat,
  // uq = 12fps-quantised u. Arrivals are local times in seconds from the beat start.
  const drawBeat = (c, i, t) => {
    init();
    const B = BEATS[i], u = t - B.start, uq = q12(u), cam = CAM0;
    if (i === 0) {
      bgPaper(c, cam);
      block(c, cam, 0.5, 560, -330, 500, 220, 0.04, RED, 14, [1, 0, 0, 1], 8);
      putSpr(c, cam, 1, C.h1, -260, -85, -0.022, 1, uq, 0.45, 'drop');
      putSpr(c, cam, 1, C.h2, -160, 60, 0.012, 1, uq, 0.95, 'drop', (cc) => {
        hilite(cc, C.h2.hl, (u - 1.6) / 0.7, 5);
      });
    } else {
      bgPaper(c, cam);
      putSpr(c, cam, 0.95, C.clip, -260, 0, 0.03, 0.95, uq, 0.3, 'slideU', (cc) => {
        hilite(cc, C.clip.hl, (u - 2.2) / 0.8, 9);
        if (uq >= 0.6) tape(cc, -20, -C.clip.h / 2 + 2, 120, 32, -0.08, 3);
      });
      putSpr(c, cam, 1, C.num, 330, -140, -0.015, 1, uq, 0.4, 'drop');
      putSpr(c, cam, 1, C.numTag, 330, 30, -0.01, 1, uq, 0.8, 'drop');
    }
    finish(c, t, 0.24);
  };

  const drawPanel = (ctx, i) => {
    const B = BEATS[i];
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1280, 720);
    drawBeat(ctx, i, B.key);
    ctx.restore();
  };
  // Seek to any time t: draw the beat that contains t.
  const seek = (t) => {
    let i = BEATS.length - 1;
    for (let k = 0; k < BEATS.length; k++) if (t < BEATS[k].end + 0.5) { i = k; break; }
    return i;
  };
  // No-transition fallback: my-anim.js replaces this with transitions.
  const explainer = (ctx, W, H_, t) => {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1280, 720);
    drawBeat(ctx, seek(t), t);
    ctx.restore();
  };

  window.MyStyle = { BEATS, DURATION, drawBeat, drawPanel, seek, explainer, init, scoreSound: null };
  registerStyle({
    id: 'editorial-collage',
    name: 'Editorial Essay Collage',
    category: 'Popular Explainer Looks',
    fonts: ['400 96px "Anton"', '700 26px "Oswald"', '700 34px "Libre Baskerville"', 'italic 400 38px "Libre Baskerville"'],
    frameT: BEATS[0].key,
    duration: 5,
    readsPixels: false,
    draw(ctx, W, H_, t) { drawPanel(ctx, 0); },
    explainerDuration: DURATION,
    explainer(ctx, W, H_, t) { explainer(ctx, W, H_, t); },
  });
})();
