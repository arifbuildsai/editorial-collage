// render-frames.cjs — headless-Chrome frame renderer for an Editorial Essay Collage project.
//   node scripts/render-frames.cjs [project-dir] [--test]
//   node scripts/render-frames.cjs [project-dir] [--frames]
//
// --test    render 30 frames, report ms/frame, save 2 test frames, exit.
// --frames  render the whole piece to tmp/frames/ (resume-safe: skips chunks
//           whose frames already exist). Default when no flag is given.
// The project dir defaults to the current directory. It must contain
// explainer.html, which exposes window.DURATION, window.__ready,
// window.__error and window.renderFrames(start, count, quality).
// No external deps (Node 18+: fetch + WebSocket built in).
const fs = require('fs');
const path = require('path');
const { launchPage } = require('./cdp.cjs');

const PROJECT = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.');
const MODE = process.argv.includes('--test') ? '--test' : '--frames';
const FRAMES = path.join(PROJECT, 'tmp', 'frames');
const PROFILE = path.join(PROJECT, 'tmp', 'chrome-profile');
const PORT = parseInt(process.env.EC_HTTP_PORT || '8473', 10);
const CDP_PORT = parseInt(process.env.EC_CDP_PORT || '9224', 10);
const CHUNK = 30;
const FPS = 30;

async function main() {
  fs.mkdirSync(FRAMES, { recursive: true });
  const { cdp, cleanup, chromeErr } = await launchPage({
    root: PROJECT,
    pageUrl: `http://127.0.0.1:${PORT}/explainer.html`,
    httpPort: PORT, cdpPort: CDP_PORT, profileDir: PROFILE, windowSize: '1280,800',
  });
  try {
    const duration = await cdp.eval('window.DURATION');
    const TOTAL = Math.round(duration * FPS);
    console.log(`page ready. DURATION=${duration}s -> ${TOTAL} frames at ${FPS}fps`);
    console.log('fonts: ' + await cdp.eval('window.__fonts'));

    // speed test on the first 30 frames
    const t1 = Date.now();
    const urls = await cdp.eval(`window.renderFrames(0, 30, 0.92)`);
    const msPerFrame = (Date.now() - t1) / 30;
    console.log(`SPEED: ${msPerFrame.toFixed(0)} ms/frame (30 frames, incl. JPEG encode + CDP transfer) -> ${TOTAL} frames ~ ${(msPerFrame * TOTAL / 1000 / 60).toFixed(1)} min`);
    if (!urls || urls.length !== 30 || !urls[0].startsWith('data:image/jpeg;base64,')) throw new Error('bad frame data');

    if (MODE === '--test') {
      fs.writeFileSync(path.join(PROJECT, 'tmp', 'test-frame-0000.jpg'), Buffer.from(urls[0].slice(23), 'base64'));
      fs.writeFileSync(path.join(PROJECT, 'tmp', 'test-frame-0029.jpg'), Buffer.from(urls[29].slice(23), 'base64'));
      console.log('test frames saved to tmp/test-frame-0000.jpg and tmp/test-frame-0029.jpg');
    } else {
      for (let f = 0; f < 30; f++) fs.writeFileSync(path.join(FRAMES, `frame-${String(f).padStart(4, '0')}.jpg`), Buffer.from(urls[f].slice(23), 'base64'));
      let done = 30;
      const tAll = Date.now();
      for (let start = 30; start < TOTAL; start += CHUNK) {
        const n = Math.min(CHUNK, TOTAL - start);
        // resume: skip chunk if all its frames already exist
        let skip = true;
        for (let f = start; f < start + n; f++) if (!fs.existsSync(path.join(FRAMES, `frame-${String(f).padStart(4, '0')}.jpg`))) { skip = false; break; }
        if (skip) { done += n; continue; }
        const chunk = await cdp.eval(`window.renderFrames(${start}, ${n}, 0.92)`);
        if (!chunk || chunk.length !== n) throw new Error(`chunk at ${start}: got ${chunk && chunk.length}`);
        for (let f = 0; f < n; f++) fs.writeFileSync(path.join(FRAMES, `frame-${String(start + f).padStart(4, '0')}.jpg`), Buffer.from(chunk[f].slice(23), 'base64'));
        done += n;
        if (done % 300 === 0 || done === TOTAL) {
          const el = (Date.now() - tAll) / 1000;
          console.log(`frames ${done}/${TOTAL} — ${el.toFixed(0)}s elapsed, ~${(el / done * (TOTAL - done)).toFixed(0)}s left`);
        }
      }
      console.log(`FRAMES DONE: ${done}/${TOTAL} in ${((Date.now() - tAll) / 1000 / 60).toFixed(1)} min`);
    }
    console.log('page console (first 10):');
    for (const line of cdp.console.slice(0, 10)) console.log('  ' + line);
  } finally {
    cleanup();
  }
  const err = chromeErr();
  if (err.trim()) console.log('chrome stderr (last 500 chars):\n' + err.slice(-500));
}

main().catch((e) => { console.error('FAILED: ' + e.message); process.exit(1); });
