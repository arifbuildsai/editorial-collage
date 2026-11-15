// my-anim.js — full-animation layer for your topic.
// Wraps window.MyStyle (my-style.js, storyboard code — untouched) and adds:
//   - explainer(ctx, W, H_, t): the continuous animation. Within a beat,
//     drawBeat already animates arrivals on 12fps steps; this file only joins
//     beats the way the storyboard says: sheet slides, blurred camera whips,
//     or a continuous crossfade. Transitions run in the VO gaps and land
//     exactly on the next beat's start, so every beat's finished state is
//     pixel-identical to its approved storyboard panel.
//   - scoreSound(k): the sound design, all times from BEATS + the local
//     arrival times in drawBeat (a sound starts on the exact frame its
//     event appears).
//
// HOW TO FILL THIS IN (see SKILL.md):
//   1. Replace TRANS with one entry per beat boundary, in the order the
//      storyboard specifies. t0/t1 sit inside the VO gap between beats:
//      [prev.end + 0.5, next.start]. kind: 'sheet' (new topic — a fresh
//      paper sheet slides up), 'whip' (a fast blurred camera whip hides
//      the cut), or 'xfade' (continuous — the idea builds on the last).
//   2. Replace scoreSound: one cue per arrival, from the same times the
//      picture uses. Small frequent sounds get { minor: true }.
//      Big hits (stamp, impact, ding) go full volume, in pauses or on
//      stressed words. Beds: room + one pad at low gain.
//   3. Set window.MyStyle.explainer / scoreSound at the bottom so the
//      player (explainer.html) picks them up.
(function () {
  const DURATION = window.MyStyle.DURATION;
  const B = window.MyStyle.BEATS;

  // TODO: one entry per beat boundary, in storyboard order.
  const TRANS = [
    { from: 0, to: 1, t0: 4.23, t1: 4.58, kind: 'sheet' },
  ];

  const L1 = H.layer(1280, 720), L2 = H.layer(1280, 720);
  const frameInto = (layer, i, t) => {
    const c = layer.getContext('2d');
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1280, 720);
    window.MyStyle.drawBeat(c, i, t);
    c.restore();
    return layer;
  };
  // 12fps-stepped progress through a transition window.
  const stepW = (t, t0, dur) => {
    const uq = Math.floor((t - t0) * 12 + 1e-6) / 12;
    return H.clamp(uq / dur);
  };

  const drawTransition = (ctx, tr, t) => {
    const dur = tr.t1 - tr.t0, w = stepW(t, tr.t0, dur);
    const out = frameInto(L1, tr.from, B[tr.from].end + 0.5); // outgoing, finished state, frozen
    const inn = frameInto(L2, tr.to, B[tr.to].start);          // incoming at u = 0 (paper only)
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1280, 720);
    if (tr.kind === 'sheet') {
      const e = H.ease.out(w), Y = 720 * (1 - e);
      ctx.drawImage(out, 0, 0);
      // lifted-paper shadow just above the sheet's leading edge
      const g = ctx.createLinearGradient(0, Y - 36, 0, Y);
      g.addColorStop(0, 'rgba(40,28,15,0)'); g.addColorStop(1, 'rgba(40,28,15,0.38)');
      ctx.fillStyle = g; ctx.fillRect(0, Y - 36, 1280, 36);
      ctx.drawImage(inn, 0, Y);
    } else if (tr.kind === 'whip') {
      // motion smear: 5 ghost copies trailing along the direction of travel.
      // spread peaks mid-whip and is 0 at both ends, so the cut is hidden in the blur.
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
    } else { // xfade: outgoing slides left and fades, incoming paper fades in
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

  // TODO: replace with your score — one cue per arrival, times from BEATS +
  // drawBeat's local arrival times. See SKILL.md "Sound" for the kit.
  const scoreSound = (k) => {
    const LAND = 1 / 12;
    // a cutout sliding across paper: smooth low noise glide, no crinkle
    const slide = (t, dur = 0.25, gain = 1, pan = 0, minor = false) => k.noise(t, { dur, color: 'pink', filter: 'lowpass', f: [[0, 420], [dur, 1100]], q: 0.7, gain: 0.2 * gain, a: dur * 0.35, pan, minor });
    // a paper cutout set down on the table: soft low thump + a dry paper tap
    const put = (t, gain = 1, pan = 0, minor = false) => {
      k.noise(t, { dur: 0.07, color: 'brown', filter: 'lowpass', f: 650, gain: 0.32 * gain, a: 0.002, pan, minor });
      k.tone(t, { f: [[0, 150], [0.07, 70]], dur: 0.09, gain: 0.1 * gain, pan, minor });
      k.noise(t + 0.004, { dur: 0.018, filter: 'bandpass', f: 1700, q: 0.9, gain: 0.07 * gain, pan, minor });
    };
    // highlighter: broad felt tip, a soft breathy swipe plus sharpie texture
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

    // TODO: one cue per arrival, e.g.
    // put(B[0].start + 0.45 + LAND, 1, -0.2);          // first headline lands
    // hl(1.65, 2.35, 1.1, -0.1);                       // highlighter sweep
    // slide(TRANS[0].t0, 0.4, 1.2, 0);                 // sheet transition
  };

  window.MyStyle.explainer = explainer;
  window.MyStyle.scoreSound = scoreSound;
})();
