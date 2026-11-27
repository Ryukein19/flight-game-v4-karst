// probe-medevac.mjs — log the pilot's heading/position every second on a
// medevac run, to find why it touches down heading ~306 degrees.
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHELL = join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const PORT = 9334;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(SHELL, ['--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
try {
  let target = null;
  for (let i = 0; i < 40 && !target; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); target = list.find((t) => t.type === 'page'); } catch {}
    if (!target) await sleep(250);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evl = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result?.result?.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://127.0.0.1:8080/?shot=medevac' });
  await sleep(2000);
  for (let i = 0; i < 40; i++) {
    await sleep(1000);
    const s = await evl(`(() => { const st = window.__gameState; if (!st) return null; const p = st.plane; return { t: +st.shotTime.toFixed(1), mode: st.mode, hdg: Math.round(((p.heading * 57.2958) % 360 + 360) % 360), x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z), spd: Math.round(p.speed), roll: +p.roll.toFixed(2), thr: +p.throttle.toFixed(2) }; })()`);
    console.log(JSON.stringify(s));
    if (s && s.mode === 'debrief') break;
  }
  ws.close();
} finally { chrome.kill('SIGKILL'); }
