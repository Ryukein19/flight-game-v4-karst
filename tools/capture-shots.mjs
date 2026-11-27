// capture-shots.mjs — flies each ?shot= scene in headless Chromium and
// captures the screenshot when the scripted pilot raises __shotReady.
// Usage: node tools/capture-shots.mjs [shot...]  (default: all four)
// Chromium: the cached headless shell under ~/.cache/ms-playwright/.
// Game served on :8080 by serve.ts (started by this script's caller, or
// pass SERVE_URL). Output: screenshots/ as JPEG, long side 1280.

import { spawn, execSync } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const SHOTS = [
  ['cover', '01-cover-dawn-canyon.jpg'],
  ['cockpit', '02-cockpit-gauges.jpg'],
  ['squall', '03-squall-rescue.jpg'],
  ['medevac', '04-night-carrier.jpg'],
];
const SERVE_URL = process.env.SERVE_URL ?? 'http://127.0.0.1:8080';
const OUT = join(process.cwd(), 'screenshots');
mkdirSync(OUT, { recursive: true });

const SHELL = join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const CHROME = join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const BIN = existsSync(SHELL) ? SHELL : CHROME;
const PORT = 9333;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function getTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('Chromium DevTools did not come up');
}

// Minimal CDP client over Node's built-in WebSocket.
function cdp(ws) {
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else if (msg.method) events.push(msg);
  };
  return {
    events,
    send(method, params = {}) {
      return new Promise((resolve) => {
        const mid = ++id;
        pending.set(mid, resolve);
        ws.send(JSON.stringify({ id: mid, method, params }));
      });
    },
    async eval(expression) {
      const r = await this.send('Runtime.evaluate', { expression, returnByValue: true });
      return r.result?.result?.value;
    },
  };
}

async function captureOne(client, shot, outName) {
  await client.send('Page.navigate', { url: `${SERVE_URL}/?shot=${shot}` });
  await sleep(1500);
  // Wait for the pilot to raise __shotReady (or give up after the timeout).
  let ready = false;
  for (let i = 0; i < 120; i++) {
    await sleep(1000);
    const v = await client.eval('window.__shotReady');
    const err = await client.eval('window.__gameError || null');
    if (err) throw new Error(`game error in shot ${shot}: ${err}`);
    if (v === true) { ready = true; break; }
    if (i % 10 === 0) {
      const info = await client.eval(`(() => { const s = window.__gameState; return s ? ({mode: s.mode, t: +s.shotTime.toFixed(1), y: +s.plane.y.toFixed(0), spd: +s.plane.speed.toFixed(0), fuel: +s.plane.fuel.toFixed(0)}) : null })()`);
      console.log(`  [${shot}] waiting…`, JSON.stringify(info));
    }
  }
  console.log(`  [${shot}] ready=${ready}, capturing`);
  await sleep(400); // let the frame settle
  const shot1 = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  let buf = Buffer.from(shot1.result.data, 'base64');
  let quality = 85;
  while (buf.length > 250 * 1024 && quality > 55) {
    quality -= 8;
    const retry = await client.send('Page.captureScreenshot', { format: 'jpeg', quality });
    buf = Buffer.from(retry.result.data, 'base64');
  }
  const outPath = join(OUT, outName);
  writeFileSync(outPath, buf);
  console.log(`  [${shot}] wrote ${outName} — ${buf.length} bytes (quality ${quality})`);
  return buf.length;
}

async function main() {
  const wanted = process.argv.slice(2);
  const shots = wanted.length ? SHOTS.filter(([s]) => wanted.includes(s)) : SHOTS;
  const chrome = spawn(BIN, [
    '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`, '--window-size=1280,720',
    '--force-device-scale-factor=1', 'about:blank',
  ], { stdio: 'ignore' });
  try {
    const target = await getTarget();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    const client = cdp(ws);
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    for (const [shot, name] of shots) await captureOne(client, shot, name);
    ws.close();
    // Report any console errors seen during the run.
    const errors = client.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
    if (errors.length) console.log('CONSOLE ERRORS:', JSON.stringify(errors.slice(0, 5), null, 2));
    else console.log('No console errors.');
  } finally {
    chrome.kill('SIGKILL');
  }
}

main().catch((e) => { console.error('CAPTURE FAILED:', e.message); process.exit(1); });
