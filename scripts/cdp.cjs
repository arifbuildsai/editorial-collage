// cdp.cjs — shared headless-Chrome driver for the Editorial Essay Collage scripts.
// No external deps (Node 18+: fetch + WebSocket are built in).
//
// Finds Chrome itself (CHROME_PATH wins, then PATH, then the usual install
// locations, then the hyperframes headless-shell cache), serves the project
// folder over HTTP, and drives the page over CDP.
//
// Environment lessons baked in (learned the hard way on the machine this skill
// was built on — see SKILL.md "Environment"):
//  - Chrome runs as root here, so --no-sandbox is always passed.
//  - Egress goes through an authenticated proxy that Chrome ignores from env
//    vars, so --proxy-server is passed explicitly (from HTTPS_PROXY), with
//    localhost bypassed so the local file server still works.
//  - Google Fonts do NOT load in headless Chrome here; fonts are bundled in
//    fonts/ and loaded with @font-face, so the renderer never needs the network.
//  - CDP Runtime.evaluate on a promise (window.renderFX()) needs
//    awaitPromise: true, or the first FX render comes back empty.
const { spawn, execSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.json': 'application/json',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
};

function findChrome() {
  const candidates = [];
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);
  for (const bin of ['google-chrome', 'chromium', 'chromium-browser', 'chrome-headless-shell']) {
    try { candidates.push(execSync(`which ${bin}`, { encoding: 'utf8' }).trim()); } catch (e) { /* not on PATH */ }
  }
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe']) candidates.push(p);
  // hyperframes headless-shell cache (the Chrome this skill was built against)
  try {
    const base = path.join(process.env.HOME, '.cache', 'hyperframes', 'chrome', 'chrome-headless-shell');
    for (const ver of fs.readdirSync(base)) {
      candidates.push(path.join(base, ver, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
    }
  } catch (e) { /* no cache dir */ }
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  throw new Error('Could not find Chrome or Chromium. Install Chrome, or set CHROME_PATH to a Chromium/Edge binary.');
}

function chromeArgs(profileDir, cdpPort, windowSize) {
  const args = ['--remote-debugging-port=' + cdpPort, '--user-data-dir=' + profileDir, '--no-sandbox',
    '--disable-dev-shm-usage', '--hide-scrollbars', '--window-size=' + (windowSize || '1280,800'),
    '--allow-file-access-from-files', '--disable-web-security'];
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || '';
  if (proxy) args.push('--proxy-server=' + proxy, '--proxy-bypass-list=127.0.0.1,localhost');
  return args;
}

function serve(root, port) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.normalize(path.join(root, decodeURIComponent(req.url.split('?')[0])));
      if (!p.startsWith(root)) { res.writeHead(403); res.end(); return; }
      fs.readFile(p, (err, data) => {
        if (err) { res.writeHead(404); res.end('not found: ' + req.url); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    srv.listen(port, '127.0.0.1', () => resolve(srv));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForJson(url, timeoutMs = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch (e) { /* not up yet */ }
    await sleep(500);
  }
  throw new Error('CDP did not come up at ' + url);
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.console = [];
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        this.console.push(msg.params.type + ': ' + msg.params.args.map((a) => a.value || a.description || '').join(' '));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.console.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails.exception && msg.params.exceptionDetails.exception.description || msg.params.exceptionDetails.text));
      }
    };
    this.open = new Promise((resolve, reject) => { this.ws.onopen = resolve; this.ws.onerror = reject; });
  }
  async call(method, params = {}) {
    await this.open;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  // NOTE: pass { awaitPromise: true } when the expression returns a promise
  // (window.renderFX()). Without it the result comes back empty.
  async eval(expr, opts = {}) {
    const r = await this.call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: !!opts.awaitPromise });
    if (r.exceptionDetails) throw new Error('page exception: ' + JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
    return r.result && r.result.value;
  }
}

// Launch Chrome on `pageUrl`, wait until window.__ready === true (or
// window.__error is set), and hand back { cdp, chrome, srv, cleanup }.
async function launchPage({ root, pageUrl, httpPort, cdpPort, profileDir, windowSize, readyTimeoutMs = 240000 }) {
  const srv = await serve(root, httpPort);
  const chrome = spawn(findChrome(), [...chromeArgs(profileDir, cdpPort, windowSize), pageUrl], { stdio: ['ignore', 'pipe', 'pipe'] });
  let chromeErr = '';
  chrome.stderr.on('data', (d) => { chromeErr += d.toString(); });
  const cleanup = () => { try { chrome.kill('SIGKILL'); } catch (e) {} srv.close(); };
  try {
    const targets = await waitForJson(`http://127.0.0.1:${cdpPort}/json/list`);
    const page = targets.find((t) => t.type === 'page' && t.url.includes(pageUrl.split('/').pop())) || targets.find((t) => t.type === 'page');
    if (!page) throw new Error('no page target');
    const cdp = new CDP(page.webSocketDebuggerUrl);
    await cdp.call('Runtime.enable');
    await cdp.call('Page.enable');
    const t0 = Date.now();
    for (;;) {
      const err = await cdp.eval('window.__error');
      if (err) throw new Error('page error: ' + err);
      if (await cdp.eval('window.__ready === true')) break;
      if (Date.now() - t0 > readyTimeoutMs) {
        throw new Error('page never became ready; console: ' + JSON.stringify(cdp.console.slice(0, 10)) + '; fonts=' + await cdp.eval('window.__fonts'));
      }
      await sleep(1000);
    }
    return { cdp, chrome, srv, cleanup, chromeErr: () => chromeErr };
  } catch (e) {
    cleanup();
    throw e;
  }
}

module.exports = { findChrome, chromeArgs, serve, sleep, waitForJson, CDP, launchPage };
