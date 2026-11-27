// probe-mission.mjs — fly one ?shot= mission with the scripted pilot and
// log progress until it completes, crashes, or the time budget runs out.
// Usage: node tools/probe-mission.mjs <shot> <maxSeconds>
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const SHELL = join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const PORT = 9335;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = process.argv[2] || 'cover';
const maxS = Number(process.argv[3] || 300);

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
  await send('Page.navigate', { url: `http://127.0.0.1:8080/?shot=${shot}` });
  await sleep(2000);
  const t0 = Date.now();
  while (Date.now() - t0 < maxS * 1000) {
    await sleep(5000);
    const s = await evl(`(() => { const st = window.__gameState; if (!st) return null; const p = st.plane, m = st.mission; return { t: +st.shotTime.toFixed(0), mode: st.mode, rings: m.ringsPassed, deliv: m.deliveries, raft: m.raftDropped, complete: m.complete, score: m.score, fuel: Math.round(p.fuel), dmg: Math.round(p.damage), x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z), spd: Math.round(p.speed), debrief: st.debrief ? st.debrief.total : null, crash: st.crash ? st.crash.title : null }; })()`);
    console.log(JSON.stringify(s));
    if (s && (s.mode === 'debrief' || s.mode === 'crashed')) break;
  }
  ws.close();
} finally { chrome.kill('SIGKILL'); }
