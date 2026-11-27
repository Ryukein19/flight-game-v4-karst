// landing-debrief.js — the scored landing debrief and the crash report.
// One job: after every landing, say plainly how it went; after every crash,
// say plainly what happened. A landing reads as what happened — good or bad
// — never a grey screen.

import { gradeLanding, landingWords } from './water-physics.js';

// Build the debrief from a touchdown. `touch` carries sink (m/s), align
// (degrees), flare (radians), fuel (%), speed (m/s) and the mission.
export function buildDebrief(touch, mission) {
  const g = gradeLanding(touch.sink, touch.align, touch.flare, touch.fuel, touch.speed);
  return {
    total: g.total,
    verdict: g.verdict,
    rows: landingWords(g),
    detail: [
      `Sink rate ${touch.sink.toFixed(1)} m/s`,
      `Alignment ${touch.align.toFixed(0)}° off carrier heading`,
      `Flare ${touch.flare >= 0 ? '+' : ''}${touch.flare.toFixed(2)} rad`,
      `Fuel remaining ${Math.round(touch.fuel)}%`,
      `Touchdown ${Math.round(touch.speed * 1.94)} kt`,
    ],
    missionText: mission.complete ? mission.completeText : 'Sortie ended on the deck — the mission was not finished.',
    missionComplete: mission.complete,
    score: mission.score,
  };
}

export function buildCrash(kind, plane, mission) {
  const titles = {
    karst: 'KARST STRIKE',
    ditch: 'DITCHED IN THE BAY',
    'deck-crash': 'BOLTER — MISSED THE WIRES',
    'hard-landing': 'HARD TRAP',
  };
  const bodies = {
    karst: 'Limestone wins. The Viper clipped a karst tower — the airframe is stove in and the sortie is over. The towers are stone; fly the gaps, not the rock.',
    ditch: 'A fighter does not land on water. The Viper went down in the bay — the sortie is over. Keep her over the deck, or keep her flying.',
    'deck-crash': 'Too fast, too steep. The hook missed the wires and the Viper ran off the deck — the sortie is over. Slow down, fly the slope, and let the wire catch her.',
    'hard-landing': 'A hard trap. She caught the wire, but the airframe took damage — check the gauge and fly her gently home.',
  };
  return {
    kind,
    title: titles[kind] || 'SORTIE OVER',
    body: bodies[kind] || 'The sortie ended in the water.',
    damage: Math.round(plane.damage),
    fuel: Math.round(plane.fuel),
    score: mission.score,
    hint: 'Press R to fly again — the bay is still there.',
  };
}

// The debrief panel sits on the left third: the carrier, the PAPI lights and
// the landing light stay visible on the right of the frame.
export function drawDebrief(ctx, w, h, debrief) {
  const pw = 450, ph = 380;
  const x = 76, y = (h - ph) / 2 - 10;
  ctx.fillStyle = 'rgba(6,16,14,0.86)';
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, pw, ph, 12); ctx.fill(); ctx.stroke();
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('LANDING DEBRIEF', x + pw / 2, y + 34);
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillStyle = debrief.total >= 70 ? '#5ad8a0' : debrief.total >= 50 ? '#ffd76a' : '#ff9a7a';
  ctx.fillText(`${debrief.total} / 100`, x + pw / 2, y + 92);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#eafaf2';
  ctx.fillText(debrief.verdict, x + pw / 2, y + 132);
  let yy = y + 172;
  for (const [label, val] of debrief.rows) {
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillStyle = '#9fd8c4';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 36, yy);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(val, x + pw - 36, yy);
    yy += 28;
  }
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#cfeee0';
  ctx.textAlign = 'center';
  ctx.fillText(debrief.missionText, x + pw / 2, y + ph - 58);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`SCORE ${debrief.score}   •   R — FLY AGAIN`, x + pw / 2, y + ph - 28);
}

// ---------------------------------------------------------------------------
// The crash report panel — what happened, in plain words
// ---------------------------------------------------------------------------

export function drawCrash(ctx, w, h, crash) {
  const pw = 620, ph = 300;
  const x = (w - pw) / 2, y = (h - ph) / 2 - 20;
  ctx.fillStyle = 'rgba(20,6,6,0.88)';
  ctx.strokeStyle = '#ff5a4a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, pw, ph, 12); ctx.fill(); ctx.stroke();
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillStyle = '#ff8a7a';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(crash.title, w / 2, y + 40);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#f5d8d0';
  wrapText(ctx, crash.body, w / 2, y + 92, pw - 72, 24);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#eafaf2';
  ctx.fillText(`AIRFRAME ${crash.damage}%   •   FUEL ${crash.fuel}%   •   SCORE ${crash.score}`, w / 2, y + ph - 66);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(crash.hint, w / 2, y + ph - 32);
}

function wrapText(ctx, s, cx, y, maxW, lineH) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? cur + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = word; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  lines.forEach((line, i) => ctx.fillText(line, cx, y + i * lineH));
}

// A small toast line for objective events (ring cleared, mail delivered).
export function drawToast(ctx, w, toast, time) {
  if (!toast) return;
  const age = time - toast.at;
  if (age > 3.2) return;
  const alpha = age < 2.6 ? 1 : 1 - (age - 2.6) / 0.6;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 22px system-ui, sans-serif';
  const tw = ctx.measureText(toast.text).width;
  ctx.fillStyle = 'rgba(8,18,16,0.75)';
  ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2 - 18, 160, tw + 36, 40, 8); ctx.fill();
  ctx.fillStyle = toast.color || '#5ad8a0';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(toast.text, w / 2, 180);
  ctx.restore();
}
