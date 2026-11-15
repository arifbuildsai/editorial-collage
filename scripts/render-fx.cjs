// render-fx.cjs — render the synthesised sound effects to tmp/fx.wav.
//   node scripts/render-fx.cjs [project-dir]
//
// Drives the same explainer.html page and calls window.renderFX(), which runs
// SOUND.renderOffline(scoreSound, DURATION, 48000, { voiceover: true }) in the
// page and returns the WAV as base64 chunks. The project dir defaults to the
// current directory. No external deps (Node 18+: fetch + WebSocket built in).
//
// Gotcha (learned on the first build): window.renderFX() returns a promise,
// so the CDP evaluate MUST pass awaitPromise: true — without it the call
// returns before the offline render finishes and the WAV comes back empty.
// That flag lives in scripts/cdp.cjs (CDP.eval opts).
const fs = require('fs');
const path = require('path');
const { launchPage } = require('./cdp.cjs');

const PROJECT = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.');
const PROFILE = path.join(PROJECT, 'tmp', 'chrome-profile');
const PORT = parseInt(process.env.EC_HTTP_PORT || '8473', 10);
const CDP_PORT = parseInt(process.env.EC_CDP_PORT || '9224', 10);

async function main() {
  fs.mkdirSync(path.join(PROJECT, 'tmp'), { recursive: true });
  const { cdp, cleanup, chromeErr } = await launchPage({
    root: PROJECT,
    pageUrl: `http://127.0.0.1:${PORT}/explainer.html`,
    httpPort: PORT, cdpPort: CDP_PORT, profileDir: PROFILE, windowSize: '1280,800',
  });
  try {
    console.log(`page ready. DURATION=${await cdp.eval('window.DURATION')}s`);
    const t2 = Date.now();
    const info = await cdp.eval('window.renderFX()', { awaitPromise: true });
    console.log(`FX rendered in ${((Date.now() - t2) / 1000).toFixed(1)}s: ${JSON.stringify(info)}`);
    if (!info || !info.chunks) throw new Error('renderFX returned nothing — is window.renderFX defined in explainer.html?');
    let b64 = '';
    for (let i = 0; i < info.chunks; i++) b64 += await cdp.eval(`window.fxChunk(${i})`);
    const out = path.join(PROJECT, 'tmp', 'fx.wav');
    fs.writeFileSync(out, Buffer.from(b64, 'base64'));
    console.log(`tmp/fx.wav written, ${fs.statSync(out).size} bytes, peak=${info.peak}`);
    console.log('page console (first 10):');
    for (const line of cdp.console.slice(0, 10)) console.log('  ' + line);
  } finally {
    cleanup();
  }
  const err = chromeErr();
  if (err.trim()) console.log('chrome stderr (last 500 chars):\n' + err.slice(-500));
}

main().catch((e) => { console.error('FAILED: ' + e.message); process.exit(1); });
