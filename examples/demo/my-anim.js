// my-anim.js — full-animation layer for the demo "How does AI learn?".
// Wraps window.MyStyle (my-style.js — untouched) and adds the sheet
// transition into beat 2 and the sound score. Transitions run in the 0.78s
// VO gap (5.32-6.10s) and land exactly on beat 2's start, so each beat's
// finished state is pixel-identical to its approved storyboard panel.
(function () {
  const DURATION = window.MyStyle.DURATION;
  const B = window.MyStyle.BEATS;

  const TRANS = [
    { from: 0, to: 1, t0: 5.82, t1: 6.10, kind: 'sheet' },
  ];

  const L1 = H.layer(1280, 720), L2 = H.layer(1280, 720);
  const frameInto = (layer, i, t) => {
    const c = layer.getContext('2d');
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1280, 720);
    window.MyStyle.drawBeat(c, i, t);
    c.restore();
    return layer;
  };
  const stepW = (t, t0, dur) => {
    const uq = Math.floor((t - t0) * 12 + 1e-6) / 12;
    return H.clamp(uq / dur);
  };

  const drawTransition = (ctx, tr, t) => {
    const dur = tr.t1 - tr.t0, w = stepW(t, tr.t0, dur);
    const out = frameInto(L1, tr.from, B[tr.from].end + 0.5);
    const inn = frameInto(L2, tr.to, B[tr.to].start);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1280, 720);
    if (tr.kind === 'sheet') {
      const e = H.ease.out(w), Y = 720 * (1 - e);
      ctx.drawImage(out, 0, 0);
      const g = ctx.createLinearGradient(0, Y - 36, 0, Y);
      g.addColorStop(0, 'rgba(40,28,15,0)'); g.addColorStop(1, 'rgba(40,28,15,0.38)');
      ctx.fillStyle = g; ctx.fillRect(0, Y - 36, 1280, 36);
      ctx.drawImage(inn, 0, Y);
    } else if (tr.kind === 'whip') {
      const spread = 30 * 4 * w * (1 - w);
      const ox = -1400 * w * w * w, ix = 1400 * (1 - w) * (1 - w) * (1 - w);
      const smear = (layer, x) => {
        for (let j = -2; j <= 2; j++) {
          ctx.globalAlpha = j === 0 ? 1 : 0.25;
          ctx.drawImage(layer, x + j * spread, 0);
        }
        ctx.globalAlpha = 1;
      };
      smear(out, ox); smear(inn, ix);
    } else {
      const e = H.ease.inOut(w);
      ctx.globalAlpha = 1 - 0.85 * e;
      ctx.drawImage(out, -320 * e, 0);
      ctx.globalAlpha = e;
      ctx.drawImage(inn, 0, 0);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  const explainer = (ctx, W, H_, t) => {
    for (const tr of TRANS) {
      if (t >= tr.t0 && t < tr.t1) { drawTransition(ctx, tr, t); return; }
    }
    const i = window.MyStyle.seek(t);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1280, 720);
    window.MyStyle.drawBeat(ctx, i, t);
    ctx.restore();
  };

  // All times absolute, from BEATS + drawBeat's local arrival times.
  const scoreSound = (k) => {
    const LAND = 1 / 12;
    const slide = (t, dur = 0.25, gain = 1, pan = 0, minor = false) => k.noise(t, { dur, color: 'pink', filter: 'lowpass', f: [[0, 420], [dur, 1100]], q: 0.7, gain: 0.2 * gain, a: dur * 0.35, pan, minor });
    const put = (t, gain = 1, pan = 0, minor = false) => {
      k.noise(t, { dur: 0.07, color: 'brown', filter: 'lowpass', f: 650, gain: 0.32 * gain, a: 0.002, pan, minor });
      k.tone(t, { f: [[0, 150], [0.07, 70]], dur: 0.09, gain: 0.1 * gain, pan, minor });
      k.noise(t + 0.004, { dur: 0.018, filter: 'bandpass', f: 1700, q: 0.9, gain: 0.07 * gain, pan, minor });
    };
    const hl = (a, b, gain = 1, pan = 0, minor = false) => {
      const d = b - a;
      k.noise(a, { dur: d + 0.05, color: 'pink', filter: 'bandpass', f: [[0, 800], [d, 1300]], q: 0.7, gain: 0.2 * gain, a: d * 0.2, hold: d * 0.6, pan, minor });
      k.play('stroke', a, { material: 'sharpie', dur: d, gain: 0.45 * gain, pan, minor });
    };
    const mark = (a, b, gain = 1, pan = 0, minor = false, material = 'marker') => {
      k.noise(a, { dur: 0.024, filter: 'bandpass', f: 1400, q: 1.2, gain: 0.24 * gain, a: 0.001, pan, minor });
      k.play('stroke', a, { material, dur: b - a, gain, pan, minor });
    };
    const tear = (t, gain = 0.8, pan = 0) => { k.noise(t, { dur: 0.03, filter: 'bandpass', f: 1500, q: 1, gain: 0.22 * gain, a: 0.001, pan, minor: true }); k.play('tape', t, { dur: 0.22, gain: gain * 1.3, pan, minor: true }); };

    k.bed('room', 0, DURATION, { gain: 0.35 });
    k.music('pad', 0, DURATION, { bpm: 70, gain: 0.22, chords: [['D3', 'F3', 'A3', 'C4'], ['Bb2', 'D3', 'F3', 'A3'], ['F3', 'A3', 'C4', 'E4'], ['G3', 'Bb3', 'D4', 'F4']] });

    // 1 WHAT: clipping rises, tape, machine print drops, 1958 lands,
    // highlighter on "apart", red ring on the eye as "wrong" is spoken.
    slide(0.33, 0.25, 0.7, -0.3, true); put(0.33 + LAND, 0.8, -0.3, true);
    tear(0.63, 0.7, -0.3);
    put(1.28 + LAND, 0.85, 0.3, true); tear(1.33, 0.6, 0.3);
    put(0.78 + LAND, 1.0, 0.3);
    hl(3.10, 3.90, 1.0, -0.1);
    mark(4.58, 5.08, 1.15, 0.2);

    // 2 HOW: sheet slides up, three strips land, the nudge arrow draws,
    // highlighter on "RIGHT", resolve ding.
    slide(5.82, 0.28, 1.2, 0); put(6.10, 0.9, 0);
    put(6.25 + LAND, 1.0, -0.2);
    put(6.90 + LAND, 1.0, -0.1);
    mark(7.40, 7.80, 0.9, 0.2, true, 'sharpie');
    put(8.05 + LAND, 1.0, 0.1);
    hl(8.10, 8.80, 1.2, 0.1);
    k.play('success', 9.40, { f: 'D5', gain: 0.4 });
  };

  window.MyStyle.explainer = explainer;
  window.MyStyle.scoreSound = scoreSound;
})();
