// my-style.js — demo: "How does AI learn?" (the 1958 perceptron), 2 beats, ~10s.
// Built with the Editorial Essay Collage skill (see SKILL.md). The reference
// helpers live on window.Collage; this file is the demo's own composition:
// BEATS from the George voiceover word timings, sprite init, drawBeat.
(function () {
  const { INK, RED, q12, makeStrip, makeClipping, makePrint, treat,
    bgPaper, putSpr, hilite, tape, marker, loopPts, inkArrow, quadPts,
    place, finish, ell, gs, fibre, grainTiles } = window.Collage;
  const CAM0 = { x: 0, y: 0, z: 1 };

  // BEATS from vo-final.mp3 (George, 9.43s, 26 words, last word ends 9.04s).
  const BEATS = [
    { n: 1, start: 0.08, end: 5.32, key: 5.12, text: 'In 1958, the perceptron learned to tell shapes apart, by being told when it was wrong.' },
    { n: 2, start: 6.10, end: 9.04, key: 8.84, text: 'Every mistake nudged its wires, until it got it right.' },
  ];
  const DURATION = 10.0; // last word ends 9.04s + ~1s, on the takeaway

  // Grey-scene painter for the halftone print: a 1958 perceptron cabinet —
  // a box with a lens "eye", dials, and wires. (An illustration, not a photo.)
  const machineGray = (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, gs(0.55)); g.addColorStop(1, gs(0.78));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = gs(0.42); c.fillRect(w * 0.14, h * 0.18, w * 0.72, h * 0.64);
    c.fillStyle = gs(0.68); c.fillRect(w * 0.14, h * 0.18, w * 0.72, 5);
    ell(c, w * 0.5, h * 0.42, w * 0.13, h * 0.16); c.fillStyle = gs(0.18); c.fill();
    ell(c, w * 0.5, h * 0.42, w * 0.06, h * 0.075); c.fillStyle = gs(0.85); c.fill();
    for (let k = 0; k < 3; k++) { ell(c, w * (0.28 + k * 0.22), h * 0.72, 9, 9); c.fillStyle = gs(0.3); c.fill(); }
    c.strokeStyle = gs(0.3); c.lineWidth = 3;
    c.beginPath(); c.moveTo(w * 0.2, h * 0.82); c.quadraticCurveTo(w * 0.5, h * 0.98, w * 0.8, h * 0.82); c.stroke();
  };

  const C = {};
  const init = () => {
    if (C.ready) return; C.ready = true;
    fibre(); grainTiles();
    C.clip = makeClipping({ w: 430, h: 480, seed: 41, kicker: 'THE MACHINE · 1958', head: ['The', 'Perceptron'], headPx: 40,
      deck: ['A machine that learned', 'to tell shapes |apart|'], deckPx: 18, cols: 2 });
    C.machineImg = treat(220, 160, 77, machineGray, { cell: 3.8, blur: 0.9, lift: 0.12 });
    C.machinePrint = makePrint(C.machineImg, 90, [1, 0, 1, 0], 11, 7);
    C.y1958 = makeStrip('1958', '400 170px "Anton"', { seed: 21 });
    C.h1 = makeStrip('EVERY MISTAKE', '400 72px "Anton"', { seed: 11 });
    C.h2 = makeStrip('NUDGED ITS WIRES', '400 62px "Anton"', { seed: 12 });
    C.h3 = makeStrip('IT GOT IT RIGHT', '400 72px "Anton"', { seed: 13, hl: 'RIGHT' });
    C.nudgeTag = makeStrip('A NUDGE', '700 26px "Oswald"', { seed: 14, bg: INK, fg: '#f3efe5', sh: 0.6, padX: 10, padY: 6 });
  };

  // Arrivals are local times (seconds from the beat start). Each lands ON its
  // word (may lead <= 0.2s, never lag) — see script-draft.md for the mapping.
  const drawBeat = (c, i, t) => {
    init();
    const B = BEATS[i], u = t - B.start, uq = q12(u), cam = CAM0;
    if (i === 0) {
      bgPaper(c, cam);
      const cl = C.clip;
      putSpr(c, cam, 0.95, cl, -260, 0, 0.03, 0.95, uq, 0.25, 'slideU', (cc) => {
        hilite(cc, cl.hl, (u - 3.02) / 0.8, 9); // "apart" spoken 3.08-3.48s
        if (uq >= 0.55) tape(cc, -20, -cl.h / 2 + 2, 120, 32, -0.08, 3);
      });
      putSpr(c, cam, 1, C.machinePrint, 330, -110, -0.06, 0.9, uq, 1.2, 'drop', (cc) => {
        // red ring around the lens eye as "wrong" is spoken (4.98-5.32s)
        marker(cc, loopPts(0, -13, 48, 32, 3.3), H.clamp((uq - 4.5) / 0.5), RED, 6);
        if (uq >= 1.25) tape(cc, 0, -C.machinePrint.h / 2 + 6, 90, 26, 0.1, 4);
      });
      putSpr(c, cam, 1, C.y1958, 330, 140, 0.015, 1, uq, 0.7, 'drop');
    } else {
      bgPaper(c, cam);
      putSpr(c, cam, 1, C.h1, -180, -180, -0.015, 1, uq, 0.15, 'drop');
      putSpr(c, cam, 1, C.h2, -150, -30, 0.01, 1, uq, 0.8, 'drop');
      putSpr(c, cam, 1, C.h3, -100, 130, 0.015, 1, uq, 1.95, 'drop', (cc) => {
        hilite(cc, C.h3.hl, (u - 2.0) / 0.7, 14); // sweeps as "until it got it" is spoken, complete by the key frame
        marker(cc, [[-C.h3.tw / 2 - 72, 8], [-C.h3.tw / 2 - 59, 25], [-C.h3.tw / 2 - 34, -6]], H.clamp((uq - 2.3) / 0.4), RED, 8);
      });
      // the nudge, drawn live: two nodes and an ink arrow between them
      putSpr(c, cam, 1, C.nudgeTag, 325, -160, -0.01, 1, uq, 1.3, 'drop');
      place(c, cam, 1, 0, 0, 0, 1, (cc) => {
        if (uq >= 1.3) {
          ell(cc, 240, -60, 14, 14); cc.fillStyle = INK; cc.fill();
          ell(cc, 410, -60, 14, 14); cc.fillStyle = RED; cc.fill();
          inkArrow(cc, quadPts(254, -60, 325, -90, 396, -60, 20), H.clamp((uq - 1.3) / 0.4), 4, INK);
        }
      });
    }
    finish(c, t, 0.24);
  };

  const drawPanel = (ctx, i) => {
    const B = BEATS[i];
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1280, 720);
    drawBeat(ctx, i, B.key);
    ctx.restore();
  };
  const seek = (t) => {
    let i = BEATS.length - 1;
    for (let k = 0; k < BEATS.length; k++) if (t < BEATS[k].end + 0.5) { i = k; break; }
    return i;
  };

  window.MyStyle = { BEATS, DURATION, drawBeat, drawPanel, seek, init };
  registerStyle({
    id: 'editorial-collage-demo',
    name: 'Editorial Essay Collage — Demo (How does AI learn?)',
    category: 'Popular Explainer Looks',
    fonts: ['400 96px "Anton"', '700 26px "Oswald"', '700 34px "Libre Baskerville"', 'italic 400 38px "Libre Baskerville"'],
    frameT: 5.12,
    duration: 5,
    readsPixels: false,
    draw(ctx, W, H_, t) { drawPanel(ctx, 0); },
    explainerDuration: DURATION,
    explainer(ctx, W, H_, t) { drawBeat(ctx, seek(t), t); },
  });
})();
