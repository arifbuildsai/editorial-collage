// render-storyboard.cjs — render the storyboard page to PNG panels + full page.
//   node scripts/render-storyboard.cjs [project-dir]
//
// The project dir defaults to the current directory. It must contain
// storyboard/index.html, which draws one canvas per beat (ids panel-1..N),
// exposes window.panelDataURL(i) and sets window.__ready / window.__error.
// The panel count is read from the page (canvases under #grid), so any number
// of beats works. Output: storyboard/panel-N.png + storyboard/storyboard.png.
// No external deps (Node 18+: fetch + WebSocket built in).
const fs = require('fs');
const path = require('path');
const { launchPage } = require('./cdp.cjs');

const PROJECT = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.');
const OUT = path.join(PROJECT, 'storyboard');
const PROFILE = path.join(PROJECT, 'tmp', 'chrome-profile');
const PORT = parseInt(process.env.EC_HTTP_PORT || '8472', 10);
const CDP_PORT = parseInt(process.env.EC_CDP_PORT || '9223', 10);

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const { cdp, cleanup, chromeErr } = await launchPage({
    root: PROJECT,
    pageUrl: `http://127.0.0.1:${PORT}/storyboard/index.html`,
    httpPort: PORT, cdpPort: CDP_PORT, profileDir: PROFILE, windowSize: '1440,1000',
    readyTimeoutMs: 120000,
  });
  try {
    console.log('page ready. fonts: ' + await cdp.eval('window.__fonts'));
    const count = await cdp.eval(`document.querySelectorAll('#grid canvas').length`);
    if (!count) throw new Error('no panels found — is the storyboard grid built?');
    console.log(`panels: ${count}`);
    for (let i = 1; i <= count; i++) {
      const dataUrl = await cdp.eval(`window.panelDataURL(${i})`);
      if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) throw new Error(`panel ${i}: bad data URL`);
      const buf = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64');
      fs.writeFileSync(path.join(OUT, `panel-${i}.png`), buf);
      console.log(`panel-${i}.png  ${buf.length} bytes`);
    }
    const height = await cdp.eval('document.body.scrollHeight');
    const shot = await cdp.call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height, scale: 1 } });
    fs.writeFileSync(path.join(OUT, 'storyboard.png'), Buffer.from(shot.data, 'base64'));
    console.log(`storyboard.png  1440x${height}`);
    console.log('page console:');
    for (const line of cdp.console.slice(0, 10)) console.log('  ' + line);
  } finally {
    cleanup();
  }
  const err = chromeErr();
  if (err.trim()) console.log('chrome stderr (last 500 chars):\n' + err.slice(-500));
}

main().catch((e) => { console.error('FAILED: ' + e.message); process.exit(1); });
